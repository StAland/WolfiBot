
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, UserPlus, UserMinus } from "lucide-react";
import {
  assignRoleAction,
  unassignRoleAction,
} from "./actions";

interface RoleUser {
  id: string;
  displayName: string | null;
  username: string | null;
}

interface RoleUsersProps {
  roleId: string;
  roleKey: string;
  isSystem: boolean;
  assignedUsers: RoleUser[];
  allUsers: RoleUser[];
  canAssign: boolean;
  canUnassign: boolean;
}

function getUserLabel(user: RoleUser) {
  return user.displayName || user.username || "Unbekannter Benutzer";
}

export default function RoleUsers({
  roleId,
  roleKey,
  isSystem,
  assignedUsers,
  allUsers,
  canAssign,
  canUnassign,
}: RoleUsersProps) {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  const isProtectedRole = isSystem || roleKey === "ADMIN";

  const availableUsers = allUsers.filter(
    (user) =>
      !assignedUsers.some(
        (assignedUser) => assignedUser.id === user.id,
      ),
  );

  async function handleAssign() {
    if (!selectedUserId || isPending || isProtectedRole) {
      return;
    }

    setIsPending(true);
    setError("");

    try {
      const result = await assignRoleAction({
        userId: selectedUserId,
        roleId,
      });

      if (!result.success) {
        setError(result.error ?? "Die Rolle konnte nicht zugewiesen werden.");
        return;
      }

      setSelectedUserId("");
      router.refresh();
    } catch {
      setError("Die Rolle konnte nicht zugewiesen werden.");
    } finally {
      setIsPending(false);
    }
  }

  async function handleUnassign(userId: string) {
    if (isPending || isProtectedRole) {
      return;
    }

    const confirmed = window.confirm(
      "Möchtest du diese Rollenzuweisung wirklich entfernen?",
    );

    if (!confirmed) {
      return;
    }

    setIsPending(true);
    setError("");

    try {
      const result = await unassignRoleAction({
        userId,
        roleId,
      });

      if (!result.success) {
        setError(result.error ?? "Die Rollenzuweisung konnte nicht entfernt werden.");
        return;
      }

      router.refresh();
    } catch {
      setError("Die Rollenzuweisung konnte nicht entfernt werden.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="mt-5 border-t border-border pt-4">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="flex w-full items-center justify-between text-sm font-semibold transition hover:text-primary"
        aria-expanded={isOpen}
      >
        <span className="flex items-center gap-2">
          <UserPlus size={16} />
          Benutzer verwalten ({assignedUsers.length})
        </span>

        {isOpen ? (
          <ChevronUp size={18} />
        ) : (
          <ChevronDown size={18} />
        )}
      </button>

      {isOpen && (
        <div className="mt-4 space-y-4">
          {assignedUsers.length === 0 ? (
            <p className="text-sm text-muted">
              Dieser Rolle sind noch keine Benutzer zugewiesen.
            </p>
          ) : (
            <div className="space-y-2">
              {assignedUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-background px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {getUserLabel(user)}
                    </p>

                    {user.username && user.displayName && (
                      <p className="truncate text-xs text-muted">
                        @{user.username}
                      </p>
                    )}
                  </div>

                  {canUnassign && !isProtectedRole && (
                    <button
                      type="button"
                      onClick={() => handleUnassign(user.id)}
                      disabled={isPending}
                      title="Rollenzuweisung entfernen"
                      className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                    >
                      <UserMinus size={15} />
                      Entfernen
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {canAssign && !isProtectedRole && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={selectedUserId}
                onChange={(event) =>
                  setSelectedUserId(event.target.value)
                }
                disabled={isPending || availableUsers.length === 0}
                className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2.5 text-sm disabled:opacity-50"
              >
                <option value="">
                  {availableUsers.length === 0
                    ? "Keine weiteren Benutzer verfügbar"
                    : "Benutzer auswählen"}
                </option>

                {availableUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {getUserLabel(user)}
                    {user.username && user.displayName
                      ? ` (@${user.username})`
                      : ""}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAssign}
                disabled={!selectedUserId || isPending}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UserPlus size={16} />
                Hinzufügen
              </button>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-500" role="alert">
              {error}
            </p>
          )}

          {isProtectedRole && (
            <p className="text-xs text-muted">
              Systemrollen können nicht manuell zugewiesen oder entzogen werden.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
