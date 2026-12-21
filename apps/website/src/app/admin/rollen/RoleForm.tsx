
"use client";

import { useMemo, useState, useTransition } from "react";
import {
  createRoleAction,
  updateRoleAction,
} from "./actions";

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

interface RoleFormProps {
  permissions: PermissionItem[];
  onCancel: () => void;
  role?: EditableRole;
}

const ACTION_LABELS: Record<string, string> = {
  view: "Ansehen",
  create: "Erstellen",
  edit: "Bearbeiten",
  disable: "Deaktivieren",
  enable: "Aktivieren",
  assign: "Zuweisen",
  unassign: "Zuweisung entfernen",
  delete: "Löschen",
};

export default function RoleForm({
  permissions,
  onCancel,
  role,
}: RoleFormProps) {
  const isEditing = Boolean(role);

  const [key, setKey] = useState(role?.key ?? "");
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(
    role?.description ?? "",
  );
  const [selectedKeys, setSelectedKeys] = useState<string[]>(
    role?.permissionKeys ?? [],
  );
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const areas = useMemo(
    () =>
      [...new Set(permissions.map((permission) => permission.area))]
        .sort((a, b) => a.localeCompare(b)),
    [permissions],
  );

  const actions = useMemo(
    () =>
      [...new Set(permissions.map((permission) => permission.action))]
        .sort((a, b) => {
          const order = [
            "view",
            "create",
            "edit",
            "disable",
            "enable",
            "assign",
            "unassign",
            "delete",
          ];

          const indexA = order.indexOf(a);
          const indexB = order.indexOf(b);

          if (indexA === -1 && indexB === -1) {
            return a.localeCompare(b);
          }

          if (indexA === -1) return 1;
          if (indexB === -1) return -1;

          return indexA - indexB;
        }),
    [permissions],
  );

  const permissionMap = useMemo(
    () =>
      new Map(
        permissions.map((permission) => [
          `${permission.area}.${permission.action}`,
          permission,
        ]),
      ),
    [permissions],
  );

  function isViewLocked(area: string) {
    return permissions.some(
      (permission) =>
        permission.area === area &&
        permission.action !== "view" &&
        selectedKeys.includes(permission.key),
    );
  }

  function togglePermission(
    permission: PermissionItem,
    checked: boolean,
  ) {
    setSelectedKeys((current) => {
      const next = new Set(current);

      if (checked) {
        next.add(permission.key);

        if (permission.action !== "view") {
          const viewPermission = permissions.find(
            (candidate) =>
              candidate.area === permission.area &&
              candidate.action === "view",
          );

          if (viewPermission) {
            next.add(viewPermission.key);
          }
        }
      } else {
        if (
          permission.action === "view" &&
          isViewLocked(permission.area)
        ) {
          return current;
        }

        next.delete(permission.key);
      }

      return [...next];
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    startTransition(async () => {
      const result = role
        ? await updateRoleAction({
            roleId: role.id,
            name,
            description,
            permissionKeys: selectedKeys,
          })
        : await createRoleAction({
            key,
            name,
            description,
            permissionKeys: selectedKeys,
          });

      if (!result.success) {
        setError(
          result.error ??
            `Die Rolle konnte nicht ${isEditing ? "gespeichert" : "erstellt"} werden.`,
        );
        return;
      }

      onCancel();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 rounded-2xl border border-border bg-surface p-6"
    >
      <div>
        <h2 className="text-xl font-bold">
          {isEditing ? "Rolle bearbeiten" : "Neue Rolle erstellen"}
        </h2>

        <p className="mt-1 text-sm text-muted">
          {isEditing
            ? "Ändere die Stammdaten und Berechtigungen dieser Rolle."
            : "Lege eine Rolle an und bestimme direkt ihre Berechtigungen."}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-sm font-medium">
            Rollenname
          </span>

          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={100}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-primary"
            placeholder="Zum Beispiel Moderator"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium">
            Rollenschlüssel
          </span>

          <input
            type="text"
            value={key}
            onChange={(event) =>
              setKey(
                event.target.value
                  .toUpperCase()
                  .replace(/[^A-Z0-9_]/g, ""),
              )
            }
            required
            maxLength={50}
            disabled={isEditing}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 font-mono outline-none focus:border-primary disabled:opacity-60"
            placeholder="MODERATOR"
          />

          <span className="mt-1 block text-xs text-muted">
            {isEditing
              ? "Der Rollenschlüssel kann nachträglich nicht geändert werden."
              : "Nur Großbuchstaben, Zahlen und Unterstriche."}
          </span>
        </label>

        <label className="block md:col-span-2">
          <span className="mb-2 block text-sm font-medium">
            Beschreibung
          </span>

          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={1000}
            rows={3}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-primary"
            placeholder="Optionale Beschreibung der Rolle"
          />
        </label>
      </div>

      <div>
        <h3 className="mb-2 text-lg font-semibold">
          Berechtigungen
        </h3>

        <p className="mb-4 text-sm text-muted">
          Sobald ein anderes Recht eines Bereichs ausgewählt wird,
          wird das zugehörige View-Recht automatisch aktiviert.
        </p>

        {permissions.length === 0 ? (
          <p className="rounded-xl border border-border p-4 text-sm text-muted">
            Es sind noch keine Berechtigungen vorhanden.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="bg-background">
                  <th className="border-b border-border p-3 text-left">
                    Recht
                  </th>

                  {areas.map((area) => (
                    <th
                      key={area}
                      className="border-b border-border p-3 text-center font-semibold"
                    >
                      {area}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {actions.map((action) => (
                  <tr key={action}>
                    <th className="border-b border-border p-3 text-left font-medium">
                      {ACTION_LABELS[action] ?? action}
                    </th>

                    {areas.map((area) => {
                      const permission = permissionMap.get(
                        `${area}.${action}`,
                      );

                      if (!permission) {
                        return (
                          <td
                            key={area}
                            className="border-b border-border p-3"
                          />
                        );
                      }

                      const checked = selectedKeys.includes(
                        permission.key,
                      );

                      const disabled =
                        action === "view" &&
                        isViewLocked(area);

                      return (
                        <td
                          key={area}
                          className="border-b border-border p-3 text-center"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={(event) =>
                              togglePermission(
                                permission,
                                event.target.checked,
                              )
                            }
                            aria-label={`${ACTION_LABELS[action] ?? action} – ${area}`}
                            title={
                              disabled
                                ? "View ist erforderlich, solange andere Rechte dieses Bereichs ausgewählt sind."
                                : permission.description ?? permission.name
                            }
                            className="h-4 w-4 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-60"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-xl border border-border px-6 py-3 font-semibold transition hover:bg-background disabled:opacity-50"
        >
          Abbrechen
        </button>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-primary px-6 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending
            ? "Wird gespeichert..."
            : isEditing
              ? "Änderungen speichern"
              : "Rolle erstellen"}
        </button>
      </div>
    </form>
  );
}
