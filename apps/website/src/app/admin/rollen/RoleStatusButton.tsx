
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Power, PowerOff } from "lucide-react";
import {
  activateRoleAction,
  deactivateRoleAction,
} from "./actions";

interface RoleStatusButtonProps {
  roleId: string;
  roleName: string;
  isActive: boolean;
}

export default function RoleStatusButton({
  roleId,
  roleName,
  isActive,
}: RoleStatusButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleStatusChange() {
    const message = isActive
      ? `Möchtest du die Rolle "${roleName}" wirklich deaktivieren?\n\nDie Rolle bleibt allen Benutzern zugewiesen. Ihre Berechtigungen werden jedoch nicht mehr berücksichtigt.`
      : `Möchtest du die Rolle "${roleName}" wirklich aktivieren?\n\nDie bisherigen Rollenzuweisungen und Berechtigungen werden dadurch wieder wirksam.`;

    if (!window.confirm(message)) {
      return;
    }

    setError("");

    startTransition(async () => {
      const result = isActive
        ? await deactivateRoleAction(roleId)
        : await activateRoleAction(roleId);

      if (!result.success) {
        setError(
          result.error ??
            "Der Rollenstatus konnte nicht geändert werden.",
        );
        return;
      }

      router.refresh();
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleStatusChange}
        disabled={isPending}
        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          isActive
            ? "border-orange-500/30 text-orange-500 hover:bg-orange-500/10"
            : "border-green-500/30 text-green-500 hover:bg-green-500/10"
        }`}
      >
        {isActive ? (
          <PowerOff size={16} />
        ) : (
          <Power size={16} />
        )}

        {isPending
          ? "Wird geändert..."
          : isActive
            ? "Deaktivieren"
            : "Aktivieren"}
      </button>

      {error && (
        <p className="mt-2 text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}
