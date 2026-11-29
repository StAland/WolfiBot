
"use client";

import {
  Trophy,
  MessageCircle,
  CalendarDays,
  Clock,
  Snowflake,
  Gamepad2,
  Star,
  ArrowRight,
  Users,
  Crown,
  PawPrint,
  Sparkles,
} from "lucide-react";

import Image from "next/image";
import ThemeToggle from "@/components/ThemeToggle";

const stats = [
  { label: "Achievements", value: "128", icon: Trophy },
  { label: "Community-Mitglieder", value: "342", icon: Users },
  { label: "Freigeschaltete Erfolge", value: "2.841", icon: Star },
];


const achievements = [
  {
    name: "Der Gesprächige",
    description: "Schreibe 100 Nachrichten in einem Stream",
    progress: 72,
    current: "72 / 100",
    icon: MessageCircle,
  },
  {
    name: "Stammgast",
    description: "Besuche 25 verschiedene Streams",
    progress: 100,
    current: "25 / 25",
    icon: CalendarDays,
  },
  {
    name: "Wolfis treue Seele",
    description: "Erreiche 10 Tage Watchtime",
    progress: 45,
    current: "4,5 / 10 Tage",
    icon: Clock,
  },
  {
    name: "Eiskalt erwischt",
    description: "Lasse Wolfi 5 Eiswürfel lutschen",
    progress: 60,
    current: "3 / 5",
    icon: Snowflake,
  },
  {
    name: "Spieleberater",
    description: "Lasse Wolfi 10 verschiedene Spiele spielen",
    progress: 20,
    current: "2 / 10",
    icon: Gamepad2,
  },
];


export default function Home() {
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

      {/* Navigation */}
      <header className="relative z-10 border-b border-border bg-surface/90 text-foreground backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="#top" className="flex items-center gap-3">
            <div className="rounded-xl border border-border bg-primary/10 p-1.75">
              <Image
                src="/eiswolfth-logo.png"
                alt="Eiswolfth Logo"
                width={36}
                height={36}
                className="object-contain -translate-x-0.5 -translate-y-0.5"
              />
            </div>

            <span className="text-xl font-bold tracking-tight">
              Eiswolfths<span className="text-primary">Achievements</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
            <a href="#top" className="font-semibold text-foreground">
              Dashboard
            </a>
            <a href="#achievements" className="transition hover:text-sky-300">
              Achievements
            </a>
            <a href="#rangliste" className="transition hover:text-sky-300">
              Rangliste
            </a>
            <a href="#community" className="transition hover:text-sky-300">
              Community
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="https://www.twitch.tv/eiswolfth"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/20"
            >
              <span className="text-sm font-black">T</span>
              <span className="hidden sm:inline">Zu Eiswolfth</span>
            </a>

            <ThemeToggle />
          </div>
        </div>
      </header>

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
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-sky-300/20 bg-sky-300/10 px-4 py-2 text-sm font-medium text-sky-200">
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
                  href="#achievements"
                  className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground transition hover:opacity-80"
                >
                  Erfolge entdecken
                  <ArrowRight size={18} />
                </a>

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

            {/* Mascot*/}
            <div className="relative mx-auto flex aspect-square w-full max-w-[280px] items-center justify-center">
              <div className="absolute inset-4 rounded-full border border-sky-300/10 bg-sky-300/5" />
              <div className="absolute inset-10 rounded-full border border-sky-300/10" />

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

              <Snowflake className="absolute right-4 top-8 text-sky-200/70" size={27} />
              <Sparkles className="absolute bottom-12 left-3 text-cyan-200/70" size={24} />
              <Star className="absolute bottom-5 right-8 text-sky-200/50" size={20} />
            </div>

          </div>
        </section>

        {/* Statistics */}
        <section className="mb-14 grid gap-4 sm:grid-cols-3">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="group rounded-2xl border border-border bg-surface p-6 text-foreground transition hover:border-primary"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm text-muted">
                    {stat.label}
                  </span>
                  <Icon
                    className="text-primary transition group-hover:scale-110"
                    size={23}
                  />
                </div>
                <p className="text-3xl font-bold tracking-tight">
                  {stat.value}
                </p>
              </div>
            );
          })}
        </section>

        {/* Community highlight */}
          <section className="mb-14 overflow-hidden rounded-2xl border border-border bg-surface p-7 text-foreground md:p-9">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div>
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
                  <Crown size={18} />
                  DAS RUDEL WÄCHST
                </div>

                <h2 className="text-2xl font-bold">
                  Werde Teil der Legende!
                </h2>

                <p className="mt-2 max-w-xl text-muted">
                  Schalte Achievements frei und sammle deine
                  persönlichen Erinnerungen an Eiswolfths Streams.
                </p>
              </div>

              <a
                href="#achievements"
                className="flex items-center gap-2 self-start rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground transition hover:opacity-80"
              >
                Erfolge entdecken
                <ArrowRight size={18} />
              </a>
            </div>
          </section>


        {/* Achievements */}
        <section id="achievements" className="scroll-mt-8">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-sky-300">
                <Snowflake size={16} />
                Deine Möglichkeiten
              </div>

              <h2 className="text-2xl font-bold">
                Beliebte Achievements
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Das kannst du im Rudel erreichen.
              </p>
            </div>

            <a
              href="#achievements"
              className="hidden items-center gap-2 text-sm font-medium text-sky-300 transition hover:text-sky-200 sm:flex"
            >
              Alle anzeigen
              <ArrowRight size={16} />
            </a>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {achievements.map((achievement) => {
              const Icon = achievement.icon;

              return (
                <article
                  key={achievement.name}
                  className="group rounded-2xl border border-border bg-surface p-6 text-foreground transition hover:-translate-y-0.5 hover:border-primary hover:bg-surface-elevated"
                >
                  <div className="flex items-start gap-4">
                    <div className="rounded-xl border border-primary/40 bg-primary/10 p-3">
                      <Icon className="text-primary" size={26} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold">
                          {achievement.name}
                        </h3>

                        {achievement.progress === 100 && (
                          <span className="rounded-full border border-success/40 bg-success/10 px-3 py-1 text-xs font-medium text-success">
                            Freigeschaltet
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-muted">
                        {achievement.description}
                      </p>

                      <div className="mt-5 flex justify-between text-sm text-muted">
                        <span>Fortschritt</span>
                        <span className="font-semibold text-foreground">
                          {achievement.current}
                        </span>
                      </div>

                      <div className="mt-2 h-3 overflow-hidden rounded-full border border-border bg-surface-elevated">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{ width: `${achievement.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Leaderboard preview */}
        <section
          id="rangliste"
          className="mt-14 rounded-2xl border border-border bg-surface p-7 text-foreground"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-primary">
                <Trophy size={16} />
                Community
              </div>
              <h2 className="text-2xl font-bold">Dein Platz im Rudel</h2>
              <p className="mt-2 text-sm text-muted">
                Sammle Erfolge und arbeite dich in der Rangliste nach oben.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-elevated px-4 py-3">
              <Users className="text-primary" size={22} />
              <div>
                <p className="text-lg font-bold">342</p>
                <p className="text-xs text-muted">Mitglieder im Rudel</p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-16 border-t border-border py-8 text-center text-sm text-muted">
          <div className="mb-3 flex items-center justify-center gap-2 text-primary">
            <PawPrint size={17} />
            <span className="font-semibold">Eiswolfths Achievements</span>
          </div>
          Ein Projekt für Eiswolfth und seine Community.
        </footer>
      </div>
    </main>
  );
}
