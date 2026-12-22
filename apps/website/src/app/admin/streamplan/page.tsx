
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import WeekCalendar from "./WeekCalendar";

async function StreamplanContent() {
  const canView = await hasPermission("streamplan.view");

  if (!canView) {
    redirect("/");
  }

  const [canDisable, canEnable] = await Promise.all([
    hasPermission("streamplan.disable"),
    hasPermission("streamplan.enable"),
  ]);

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
    canDisable,
    canEnable,
    games: stream.games.map((game) => ({
      id: game.id,
      name: game.name,
      startsAt: game.startsAt.toISOString(),
      endsAt: game.endsAt.toISOString(),
    })),
  }));

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <Link
        href="/admin"
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
      >
        <ArrowLeft size={17} />
        Zurück zum Adminbereich
      </Link>

      <div className="mb-10">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
          <CalendarDays size={18} />
          Administration
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Streamplan
        </h1>

        <p className="mt-2 text-muted">
          Verwalte die geplanten Streams von Eiswolfth.
        </p>
      </div>

      <WeekCalendar streams={calendarStreams} />
    </main>
  );
}

export default function AdminStreamplanPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-muted">
          Streamplan wird geladen...
        </div>
      }
    >
      <StreamplanContent />
    </Suspense>
  );
}
