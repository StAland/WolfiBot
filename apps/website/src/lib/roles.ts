
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hasPermission } from "@/lib/auth";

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

async function requirePermission(permissionKey: string) {
  const allowed = await hasPermission(permissionKey);

  if (!allowed) {
    throw new Error("Keine Berechtigung für diese Aktion.");
  }

  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Du bist nicht angemeldet.");
  }

  return user;
}

/**
 * Ermittelt alle effektiven Berechtigungen des Benutzers.
 *
 * null bedeutet, dass der Benutzer Administrator ist
 * und automatisch sämtliche Berechtigungen besitzt.
 */
async function getUserPermissionKeys(
  userId: string,
): Promise<Set<string> | null> {
  const userRoles = await prisma.userRole.findMany({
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

/**
 * Prüft, ob der Benutzer alle angegebenen Berechtigungen besitzt.
 */
function validateGrantablePermissions(
  requestedKeys: string[],
  ownPermissionKeys: Set<string> | null,
) {
  if (ownPermissionKeys === null) {
    return;
  }

  const forbiddenKeys = [
    ...new Set(
      requestedKeys.filter(
        (key) => !ownPermissionKeys.has(key),
      ),
    ),
  ];

  if (forbiddenKeys.length > 0) {
    throw new Error(
      `Du darfst folgende Berechtigungen nicht verwalten: ${forbiddenKeys.join(", ")}`,
    );
  }
}

function validateRequiredString(
  value: string,
  fieldName: string,
): string {
  const trimmed = value.trim();

  if (!trimmed) {
    throw new Error(`${fieldName} darf nicht leer sein.`);
  }

  return trimmed;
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
 * Erstellt eine neue Rolle inklusive ihrer Berechtigungen.
 */
export async function createRole(input: CreateRoleInput) {
  const currentUser = await requirePermission("roles.create");
  const ownPermissionKeys = await getUserPermissionKeys(currentUser.id);

  const key = validateRequiredString(
    input.key,
    "Rollenschlüssel",
  ).toUpperCase();

  const name = validateRequiredString(
    input.name,
    "Rollenname",
  );

  if (!/^[A-Z0-9_]+$/.test(key)) {
    throw new Error(
      "Der Rollenschlüssel darf nur Großbuchstaben, Zahlen und Unterstriche enthalten.",
    );
  }

  if (key === ADMIN_ROLE_KEY) {
    throw new Error("Der Schlüssel ADMIN ist reserviert.");
  }

  const permissionKeys = [...new Set(input.permissionKeys)];

  return prisma.$transaction(async (tx) => {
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
        description: input.description?.trim() || null,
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
  });
}

/**
 * Ändert eine Rolle und ihre Berechtigungen.
 * Der Benutzer muss sowohl alle bisherigen als auch alle
 * künftig zugewiesenen Berechtigungen selbst besitzen.
 *
 * Außerdem darf er sich nicht den letzten eigenen Zugriff
 * auf die Rechteverwaltung entziehen.
 */
export async function updateRole(input: UpdateRoleInput) {
  const currentUser = await requirePermission("roles.edit");
  const ownPermissionKeys = await getUserPermissionKeys(currentUser.id);

  const name = validateRequiredString(
    input.name,
    "Rollenname",
  );

  const permissionKeys = [...new Set(input.permissionKeys)];

  return prisma.$transaction(async (tx) => {
    const role = await tx.role.findUnique({
      where: {
        id: input.roleId,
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

    // Prüfen, ob der Benutzer selbst dieser Rolle zugewiesen ist.
    const ownAssignment = await tx.userRole.findUnique({
      where: {
        userId_roleId: {
          userId: currentUser.id,
          roleId: input.roleId,
        },
      },
    });

    // Nur relevant, wenn die Rolle aktiv ist und der Benutzer
    // das roles.view-Recht aus dieser Rolle verlieren würde.
    if (
      ownAssignment &&
      role.isActive &&
      existingPermissionKeys.includes("roles.view") &&
      !permissionKeys.includes("roles.view")
    ) {
      const otherRoles = await tx.userRole.findMany({
        where: {
          userId: currentUser.id,
          roleId: {
            not: input.roleId,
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
          "Du kannst das View-Recht dieser Rolle nicht entfernen, da du dadurch den Zugriff auf die Rechteverwaltung verlieren würdest.",
        );
      }
    }

    await tx.role.update({
      where: {
        id: input.roleId,
      },
      data: {
        name,
        description: input.description?.trim() || null,
      },
    });

    await tx.rolePermission.deleteMany({
      where: {
        roleId: input.roleId,
      },
    });

    if (permissions.length > 0) {
      await tx.rolePermission.createMany({
        data: permissions.map((permission) => ({
          roleId: input.roleId,
          permissionId: permission.id,
        })),
      });
    }

    return tx.role.findUniqueOrThrow({
      where: {
        id: input.roleId,
      },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  });
}

/**
 * Löscht eine Rolle.
 * Der Benutzer muss sämtliche Berechtigungen der Rolle besitzen.
 * Der eigene Zugriff auf die Rechteverwaltung muss erhalten bleiben.
 */
export async function deleteRole(roleId: string) {
  const currentUser = await requirePermission("roles.delete");
  const ownPermissionKeys = await getUserPermissionKeys(currentUser.id);

  return prisma.$transaction(async (tx) => {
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

    const currentUserRoles = await tx.userRole.findMany({
      where: {
        userId: currentUser.id,
      },
      select: {
        roleId: true,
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

    const isOwnRole = currentUserRoles.some(
      (assignment) => assignment.roleId === roleId,
    );

    if (isOwnRole) {
      const retainsRoleAccess = currentUserRoles.some(
        (assignment) =>
          assignment.roleId !== roleId &&
          (assignment.role.key === ADMIN_ROLE_KEY ||
            (assignment.role.isActive &&
              assignment.role.permissions.some(
                (item) => item.permission.key === "roles.view",
              ))),
      );

      if (!retainsRoleAccess) {
        throw new Error(
          "Du kannst diese Rolle nicht löschen, da du dadurch den Zugriff auf die Rechteverwaltung verlieren würdest.",
        );
      }
    }

    await tx.role.delete({
      where: {
        id: roleId,
      },
    });
  });
}

/**
 * Weist einem Benutzer eine Rolle zu.
 * Die Administratorrolle darf niemals manuell vergeben werden.
 */
export async function assignRole(input: AssignRoleInput) {
  const currentUser = await requirePermission("roles.assign");

  const ownPermissionKeys = await getUserPermissionKeys(
    currentUser.id,
  );

  return prisma.$transaction(async (tx) => {
    const role = await tx.role.findUnique({
      where: {
        id: input.roleId,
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
        id: input.userId,
      },
    });

    if (!targetUser) {
      throw new Error("Der Benutzer wurde nicht gefunden.");
    }

    return tx.userRole.upsert({
      where: {
        userId_roleId: {
          userId: input.userId,
          roleId: input.roleId,
        },
      },
      create: {
        userId: input.userId,
        roleId: input.roleId,
        assignedById: currentUser.id,
      },
      update: {},
    });
  });
}

/**
 * Entfernt eine Rollenzuweisung.
 * Der Benutzer muss sämtliche Berechtigungen der Rolle besitzen.
 * Die Administratorrolle darf niemals manuell entzogen werden.
 */
export async function unassignRole(input: AssignRoleInput) {
  const currentUser = await requirePermission("roles.unassign");
  const ownPermissionKeys = await getUserPermissionKeys(currentUser.id);

  return prisma.$transaction(async (tx) => {
    const role = await tx.role.findUnique({
      where: {
        id: input.roleId,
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
          userId: input.userId,
          roleId: input.roleId,
        },
      },
    });

    if (!assignment) {
      throw new Error(
        "Diese Rollenzuweisung existiert nicht.",
      );
    }

    await tx.userRole.delete({
      where: {
        userId_roleId: {
          userId: input.userId,
          roleId: input.roleId,
        },
      },
    });
  });
}

/**
 * Deaktiviert eine Rolle.
 * Der Benutzer muss sämtliche Berechtigungen der Rolle besitzen.
 * Der eigene Zugriff auf die Rechteverwaltung muss erhalten bleiben.
 */
export async function deactivateRole(roleId: string) {
  const currentUser = await requirePermission("roles.disable");
  const ownPermissionKeys = await getUserPermissionKeys(currentUser.id);

  return prisma.$transaction(async (tx) => {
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

    const currentUserRoles = await tx.userRole.findMany({
      where: {
        userId: currentUser.id,
      },
      select: {
        roleId: true,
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

    const isOwnRole = currentUserRoles.some(
      (assignment) => assignment.roleId === roleId,
    );

    if (isOwnRole) {
      const retainsRoleAccess = currentUserRoles.some(
        (assignment) =>
          assignment.roleId !== roleId &&
          (assignment.role.key === ADMIN_ROLE_KEY ||
            (assignment.role.isActive &&
              assignment.role.permissions.some(
                (item) => item.permission.key === "roles.view",
              ))),
      );

      if (!retainsRoleAccess) {
        throw new Error(
          "Du kannst diese Rolle nicht deaktivieren, da du dadurch den Zugriff auf die Rechteverwaltung verlieren würdest.",
        );
      }
    }

    return tx.role.update({
      where: {
        id: roleId,
      },
      data: {
        isActive: false,
      },
    });
  });
}

/**
 * Aktiviert eine zuvor deaktivierte Rolle.
 * Der Benutzer muss sämtliche Berechtigungen der Rolle besitzen.
 */
export async function activateRole(roleId: string) {
  const currentUser = await requirePermission("roles.enable");

  const ownPermissionKeys = await getUserPermissionKeys(
    currentUser.id,
  );

  return prisma.$transaction(async (tx) => {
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
  });
}
