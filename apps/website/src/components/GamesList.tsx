
"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Search } from "lucide-react";
import { platformInfo, type Platform } from "@/lib/platforms";

type Game = {
  name: string;
  platforms: Platform[];
};

type Filter = "all" | Platform;

type GamesListProps = {
  games: Game[];
};

export default function GamesList({ games }: GamesListProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const filteredGames = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("de-DE");

    return games.filter((game) => {
      const matchesSearch = game.name
        .toLocaleLowerCase("de-DE")
        .includes(query);

      const matchesFilter =
        filter === "all" || game.platforms.includes(filter);

      return matchesSearch && matchesFilter;
    });
  }, [games, search, filter]);

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "Alle Spiele" },
    ...platformInfo
      .filter((platform) =>
        games.some((game) => game.platforms.includes(platform.id))
      )
      .map((platform) => ({
        id: platform.id,
        label: platform.label,
      })),
  ];

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Alle Spiele</h2>
          <p className="mt-1 text-sm text-muted">
            {filteredGames.length} von {games.length} Spielen
          </p>
        </div>

        <div className="relative w-full sm:max-w-sm">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Spiel suchen ..."
            aria-label="Spiele durchsuchen"
            className="w-full rounded-xl border border-border bg-surface-elevated py-3 pl-11 pr-4 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Plattformfilter */}
      <div className="mb-6 flex flex-wrap gap-2">
        {filters.map((item) => {
          const active = filter === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              aria-pressed={active}
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-surface text-muted hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Plattformlegende */}
      <div className="mb-4 flex flex-wrap gap-4 text-sm text-muted">
        {platformInfo.map((platform) => (
          <div key={platform.id} className="flex items-center gap-2">
            <Image
              src={platform.logo}
              alt={platform.label}
              width={24}
              height={24}
              className="h-6 w-6 object-contain"
            />
            {platform.label}
          </div>
        ))}
      </div>

      {/* Spieleliste */}
      {filteredGames.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGames.map((game) => (
            <article
              key={game.name}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 transition hover:border-primary/40"
            >
              <span className="min-w-0 text-sm font-medium">
                {game.name}
              </span>

              <div className="flex shrink-0 items-center gap-2">
                {platformInfo
                  .filter((platform) =>
                    game.platforms.includes(platform.id)
                  )
                  .map((platform) => (
                    <span
                      key={platform.id}
                      title={platform.label}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-elevated"
                    >
                      <Image
                        src={platform.logo}
                        alt={platform.label}
                        width={22}
                        height={22}
                        className="h-6 w-6 object-contain"
                      />
                    </span>
                  ))}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center">
          <Search size={32} className="mx-auto mb-3 text-muted" />
          <p className="font-semibold">Keine Spiele gefunden</p>
          <p className="mt-1 text-sm text-muted">
            Versuche einen anderen Suchbegriff oder Filter.
          </p>
        </div>
      )}
    </section>
  );
}
