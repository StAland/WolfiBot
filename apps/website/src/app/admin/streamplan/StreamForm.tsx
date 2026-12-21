
"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  createPlannedStream,
  updatePlannedStream,
  deletePlannedStream,
} from "./actions";

interface GameInput {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
}

interface EditableStream {
  id: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  games: GameInput[];
}

interface StreamFormProps {
  initialDate: Date;
  initialStream?: EditableStream;
  onCancel: () => void;
  onSuccess: () => void;
}

function toLocalDateTime(date: Date) {
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function addHours(value: string, hours: number) {
  const date = new Date(value);
  date.setHours(date.getHours() + hours);

  return toLocalDateTime(date);
}

export default function StreamForm({
  initialDate,
  initialStream,
  onCancel,
  onSuccess,
}: StreamFormProps) {
  const initialStart = toLocalDateTime(
    initialStream
      ? new Date(initialStream.scheduledAt)
      : initialDate,
  );

  const [scheduledAt, setScheduledAt] = useState(initialStart);

  const [title, setTitle] = useState(
    initialStream?.title ?? "",
  );

  const [description, setDescription] = useState(
    initialStream?.description ?? "",
  );

  const [games, setGames] = useState<GameInput[]>(
    initialStream
      ? initialStream.games.map((game) => ({
          ...game,
          startsAt: toLocalDateTime(new Date(game.startsAt)),
          endsAt: toLocalDateTime(new Date(game.endsAt)),
        }))
      : [
          {
            id: "initial-game",
            name: "",
            startsAt: initialStart,
            endsAt: addHours(initialStart, 2),
          },
        ],
  );

  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  function updateGame(
    id: string,
    field: keyof Omit<GameInput, "id">,
    value: string,
  ) {
    setGames((current) =>
      current.map((game) =>
        game.id === id
          ? { ...game, [field]: value }
          : game,
      ),
    );
  }

  function addGame() {
    const lastGame = games[games.length - 1];
    const start = lastGame?.endsAt ?? scheduledAt;

    setGames((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        name: "",
        startsAt: start,
        endsAt: addHours(start, 2),
      },
    ]);
  }

  function removeGame(id: string) {
    if (games.length <= 1) return;

    setGames((current) =>
      current.filter((game) => game.id !== id),
    );
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError("");

    if (!title.trim() || !scheduledAt) {
      setError("Bitte gib einen Streamtitel und einen Termin an.");
      return;
    }

    if (games.length === 0) {
      setError("Ein Stream muss mindestens ein Spiel enthalten.");
      return;
    }

    setIsSaving(true);

    try {
      const input = {
        scheduledAt: new Date(scheduledAt).toISOString(),
        title,
        description,
        games: games.map((game) => ({
          name: game.name,
          startsAt: new Date(game.startsAt).toISOString(),
          endsAt: new Date(game.endsAt).toISOString(),
        })),
      };

      const result = initialStream
        ? await updatePlannedStream({
            plannedStreamId: initialStream.id,
            ...input,
          })
        : await createPlannedStream(input);

      if (!result.success) {
        setError(
          result.error ?? "Der Stream konnte nicht gespeichert werden.",
        );
        return;
      }

      onSuccess();
    } catch {
      setError("Beim Speichern ist ein Fehler aufgetreten.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialStream) return;

    const confirmed = window.confirm(
      "Möchtest du diesen Stream wirklich unwiderruflich löschen?",
    );

    if (!confirmed) return;

    setError("");
    setIsDeleting(true);

    try {
      const result = await deletePlannedStream(initialStream.id);

      if (!result.success) {
        setError(
          result.error ?? "Der Stream konnte nicht gelöscht werden.",
        );
        return;
      }

      onSuccess();
    } catch {
      setError("Beim Löschen ist ein Fehler aufgetreten.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-background p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold">
            {initialStream ? "Stream bearbeiten" : "Neuen Stream planen"}
          </h2>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Schließen"
            className="rounded-lg p-2 transition hover:bg-surface"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Datum und Uhrzeit
            </label>

            <input
              type="datetime-local"
              required
              value={scheduledAt}
              onChange={(event) => setScheduledAt(event.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Streamtitel
            </label>

            <input
              type="text"
              required
              maxLength={150}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Titel des Streams"
              className="w-full rounded-lg border border-border bg-surface px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Beschreibung (optional)
            </label>

            <textarea
              maxLength={2000}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Weitere Informationen zum Stream ..."
              className="w-full rounded-lg border border-border bg-surface px-3 py-2"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                Spiele
              </h3>

              <button
                type="button"
                onClick={addGame}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition hover:bg-surface"
              >
                <Plus size={16} />
                Spiel hinzufügen
              </button>
            </div>

            {games.map((game, index) => (
              <div
                key={game.id}
                className="space-y-3 rounded-lg border border-border p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    Spiel {index + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeGame(game.id)}
                    disabled={games.length === 1}
                    aria-label={`Spiel ${index + 1} entfernen`}
                    className="rounded-lg p-2 text-red-500 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <input
                  type="text"
                  required
                  maxLength={100}
                  value={game.name}
                  onChange={(event) =>
                    updateGame(game.id, "name", event.target.value)
                  }
                  placeholder="Name des Spiels"
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2"
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-muted">
                      Startzeit
                    </label>

                    <input
                      type="datetime-local"
                      required
                      value={game.startsAt}
                      onChange={(event) =>
                        updateGame(game.id, "startsAt", event.target.value)
                      }
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs text-muted">
                      Endzeit
                    </label>

                    <input
                      type="datetime-local"
                      required
                      value={game.endsAt}
                      onChange={(event) =>
                        updateGame(game.id, "endsAt", event.target.value)
                      }
                      className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {error && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-500">
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-4">
            {initialStream ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSaving || isDeleting}
                className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-500 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                <Trash2 size={16} />
                {isDeleting ? "Wird gelöscht ..." : "Stream löschen"}
              </button>
            ) : (
              <div />
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={isSaving || isDeleting}
                className="rounded-lg border border-border px-4 py-2 text-sm transition hover:bg-surface"
              >
                Abbrechen
              </button>

              <button
                type="submit"
                disabled={isSaving || isDeleting}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {isSaving
                  ? "Wird gespeichert ..."
                  : initialStream
                    ? "Änderungen speichern"
                    : "Stream speichern"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
