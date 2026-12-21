
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from "lucide-react";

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

interface PublicWeekCalendarProps {
  streams: CalendarStream[];
}

const START_HOUR = 0;
const END_HOUR = 24;
const HOUR_HEIGHT = 64;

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

export default function PublicWeekCalendar({
  streams,
}: PublicWeekCalendarProps) {
  const [currentWeek, setCurrentWeek] = useState(() =>
    getMonday(new Date()),
  );

  const [selectedDay, setSelectedDay] = useState(() =>
    new Date(),
  );

  const [isMobile, setIsMobile] = useState(false);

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

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Kalender</h2>
          <p className="text-sm text-muted">{weekLabel}</p>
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

          {visibleDays.map((day) => {
            const { start: dayStart, end: dayEnd } =
              getDayBounds(day);

            const dayStreams = streams.filter((stream) => {
              const { start, end } = getStreamTimes(stream);

              return (
                start.getTime() < dayEnd.getTime() &&
                end.getTime() > dayStart.getTime()
              );
            });

            return (
              <div
                key={day.toISOString()}
                className="relative border-l border-border"
              >
                {Array.from(
                  { length: END_HOUR - START_HOUR },
                  (_, index) => {
                    const hour = START_HOUR + index;

                    return (
                      <div
                        key={hour}
                        className="border-b border-border/70"
                        style={{ height: HOUR_HEIGHT }}
                      />
                    );
                  },
                )}

                {dayStreams.map((stream) => {
                  const sortedGames = getDayGames(stream, day);

                  return (
                    <div
                      key={`${stream.id}-${day.toISOString()}`}
                      style={getStreamSegmentStyle(stream, day)}
                      className={`absolute left-1 right-1 z-10 flex flex-col overflow-hidden rounded-lg border text-xs ${
                        stream.isCancelled
                          ? "border-red-500/40 bg-red-500/10 text-red-500"
                          : "border-primary/40 bg-surface text-foreground"
                      }`}
                    >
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

                            const backgroundColor =
                              stream.isCancelled
                                ? "bg-red-500/20"
                                : normalColors[
                                    index % normalColors.length
                                  ];

                            return (
                              <div
                                key={game.id}
                                style={{
                                  flexGrow: getGameDurationForDay(
                                    game,
                                    day,
                                  ),
                                  flexBasis: 0,
                                }}
                                className={`relative flex min-h-0 flex-col justify-center overflow-hidden px-2 py-1 ${backgroundColor} ${
                                  index > 0
                                    ? "border-t-2 border-border"
                                    : ""
                                }`}
                                title={game.name}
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
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <p className="flex items-center gap-2 text-xs text-muted">
        <CalendarDays size={14} />
        Die Spiele werden entsprechend ihrer geplanten Dauer im Kalender angezeigt.
      </p>
    </section>
  );
}
