
"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import RoleForm from "./RoleForm";

interface PermissionItem {
  id: string;
  key: string;
  name: string;
  description: string | null;
  area: string;
  action: string;
}

interface EditableRole {
  id: string;
  key: string;
  name: string;
  description: string | null;
  permissionKeys: string[];
}

interface RoleCreationProps {
  permissions: PermissionItem[];
  canCreate: boolean;
  canEdit: boolean;
  children: (
    openEditForm: (role: EditableRole) => void
  ) => React.ReactNode;
}

export default function RoleCreation({
  permissions,
  canCreate,
  canEdit,
  children,
}: RoleCreationProps) {
  const [selectedRole, setSelectedRole] =
    useState<EditableRole | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  function closeForm() {
    setSelectedRole(null);
    setIsCreating(false);
  }

  function openCreateForm() {
    setSelectedRole(null);
    setIsCreating(true);
  }

  function openEditForm(role: EditableRole) {
    setIsCreating(false);
    setSelectedRole(role);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        {canCreate && (
          <button
            type="button"
            onClick={() =>
              isCreating ? closeForm() : openCreateForm()
            }
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {isCreating ? <X size={17} /> : <Plus size={17} />}
            {isCreating ? "Schließen" : "Neue Rolle"}
          </button>
        )}
      </div>

      {children(canEdit ? openEditForm : () => {})}

      {(isCreating || selectedRole) && (
        <RoleForm
          key={selectedRole?.id ?? "new-role"}
          permissions={permissions}
          role={selectedRole ?? undefined}
          onCancel={closeForm}
        />
      )}
    </div>
  );
}
