
"use client";

import { useState } from "react";
import { Pencil, Save, X } from "lucide-react";
import { updateAchievement } from "./actions";

interface AchievementEditorProps {
  achievement: {
    id: string;
    name: string;
    description: string;
    target: number;
    isActive: boolean;
    showOnProfile: boolean;
    announceInTwitch: boolean;
    announceInDiscord: boolean;
  };
}

export default function AchievementEditor({
  achievement,
}: AchievementEditorProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(achievement.name);
  const [description, setDescription] = useState(
    achievement.description,
  );
  const [target, setTarget] = useState(
    String(achievement.target),
  );
  const [isActive, setIsActive] = useState(
    achievement.isActive,
  );
  const [showOnProfile, setShowOnProfile] = useState(
    achievement.showOnProfile,
  );
  const [announceInTwitch, setAnnounceInTwitch] = useState(
    achievement.announceInTwitch,
  );
  const [announceInDiscord, setAnnounceInDiscord] = useState(
    achievement.announceInDiscord,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function cancelEditing() {
    setName(achievement.name);
    setDescription(achievement.description);
    setTarget(String(achievement.target));
    setIsActive(achievement.isActive);
    setShowOnProfile(achievement.showOnProfile);
    setAnnounceInTwitch(achievement.announceInTwitch);
    setAnnounceInDiscord(achievement.announceInDiscord);
    setError("");
    setEditing(false);
  }

  async function handleSave() {
    setSaving(true);
    setError("");

    try {
      const result = await updateAchievement({
        achievementId: achievement.id,
        name,
        description,
        target: Number(target),
        isActive,
        showOnProfile,
        announceInTwitch,
        announceInDiscord,
      });

      if (!result.success) {
        setError(result.error ?? "Speichern fehlgeschlagen.");
        return;
      }

      setEditing(false);
      window.location.reload();
    } catch {
      setError("Beim Speichern ist ein Fehler aufgetreten.");
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="rounded-xl border border-border bg-background p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="font-semibold">
            {achievement.name}
          </h4>

          <div className="flex items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                achievement.isActive
                  ? "bg-green-500/10 text-green-500"
                  : "bg-surface-elevated text-muted"
              }`}
            >
              {achievement.isActive ? "Aktiv" : "Inaktiv"}
            </span>

            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={`${achievement.name} bearbeiten`}
              title="Achievement bearbeiten"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted transition hover:bg-surface-elevated hover:text-primary"
            >
              <Pencil size={17} />
            </button>
          </div>
        </div>

        <p className="mt-2 text-sm text-muted">
          {achievement.description}
        </p>

        <div className="mt-3 text-xs text-muted">
          Ziel: {achievement.target}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-primary/40 bg-background p-4">
      <div>
        <label
          htmlFor={`name-${achievement.id}`}
          className="mb-2 block text-sm font-semibold"
        >
          Name
        </label>

        <input
          id={`name-${achievement.id}`}
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none transition focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor={`description-${achievement.id}`}
          className="mb-2 block text-sm font-semibold"
        >
          Beschreibung
        </label>

        <textarea
          id={`description-${achievement.id}`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          maxLength={1000}
          className="w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none transition focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor={`target-${achievement.id}`}
          className="mb-2 block text-sm font-semibold"
        >
          Zielwert
        </label>

        <input
          id={`target-${achievement.id}`}
          type="number"
          min="1"
          step="1"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm outline-none transition focus:border-primary"
        />
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <h5 className="text-sm font-semibold">
          Einstellungen
        </h5>

        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) => setIsActive(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Achievement ist aktiv
        </label>

        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={showOnProfile}
            onChange={(event) => setShowOnProfile(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Im Benutzerprofil anzeigen
        </label>

        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={announceInTwitch}
            onChange={(event) => setAnnounceInTwitch(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Freischaltung im Twitch-Chat ankündigen
        </label>

        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={announceInDiscord}
            onChange={(event) => setAnnounceInDiscord(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Freischaltung in Discord ankündigen
        </label>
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
          disabled={saving}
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
  );
}
