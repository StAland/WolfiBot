
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME = "wolfiachievements_session";

export async function getCurrentUser() {
  const cookieStore = await cookies();

  const sessionToken = cookieStore.get(
    SESSION_COOKIE_NAME,
  )?.value;

  if (!sessionToken) {
    return null;
  }

  const tokenHash = createHash("sha256")
    .update(sessionToken)
    .digest("hex");

  const session = await prisma.userSession.findUnique({
    where: {
      tokenHash,
    },
    include: {
      user: true,
    },
  });

  if (!session) {
    return null;
  }

  // Abgelaufene Session entfernen
  if (session.expiresAt <= new Date()) {
    await prisma.userSession.delete({
      where: {
        id: session.id,
      },
    });

    return null;
  }

  return session.user;
}

export async function hasPermission(
  permissionKey: string,
): Promise<boolean> {
  const user = await getCurrentUser();

  if (!user) {
    return false;
  }

  const userRoles = await prisma.userRole.findMany({
    where: {
      userId: user.id,
    },
    include: {
      role: {
        select: {
          key: true,
        },
      },
    },
  });

  // Administratoren besitzen automatisch alle Berechtigungen.
  if (userRoles.some(({ role }) => role.key === "ADMIN")) {
    return true;
  }

  const permissionCount = await prisma.rolePermission.count({
    where: {
      permission: {
        key: permissionKey,
      },
      role: {
        users: {
          some: {
            userId: user.id,
          },
        },
      },
    },
  });

  return permissionCount > 0;
}

export async function isAdmin() {
  const user = await getCurrentUser();

  return user?.isAdmin === true;
}

export async function requireAdmin() {
  const user = await getCurrentUser();

  if (!user || !user.isAdmin) {
    return null;
  }

  return user;
}
