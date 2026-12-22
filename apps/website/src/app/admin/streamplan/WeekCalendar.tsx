
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  GripVertical,
} from "lucide-react";
import StreamForm from "./StreamForm";
import { updatePlannedStream } from "./actions";

interface CalendarGame {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
}

interface CalendarStream {
  id: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  isCancelled: boolean;
  canDisable: boolean;
  canEnable: boolean;
  games: CalendarGame[];
}

interface WeekCalendarProps {
  streams: CalendarStream[];
}

type DragMode = "move" | "resize-start" | "resize-end" | "resize-boundary";

interface DragState {
  pointerId: number;
  startY: number;
  stream: CalendarStream;
  deltaMinutes: number;
  mode: DragMode;
  boundary?: { previousGameId: string; nextGameId: string };
}

interface DragPreview {
  streamId: string;
  deltaMinutes: number;
  mode: DragMode;
}

const START_HOUR = 0;
const END_HOUR = 24;
const HOUR_HEIGHT = 64;
const SNAP_MINUTES = 15;
const MIN_GAME_DURATION = 15;

function getMonday(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);

  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));

  return result;
}

function addDays(date: Date, amount: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("de-DE", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function shiftDate(date: string, minutes: number) {
  return new Date(
    new Date(date).getTime() + minutes * 60 * 1000,
  ).toISOString();
}

function shiftStream(
  stream: CalendarStream,
  deltaMinutes: number,
): CalendarStream {
  return {
    ...stream,
    scheduledAt: shiftDate(stream.scheduledAt, deltaMinutes),
    games: stream.games.map((game) => ({
      ...game,
      startsAt: shiftDate(game.startsAt, deltaMinutes),
      endsAt: shiftDate(game.endsAt, deltaMinutes),
    })),
  };
}

function getFirstGame(stream: CalendarStream) {
  return [...stream.games].sort(
    (a, b) =>
      new Date(a.startsAt).getTime() -
      new Date(b.startsAt).getTime(),
  )[0];
}

function getLastGame(stream: CalendarStream) {
  return [...stream.games].sort(
    (a, b) =>
      new Date(b.endsAt).getTime() -
      new Date(a.endsAt).getTime(),
  )[0];
}

function resizeStreamStart(
  stream: CalendarStream,
  deltaMinutes: number,
): CalendarStream {
  const firstGame = getFirstGame(stream);

  if (!firstGame) return stream;

  const newStart = shiftDate(firstGame.startsAt, deltaMinutes);

  return {
    ...stream,
    scheduledAt: newStart,
    games: stream.games.map((game) =>
      game.id === firstGame.id
        ? {
            ...game,
            startsAt: newStart,
          }
        : game,
    ),
  };
}

function resizeStreamEnd(
  stream: CalendarStream,
  deltaMinutes: number,
): CalendarStream {
  const lastGame = getLastGame(stream);

  if (!lastGame) return stream;

  const newEnd = shiftDate(lastGame.endsAt, deltaMinutes);

  return {
    ...stream,
    games: stream.games.map((game) =>
      game.id === lastGame.id
        ? {
            ...game,
            endsAt: newEnd,
          }
        : game,
    ),
  };
}

function resizeGameBoundary(
  stream: CalendarStream,
  previousGameId: string,
  nextGameId: string,
  deltaMinutes: number,
): CalendarStream {
  const previousGame = stream.games.find(
    (game) => game.id === previousGameId,
  );

  const nextGame = stream.games.find(
    (game) => game.id === nextGameId,
  );

  if (!previousGame || !nextGame) return stream;

  const newBoundary = shiftDate(previousGame.endsAt, deltaMinutes);

  return {
    ...stream,
    games: stream.games.map((game) => {
      if (game.id === previousGameId) {
        return { ...game, endsAt: newBoundary };
      }

      if (game.id === nextGameId) {
        return { ...game, startsAt: newBoundary };
      }

      return game;
    }),
  };
}

function getStreamTimes(stream: CalendarStream) {
  if (stream.games.length === 0) {
    const start = new Date(stream.scheduledAt);

    return {
      start,
      end: new Date(start.getTime() + 2 * 60 * 60 * 1000),
    };
  }

  const starts = stream.games.map(
    (game) => new Date(game.startsAt).getTime(),
  );

  const ends = stream.games.map(
    (game) => new Date(game.endsAt).getTime(),
  );

  return {
    start: new Date(Math.min(...starts)),
    end: new Date(Math.max(...ends)),
  };
}

function getDayBounds(day: Date) {
  const start = new Date(day);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start, end };
}

function getStreamSegmentStyle(
  stream: CalendarStream,
  day: Date,
) {
  const { start, end } = getStreamTimes(stream);
  const { start: dayStart, end: dayEnd } = getDayBounds(day);

  const segmentStart = new Date(
    Math.max(start.getTime(), dayStart.getTime()),
  );

  const segmentEnd = new Date(
    Math.min(end.getTime(), dayEnd.getTime()),
  );

  const startMinutes =
    segmentStart.getHours() * 60 + segmentStart.getMinutes();

  const durationMinutes =
    (segmentEnd.getTime() - segmentStart.getTime()) / 60000;

  const top = (startMinutes / 60) * HOUR_HEIGHT;
  const height = Math.max(
    (durationMinutes / 60) * HOUR_HEIGHT,
    2,
  );

  return {
    top: `${top}px`,
    height: `${height}px`,
  };
}

export default function WeekCalendar({
  streams,
}: WeekCalendarProps) {
  const router = useRouter();

  const [calendarStreams, setCalendarStreams] = useState(streams);

  const [currentWeek, setCurrentWeek] = useState(() =>
    getMonday(new Date()),
  );

  const [selectedDay, setSelectedDay] = useState(() =>
    new Date(),
  );

  const [isMobile, setIsMobile] = useState(false);
  const [createDate, setCreateDate] = useState<Date | null>(null);
  const [editStream, setEditStream] = useState<CalendarStream | null>(null);

  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [isSavingDrag, setIsSavingDrag] = useState(false);

  const dragRef = useRef<DragState | null>(null);
  const lastDragRef = useRef(false);

  useEffect(() => {
    setCalendarStreams(streams);
  }, [streams]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");

    const updateView = () => {
      setIsMobile(mediaQuery.matches);
    };

    updateView();
    mediaQuery.addEventListener("change", updateView);

    return () => {
      mediaQuery.removeEventListener("change", updateView);
    };
  }, []);

  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) =>
        addDays(currentWeek, index),
      ),
    [currentWeek],
  );

  const visibleDays = isMobile ? [selectedDay] : weekDays;

  const weekLabel = `${new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "long",
  }).format(weekDays[0])} – ${new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(weekDays[6])}`;

  function navigateWeek(direction: number) {
    const nextWeek = addDays(currentWeek, direction * 7);
    setCurrentWeek(nextWeek);

    if (isMobile) {
      setSelectedDay(nextWeek);
    }
  }

  function goToToday() {
    const today = new Date();
    setCurrentWeek(getMonday(today));
    setSelectedDay(today);
  }

  function handleCreate(date: Date) {
    setEditStream(null);
    setCreateDate(date);
  }

  function handleEdit(stream: CalendarStream) {
    setCreateDate(null);
    setEditStream(stream);
  }

  function handleCancel() {
    setCreateDate(null);
    setEditStream(null);
  }

  function handleSuccess() {
    setCreateDate(null);
    setEditStream(null);
    router.refresh();
  }

  function getDisplayStreams() {
    return calendarStreams.map((stream) => {
      if (dragPreview?.streamId !== stream.id) {
        return stream;
      }

      if (dragPreview.mode === "resize-start") {
        return resizeStreamStart(
          stream,
          dragPreview.deltaMinutes,
        );
      }

      if (dragPreview.mode === "resize-end") {
        return resizeStreamEnd(
          stream,
          dragPreview.deltaMinutes,
        );
      }

      if (dragPreview.mode === "resize-boundary") {
        const drag = dragRef.current;

        if (!drag?.boundary) return stream;

        return resizeGameBoundary(
          stream,
          drag.boundary.previousGameId,
          drag.boundary.nextGameId,
          dragPreview.deltaMinutes,
        );
      }

      return shiftStream(stream, dragPreview.deltaMinutes);
    });
  }

  function getDayStreams(day: Date) {
    const { start: dayStart, end: dayEnd } = getDayBounds(day);

    return getDisplayStreams().filter((stream) => {
      const { start, end } = getStreamTimes(stream);

      return (
        start.getTime() < dayEnd.getTime() &&
        end.getTime() > dayStart.getTime()
      );
    });
  }

  function getDayGames(stream: CalendarStream, day: Date) {
    const { start: dayStart, end: dayEnd } = getDayBounds(day);

    return [...stream.games]
      .filter((game) => {
        const gameStart = new Date(game.startsAt);
        const gameEnd = new Date(game.endsAt);

        return (
          gameStart.getTime() < dayEnd.getTime() &&
          gameEnd.getTime() > dayStart.getTime()
        );
      })
      .sort(
        (a, b) =>
          new Date(a.startsAt).getTime() -
          new Date(b.startsAt).getTime(),
      );
  }

  function getGameDurationForDay(
    game: CalendarGame,
    day: Date,
  ) {
    const { start: dayStart, end: dayEnd } = getDayBounds(day);

    const gameStart = new Date(game.startsAt);
    const gameEnd = new Date(game.endsAt);

    const visibleStart = Math.max(
      gameStart.getTime(),
      dayStart.getTime(),
    );

    const visibleEnd = Math.min(
      gameEnd.getTime(),
      dayEnd.getTime(),
    );

    return Math.max(visibleEnd - visibleStart, 1);
  }

  function beginDrag(
    event: React.PointerEvent<HTMLElement>,
    stream: CalendarStream,
    mode: DragMode,
  ) {
    if (event.button !== 0 || isSavingDrag) return;

    event.preventDefault();
    event.stopPropagation();

    lastDragRef.current = false;

    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      stream,
      deltaMinutes: 0,
      mode,
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
    stream: CalendarStream,
  ) {
    beginDrag(event, stream, "move");
  }

  function beginBoundaryDrag(
    event: React.PointerEvent<HTMLElement>,
    stream: CalendarStream,
    previousGame: CalendarGame,
    nextGame: CalendarGame,
  ) {
    if (event.button !== 0 || isSavingDrag) return;

    event.preventDefault();
    event.stopPropagation();

    lastDragRef.current = false;

    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      stream,
      deltaMinutes: 0,
      mode: "resize-boundary",
      boundary: {
        previousGameId: previousGame.id,
        nextGameId: nextGame.id,
      },
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(
    event: React.PointerEvent<HTMLElement>,
  ) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const difference = event.clientY - drag.startY;

    if (Math.abs(difference) > 3) {
      lastDragRef.current = true;
    }

    const rawMinutes =
      (difference / HOUR_HEIGHT) * 60;

    let deltaMinutes =
      Math.round(rawMinutes / SNAP_MINUTES) * SNAP_MINUTES;

    if (drag.mode === "resize-start") {
      const firstGame = getFirstGame(drag.stream);

      if (!firstGame) return;

      const firstStart = new Date(firstGame.startsAt).getTime();
      const firstEnd = new Date(firstGame.endsAt).getTime();

      const maxDelta =
        Math.floor(
          (firstEnd -
            firstStart -
            MIN_GAME_DURATION * 60 * 1000) /
            (SNAP_MINUTES * 60 * 1000),
        ) * SNAP_MINUTES;

      deltaMinutes = Math.min(deltaMinutes, maxDelta);
    }

    if (drag.mode === "resize-end") {
      const lastGame = getLastGame(drag.stream);

      if (!lastGame) return;

      const lastStart = new Date(lastGame.startsAt).getTime();
      const lastEnd = new Date(lastGame.endsAt).getTime();

      const minDelta =
        Math.ceil(
          (MIN_GAME_DURATION * 60 * 1000 -
            (lastEnd - lastStart)) /
            (SNAP_MINUTES * 60 * 1000),
        ) * SNAP_MINUTES;

      deltaMinutes = Math.max(deltaMinutes, minDelta);
    }

    if (drag.mode === "resize-boundary") {
      if (!drag.boundary) return;

      const previousGame = drag.stream.games.find(
        (game) => game.id === drag.boundary?.previousGameId,
      );

      const nextGame = drag.stream.games.find(
        (game) => game.id === drag.boundary?.nextGameId,
      );

      if (!previousGame || !nextGame) return;

      const previousDuration =
        (new Date(previousGame.endsAt).getTime() -
          new Date(previousGame.startsAt).getTime()) /
        60000;

      const nextDuration =
        (new Date(nextGame.endsAt).getTime() -
          new Date(nextGame.startsAt).getTime()) /
        60000;

      const minimumDelta = -(
        previousDuration - MIN_GAME_DURATION
      );

      const maximumDelta =
        nextDuration - MIN_GAME_DURATION;

      deltaMinutes = Math.max(
        minimumDelta,
        Math.min(deltaMinutes, maximumDelta),
      );
    }

    drag.deltaMinutes = deltaMinutes;

    setDragPreview({
      streamId: drag.stream.id,
      deltaMinutes,
      mode: drag.mode,
    });
  }

  async function handlePointerUp(
    event: React.PointerEvent<HTMLElement>,
  ) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;

    const deltaMinutes = drag.deltaMinutes;

    if (deltaMinutes === 0) {
      setDragPreview(null);
      return;
    }

    setIsSavingDrag(true);

    try {
      let updatedStream: CalendarStream;

      if (drag.mode === "resize-start") {
        updatedStream = resizeStreamStart(
          drag.stream,
          deltaMinutes,
        );
      } else if (drag.mode === "resize-end") {
        updatedStream = resizeStreamEnd(
          drag.stream,
          deltaMinutes,
        );
      } else if (drag.mode === "resize-boundary" && drag.boundary) {
        updatedStream = resizeGameBoundary(
          drag.stream,
          drag.boundary.previousGameId,
          drag.boundary.nextGameId,
          deltaMinutes,
        );
      } else {
        updatedStream = shiftStream(
          drag.stream,
          deltaMinutes,
        );
      }

      const result = await updatePlannedStream({
        plannedStreamId: updatedStream.id,
        scheduledAt: updatedStream.scheduledAt,
        title: updatedStream.title,
        description: updatedStream.description ?? "",
        games: updatedStream.games.map((game) => ({
          name: game.name,
          startsAt: game.startsAt,
          endsAt: game.endsAt,
        })),
      });

      if (!result.success) {
        setDragPreview(null);

        window.alert(
          result.error ?? "Der Stream konnte nicht geändert werden.",
        );

        return;
      }

      setCalendarStreams((current) =>
        current.map((stream) =>
          stream.id === updatedStream.id
            ? updatedStream
            : stream,
        ),
      );

      setDragPreview(null);
    } catch {
      setDragPreview(null);

      window.alert(
        "Beim Ändern des Streams ist ein Fehler aufgetreten.",
      );
    } finally {
      setIsSavingDrag(false);
    }
  }

  function handlePointerCancel(
    event: React.PointerEvent<HTMLElement>,
  ) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;
    setDragPreview(null);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">
            Kalender
          </h2>
          <p className="text-sm text-muted">
            {weekLabel}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goToToday}
            className="rounded-lg border border-border px-3 py-2 text-sm transition hover:bg-surface"
          >
            Heute
          </button>

          <button
            type="button"
            onClick={() => navigateWeek(-1)}
            aria-label="Vorherige Woche"
            className="rounded-lg border border-border p-2 transition hover:bg-surface"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            onClick={() => navigateWeek(1)}
            aria-label="Nächste Woche"
            className="rounded-lg border border-border p-2 transition hover:bg-surface"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {isMobile && (
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((day) => (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`rounded-lg py-2 text-center text-xs transition ${
                sameDay(day, selectedDay)
                  ? "bg-primary text-white"
                  : "bg-surface text-muted hover:bg-surface-elevated"
              }`}
            >
              <span className="block">
                {new Intl.DateTimeFormat("de-DE", {
                  weekday: "short",
                }).format(day)}
              </span>
              <span className="mt-1 block font-semibold">
                {day.getDate()}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <div
          className="min-w-[700px]"
          style={{
            display: "grid",
            gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(0, 1fr))`,
          }}
        >
          <div className="border-b border-border p-3" />

          {visibleDays.map((day) => (
            <div
              key={day.toISOString()}
              className="border-b border-l border-border p-3 text-center"
            >
              <div className="text-sm font-semibold">
                {formatDate(day)}
              </div>

              {sameDay(day, new Date()) && (
                <span className="text-xs text-primary">
                  Heute
                </span>
              )}
            </div>
          ))}

          <div className="relative">
            {Array.from(
              { length: END_HOUR - START_HOUR },
              (_, index) => {
                const hour = START_HOUR + index;

                return (
                  <div
                    key={hour}
                    className="relative border-b border-border pr-2 text-right text-xs text-muted"
                    style={{ height: HOUR_HEIGHT }}
                  >
                    <span className="-top-2 relative">
                      {String(hour).padStart(2, "0")}:00
                    </span>
                  </div>
                );
              },
            )}
          </div>

          {visibleDays.map((day) => (
            <div
              key={day.toISOString()}
              className="relative border-l border-border"
            >
              {Array.from(
                { length: END_HOUR - START_HOUR },
                (_, index) => {
                  const hour = START_HOUR + index;
                  const slotDate = new Date(day);
                  slotDate.setHours(hour, 0, 0, 0);

                  return (
                    <button
                      key={hour}
                      type="button"
                      onClick={() => handleCreate(slotDate)}
                      aria-label={`Stream am ${formatDate(day)} um ${hour}:00 erstellen`}
                      className="block w-full border-b border-border/70 transition hover:bg-primary/5"
                      style={{ height: HOUR_HEIGHT }}
                    />
                  );
                },
              )}

              {getDayStreams(day).map((stream) => {
                const sortedGames = getDayGames(stream, day);
                const firstGame = getFirstGame(stream);
                const lastGame = getLastGame(stream);
                const { start: streamStart, end: streamEnd } =
                  getStreamTimes(stream);

                const isActualStartDay = sameDay(streamStart, day);
                const isActualEndDay = sameDay(
                  new Date(streamEnd.getTime() - 1),
                  day,
                );

                const isDragging =
                  dragPreview?.streamId === stream.id;

                return (
                  <div
                    key={`${stream.id}-${day.toISOString()}`}
                    style={getStreamSegmentStyle(stream, day)}
                    onPointerDown={(event) =>
                      handlePointerDown(event, stream)
                    }
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerCancel}
                    onDoubleClick={() => {
                      if (lastDragRef.current) {
                        lastDragRef.current = false;
                        return;
                      }

                      handleEdit(stream);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleEdit(stream);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label={`Stream ${stream.title} verschieben oder bearbeiten`}
                    title="Ziehen zum Verschieben · Doppelklicken zum Bearbeiten"
                    className={`absolute left-1 right-1 z-10 flex touch-none cursor-grab flex-col overflow-hidden rounded-lg border text-xs transition hover:ring-2 hover:ring-primary/50 active:cursor-grabbing ${
                      isDragging
                        ? "z-20 opacity-80 shadow-xl ring-2 ring-primary"
                        : ""
                    } ${
                      stream.isCancelled
                        ? "border-red-500/40 bg-red-500/10 text-red-500"
                        : "border-primary/40 bg-surface text-foreground"
                    }`}
                  >
                    {firstGame && isActualStartDay && (
                      <div
                        onPointerDown={(event) =>
                          beginDrag(event, stream, "resize-start")
                        }
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerCancel}
                        title="Ziehen, um die Startzeit zu ändern"
                        aria-label="Startzeit ändern"
                        className="absolute left-0 right-0 top-0 z-30 h-2 cursor-ns-resize border-t-2 border-primary bg-primary/20 hover:bg-primary/50"
                      />
                    )}

                    <div className="shrink-0 border-b border-border/70 bg-surface/90 px-2 py-1 text-center text-xs font-bold">
                      <span className="block truncate">
                        {stream.title}
                      </span>
                    </div>

                    {sortedGames.length > 0 ? (
                      <div className="flex min-h-0 flex-1 flex-col">
                        {sortedGames.map((game, index) => {
                          const normalColors = [
                            "bg-blue-500/40",
                            "bg-indigo-500/40",
                          ];

                          const backgroundColor = stream.isCancelled
                            ? "bg-red-500/20"
                            : normalColors[index % normalColors.length];

                          const nextGame = sortedGames[index + 1];

                          return (
                            <div
                              key={game.id}
                              style={{
                                flexGrow: getGameDurationForDay(game, day),
                                flexBasis: 0,
                              }}
                              className={`relative flex min-h-0 flex-col justify-center overflow-hidden px-2 py-1 ${backgroundColor} ${
                                index > 0
                                  ? "border-t-2 border-border"
                                  : ""
                              }`}
                            >
                              <span className="truncate font-semibold">
                                {game.name}
                              </span>

                              {nextGame && (
                                <div
                                  onPointerDown={(event) =>
                                    beginBoundaryDrag(
                                      event,
                                      stream,
                                      game,
                                      nextGame,
                                    )
                                  }
                                  onPointerMove={handlePointerMove}
                                  onPointerUp={handlePointerUp}
                                  onPointerCancel={handlePointerCancel}
                                  title={`Zeitgrenze zwischen ${game.name} und ${nextGame.name} verschieben`}
                                  aria-label={`Zeitgrenze zwischen ${game.name} und ${nextGame.name} verschieben`}
                                  className="absolute bottom-0 left-0 right-0 z-30 h-2 cursor-ns-resize border-b-2 border-primary bg-primary/20 hover:bg-primary/60"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-1 items-center justify-center p-2 text-center opacity-75">
                        Keine Spiele eingetragen
                      </div>
                    )}

                    {stream.isCancelled && (
                      <div className="shrink-0 border-t border-red-500/30 bg-red-500/10 px-2 py-1 text-center font-semibold">
                        Abgesagt
                      </div>
                    )}

                    <div className="absolute right-1 top-2 opacity-40">
                      <GripVertical size={14} />
                    </div>

                    {lastGame && isActualEndDay && (
                      <div
                        onPointerDown={(event) =>
                          beginDrag(event, stream, "resize-end")
                        }
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerCancel}
                        title="Ziehen, um die Endzeit zu ändern"
                        aria-label="Endzeit ändern"
                        className="absolute bottom-0 left-0 right-0 z-30 h-2 cursor-ns-resize border-b-2 border-primary bg-primary/20 hover:bg-primary/50"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="flex items-center gap-2 text-xs text-muted">
        <CalendarDays size={14} />
        Ziehe einen Stream zum Verschieben in 15-Minuten-Schritten.
        Ziehe den oberen Rand, um die Startzeit zu ändern.
        Ziehe den unteren Rand, um die Endzeit zu ändern.
        Ziehe die Trennlinie zwischen zwei Spielen, um deren gemeinsame Zeitgrenze zu verschieben.
        Doppelklicke auf einen Stream, um ihn zu bearbeiten.
        {isSavingDrag && " Änderungen werden gespeichert ..."}
      </p>

      {createDate && (
        <StreamForm
          initialDate={createDate}
          onCancel={handleCancel}
          onSuccess={handleSuccess}
        />
      )}

      {editStream && (
        <StreamForm
          initialDate={new Date(editStream.scheduledAt)}
          initialStream={editStream}
          onCancel={handleCancel}
          onSuccess={handleSuccess}
        />
      )}
    </section>
  );
}
