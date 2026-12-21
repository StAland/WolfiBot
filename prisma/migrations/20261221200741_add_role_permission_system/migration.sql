-- CreateTable
CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Permission" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "area" TEXT NOT NULL,
    "action" TEXT NOT NULL,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleId","permissionId")
);

-- CreateTable
CREATE TABLE "UserRole" (
    "userId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedById" TEXT,

    CONSTRAINT "UserRole_pkey" PRIMARY KEY ("userId","roleId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Role_key_key" ON "Role"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Permission_key_key" ON "Permission"("key");

-- CreateIndex
CREATE INDEX "RolePermission_permissionId_idx" ON "RolePermission"("permissionId");

-- CreateIndex
CREATE INDEX "UserRole_roleId_idx" ON "UserRole"("roleId");

-- CreateIndex
CREATE INDEX "UserRole_assignedById_idx" ON "UserRole"("assignedById");

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "TwitchUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Create system administrator role
INSERT INTO "Role" (
    "id",
    "key",
    "name",
    "description",
    "isSystem",
    "updatedAt"
)
VALUES (
    'system-role-admin',
    'ADMIN',
    'Administrator',
    'Systemrolle mit uneingeschränkten Berechtigungen.',
    true,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO NOTHING;


-- Create initial permissions
INSERT INTO "Permission" (
    "id",
    "key",
    "name",
    "area",
    "action"
)
VALUES
    -- Achievements
    ('perm-achievements-view', 'achievements.view', 'Achievements ansehen', 'achievements', 'view'),
    ('perm-achievements-create', 'achievements.create', 'Achievements erstellen', 'achievements', 'create'),
    ('perm-achievements-edit', 'achievements.edit', 'Achievements bearbeiten', 'achievements', 'edit'),
    ('perm-achievements-disable', 'achievements.disable', 'Achievements deaktivieren', 'achievements', 'disable'),
    ('perm-achievements-enable', 'achievements.enable', 'Achievements aktivieren', 'achievements', 'enable'),

    -- Streamplan
    ('perm-streamplan-view', 'streamplan.view', 'Streamplan ansehen', 'streamplan', 'view'),
    ('perm-streamplan-create', 'streamplan.create', 'Streams erstellen', 'streamplan', 'create'),
    ('perm-streamplan-edit', 'streamplan.edit', 'Streams bearbeiten', 'streamplan', 'edit'),
    ('perm-streamplan-disable', 'streamplan.disable', 'Streams deaktivieren', 'streamplan', 'disable'),
    ('perm-streamplan-enable', 'streamplan.enable', 'Streams aktivieren', 'streamplan', 'enable'),
    ('perm-streamplan-delete', 'streamplan.delete', 'Streams löschen', 'streamplan', 'delete'),

    -- Rechteverwaltung
    ('perm-roles-view', 'roles.view', 'Rechteverwaltung ansehen', 'roles', 'view'),
    ('perm-roles-create', 'roles.create', 'Rollen erstellen', 'roles', 'create'),
    ('perm-roles-edit', 'roles.edit', 'Rollen bearbeiten', 'roles', 'edit'),
    ('perm-roles-disable', 'roles.disable', 'Rollen deaktivieren', 'roles', 'disable'),
    ('perm-roles-enable', 'roles.enable', 'Rollen aktivieren', 'roles', 'enable'),
    ('perm-roles-assign', 'roles.assign', 'Rollen zuweisen', 'roles', 'assign'),
    ('perm-roles-unassign', 'roles.unassign', 'Rollenzuweisungen entfernen', 'roles', 'unassign'),
    ('perm-roles-delete', 'roles.delete', 'Rollen löschen', 'roles', 'delete')
ON CONFLICT ("key") DO NOTHING;


-- Assign all current permissions to the administrator role
INSERT INTO "RolePermission" (
    "roleId",
    "permissionId"
)
SELECT
    role."id",
    permission."id"
FROM "Role" role
CROSS JOIN "Permission" permission
WHERE role."key" = 'ADMIN'
ON CONFLICT ("roleId", "permissionId") DO NOTHING;


-- Transfer all existing administrators to the new administrator role
INSERT INTO "UserRole" (
    "userId",
    "roleId"
)
SELECT
    users."id",
    role."id"
FROM "TwitchUser" users
CROSS JOIN "Role" role
WHERE users."isAdmin" = true
  AND role."key" = 'ADMIN'
ON CONFLICT ("userId", "roleId") DO NOTHING;