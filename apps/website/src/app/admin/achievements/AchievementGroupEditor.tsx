
"use client";

import { useState } from "react";
import {
  ChevronRight,
  Plus,
  Pencil,
  Save,
  X,
} from "lucide-react";
import AchievementEditor from "./AchievementEditor";
import CreateAchievementForm from "./CreateAchievementForm";
import { updateAchievementGroup } from "./actions";

interface AchievementGroupEditorProps {
  group: {
    id: string;
    name: string;
    description: string | null;
    achievements: {
      id: string;
      name: string;
      description: string;
      target: number;
      isActive: boolean;
      showOnProfile: boolean;
      announceInTwitch: boolean;
      announceInDiscord: boolean;
    }[];
  };
}

export default function AchievementGroupEditor({
  group,
}: AchievementGroupEditorProps) {
  const [expanded, setExpanded] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(
    group.description ?? "",
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function toggleCreateForm() {
    setExpanded(true);
    setShowCreateForm((current) => !current);
  }

  function cancelEditing() {
    setName(group.name);
    setDescription(group.description ?? "");
    setError("");
    setEditing(false);
  }

  async function handleSave() {
    setSaving(true);
    setError("");

    try {
      const result = await updateAchievementGroup({
        groupId: group.id,
        name,
        description,
      });

      if (!result.success) {
        setError(result.error ?? "Speichern fehlgeschlagen.");
        return;
      }

      window.location.reload();
    } catch {
      setError("Beim Speichern ist ein Fehler aufgetreten.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex items-center justify-between gap-4 p-5 transition hover:bg-surface-elevated">
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left"
        >
          <div className="min-w-0">
            <h3 className="font-semibold">
              {group.name}
            </h3>

            <p className="mt-1 text-sm text-muted">
              {group.achievements.length} Achievements
            </p>

            {group.description && (
              <p className="mt-2 text-sm text-muted">
                {group.description}
              </p>
            )}
          </div>

          <ChevronRight
            size={20}
            className={`shrink-0 text-muted transition-transform ${
              expanded ? "rotate-90" : ""
            }`}
          />
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setExpanded(true);
              setEditing((current) => !current);
              setName(group.name);
              setDescription(group.description ?? "");
              setError("");
            }}
            aria-label={`Kategorie ${group.name} bearbeiten`}
            title="Kategorie bearbeiten"
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
              editing
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted hover:border-primary hover:text-primary"
            }`}
          >
            <Pencil size={16} />
          </button>

          <button
            type="button"
            onClick={toggleCreateForm}
            aria-label={`Achievement zu ${group.name} hinzufügen`}
            title="Achievement hinzufügen"
            className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
              showCreateForm
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted hover:border-primary hover:text-primary"
            }`}
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3 border-t border-border p-5">
          {editing && (
            <div className="space-y-4 rounded-xl border border-primary/40 bg-background p-4">
              <h4 className="font-semibold">
                Kategorie bearbeiten
              </h4>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Name
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Beschreibung
                </label>

                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  maxLength={1000}
                  className="w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              {error && (
                <p className="text-sm text-red-400">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || !name.trim()}
                  className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? "Speichert..." : "Speichern"}
                </button>

                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-muted transition hover:bg-surface-elevated disabled:opacity-50"
                >
                  <X size={16} />
                  Abbrechen
                </button>
              </div>
            </div>
          )}

          {group.achievements.length === 0 && (
            <p className="text-sm text-muted">
              Diese Kategorie enthält noch keine Achievements.
            </p>
          )}

          {group.achievements.map((achievement) => (
            <AchievementEditor
              key={achievement.id}
              achievement={achievement}
            />
          ))}

          {showCreateForm && (
            <CreateAchievementForm groupId={group.id} />
          )}
        </div>
      )}
    </div>
  );
}
