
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

const MIN_GAME_DURATION = 15 * 60 * 1000;

function toLocalDateTime(date: Date) {
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function toLocalTime(value: string) {
  return value.slice(11, 16);
}

function addHours(value: string, hours: number) {
  const date = new Date(value);
  date.setHours(date.getHours() + hours);

  return toLocalDateTime(date);
}

function shiftDateTime(value: string, milliseconds: number) {
  return toLocalDateTime(
    new Date(new Date(value).getTime() + milliseconds),
  );
}

function setTimeOnDate(dateValue: string, time: string) {
  const date = new Date(dateValue);
  const [hours, minutes] = time.split(":").map(Number);

  date.setHours(hours, minutes, 0, 0);

  return date;
}

export default function StreamForm({
  initialDate,
  initialStream,
  onCancel,
  onSuccess,
}: StreamFormProps) {
  const initialGames = initialStream
    ? [...initialStream.games]
        .sort(
          (a, b) =>
            new Date(a.startsAt).getTime() -
            new Date(b.startsAt).getTime(),
        )
        .map((game) => ({
          ...game,
          startsAt: toLocalDateTime(new Date(game.startsAt)),
          endsAt: toLocalDateTime(new Date(game.endsAt)),
        }))
    : [];

  const initialStart =
    initialGames[0]?.startsAt ??
    toLocalDateTime(
      initialStream
        ? new Date(initialStream.scheduledAt)
        : initialDate,
    );

  const [title, setTitle] = useState(
    initialStream?.title ?? "",
  );

  const [description, setDescription] = useState(
    initialStream?.description ?? "",
  );

  const [games, setGames] = useState<GameInput[]>(
    initialGames.length > 0
      ? initialGames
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

  function updateGameName(id: string, name: string) {
    setGames((current) =>
      current.map((game) =>
        game.id === id ? { ...game, name } : game,
      ),
    );
  }

  // Verschiebt den gesamten Zeitplan, wenn sich der Streamstart ändert.
  function updateStartTime(time: string) {
    setGames((current) => {
      if (current.length === 0) return current;

      const newStart = setTimeOnDate(
        current[0].startsAt,
        time,
      );

      const delta =
        newStart.getTime() -
        new Date(current[0].startsAt).getTime();

      return current.map((game) => ({
        ...game,
        startsAt: shiftDateTime(game.startsAt, delta),
        endsAt: shiftDateTime(game.endsAt, delta),
      }));
    });
  }

  // Ändert eine gemeinsame Grenze zwischen zwei Spielen.
  function updateGameBoundary(index: number, time: string) {
    setGames((current) => {
      if (index < 0 || index >= current.length - 1) {
        return current;
      }

      const previousGame = current[index];
      const nextGame = current[index + 1];

      let newBoundary = setTimeOnDate(
        previousGame.startsAt,
        time,
      );

      // Wenn die Uhrzeit vor dem Start des vorherigen Spiels liegt,
      // gehört sie zum folgenden Kalendertag.
      if (
        newBoundary.getTime() <=
        new Date(previousGame.startsAt).getTime()
      ) {
        newBoundary.setDate(newBoundary.getDate() + 1);
      }

      const newBoundaryValue = toLocalDateTime(newBoundary);

      // Falls das nächste Spiel durch die Verschiebung sonst
      // vor seinem eigenen Ende liegen würde, verschieben wir
      // die nachfolgenden Spiele um einen Tag weiter.
      let dayShift = 0;

      while (
        new Date(
          shiftDateTime(nextGame.endsAt, dayShift),
        ).getTime() <= newBoundary.getTime()
      ) {
        dayShift += 24 * 60 * 60 * 1000;
      }

      return current.map((game, gameIndex) => {
        if (gameIndex === index) {
          return {
            ...game,
            endsAt: newBoundaryValue,
          };
        }

        if (gameIndex === index + 1) {
          return {
            ...game,
            startsAt: newBoundaryValue,
            endsAt: shiftDateTime(game.endsAt, dayShift),
          };
        }

        if (gameIndex > index + 1 && dayShift > 0) {
          return {
            ...game,
            startsAt: shiftDateTime(game.startsAt, dayShift),
            endsAt: shiftDateTime(game.endsAt, dayShift),
          };
        }

        return game;
      });
    });
  }

  function updateEndTime(time: string) {
    setGames((current) => {
      if (current.length === 0) return current;

      const lastIndex = current.length - 1;
      const lastGame = current[lastIndex];

      let newEnd = setTimeOnDate(lastGame.startsAt, time);

      if (
        newEnd.getTime() <=
        new Date(lastGame.startsAt).getTime()
      ) {
        newEnd.setDate(newEnd.getDate() + 1);
      }

      return current.map((game, index) =>
        index === lastIndex
          ? { ...game, endsAt: toLocalDateTime(newEnd) }
          : game,
      );
    });
  }

  function addGame() {
    const lastGame = games[games.length - 1];
    const start = lastGame.endsAt;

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

    setGames((current) => {
      const index = current.findIndex((game) => game.id === id);

      if (index === -1) return current;

      const updated = current.filter((game) => game.id !== id);

      if (index === 0) {
        // Beim Entfernen des ersten Spiels beginnt das neue
        // erste Spiel an der bisherigen Startzeit.
        updated[0] = {
          ...updated[0],
          startsAt: current[0].startsAt,
        };
      } else {
        // Beim Entfernen eines mittleren oder letzten Spiels
        // übernimmt das vorherige Spiel dessen Endzeit.
        updated[index - 1] = {
          ...updated[index - 1],
          endsAt: current[index].endsAt,
        };
      }

      return updated;
    });
  }

  function validateGames() {
    if (games.length === 0) {
      return "Ein Stream muss mindestens ein Spiel enthalten.";
    }

    for (let index = 0; index < games.length; index++) {
      const game = games[index];

      if (!game.name.trim()) {
        return `Bitte gib einen Namen für Spiel ${index + 1} ein.`;
      }

      const duration =
        new Date(game.endsAt).getTime() -
        new Date(game.startsAt).getTime();

      if (duration < MIN_GAME_DURATION) {
        return `Spiel ${index + 1} muss mindestens 15 Minuten dauern.`;
      }

      if (
        index > 0 &&
        new Date(games[index - 1].endsAt).getTime() !==
          new Date(game.startsAt).getTime()
      ) {
        return "Die Spiele müssen lückenlos aufeinanderfolgen.";
      }
    }

    return null;
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Bitte gib einen Streamtitel ein.");
      return;
    }

    const validationError = validateGames();

    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);

    try {
      const input = {
        scheduledAt: new Date(games[0].startsAt).toISOString(),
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
              <h3 className="font-semibold">Spiele und Zeiten</h3>

              <button
                type="button"
                onClick={addGame}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition hover:bg-surface"
              >
                <Plus size={16} />
                Spiel hinzufügen
              </button>
            </div>

            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <label className="mb-2 block text-sm font-semibold">
                Startzeit vor Spiel 1
              </label>

              <input
                type="time"
                required
                value={toLocalTime(games[0].startsAt)}
                onChange={(event) => updateStartTime(event.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2"
              />
            </div>

            {games.map((game, index) => (
              <div key={game.id} className="space-y-3">
                <div className="rounded-lg border border-border p-4">
                  <div className="mb-3 flex items-center justify-between">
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
                      updateGameName(game.id, event.target.value)
                    }
                    placeholder="Name des Spiels"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2"
                  />
                </div>

                {index < games.length - 1 && (
                  <div className="rounded-lg border border-border bg-surface/50 p-4">
                    <label className="mb-2 block text-sm font-semibold">
                      Spielwechsel: Spiel {index + 1} zu Spiel {index + 2}
                    </label>

                    <input
                      type="time"
                      required
                      value={toLocalTime(game.endsAt)}
                      onChange={(event) =>
                        updateGameBoundary(index, event.target.value)
                      }
                      className="w-full rounded-lg border border-border bg-background px-3 py-2"
                    />
                  </div>
                )}
              </div>
            ))}

            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <label className="mb-2 block text-sm font-semibold">
                Endzeit nach Spiel {games.length}
              </label>

              <input
                type="time"
                required
                value={toLocalTime(games[games.length - 1].endsAt)}
                onChange={(event) => updateEndTime(event.target.value)}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2"
              />
            </div>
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
