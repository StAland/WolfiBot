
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
  scheduledAt: string;
  isCancelled: boolean;
  games: CalendarGame[];
}

interface WeekCalendarProps {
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

function formatTime(date: Date) {
  return new Intl.DateTimeFormat("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function WeekCalendar({
  streams,
}: WeekCalendarProps) {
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

  const visibleDays = isMobile
    ? [selectedDay]
    : weekDays;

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

  function handleCreate(_date: Date) {
    // Wird im nächsten Schritt mit dem Erstellen-Formular verbunden.
  }

  function handleSelect(_stream: CalendarStream) {
    // Wird im nächsten Schritt mit dem Bearbeiten-Formular verbunden.
  }

  function getStreamTimes(stream: CalendarStream) {
    if (stream.games.length > 0) {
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

    const start = new Date(stream.scheduledAt);

    return {
      start,
      end: new Date(start.getTime() + 2 * 60 * 60 * 1000),
    };
  }

  function getStreamStyle(stream: CalendarStream) {
    const { start, end } = getStreamTimes(stream);

    const startMinutes =
      start.getHours() * 60 + start.getMinutes();

    const endMinutes =
      end.getHours() * 60 + end.getMinutes();

    const top =
      ((startMinutes - START_HOUR * 60) / 60) *
      HOUR_HEIGHT;

    const height = Math.max(
      ((endMinutes - startMinutes) / 60) * HOUR_HEIGHT,
      32,
    );

    return {
      top: `${Math.max(top, 0)}px`,
      height: `${height}px`,
    };
  }

  function getDayStreams(day: Date) {
    return streams.filter((stream) =>
      sameDay(new Date(stream.scheduledAt), day),
    );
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
                const { start, end } = getStreamTimes(stream);

                if (
                  end.getHours() < START_HOUR ||
                  start.getHours() >= END_HOUR
                ) {
                  return null;
                }

                return (
                  <button
                    key={stream.id}
                    type="button"
                    onClick={() => handleSelect(stream)}
                    style={getStreamStyle(stream)}
                    className={`absolute left-1 right-1 z-10 overflow-hidden rounded-lg border p-2 text-left text-xs transition hover:brightness-110 ${
                      stream.isCancelled
                        ? "border-red-500/40 bg-red-500/10 text-red-500"
                        : "border-primary/40 bg-primary/15 text-foreground"
                    }`}
                  >
                    <span className="block truncate font-semibold">
                      {stream.title}
                    </span>

                    <span className="mt-1 block truncate opacity-75">
                      {formatTime(start)} – {formatTime(end)}
                    </span>

                    {stream.isCancelled && (
                      <span className="mt-1 block font-semibold">
                        Abgesagt
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="flex items-center gap-2 text-xs text-muted">
        <CalendarDays size={14} />
        Klicke auf einen freien Zeitraum, um einen Stream zu planen.
      </p>
    </section>
  );
}
