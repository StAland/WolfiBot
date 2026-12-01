
import { ArrowLeft, Gamepad2, Snowflake } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import GamesList from "@/components/GamesList";
import { platformInfo, type Platform } from "@/lib/platforms";
import gamesData from "@/data/games.json";
import ThemeToggle from "@/components/ThemeToggle";

type Game = {
  name: string;
  platforms: Platform[];
};

const games = gamesData as Game[];

export default function GamesPage() {
  const platformCounts = platformInfo
    .map((platform) => ({
      ...platform,
      count: games.filter((game) =>
        game.platforms.includes(platform.id)
      ).length,
    }))
    .filter((platform) => platform.count > 0);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-6 py-10 md:py-14">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-primary"
          >
            <ArrowLeft size={17} />
            Zurück zum Dashboard
          </Link>

          <ThemeToggle />
        </div>

        <section className="relative mb-10 overflow-hidden rounded-3xl border border-border bg-surface p-8 md:p-12">
          <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />

          <div className="relative">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
              <Snowflake size={16} />
              Das Spiele-Rudel
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
              Unsere <span className="text-accent">Spieleliste</span>
            </h1>

            <p className="mt-4 max-w-2xl leading-relaxed text-muted">
              Entdecke die Spiele, die Wolfi über Steam, PC Game Pass,
              Amazon Games, EA und Ubisoft zur Verfügung stehen.
              Vielleicht ist dein nächstes gemeinsames Abenteuer schon dabei!
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-border bg-surface-elevated p-5">
                <Gamepad2 className="mb-3 text-primary" size={23} />
                <p className="text-3xl font-bold">{games.length}</p>
                <p className="mt-1 text-sm text-muted">Spiele insgesamt</p>
              </div>

              {platformCounts.map((platform) => (
                <div
                  key={platform.id}
                  className="rounded-2xl border border-border bg-surface-elevated p-5"
                >
                  <Image
                    src={platform.logo}
                    alt={platform.label}
                    width={28}
                    height={28}
                    className="mb-3 h-7 w-7 object-contain"
                  />

                  <p className="text-3xl font-bold">{platform.count}</p>
                  <p className="mt-1 text-sm text-muted">
                    {platform.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <GamesList games={games} />
      </div>
    </main>
  );
}
