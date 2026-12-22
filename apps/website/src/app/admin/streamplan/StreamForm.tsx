
"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  createPlannedStream,
  createPlannedStreamSeries,
  updatePlannedStream,
  deletePlannedStream,
  cancelPlannedStream,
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
  isCancelled: boolean;
  canDisable: boolean;
  canEnable: boolean;
  games: GameInput[];
}

interface StreamFormProps {
  initialDate: Date;
  initialStream?: EditableStream;
  onCancel: () => void;
  onSuccess: () => void;
}

const MIN_GAME_DURATION = 15 * 60 * 1000;
const MAX_SERIES_STREAMS = 53;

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

function shiftDateTime(value: string, milliseconds: number) {
  return toLocalDateTime(
    new Date(new Date(value).getTime() + milliseconds),
  );
}

function addWeeks(value: string, weeks: number) {
  const date = new Date(value);
  date.setDate(date.getDate() + weeks * 7);

  return toLocalDateTime(date);
}

function getDatePart(value: string) {
  return value.slice(0, 10);
}

function addDaysToDate(value: string, days: number) {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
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

  const [repeatWeekly, setRepeatWeekly] = useState(false);
  const [repeatUntil, setRepeatUntil] = useState(
    addDaysToDate(getDatePart(initialStart), 28),
  );

  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);

  function updateGameName(id: string, name: string) {
    setGames((current) =>
      current.map((game) =>
        game.id === id ? { ...game, name } : game,
      ),
    );
  }

  // Verschiebt den gesamten Stream inklusive aller Spiele.
  function updateStartDateTime(value: string) {
    setGames((current) => {
      if (current.length === 0) return current;

      const delta =
        new Date(value).getTime() -
        new Date(current[0].startsAt).getTime();

      return current.map((game) => ({
        ...game,
        startsAt: shiftDateTime(game.startsAt, delta),
        endsAt: shiftDateTime(game.endsAt, delta),
      }));
    });
  }

  // Ändert die gemeinsame Grenze zwischen zwei Spielen.
  function updateGameBoundary(index: number, value: string) {
    setGames((current) => {
      if (index < 0 || index >= current.length - 1) {
        return current;
      }

      return current.map((game, gameIndex) => {
        if (gameIndex === index) {
          return {
            ...game,
            endsAt: value,
          };
        }

        if (gameIndex === index + 1) {
          return {
            ...game,
            startsAt: value,
          };
        }

        return game;
      });
    });
  }

  // Ändert ausschließlich das Ende des letzten Spiels.
  function updateEndDateTime(value: string) {
    setGames((current) => {
      if (current.length === 0) return current;

      const lastIndex = current.length - 1;

      return current.map((game, index) =>
        index === lastIndex
          ? { ...game, endsAt: value }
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
        updated[0] = {
          ...updated[0],
          startsAt: current[0].startsAt,
        };
      } else {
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

      const start = new Date(game.startsAt).getTime();
      const end = new Date(game.endsAt).getTime();

      if (
        Number.isNaN(start) ||
        Number.isNaN(end) ||
        end - start < MIN_GAME_DURATION
      ) {
        return `Spiel ${index + 1} muss mindestens 15 Minuten dauern.`;
      }

      if (
        index > 0 &&
        new Date(games[index - 1].endsAt).getTime() !== start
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

    if (repeatWeekly && initialStream) {
      setError(
        "Eine bestehende Serie kann derzeit nicht nachträglich erweitert werden.",
      );
      return;
    }

    if (repeatWeekly) {
      const firstDate = getDatePart(games[0].startsAt);

      if (!repeatUntil || repeatUntil <= firstDate) {
        setError(
          "Das Enddatum muss mindestens eine Woche nach dem ersten Stream liegen.",
        );
        return;
      }

      const daysDifference =
        (new Date(`${repeatUntil}T12:00:00`).getTime() -
          new Date(`${firstDate}T12:00:00`).getTime()) /
        (24 * 60 * 60 * 1000);

      const additionalStreams = Math.floor(daysDifference / 7);

      if (additionalStreams < 1) {
        setError("Bitte wähle ein späteres Enddatum.");
        return;
      }

      if (additionalStreams + 1 > MAX_SERIES_STREAMS) {
        setError(
          "Eine Serie darf höchstens 53 Termine enthalten (52 Wiederholungen).",
        );
        return;
      }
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

      let result;

      if (initialStream) {
        result = await updatePlannedStream({
          plannedStreamId: initialStream.id,
          ...input,
        });
      } else if (repeatWeekly) {
        const occurrences = [];
        const firstDate = getDatePart(games[0].startsAt);

        for (
          let week = 0;
          ;
          week++
        ) {
          const occurrenceStart = addWeeks(
            games[0].startsAt,
            week,
          );

          if (getDatePart(occurrenceStart) > repeatUntil) {
            break;
          }

          occurrences.push({
            scheduledAt: new Date(
              occurrenceStart,
            ).toISOString(),
            title,
            description,
            games: games.map((game) => ({
              name: game.name,
              startsAt: new Date(
                addWeeks(game.startsAt, week),
              ).toISOString(),
              endsAt: new Date(
                addWeeks(game.endsAt, week),
              ).toISOString(),
            })),
          });

          if (occurrences.length > MAX_SERIES_STREAMS) {
            throw new Error(
              "Die Serie enthält zu viele Termine.",
            );
          }
        }

        if (occurrences.length < 2) {
          setError(
            "Das Enddatum muss mindestens eine Woche nach dem ersten Stream liegen.",
          );
          return;
        }

        result = await createPlannedStreamSeries(occurrences);
      } else {
        result = await createPlannedStream(input);
      }

      if (!result.success) {
        setError(
          result.error ?? "Der Stream konnte nicht gespeichert werden.",
        );
        return;
      }

      onSuccess();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Beim Speichern ist ein Fehler aufgetreten.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialStream || isDeleting) return;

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

  async function handleToggleCancellation() {
    if (!initialStream || isChangingStatus) return;

    const nextCancelledState = !initialStream.isCancelled;

    const confirmed = window.confirm(
      nextCancelledState
        ? "Möchtest du diesen Stream wirklich absagen?"
        : "Möchtest du die Absage dieses Streams wirklich zurücknehmen?",
    );

    if (!confirmed) return;

    setError("");
    setIsChangingStatus(true);

    try {
      const result = await cancelPlannedStream(
        initialStream.id,
        nextCancelledState,
      );

      if (!result.success) {
        setError(
          result.error ??
            "Der Status des Streams konnte nicht geändert werden.",
        );
        return;
      }

      onSuccess();
    } catch {
      setError(
        "Beim Ändern des Streamstatus ist ein Fehler aufgetreten.",
      );
    } finally {
      setIsChangingStatus(false);
    }
  }

  const isBusy =
    isSaving || isDeleting || isChangingStatus;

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
            disabled={isBusy}
            className="rounded-lg p-2 transition hover:bg-surface disabled:opacity-50"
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

          {!initialStream && (
            <div className="rounded-lg border border-border p-4">
              <label className="flex items-center gap-3 font-medium">
                <input
                  type="checkbox"
                  checked={repeatWeekly}
                  onChange={(event) =>
                    setRepeatWeekly(event.target.checked)
                  }
                  className="h-4 w-4 accent-primary"
                />
                Wöchentlich wiederholen
              </label>

              {repeatWeekly && (
                <div className="mt-4 space-y-2">
                  <label
                    htmlFor="repeat-until"
                    className="block text-sm font-medium"
                  >
                    Wiederholen bis einschließlich
                  </label>

                  <input
                    id="repeat-until"
                    type="date"
                    required
                    min={addDaysToDate(
                      getDatePart(games[0].startsAt),
                      7,
                    )}
                    value={repeatUntil}
                    onChange={(event) =>
                      setRepeatUntil(event.target.value)
                    }
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2"
                  />

                  <p className="text-xs text-muted">
                    Der erste Termin zählt mit. Es werden maximal
                    52 zusätzliche Termine angelegt.
                  </p>
                </div>
              )}
            </div>
          )}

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
                Streamstart
              </label>

              <input
                type="datetime-local"
                required
                value={games[0].startsAt}
                onChange={(event) =>
                  updateStartDateTime(event.target.value)
                }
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
                      Spielwechsel
                    </label>

                    <input
                      type="datetime-local"
                      required
                      value={game.endsAt}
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
                Streamende
              </label>

              <input
                type="datetime-local"
                required
                value={games[games.length - 1].endsAt}
                onChange={(event) =>
                  updateEndDateTime(event.target.value)
                }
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
            <div className="flex flex-wrap gap-2">
              {initialStream &&
                (initialStream.isCancelled
                  ? initialStream.canEnable
                  : initialStream.canDisable) && (
                  <button
                    type="button"
                    onClick={handleToggleCancellation}
                    disabled={isBusy}
                    className={`rounded-lg border px-4 py-2 text-sm transition disabled:opacity-50 ${
                      initialStream.isCancelled
                        ? "border-green-500/30 text-green-600 hover:bg-green-500/10"
                        : "border-orange-500/30 text-orange-500 hover:bg-orange-500/10"
                    }`}
                  >
                    {isChangingStatus
                      ? "Wird geändert ..."
                      : initialStream.isCancelled
                        ? "Absage zurücknehmen"
                        : "Stream absagen"}
                  </button>
                )}

              {initialStream && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isBusy}
                  className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-500 transition hover:bg-red-500/10 disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  {isDeleting ? "Wird gelöscht ..." : "Stream löschen"}
                </button>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={isBusy}
                className="rounded-lg border border-border px-4 py-2 text-sm transition hover:bg-surface disabled:opacity-50"
              >
                Abbrechen
              </button>

              <button
                type="submit"
                disabled={isBusy}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {isSaving
                  ? "Wird gespeichert ..."
                  : initialStream
                    ? "Änderungen speichern"
                    : repeatWeekly
                      ? "Serie erstellen"
                      : "Stream speichern"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
