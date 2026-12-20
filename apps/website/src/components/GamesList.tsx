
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
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
};

export default function GamesList({
  games,
  filter,
}: GamesListProps) {
  const [search, setSearch] = useState("");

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

  return (
    <section>
      {/* Suche */}
      <div className="relative mb-6 w-full sm:max-w-sm">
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
