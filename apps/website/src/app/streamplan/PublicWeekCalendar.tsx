"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type CalendarGame = {
  id: string;
  name: string;
  startsAt: string;
  endsAt: string;
};

type CalendarStream = {
  id: string;
  title: string;
  description: string | null;
  scheduledAt: string;
  isCancelled: boolean;
  games: CalendarGame[];
};

type Props = {
  streams: CalendarStream[];
};

const START_HOUR = 0;
const END_HOUR = 24;
const HOUR_HEIGHT = 64;

const WEEKDAYS = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag",
];

function startOfWeek(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDate(date: Date) {
  return date.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
  });
}

function formatWeekRange(date: Date) {
  const end = addDays(date, 6);

  return `${formatDate(date)} – ${formatDate(end)}`;
}

function getStreamTimes(stream: CalendarStream) {
  if (stream.games.length === 0) {
    const start = new Date(stream.scheduledAt);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

    return { start, end };
  }

  const starts = stream.games.map((game) =>
    new Date(game.startsAt).getTime(),
  );
  const ends = stream.games.map((game) =>
    new Date(game.endsAt).getTime(),
  );

  return {
    start: new Date(Math.min(...starts)),
    end: new Date(Math.max(...ends)),
  };
}

function getDayBounds(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);

  const end = addDays(start, 1);

  return { start, end };
}

function getSegmentStyle(
  start: Date,
  end: Date,
  day: Date,
): React.CSSProperties | null {
  const bounds = getDayBounds(day);

  const visibleStart = Math.max(start.getTime(), bounds.start.getTime());
  const visibleEnd = Math.min(end.getTime(), bounds.end.getTime());

  if (visibleEnd <= visibleStart) {
    return null;
  }

  const startMinutes = (visibleStart - bounds.start.getTime()) / 60000;
  const durationMinutes = (visibleEnd - visibleStart) / 60000;

  return {
    top: `${(startMinutes / 60) * HOUR_HEIGHT}px`,
    height: `${(durationMinutes / 60) * HOUR_HEIGHT}px`,
  };
}

function getTimeLabel(date: Date) {
  return date.toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PublicWeekCalendar({ streams }: Props) {
  const [currentWeek, setCurrentWeek] = useState(() =>
    startOfWeek(new Date()),
  );

  const [selectedDay, setSelectedDay] = useState(() => new Date().getDay());

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(currentWeek, index)),
    [currentWeek],
  );

  const hours = Array.from(
    { length: END_HOUR - START_HOUR },
    (_, index) => START_HOUR + index,
  );

  const visibleStreams = useMemo(
    () =>
      streams.map((stream) => ({
        stream,
        ...getStreamTimes(stream),
      })),
    [streams],
  );

  const today = new Date();

  function changeWeek(direction: number) {
    setCurrentWeek((week) => addDays(week, direction * 7));
  }

  function goToToday() {
    const now = new Date();
    setCurrentWeek(startOfWeek(now));
    setSelectedDay(now.getDay());
  }

  const mobileDayIndex = (selectedDay + 6) % 7;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => changeWeek(-1)}
            className="rounded-lg border border-border p-2 hover:bg-surface-hover"
            aria-label="Vorherige Woche"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            onClick={goToToday}
            className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-hover"
          >
            Heute
          </button>

          <button
            type="button"
            onClick={() => changeWeek(1)}
            className="rounded-lg border border-border p-2 hover:bg-surface-hover"
            aria-label="Nächste Woche"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="font-semibold">
          {formatWeekRange(currentWeek)}
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto md:hidden">
        {days.map((day, index) => {
          const dayIndex = (day.getDay() + 6) % 7;

          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => setSelectedDay(day.getDay())}
              className={`min-w-0 flex-1 rounded-lg px-2 py-2 text-center text-xs ${
                mobileDayIndex === index
                  ? "bg-primary text-white"
                  : "bg-surface hover:bg-surface-hover"
              }`}
            >
              <span className="block font-semibold">
                {WEEKDAYS[dayIndex].slice(0, 2)}
              </span>
              <span>{formatDate(day)}</span>
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <div className="min-w-[900px] md:min-w-0">
          <div
            className="grid border-b border-border"
            style={{ gridTemplateColumns: "56px repeat(7, minmax(0, 1fr))" }}
          >
            <div className="border-r border-border" />

            {days.map((day, index) => {
              const isToday =
                day.toDateString() === today.toDateString();

              return (
                <div
                  key={day.toISOString()}
                  className={`border-r border-border px-2 py-3 text-center text-sm last:border-r-0 ${
                    isToday ? "bg-primary/10" : ""
                  }`}
                >
                  <div className="font-semibold">
                    {WEEKDAYS[index]}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(day)}
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="grid"
            style={{ gridTemplateColumns: "56px repeat(7, minmax(0, 1fr))" }}
          >
            <div className="border-r border-border">
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="relative border-b border-border/70 pr-2 text-right text-xs text-muted-foreground"
                  style={{ height: `${HOUR_HEIGHT}px` }}
                >
                  <span className="relative -top-2">
                    {String(hour).padStart(2, "0")}:00
                  </span>
                </div>
              ))}
            </div>

            {days.map((day, dayIndex) => {
              const bounds = getDayBounds(day);

              const dayStreams = visibleStreams.filter(
                ({ start, end }) =>
                  start < bounds.end && end > bounds.start,
              );

              return (
                <div
                  key={day.toISOString()}
                  className={`relative border-r border-border last:border-r-0 ${
                    day.toDateString() === today.toDateString()
                      ? "bg-primary/[0.03]"
                      : ""
                  } md:block ${
                    mobileDayIndex !== dayIndex ? "hidden md:block" : ""
                  }`}
                  style={{ height: `${24 * HOUR_HEIGHT}px` }}
                >
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="absolute left-0 right-0 border-b border-border/70"
                      style={{
                        top: `${hour * HOUR_HEIGHT}px`,
                        height: `${HOUR_HEIGHT}px`,
                      }}
                    />
                  ))}

                  {dayStreams.map(({ stream, start, end }) => {
                    const streamStyle = getSegmentStyle(start, end, day);

                    if (!streamStyle) {
                      return null;
                    }

                    const sortedGames = [...stream.games].sort(
                      (a, b) =>
                        new Date(a.startsAt).getTime() -
                        new Date(b.startsAt).getTime(),
                    );

                    return (
                      <div
                        key={stream.id}
                        className={`absolute left-1 right-1 z-10 flex flex-col overflow-hidden rounded-md border shadow-sm ${
                          stream.isCancelled
                            ? "border-red-500 bg-red-500/10 opacity-70"
                            : "border-primary/40 bg-primary/10"
                        }`}
                        style={streamStyle}
                        title={stream.title}
                      >
                        <div className="shrink-0 border-b border-border/70 bg-surface/90 px-2 py-1 text-center text-xs font-bold">
                          <span className="block truncate">
                            {stream.title}
                          </span>
                          {stream.isCancelled && (
                            <span className="text-red-500">
                              Abgesagt
                            </span>
                          )}
                        </div>

                        <div className="min-h-0 flex-1 overflow-hidden">
                          {sortedGames.map((game, index) => {
                            const gameStart = new Date(game.startsAt);
                            const gameEnd = new Date(game.endsAt);
                            const gameStyle = getSegmentStyle(
                              gameStart,
                              gameEnd,
                              day,
                            );

                            if (!gameStyle) {
                              return null;
                            }

                            const top = Number(gameStyle.top ?? 0);
                            const height = Number(gameStyle.height ?? 0);

                            const streamTop = Number(streamStyle.top ?? 0);
                            const relativeTop = top - streamTop;

                            return (
                              <div
                                key={game.id}
                                className={`absolute left-0 right-0 flex items-center overflow-hidden border-b border-border/50 px-2 text-xs ${
                                  index % 2 === 0
                                    ? "bg-blue-500/20"
                                    : "bg-indigo-500/20"
                                }`}
                                style={{
                                  top: `${relativeTop}px`,
                                  height: `${height}px`,
                                }}
                                title={`${game.name}: ${getTimeLabel(gameStart)} – ${getTimeLabel(gameEnd)}`}
                              >
                                <span className="truncate font-medium">
                                  {game.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}