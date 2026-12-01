
import { Trophy, Users, Crown, CalendarDays } from "lucide-react";
import { prisma } from "@/lib/prisma";
import LocalDate from "./LocalDate";

export default async function PopularAchievements() {
  const groups = await prisma.achievementGroup.findMany({
    include: {
      achievements: {
        where: {
          isActive: true,
          userAchievements: {
            some: {
              unlockedAt: {
                not: null,
              },
            },
          },
        },
        orderBy: {
          sortOrder: "desc",
        },
        take: 1,
        include: {
          userAchievements: {
            where: {
              unlockedAt: {
                not: null,
              },
            },
            orderBy: {
              unlockedAt: "asc",
            },
            take: 1,
            include: {
              user: true,
            },
          },
          _count: {
            select: {
              userAchievements: {
                where: {
                  unlockedAt: {
                    not: null,
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  // Nur Gruppen mit mindestens einem freigeschalteten Achievement
  const eligibleGroups = groups.filter(
    (group) => group.achievements.length > 0
  );

  // Gruppen zufällig mischen und maximal vier auswählen
  const selectedGroups = eligibleGroups
    .sort(() => Math.random() - 0.5)
    .slice(0, 4);


  // Korrekte UTC-Zeitstempel direkt aus PostgreSQL laden
  const achievementIds = selectedGroups.flatMap((group) =>
    group.achievements.map((achievement) => achievement.id)
  );

  const unlockDates = await Promise.all(
    achievementIds.map(async (achievementId) => {
      const result = await prisma.$queryRaw<
        { utcTime: Date | null }[]
      >`
        SELECT
            MIN("unlockedAt") AS "utcTime"
        FROM "UserAchievement"
        WHERE
            "achievementId" = ${achievementId}
            AND "unlockedAt" IS NOT NULL
      `;

      return {
        achievementId,
        utcTime: result[0]?.utcTime ?? null,
      };
    })
  );

  const unlockDateMap = new Map(
    unlockDates.map((entry) => [
      entry.achievementId,
      entry.utcTime,
    ])
  );


  return (
    <div className="grid gap-4 md:grid-cols-2">
      {selectedGroups.map((group) => {
        const achievement = group.achievements[0];
        const firstUnlock = achievement.userAchievements[0];
        const correctUnlockDate = unlockDateMap.get(achievement.id);

        return (
          <article
            key={group.id}
            className="group rounded-2xl border border-border bg-surface p-6 text-foreground transition hover:-translate-y-0.5 hover:border-primary hover:bg-surface-elevated"
          >
            <div className="flex items-start gap-4">
              <div className="rounded-xl border border-primary/40 bg-primary/10 p-3">
                <Trophy className="text-primary" size={26} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">
                  {group.name}
                </p>

                <h3 className="font-bold">
                  {achievement.name}
                </h3>

                <p className="mt-1 text-sm text-muted">
                  {achievement.description}
                </p>

                <div className="mt-5 flex items-center gap-2 text-sm text-muted">
                  <Users size={17} className="text-primary" />
                  <span>
                    <strong className="text-foreground">
                      {achievement._count.userAchievements}
                    </strong>{" "}
                    {achievement._count.userAchievements === 1
                      ? "Person hat"
                      : "Personen haben"}{" "}
                    dieses Achievement freigeschaltet
                  </span>
                </div>

                {firstUnlock && correctUnlockDate && (
                  <div className="mt-4 space-y-2 border-t border-border pt-4">
                    <div className="flex items-center gap-2 text-sm text-muted">
                      <Crown size={17} className="text-primary" />
                      <span>
                        Erste Person:{" "}
                        <strong className="text-foreground">
                          {firstUnlock.user.displayName}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted">
                      <CalendarDays size={17} className="text-primary" />
                      <span>
                        Erreicht am:{" "}
                        <strong className="text-foreground">
                          <LocalDate
                            date={correctUnlockDate.toISOString()}
                          />
                        </strong>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
