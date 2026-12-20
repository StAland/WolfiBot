
import {
  Snowflake,
  Star,
  Sparkles,
} from "lucide-react";

import Image from "next/image";
import { Suspense } from "react";
import DashboardStats from "@/components/DashboardStats";
import PopularAchievements from "@/components/PopularAchievements";

export default async function Home() {
  return (
    <main
      id="top"
      className="min-h-screen overflow-hidden bg-background text-foreground"
    >
      {/* Background decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-40 h-96 w-96 rounded-full bg-sky-500/5 blur-[120px]" />
        <div className="absolute -right-40 top-0 h-96 w-96 rounded-full bg-cyan-500/5 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 py-12 md:py-16">
        {/* Hero */}
        <section
          id="community"
          className="relative mb-14 overflow-hidden rounded-3xl border border-border bg-surface p-8 md:p-12"
        >
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 h-40 w-40 rounded-full bg-cyan-400/5 blur-3xl" />

          <div className="relative grid items-center gap-10 md:grid-cols-[1.4fr_0.8fr]">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
                <Sparkles size={16} />
                Willkommen im Rudel
              </div>

              <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl lg:text-6xl">
                Eiswolfths
                <span className="block text-accent">
                  Achievement-System
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-foreground md:text-lg">
                Sammle Erfolge, erreiche neue Meilensteine und werde
                zur Legende im Rudel. Jeder Stream bietet neue
                Möglichkeiten, deine Sammlung zu erweitern!
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="https://www.twitch.tv/eiswolfth"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl border border-border bg-surface-elevated px-5 py-3 font-semibold text-foreground transition hover:bg-surface"
                >
                  <span className="text-sm font-black">T</span>
                  Eiswolfth auf Twitch
                </a>
              </div>
            </div>

            {/* Mascot */}
            <div className="relative mx-auto flex aspect-square w-full max-w-[280px] items-center justify-center">
              <div className="absolute inset-4 rounded-full border border-primary/10 bg-primary/5" />
              <div className="absolute inset-10 rounded-full border border-primary/10" />

              <div className="relative flex h-56 w-56 -translate-x-3 -translate-y-1 items-center justify-center">
                <Image
                  src="/eiswolfth-mascot.png"
                  alt="Eiswolfth Maskottchen"
                  width={280}
                  height={280}
                  loading="eager"
                  className="h-full w-full object-contain drop-shadow-[0_0_25px_rgba(56,189,248,0.2)]"
                />
              </div>

              <Snowflake className="absolute right-4 top-8 text-primary/70" size={27} />
              <Sparkles className="absolute bottom-12 left-3 text-cyan-200/70" size={24} />
              <Star className="absolute bottom-5 right-8 text-primary/50" size={20} />
            </div>
          </div>
        </section>

        {/* Statistics */}
        <Suspense
          fallback={
            <section className="mb-14 grid gap-4 sm:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-28 animate-pulse rounded-2xl border border-border bg-surface"
                />
              ))}
            </section>
          }
        >
          <DashboardStats />
        </Suspense>

        {/* Achievements */}
        <section id="achievements" className="scroll-mt-24">
          <div className="mb-6">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary">
              <Snowflake size={16} />
              Erfolge aus dem Rudel
            </div>

            <h2 className="text-2xl font-bold">
              Besondere Errungenschaften
            </h2>

            <p className="mt-2 text-sm text-muted">
              Die höchsten freigeschalteten Achievements aus verschiedenen Gruppen.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="grid gap-4 md:grid-cols-2">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-36 animate-pulse rounded-2xl border border-border bg-surface"
                  />
                ))}
              </div>
            }
          >
            <PopularAchievements />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
