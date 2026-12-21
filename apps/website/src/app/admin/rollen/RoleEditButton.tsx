
"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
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

interface RoleEditButtonProps {
  role: EditableRole;
  permissions: PermissionItem[];
}

export default function RoleEditButton({
  role,
  permissions,
}: RoleEditButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold transition hover:bg-background"
      >
        <Pencil size={16} />
        {isOpen ? "Schließen" : "Bearbeiten"}
      </button>

      {isOpen && (
        <RoleForm
          key={role.id}
          permissions={permissions}
          role={role}
          onCancel={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
