
"use client";

import { useState } from "react";
import { Save, X } from "lucide-react";
import { createAchievement } from "./actions";

interface CreateAchievementFormProps {
  groupId: string;
}

export default function CreateAchievementForm({
  groupId,
}: CreateAchievementFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [target, setTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function cancel() {
    setName("");
    setDescription("");
    setTarget("");
    setError("");
  }

  async function handleCreate() {
    setSaving(true);
    setError("");

    try {
      const result = await createAchievement({
        groupId,
        name,
        description,
        target: Number(target),
      });

      if (!result.success) {
        setError(result.error ?? "Erstellen fehlgeschlagen.");
        return;
      }

      window.location.reload();
    } catch {
      setError("Beim Erstellen ist ein Fehler aufgetreten.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-primary/40 bg-background p-4">
      <h4 className="font-semibold">
        Neues Achievement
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

      <div>
        <label className="mb-2 block text-sm font-semibold">
          Zielwert
        </label>

        <input
          type="number"
          min="1"
          step="1"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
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
          onClick={handleCreate}
          disabled={
            saving ||
            !name.trim() ||
            !description.trim() ||
            !Number.isInteger(Number(target)) ||
            Number(target) < 1
          }
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={16} />
          {saving ? "Erstellt..." : "Erstellen"}
        </button>

        <button
          type="button"
          onClick={cancel}
          disabled={saving}
          className="flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-semibold text-muted transition hover:bg-surface-elevated disabled:opacity-50"
        >
          <X size={16} />
          Abbrechen
        </button>
      </div>
    </div>
  );
}
