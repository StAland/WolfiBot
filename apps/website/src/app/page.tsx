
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
    color: "text-sky-300",
    background: "bg-sky-400/10",
  },
  {
    name: "Stammgast",
    description: "Besuche 25 verschiedene Streams",
    progress: 100,
    current: "25 / 25",
    icon: CalendarDays,
    color: "text-emerald-300",
    background: "bg-emerald-400/10",
  },
  {
    name: "Wolfis treue Seele",
    description: "Erreiche 10 Tage Watchtime",
    progress: 45,
    current: "4,5 / 10 Tage",
    icon: Clock,
    color: "text-violet-300",
    background: "bg-violet-400/10",
  },
  {
    name: "Eiskalt erwischt",
    description: "Lasse Wolfi 5 Eiswürfel lutschen",
    progress: 60,
    current: "3 / 5",
    icon: Snowflake,
    color: "text-cyan-300",
    background: "bg-cyan-400/10",
  },
  {
    name: "Spieleberater",
    description: "Lasse Wolfi 10 verschiedene Spiele spielen",
    progress: 20,
    current: "2 / 10",
    icon: Gamepad2,
    color: "text-orange-300",
    background: "bg-orange-400/10",
  },
];

export default function Home() {
  return (
    <main
      id="top"
      className="min-h-screen overflow-hidden bg-[#080e18] text-white"
    >
      {/* Background decoration */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-40 h-96 w-96 rounded-full bg-sky-500/5 blur-[120px]" />
        <div className="absolute -right-40 top-0 h-96 w-96 rounded-full bg-cyan-500/5 blur-[120px]" />
      </div>

      {/* Navigation */}
      <header className="relative z-10 border-b border-sky-100/10 bg-[#0b1421]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="#top" className="flex items-center gap-3">
            <div className="rounded-xl border border-sky-300/20 bg-sky-400/10 p-2.5">
              <PawPrint size={25} className="text-sky-300" />
            </div>

            <span className="text-xl font-bold tracking-tight">
              Eiswolfths<span className="text-sky-300">Achievements</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex">
            <a href="#top" className="font-semibold text-white">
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

          <a
            href="https://www.twitch.tv/eiswolfth"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-xl border border-sky-300/20 bg-sky-400/10 px-4 py-2.5 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/20"
          >
            <span className="text-sm font-black">T</span>
            <span className="hidden sm:inline">Zu Wolfi</span>
          </a>
        </div>
      </header>

      <div className="relative mx-auto max-w-7xl px-6 py-12 md:py-16">

        {/* Hero */}
        <section
          id="community"
          className="relative mb-14 overflow-hidden rounded-3xl border border-sky-300/15 bg-gradient-to-br from-[#14283b] via-[#101d30] to-[#111326] p-8 md:p-12"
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
                <span className="block bg-gradient-to-r from-sky-300 to-cyan-200 bg-clip-text text-transparent">
                  Achievement-System
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 md:text-lg">
                Sammle Erfolge, erreiche neue Meilensteine und werde
                zur Legende im Rudel. Jeder Stream bietet neue
                Möglichkeiten, deine Sammlung zu erweitern!
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#achievements"
                  className="flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 font-bold text-slate-950 transition hover:bg-sky-300"
                >
                  Erfolge entdecken
                  <ArrowRight size={18} />
                </a>

                <a
                  href="https://www.twitch.tv/eiswolfth"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 font-semibold transition hover:bg-white/10"
                >
                  <span className="text-sm font-black">T</span>
                  Eiswolfth auf Twitch
                </a>
              </div>
            </div>

            {/* Mascot placeholder */}
            <div className="relative mx-auto flex aspect-square w-full max-w-[280px] items-center justify-center">
              <div className="absolute inset-4 rounded-full border border-sky-300/10 bg-sky-300/5" />
              <div className="absolute inset-10 rounded-full border border-sky-300/10" />

              <div className="relative flex h-48 w-48 flex-col items-center justify-center rounded-full border border-sky-300/20 bg-gradient-to-br from-sky-300/15 to-cyan-500/5 shadow-[0_0_80px_rgba(56,189,248,0.12)]">
                <PawPrint size={76} strokeWidth={1.2} className="text-sky-200" />
                <span className="mt-3 text-xs font-semibold uppercase tracking-[0.2em] text-sky-200/70">
                  Eiswolfth
                </span>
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
                className="group rounded-2xl border border-sky-100/10 bg-[#101a29] p-6 transition hover:border-sky-300/30"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm text-slate-400">
                    {stat.label}
                  </span>
                  <Icon
                    className="text-sky-300 transition group-hover:scale-110"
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
        <section className="mb-14 overflow-hidden rounded-2xl border border-sky-300/15 bg-gradient-to-r from-[#122b40] to-[#151a30] p-7 md:p-9">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-sky-300">
                <Crown size={18} />
                DAS RUDEL WÄCHST
              </div>

              <h2 className="text-2xl font-bold">
                Werde Teil der Legende!
              </h2>

              <p className="mt-2 max-w-xl text-slate-400">
                Schalte Achievements frei und sammle deine
                persönlichen Erinnerungen an Eiswolfths Streams.
              </p>
            </div>

            <a
              href="#achievements"
              className="flex items-center gap-2 self-start rounded-xl bg-sky-400 px-5 py-3 font-bold text-slate-950 transition hover:bg-sky-300"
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
                  className="group rounded-2xl border border-sky-100/10 bg-[#101a29] p-6 transition hover:-translate-y-0.5 hover:border-sky-300/30 hover:bg-[#142235]"
                >
                  <div className="flex items-start gap-4">
                    <div className={`rounded-xl p-3 ${achievement.background}`}>
                      <Icon className={achievement.color} size={26} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold">
                          {achievement.name}
                        </h3>

                        {achievement.progress === 100 && (
                          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                            Freigeschaltet
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-slate-400">
                        {achievement.description}
                      </p>

                      <div className="mt-5 flex justify-between text-xs text-slate-400">
                        <span>Fortschritt</span>
                        <span className="font-medium text-slate-300">
                          {achievement.current}
                        </span>
                      </div>

                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/5">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-500"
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
          className="mt-14 rounded-2xl border border-sky-100/10 bg-[#101a29] p-7"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-sky-300">
                <Trophy size={16} />
                Community
              </div>
              <h2 className="text-2xl font-bold">Dein Platz im Rudel</h2>
              <p className="mt-2 text-sm text-slate-400">
                Sammle Erfolge und arbeite dich in der Rangliste nach oben.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-sky-300/10 bg-sky-300/5 px-4 py-3">
              <Users className="text-sky-300" size={22} />
              <div>
                <p className="text-lg font-bold">342</p>
                <p className="text-xs text-slate-400">Mitglieder im Rudel</p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="mt-16 border-t border-sky-100/10 py-8 text-center text-sm text-slate-500">
          <div className="mb-3 flex items-center justify-center gap-2 text-sky-300/70">
            <PawPrint size={17} />
            <span className="font-semibold">Achievements</span>
          </div>
          Ein Projekt für Wolfi und seine Community.
        </footer>
      </div>
    </main>
  );
}
