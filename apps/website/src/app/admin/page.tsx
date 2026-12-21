
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ShieldCheck,
  Trophy,
  CalendarDays,
  ArrowRight,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";

async function AdminContent() {
  const admin = await requireAdmin();

  if (!admin) {
    redirect("/");
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <div className="mb-10">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
          <ShieldCheck size={18} />
          Administration
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Adminbereich
        </h1>

        <p className="mt-2 text-muted">
          Willkommen, {admin.displayName ?? admin.username ?? "Administrator"}.
          Hier kannst du WolfiAchievements verwalten.
        </p>
      </div>

      <section>
        <h2 className="mb-5 text-lg font-semibold">
          Verwaltung
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Link
            href="/admin/achievements"
            className="group block rounded-2xl border border-border bg-surface p-6 transition hover:border-primary/50 hover:bg-surface-elevated"
          >
            <div className="mb-5 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Trophy size={25} />
              </div>

              <ArrowRight
                size={21}
                className="text-muted transition group-hover:translate-x-1 group-hover:text-primary"
              />
            </div>

            <h3 className="text-lg font-bold">
              Achievements
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-muted">
              Kategorien und Achievements ansehen, bearbeiten
              und verwalten.
            </p>
          </Link>

          <Link
            href="/admin/streamplan"
            className="group block rounded-2xl border border-border bg-surface p-6 transition hover:border-primary/50 hover:bg-surface-elevated"
          >
            <div className="mb-5 flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <CalendarDays size={25} />
              </div>

              <ArrowRight
                size={21}
                className="text-muted transition group-hover:translate-x-1 group-hover:text-primary"
              />
            </div>

            <h3 className="text-lg font-bold">
              Streamplan
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-muted">
              Geplante Streams und deren Spiele mit Zeiträumen
              erstellen und verwalten.
            </p>
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-7xl px-6 py-10">
          <p className="text-muted">
            Adminbereich wird geladen...
          </p>
        </main>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
