"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteRoleAction } from "./actions";

interface RoleDeleteButtonProps {
  roleId: string;
  roleName: string;
}

export default function RoleDeleteButton({
  roleId,
  roleName,
}: RoleDeleteButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleDelete() {
    const confirmed = window.confirm(
      `Möchtest du die Rolle "${roleName}" wirklich löschen?\n\nDabei werden auch alle Benutzerzuweisungen dieser Rolle entfernt. Diese Aktion kann nicht rückgängig gemacht werden.`,
    );

    if (!confirmed) {
      return;
    }

    setError("");

    startTransition(async () => {
      const result = await deleteRoleAction(roleId);

      if (!result.success) {
        setError(result.error ?? "Die Rolle konnte nicht gelöscht werden.");
        return;
      }

      router.refresh();
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleDelete}
        disabled={isPending}
        className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-500 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Trash2 size={16} />
        {isPending ? "Wird gelöscht..." : "Löschen"}
      </button>

      {error && (
        <p className="mt-2 text-sm text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}