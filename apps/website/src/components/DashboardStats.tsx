import { Trophy, Star, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function DashboardStats() {
  const [communityCount, achievementCount, unlockedCount] =
    await Promise.all([
      prisma.twitchUser.count(),
      prisma.achievement.count({
        where: {
          isActive: true,
        },
      }),
      prisma.userAchievement.count({
        where: {
          unlockedAt: {
            not: null,
          },
        },
      }),
    ]);

  const stats = [
    {
      label: "Achievements",
      value: achievementCount.toLocaleString("de-DE"),
      icon: Trophy,
    },
    {
      label: "Freigeschaltete Erfolge",
      value: unlockedCount.toLocaleString("de-DE"),
      icon: Star,
    },
    {
      label: "Community-Mitglieder",
      value: communityCount.toLocaleString("de-DE"),
      icon: Users,
    },
  ];

  return (
    <section className="mb-14 grid gap-4 sm:grid-cols-3">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.label}
            className="group rounded-2xl border border-border bg-surface p-6 text-foreground transition hover:border-primary"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm text-muted">{stat.label}</span>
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
  );
}

export async function CommunityCount() {
  const communityCount = await prisma.twitchUser.count();

  return (
    <p className="text-lg font-bold">
      {communityCount.toLocaleString("de-DE")}
    </p>
  );
}