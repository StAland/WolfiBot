
import { CalendarDays } from "lucide-react";
import { prisma } from "@/lib/prisma";
import PublicWeekCalendar from "./PublicWeekCalendar";

export const instant = false;

export default async function StreamplanPage() {
  const streams = await prisma.plannedStream.findMany({
    orderBy: {
      scheduledAt: "asc",
    },
    include: {
      games: {
        orderBy: {
          startsAt: "asc",
        },
      },
    },
  });

  const calendarStreams = streams.map((stream) => ({
    id: stream.id,
    title: stream.title,
    description: stream.description,
    scheduledAt: stream.scheduledAt.toISOString(),
    isCancelled: stream.isCancelled,
    games: stream.games.map((game) => ({
      id: game.id,
      name: game.name,
      startsAt: game.startsAt.toISOString(),
      endsAt: game.endsAt.toISOString(),
    })),
  }));

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <div className="mb-10">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
          <CalendarDays size={18} />
          Eiswolfth Community
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Streamplan
        </h1>

        <p className="mt-2 text-muted">
          Hier findest du alle geplanten Streams von Eiswolfth.
        </p>
      </div>

      <PublicWeekCalendar streams={calendarStreams} />
    </main>
  );
}
