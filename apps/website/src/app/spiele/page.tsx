
"use client";

import { useState } from "react";
import { Gamepad2, Snowflake } from "lucide-react";
import Image from "next/image";
import GamesList from "@/components/GamesList";
import { platformInfo, type Platform } from "@/lib/platforms";
import gamesData from "@/data/games.json";

type Game = {
  name: string;
  platforms: Platform[];
};

type Filter = "all" | Platform;

const games = gamesData as Game[];

export default function GamesPage() {
  const [filter, setFilter] = useState<Filter>("all");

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

            {/* Interaktive Plattformkacheln */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <button
                type="button"
                onClick={() => setFilter("all")}
                aria-pressed={filter === "all"}
                className={`rounded-2xl border p-5 text-left transition ${
                  filter === "all"
                    ? "border-primary bg-primary/10"
                    : "border-border bg-surface-elevated hover:border-primary/40"
                }`}
              >
                <Gamepad2 className="mb-3 text-primary" size={23} />

                <p className="text-3xl font-bold">{games.length}</p>
                <p className="mt-1 text-sm text-muted">
                  Spiele insgesamt
                </p>
              </button>

              {platformCounts.map((platform) => {
                const active = filter === platform.id;

                return (
                  <button
                    key={platform.id}
                    type="button"
                    onClick={() => setFilter(platform.id)}
                    aria-pressed={active}
                    className={`rounded-2xl border p-5 text-left transition ${
                      active
                        ? "border-primary bg-primary/10"
                        : "border-border bg-surface-elevated hover:border-primary/40"
                    }`}
                  >
                    <Image
                      src={platform.logo}
                      alt=""
                      width={28}
                      height={28}
                      className="mb-3 h-7 w-7 object-contain"
                    />

                    <p className="text-3xl font-bold">
                      {platform.count}
                    </p>

                    <p className="mt-1 text-sm text-muted">
                      {platform.label}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <GamesList
          games={games}
          filter={filter}
          onFilterChange={setFilter}
        />
      </div>
    </main>
  );
}
