
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  Users,
  KeyRound,
} from "lucide-react";
import { hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RoleCreation from "./RoleCreation";
import RoleEditButton from "./RoleEditButton";
import RoleDeleteButton from "./RoleDeleteButton";
import RoleStatusButton from "./RoleStatusButton";
import RoleUsers from "./RoleUsers";

async function RolesContent() {
  const canView = await hasPermission("roles.view");

  if (!canView) {
    redirect("/");
  }

  const [
    roles,
    permissions,
    allUsers,
    canCreate,
    canEdit,
    canDelete,
    canAssign,
    canUnassign,
    canDisable,
    canEnable,
  ] = await Promise.all([
    prisma.role.findMany({
      orderBy: [
        { isSystem: "desc" },
        { name: "asc" },
      ],
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
        users: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                username: true,
              },
            },
          },
          orderBy: {
            assignedAt: "asc",
          },
        },
      },
    }),
    prisma.permission.findMany({
      orderBy: [
        { area: "asc" },
        { action: "asc" },
      ],
      select: {
        id: true,
        key: true,
        name: true,
        description: true,
        area: true,
        action: true,
      },
    }),
    prisma.twitchUser.findMany({
      orderBy: [
        { displayName: "asc" },
        { username: "asc" },
      ],
      select: {
        id: true,
        displayName: true,
        username: true,
      },
    }),
    hasPermission("roles.create"),
    hasPermission("roles.edit"),
    hasPermission("roles.delete"),
    hasPermission("roles.assign"),
    hasPermission("roles.unassign"),
    hasPermission("roles.disable"),
    hasPermission("roles.enable"),
  ]);

  const roleList = (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Rollen ({roles.length})
        </h2>
      </div>

      {roles.length === 0 && (
        <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
          Es wurden noch keine Rollen angelegt.
        </div>
      )}

      {roles.map((role) => (
        <article
          key={role.id}
          className="rounded-2xl border border-border bg-surface p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold">
                  {role.name}
                </h3>

                {role.key === "ADMIN" && (
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                    Administrator
                  </span>
                )}

                {!role.isActive && (
                  <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-500">
                    Deaktiviert
                  </span>
                )}
              </div>

              <p className="mt-1 text-sm text-muted">
                Schlüssel: {role.key}
              </p>

              {role.description && (
                <p className="mt-3 text-sm text-muted">
                  {role.description}
                </p>
              )}
            </div>

            <div className="flex flex-col items-start gap-3">
              <div className="flex flex-wrap gap-4 text-sm text-muted">
                <div className="flex items-center gap-2">
                  <Users size={16} />
                  {role.users.length} Benutzer
                </div>

                <div className="flex items-center gap-2">
                  <KeyRound size={16} />
                  {role.permissions.length} Berechtigungen
                </div>
              </div>

              {!role.isSystem &&
                role.key !== "ADMIN" && (
                  <div className="flex flex-wrap gap-2">
                    {canEdit && (
                      <RoleEditButton
                        role={{
                          id: role.id,
                          key: role.key,
                          name: role.name,
                          description: role.description,
                          permissionKeys: role.permissions.map(
                            (item) => item.permission.key,
                          ),
                        }}
                        permissions={permissions}
                      />
                    )}

                    {canDelete && (
                      <RoleDeleteButton
                        roleId={role.id}
                        roleName={role.name}
                        userCount={role.users.length}
                      />
                    )}

                    {role.isActive && canDisable && (
                      <RoleStatusButton
                        roleId={role.id}
                        roleName={role.name}
                        isActive={true}
                      />
                    )}

                    {!role.isActive && canEnable && (
                      <RoleStatusButton
                        roleId={role.id}
                        roleName={role.name}
                        isActive={false}
                      />
                    )}
                  </div>
                )}
            </div>
          </div>

          <RoleUsers
            roleId={role.id}
            roleKey={role.key}
            isSystem={role.isSystem}
            assignedUsers={role.users.map(
              (assignment) => assignment.user,
            )}
            allUsers={allUsers}
            canAssign={canAssign}
            canUnassign={canUnassign}
          />
        </article>
      ))}
    </section>
  );

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <Link
        href="/admin"
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
      >
        <ArrowLeft size={17} />
        Zurück zum Adminbereich
      </Link>

      <div className="mb-10">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
          <ShieldCheck size={18} />
          Administration
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Rechteverwaltung
        </h1>

        <p className="mt-2 text-muted">
          Verwalte Rollen und deren Berechtigungen für Eiswolfth.
        </p>
      </div>

      {canCreate ? (
        <RoleCreation permissions={permissions}>
          {roleList}
        </RoleCreation>
      ) : (
        roleList
      )}
    </main>
  );
}

export default function AdminRolesPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-muted">
          Rollen werden geladen...
        </div>
      }
    >
      <RolesContent />
    </Suspense>
  );
}
