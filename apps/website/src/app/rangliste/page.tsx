
import Link from "next/link";
import Image from "next/image";
import { Trophy, Medal, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import GroupFilter from "./GroupFilter";

export const instant = false;

type RanglistePageProps = {
  searchParams: Promise<{
    gruppe?: string;
  }>;
};

export default async function RanglistePage({
  searchParams,
}: RanglistePageProps) {
  const { gruppe } = await searchParams;

  const channel = await prisma.twitchChannel.findUnique({
    where: {
      login: "eiswolfth",
    },
    select: {
      id: true,
      achievementGroups: {
        where: {
          achievements: {
            some: {
              isActive: true,
              userAchievements: {
                some: {
                  unlockedAt: {
                    not: null,
                  },
                },
              },
            },
          },
        },
        orderBy: {
          sortOrder: "asc",
        },
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!channel) {
    throw new Error("Der Twitch-Kanal wurde nicht gefunden.");
  }

  const selectedGroup = channel.achievementGroups.find(
    (group) => group.id === gruppe
  );

  const achievementCounts = await prisma.userAchievement.groupBy({
    by: ["userId"],
    where: {
      unlockedAt: {
        not: null,
      },
      achievement: {
        is: {
          channelId: channel.id,
          isActive: true,
          ...(selectedGroup
            ? { groupId: selectedGroup.id }
            : {}),
        },
      },
    },
    _count: {
      _all: true,
    },
  });

  const userIds = achievementCounts.map((entry) => entry.userId);

  const users = userIds.length
    ? await prisma.twitchUser.findMany({
        where: {
          id: {
            in: userIds,
          },
          achievementsOptOut: false,
          username: {
            not: null,
          },
        },
        select: {
          id: true,
          username: true,
          displayName: true,
          profileImageUrl: true,
        },
      })
    : [];

  const countByUserId = new Map(
    achievementCounts.map((entry) => [
      entry.userId,
      entry._count._all,
    ])
  );

  const ranking = users
    .map((user) => ({
      ...user,
      achievementCount: countByUserId.get(user.id) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.achievementCount - a.achievementCount ||
        (a.displayName ?? a.username ?? "").localeCompare(
          b.displayName ?? b.username ?? "",
          "de"
        )
    );

  let currentRank = 0;
  let previousCount: number | null = null;

  const rankedUsers = ranking.map((user, index) => {
    if (user.achievementCount !== previousCount) {
      currentRank = index + 1;
      previousCount = user.achievementCount;
    }

    return {
      ...user,
      rank: currentRank,
    };
  });

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <section className="mb-10">
          <div className="mb-3 flex items-center gap-2 text-primary">
            <Trophy size={22} />
            <span className="text-sm font-semibold uppercase tracking-widest">
              Eiswolfth Community
            </span>
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight">
            Rangliste
          </h1>

          <p className="mt-3 max-w-2xl text-muted">
            Entdecke die erfolgreichsten Mitglieder des Rudels
            und verfolge, wer die meisten Achievements gesammelt hat.
          </p>
        </section>

        <section className="mb-6 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold">Achievement-Gruppe</h2>
            <p className="mt-1 text-sm text-muted">
              Filtere die Rangliste nach einer bestimmten Gruppe.
            </p>
          </div>

          <GroupFilter
            groups={channel.achievementGroups}
            selectedGroupId={selectedGroup?.id ?? ""}
          />
        </section>

        <section className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border p-5">
            <div className="flex items-center gap-3">
              <Users className="text-primary" size={22} />
              <div>
                <h2 className="font-bold">Community-Rangliste</h2>
                <p className="text-sm text-muted">
                  {selectedGroup
                    ? selectedGroup.name
                    : "Alle Achievement-Gruppen"}
                </p>
              </div>
            </div>

            <span className="text-sm text-muted">
              {rankedUsers.length} Mitglieder
            </span>
          </div>

          {rankedUsers.length === 0 ? (
            <div className="p-10 text-center">
              <Trophy className="mx-auto mb-3 text-muted" size={32} />
              <p className="font-semibold">
                Noch keine Einträge vorhanden.
              </p>
              <p className="mt-1 text-sm text-muted">
                Sobald Achievements freigeschaltet werden,
                erscheinen hier die Mitglieder.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {rankedUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-4 px-5 py-4 transition hover:bg-surface-elevated"
                >
                  <div className="flex w-12 shrink-0 items-center justify-center">
                    {user.rank <= 3 ? (
                      <Medal
                        size={25}
                        className={
                          user.rank === 1
                            ? "text-yellow-400"
                            : user.rank === 2
                              ? "text-gray-400"
                              : "text-amber-700"
                        }
                      />
                    ) : (
                      <span className="font-bold text-muted">
                        #{user.rank}
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Image
                        src={user.profileImageUrl ?? "/eiswolfth-logo.png"}
                        alt={`${user.displayName ?? user.username} Profilbild`}
                        width={44}
                        height={44}
                        className="h-11 w-11 shrink-0 rounded-full object-cover"
                    />

                    <Link
                        href={`/users/${encodeURIComponent(user.username!)}`}
                        className="truncate font-semibold transition hover:text-primary"
                    >
                        {user.displayName ?? user.username}
                    </Link>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="text-lg font-bold text-primary">
                      {user.achievementCount}
                    </span>
                    <p className="text-xs text-muted">
                      Achievements
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
