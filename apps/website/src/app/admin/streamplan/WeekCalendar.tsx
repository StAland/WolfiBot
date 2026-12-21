
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  games: CalendarGame[];
}

interface WeekCalendarProps {
  streams: CalendarStream[];
}

interface DragState {
  pointerId: number;
  startY: number;
  stream: CalendarStream;
  deltaMinutes: number;
}

const START_HOUR = 0;
const END_HOUR = 24;
const HOUR_HEIGHT = 64;
const SNAP_MINUTES = 15;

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

  const [dragPreview, setDragPreview] = useState<{
    streamId: string;
    deltaMinutes: number;
  } | null>(null);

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
    window.location.reload();
  }

  function getDisplayStreams() {
    return calendarStreams.map((stream) => {
      if (dragPreview?.streamId !== stream.id) {
        return stream;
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

  function handlePointerDown(
    event: React.PointerEvent<HTMLDivElement>,
    stream: CalendarStream,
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
    };

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) return;

    const difference = event.clientY - drag.startY;

    if (Math.abs(difference) > 3) {
      lastDragRef.current = true;
    }

    const rawMinutes =
      (difference / HOUR_HEIGHT) * 60;

    const deltaMinutes =
      Math.round(rawMinutes / SNAP_MINUTES) * SNAP_MINUTES;

    drag.deltaMinutes = deltaMinutes;

    setDragPreview({
      streamId: drag.stream.id,
      deltaMinutes,
    });
  }

  async function handlePointerUp(
    event: React.PointerEvent<HTMLDivElement>,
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
      const movedStream = shiftStream(
        drag.stream,
        deltaMinutes,
      );

      const result = await updatePlannedStream({
        plannedStreamId: movedStream.id,
        scheduledAt: movedStream.scheduledAt,
        title: movedStream.title,
        description: movedStream.description ?? "",
        games: movedStream.games.map((game) => ({
          name: game.name,
          startsAt: game.startsAt,
          endsAt: game.endsAt,
        })),
      });

      if (!result.success) {
        setDragPreview(null);

        window.alert(
          result.error ?? "Der Stream konnte nicht verschoben werden.",
        );

        return;
      }

      setCalendarStreams((current) =>
        current.map((stream) =>
          stream.id === movedStream.id
            ? movedStream
            : stream,
        ),
      );

      setDragPreview(null);
    } catch {
      setDragPreview(null);

      window.alert(
        "Beim Verschieben des Streams ist ein Fehler aufgetreten.",
      );
    } finally {
      setIsSavingDrag(false);
    }
  }

  function handlePointerCancel(
    event: React.PointerEvent<HTMLDivElement>,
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

                          return (
                            <div
                              key={game.id}
                              style={{
                                flexGrow: getGameDurationForDay(game, day),
                                flexBasis: 0,
                              }}
                              className={`flex min-h-0 flex-col justify-center overflow-hidden px-2 py-1 ${backgroundColor} ${
                                index > 0
                                  ? "border-t-2 border-border"
                                  : ""
                              }`}
                            >
                              <span className="truncate font-semibold">
                                {game.name}
                              </span>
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

                    <div className="absolute right-1 top-1 opacity-40">
                      <GripVertical size={14} />
                    </div>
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
