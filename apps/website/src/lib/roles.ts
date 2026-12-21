
import { Prisma } from "../../../../generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const ADMIN_ROLE_KEY = "ADMIN";

type CreateRoleInput = {
  key: string;
  name: string;
  description?: string | null;
  permissionKeys: string[];
};

type UpdateRoleInput = {
  roleId: string;
  name: string;
  description?: string | null;
  permissionKeys: string[];
};

type AssignRoleInput = {
  userId: string;
  roleId: string;
};

type TransactionClient = Prisma.TransactionClient;

const TRANSACTION_OPTIONS = {
  isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
};

async function requireCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Du bist nicht angemeldet.");
  }

  return user;
}

function validateObject(
  value: unknown,
  fieldName: string,
): asserts value is Record<string, unknown> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new Error(`${fieldName} ist ungültig.`);
  }
}

function validateId(value: unknown, fieldName: string): string {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new Error(`${fieldName} ist ungültig.`);
  }

  return value.trim();
}

function validateRequiredString(
  value: unknown,
  fieldName: string,
): string {
  if (typeof value !== "string") {
    throw new Error(`${fieldName} ist ungültig.`);
  }

  const trimmed = value.trim();

  if (!trimmed) {
    throw new Error(`${fieldName} darf nicht leer sein.`);
  }

  return trimmed;
}

function validateDescription(value: unknown): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "string") {
    throw new Error("Die Beschreibung ist ungültig.");
  }

  return value.trim() || null;
}

function validatePermissionKeys(value: unknown): string[] {
  if (!Array.isArray(value)) {
    throw new Error("Die Berechtigungsliste ist ungültig.");
  }

  const keys: string[] = [];

  for (const item of value) {
    if (
      typeof item !== "string" ||
      !item.trim()
    ) {
      throw new Error(
        "Die Berechtigungsliste enthält einen ungültigen Eintrag.",
      );
    }

    keys.push(item.trim());
  }

  return [...new Set(keys)];
}

/**
 * Ermittelt alle effektiven Berechtigungen innerhalb
 * der laufenden Transaktion.
 *
 * null bedeutet Administrator und damit alle Rechte.
 */
async function getUserPermissionKeys(
  tx: TransactionClient,
  userId: string,
): Promise<Set<string> | null> {
  const userRoles = await tx.userRole.findMany({
    where: {
      userId,
    },
    select: {
      role: {
        select: {
          key: true,
          isActive: true,
          permissions: {
            select: {
              permission: {
                select: {
                  key: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (
    userRoles.some(
      (assignment) => assignment.role.key === ADMIN_ROLE_KEY,
    )
  ) {
    return null;
  }

  return new Set(
    userRoles
      .filter((assignment) => assignment.role.isActive)
      .flatMap((assignment) =>
        assignment.role.permissions.map(
          (item) => item.permission.key,
        ),
      ),
  );
}

function assertHasPermission(
  permissionKeys: Set<string> | null,
  permissionKey: string,
) {
  if (
    permissionKeys !== null &&
    !permissionKeys.has(permissionKey)
  ) {
    throw new Error("Keine Berechtigung für diese Aktion.");
  }
}

function validateGrantablePermissions(
  requestedKeys: string[],
  ownPermissionKeys: Set<string> | null,
) {
  if (ownPermissionKeys === null) {
    return;
  }

  const forbiddenKeys = requestedKeys.filter(
    (key) => !ownPermissionKeys.has(key),
  );

  if (forbiddenKeys.length > 0) {
    throw new Error(
      `Du darfst folgende Berechtigungen nicht verwalten: ${forbiddenKeys.join(", ")}`,
    );
  }
}

function validatePermissionDependencies(
  permissions: Array<{
    key: string;
    area: string;
    action: string;
  }>,
  selectedKeys: string[],
) {
  const selected = new Set(selectedKeys);

  for (const permission of permissions) {
    if (
      permission.action === "view" ||
      !selected.has(permission.key)
    ) {
      continue;
    }

    const viewPermission = permissions.find(
      (candidate) =>
        candidate.area === permission.area &&
        candidate.action === "view",
    );

    if (
      !viewPermission ||
      !selected.has(viewPermission.key)
    ) {
      throw new Error(
        `Die Berechtigung "${permission.key}" benötigt das View-Recht für diesen Bereich.`,
      );
    }
  }
}

/**
 * Prüft, ob der Benutzer nach einer Änderung weiterhin
 * Zugriff auf die Rechteverwaltung besitzt.
 *
 * Die Prüfung greift nur, wenn die betroffene aktive Rolle
 * tatsächlich roles.view bereitstellt.
 */
async function ensureRetainsRoleViewAccess(
  tx: TransactionClient,
  userId: string,
  roleId: string,
  affectedRoleIsActive: boolean,
  affectedRoleHasView: boolean,
) {
  if (
    !affectedRoleIsActive ||
    !affectedRoleHasView
  ) {
    return;
  }

  const ownAssignment = await tx.userRole.findUnique({
    where: {
      userId_roleId: {
        userId,
        roleId,
      },
    },
  });

  if (!ownAssignment) {
    return;
  }

  const otherRoles = await tx.userRole.findMany({
    where: {
      userId,
      roleId: {
        not: roleId,
      },
    },
    select: {
      role: {
        select: {
          key: true,
          isActive: true,
          permissions: {
            select: {
              permission: {
                select: {
                  key: true,
                },
              },
            },
          },
        },
      },
    },
  });

  const retainsRoleAccess = otherRoles.some(
    (assignment) =>
      assignment.role.key === ADMIN_ROLE_KEY ||
      (assignment.role.isActive &&
        assignment.role.permissions.some(
          (item) => item.permission.key === "roles.view",
        )),
  );

  if (!retainsRoleAccess) {
    throw new Error(
      "Diese Änderung ist nicht möglich, da du dadurch den letzten Zugriff auf die Rechteverwaltung verlieren würdest.",
    );
  }
}

/**
 * Erstellt eine neue Rolle inklusive ihrer Berechtigungen.
 */
export async function createRole(input: CreateRoleInput) {
  validateObject(input, "Rollendaten");

  const key = validateRequiredString(
    input.key,
    "Rollenschlüssel",
  ).toUpperCase();

  const name = validateRequiredString(
    input.name,
    "Rollenname",
  );

  const description = validateDescription(input.description);
  const permissionKeys = validatePermissionKeys(input.permissionKeys);

  if (!/^[A-Z0-9_]+$/.test(key)) {
    throw new Error(
      "Der Rollenschlüssel darf nur Großbuchstaben, Zahlen und Unterstriche enthalten.",
    );
  }

  if (key === ADMIN_ROLE_KEY) {
    throw new Error("Der Schlüssel ADMIN ist reserviert.");
  }

  const currentUser = await requireCurrentUser();

  return prisma.$transaction(async (tx) => {
    const ownPermissionKeys = await getUserPermissionKeys(
      tx,
      currentUser.id,
    );

    assertHasPermission(ownPermissionKeys, "roles.create");

    const permissions = await tx.permission.findMany({
      where: {
        key: {
          in: permissionKeys,
        },
      },
      select: {
        id: true,
        key: true,
        area: true,
        action: true,
      },
    });

    if (permissions.length !== permissionKeys.length) {
      throw new Error(
        "Mindestens eine angegebene Berechtigung existiert nicht.",
      );
    }

    validateGrantablePermissions(
      permissionKeys,
      ownPermissionKeys,
    );

    validatePermissionDependencies(
      permissions,
      permissionKeys,
    );

    return tx.role.create({
      data: {
        key,
        name,
        description,
        isSystem: false,
        permissions: {
          create: permissions.map((permission) => ({
            permission: {
              connect: {
                id: permission.id,
              },
            },
          })),
        },
      },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  }, TRANSACTION_OPTIONS);
}

/**
 * Ändert eine Rolle und ihre Berechtigungen.
 */
export async function updateRole(input: UpdateRoleInput) {
  validateObject(input, "Rollendaten");

  const roleId = validateId(input.roleId, "Rollen-ID");
  const name = validateRequiredString(input.name, "Rollenname");
  const description = validateDescription(input.description);
  const permissionKeys = validatePermissionKeys(input.permissionKeys);

  const currentUser = await requireCurrentUser();

  return prisma.$transaction(async (tx) => {
    const ownPermissionKeys = await getUserPermissionKeys(
      tx,
      currentUser.id,
    );

    assertHasPermission(ownPermissionKeys, "roles.edit");

    const role = await tx.role.findUnique({
      where: {
        id: roleId,
      },
      include: {
        permissions: {
          select: {
            permission: {
              select: {
                key: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new Error("Die Rolle wurde nicht gefunden.");
    }

    if (role.key === ADMIN_ROLE_KEY || role.isSystem) {
      throw new Error(
        "Systemrollen können nicht bearbeitet werden.",
      );
    }

    const existingPermissionKeys = role.permissions.map(
      (item) => item.permission.key,
    );

    validateGrantablePermissions(
      existingPermissionKeys,
      ownPermissionKeys,
    );

    validateGrantablePermissions(
      permissionKeys,
      ownPermissionKeys,
    );

    const permissions = await tx.permission.findMany({
      where: {
        key: {
          in: permissionKeys,
        },
      },
      select: {
        id: true,
        key: true,
        area: true,
        action: true,
      },
    });

    if (permissions.length !== permissionKeys.length) {
      throw new Error(
        "Mindestens eine angegebene Berechtigung existiert nicht.",
      );
    }

    validatePermissionDependencies(
      permissions,
      permissionKeys,
    );

    if (
      existingPermissionKeys.includes("roles.view") &&
      !permissionKeys.includes("roles.view")
    ) {
      await ensureRetainsRoleViewAccess(
        tx,
        currentUser.id,
        roleId,
        role.isActive,
        true,
      );
    }

    await tx.role.update({
      where: {
        id: roleId,
      },
      data: {
        name,
        description,
      },
    });

    await tx.rolePermission.deleteMany({
      where: {
        roleId,
      },
    });

    if (permissions.length > 0) {
      await tx.rolePermission.createMany({
        data: permissions.map((permission) => ({
          roleId,
          permissionId: permission.id,
        })),
      });
    }

    return tx.role.findUniqueOrThrow({
      where: {
        id: roleId,
      },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  }, TRANSACTION_OPTIONS);
}

/**
 * Löscht eine Rolle.
 */
export async function deleteRole(roleId: string) {
  roleId = validateId(roleId, "Rollen-ID");

  const currentUser = await requireCurrentUser();

  return prisma.$transaction(async (tx) => {
    const ownPermissionKeys = await getUserPermissionKeys(
      tx,
      currentUser.id,
    );

    assertHasPermission(ownPermissionKeys, "roles.delete");

    const role = await tx.role.findUnique({
      where: {
        id: roleId,
      },
      include: {
        permissions: {
          select: {
            permission: {
              select: {
                key: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new Error("Die Rolle wurde nicht gefunden.");
    }

    if (role.key === ADMIN_ROLE_KEY || role.isSystem) {
      throw new Error(
        "Systemrollen können nicht gelöscht werden.",
      );
    }

    const rolePermissionKeys = role.permissions.map(
      (item) => item.permission.key,
    );

    validateGrantablePermissions(
      rolePermissionKeys,
      ownPermissionKeys,
    );

    await ensureRetainsRoleViewAccess(
      tx,
      currentUser.id,
      roleId,
      role.isActive,
      rolePermissionKeys.includes("roles.view"),
    );

    await tx.role.delete({
      where: {
        id: roleId,
      },
    });
  }, TRANSACTION_OPTIONS);
}

/**
 * Weist einem Benutzer eine Rolle zu.
 * ADMIN darf niemals manuell vergeben werden.
 */
export async function assignRole(input: AssignRoleInput) {
  validateObject(input, "Rollenzuweisung");

  const userId = validateId(input.userId, "Benutzer-ID");
  const roleId = validateId(input.roleId, "Rollen-ID");

  const currentUser = await requireCurrentUser();

  return prisma.$transaction(async (tx) => {
    const ownPermissionKeys = await getUserPermissionKeys(
      tx,
      currentUser.id,
    );

    assertHasPermission(ownPermissionKeys, "roles.assign");

    const role = await tx.role.findUnique({
      where: {
        id: roleId,
      },
      include: {
        permissions: {
          select: {
            permission: {
              select: {
                key: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new Error("Die Rolle wurde nicht gefunden.");
    }

    if (role.key === ADMIN_ROLE_KEY || role.isSystem) {
      throw new Error(
        "Systemrollen dürfen nicht manuell zugewiesen werden.",
      );
    }

    const rolePermissionKeys = role.permissions.map(
      (item) => item.permission.key,
    );

    validateGrantablePermissions(
      rolePermissionKeys,
      ownPermissionKeys,
    );

    const targetUser = await tx.twitchUser.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
      },
    });

    if (!targetUser) {
      throw new Error("Der Benutzer wurde nicht gefunden.");
    }

    return tx.userRole.upsert({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
      create: {
        userId,
        roleId,
        assignedById: currentUser.id,
      },
      update: {},
    });
  }, TRANSACTION_OPTIONS);
}

/**
 * Entfernt eine Rollenzuweisung.
 * Der eigene letzte roles.view-Zugang bleibt geschützt.
 */
export async function unassignRole(input: AssignRoleInput) {
  validateObject(input, "Rollenzuweisung");

  const userId = validateId(input.userId, "Benutzer-ID");
  const roleId = validateId(input.roleId, "Rollen-ID");

  const currentUser = await requireCurrentUser();

  return prisma.$transaction(async (tx) => {
    const ownPermissionKeys = await getUserPermissionKeys(
      tx,
      currentUser.id,
    );

    assertHasPermission(ownPermissionKeys, "roles.unassign");

    const role = await tx.role.findUnique({
      where: {
        id: roleId,
      },
      include: {
        permissions: {
          select: {
            permission: {
              select: {
                key: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new Error("Die Rolle wurde nicht gefunden.");
    }

    if (role.key === ADMIN_ROLE_KEY || role.isSystem) {
      throw new Error(
        "Systemrollen dürfen nicht manuell entzogen werden.",
      );
    }

    const rolePermissionKeys = role.permissions.map(
      (item) => item.permission.key,
    );

    validateGrantablePermissions(
      rolePermissionKeys,
      ownPermissionKeys,
    );

    const assignment = await tx.userRole.findUnique({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
    });

    if (!assignment) {
      throw new Error(
        "Diese Rollenzuweisung existiert nicht.",
      );
    }

    if (userId === currentUser.id) {
      await ensureRetainsRoleViewAccess(
        tx,
        currentUser.id,
        roleId,
        role.isActive,
        rolePermissionKeys.includes("roles.view"),
      );
    }

    await tx.userRole.delete({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
    });
  }, TRANSACTION_OPTIONS);
}

/**
 * Deaktiviert eine Rolle.
 */
export async function deactivateRole(roleId: string) {
  roleId = validateId(roleId, "Rollen-ID");

  const currentUser = await requireCurrentUser();

  return prisma.$transaction(async (tx) => {
    const ownPermissionKeys = await getUserPermissionKeys(
      tx,
      currentUser.id,
    );

    assertHasPermission(ownPermissionKeys, "roles.disable");

    const role = await tx.role.findUnique({
      where: {
        id: roleId,
      },
      include: {
        permissions: {
          select: {
            permission: {
              select: {
                key: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new Error("Die Rolle wurde nicht gefunden.");
    }

    if (role.key === ADMIN_ROLE_KEY || role.isSystem) {
      throw new Error(
        "Systemrollen können nicht deaktiviert werden.",
      );
    }

    if (!role.isActive) {
      throw new Error("Die Rolle ist bereits deaktiviert.");
    }

    const rolePermissionKeys = role.permissions.map(
      (item) => item.permission.key,
    );

    validateGrantablePermissions(
      rolePermissionKeys,
      ownPermissionKeys,
    );

    await ensureRetainsRoleViewAccess(
      tx,
      currentUser.id,
      roleId,
      true,
      rolePermissionKeys.includes("roles.view"),
    );

    return tx.role.update({
      where: {
        id: roleId,
      },
      data: {
        isActive: false,
      },
    });
  }, TRANSACTION_OPTIONS);
}

/**
 * Aktiviert eine zuvor deaktivierte Rolle.
 */
export async function activateRole(roleId: string) {
  roleId = validateId(roleId, "Rollen-ID");

  const currentUser = await requireCurrentUser();

  return prisma.$transaction(async (tx) => {
    const ownPermissionKeys = await getUserPermissionKeys(
      tx,
      currentUser.id,
    );

    assertHasPermission(ownPermissionKeys, "roles.enable");

    const role = await tx.role.findUnique({
      where: {
        id: roleId,
      },
      include: {
        permissions: {
          select: {
            permission: {
              select: {
                key: true,
              },
            },
          },
        },
      },
    });

    if (!role) {
      throw new Error("Die Rolle wurde nicht gefunden.");
    }

    if (role.key === ADMIN_ROLE_KEY || role.isSystem) {
      throw new Error(
        "Systemrollen können nicht verändert werden.",
      );
    }

    if (role.isActive) {
      throw new Error("Die Rolle ist bereits aktiv.");
    }

    const rolePermissionKeys = role.permissions.map(
      (item) => item.permission.key,
    );

    validateGrantablePermissions(
      rolePermissionKeys,
      ownPermissionKeys,
    );

    return tx.role.update({
      where: {
        id: roleId,
      },
      data: {
        isActive: true,
      },
    });
  }, TRANSACTION_OPTIONS);
}
