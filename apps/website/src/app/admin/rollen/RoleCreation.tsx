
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

interface RoleCreationProps {
  permissions: PermissionItem[];
  children: React.ReactNode;
}

export default function RoleCreation({
  permissions,
  children,
}: RoleCreationProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen((current) => !current)}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {isOpen ? <X size={17} /> : <Plus size={17} />}
          {isOpen ? "Schließen" : "Neue Rolle"}
        </button>
      </div>

      {children}

      {isOpen && (
        <RoleForm
          permissions={permissions}
          onCancel={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
