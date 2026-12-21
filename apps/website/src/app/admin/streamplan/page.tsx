
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function StreamplanContent() {
  const admin = await requireAdmin();

  if (!admin) {
    redirect("/");
  }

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

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Geplante Streams ({streams.length})
        </h2>

        {streams.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
            Es wurden noch keine Streams geplant.
          </div>
        )}

        {streams.map((stream) => (
          <article
            key={stream.id}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">
                  {stream.title}
                </h3>

                <p className="mt-1 text-sm text-muted">
                  {new Intl.DateTimeFormat("de-DE", {
                    dateStyle: "full",
                    timeStyle: "short",
                  }).format(stream.scheduledAt)}
                </p>
              </div>

              {stream.isCancelled && (
                <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-500">
                  Abgesagt
                </span>
              )}
            </div>

            {stream.description && (
              <p className="mt-3 text-sm text-muted">
                {stream.description}
              </p>
            )}

            {stream.games.length > 0 && (
              <div className="mt-4 space-y-2">
                {stream.games.map((game) => (
                  <div
                    key={game.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-background px-4 py-3 text-sm"
                  >
                    <span className="font-medium">
                      {game.name}
                    </span>

                    <span className="text-muted">
                      {new Intl.DateTimeFormat("de-DE", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(game.startsAt)}
                      {" – "}
                      {new Intl.DateTimeFormat("de-DE", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(game.endsAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </section>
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
