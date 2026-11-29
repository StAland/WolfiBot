import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import {
  Trophy,
  Star,
  Crown,
  Lock,
  ArrowLeft,
  MessageCircle,
  Clock,
  CalendarDays,
} from "lucide-react";

async function UserProfileContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
const { username } = await params;
const normalizedUsername = decodeURIComponent(username).toLowerCase();

// Benutzer aus PostgreSQL laden
const dbUser = await prisma.twitchUser.findFirst({
  where: {
    username: {
      equals: normalizedUsername,
      mode: "insensitive",
    },
  },
});

if (!dbUser) {
  notFound();
}


const channel = await prisma.twitchChannel.findUnique({
  where: {
    login: "eiswolfth",
  },
  include: {
    achievementGroups: {
      orderBy: {
        sortOrder: "asc",
      },
      include: {
        achievements: {
          where: {
            isActive: true,
          },
          orderBy: {
            sortOrder: "asc",
          },
          include: {
            userAchievements: {
              where: {
                userId: dbUser.id,
              },
            },
          },
        },
      },
    },
  },
});

if (!channel) {
  throw new Error("Der Twitch-Kanal wurde nicht gefunden.");
}

const achievements = channel.achievementGroups.flatMap((group) =>
  group.achievements.map((achievement) => {
    const userAchievement = achievement.userAchievements[0];

    return {
      id: achievement.id,
      groupName: group.name,
      name: achievement.name,
      description: achievement.description,
      target: achievement.target,
      progress: userAchievement?.progress ?? 0,
      unlocked: userAchievement?.unlockedAt !== null &&
        userAchievement?.unlockedAt !== undefined,
    };
  })
);

const [chatStats, unlockedCount] = await Promise.all([
  prisma.chatActivity.aggregate({
    where: {
      userId: dbUser.id,
    },
    _sum: {
      messageCount: true,
      estimatedWatchMinutes: true,
    },
    _count: {
      streamId: true,
    },
  }),

  prisma.userAchievement.count({
    where: {
      userId: dbUser.id,
      unlockedAt: {
        not: null,
      },
    },
  }),
]);

const stats = [
  {
    label: "Achievements",
    value: unlockedCount.toString(),
    icon: Trophy,
  },
  {
    label: "Nachrichten",
    value: (chatStats._sum.messageCount ?? 0).toLocaleString("de-DE"),
    icon: MessageCircle,
  },
  {
    label: "Watchtime",
    value: `${Math.round((chatStats._sum.estimatedWatchMinutes ?? 0) / 60)} Std.`,
    icon: Clock,
  },
  {
    label: "Besuchte Streams",
    value: (chatStats._count.streamId ?? 0).toString(),
    icon: CalendarDays,
  },
];

  return (
    <main className="min-h-screen bg-[#080e18] text-white">
      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* Zurück */}
        <a
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-sky-300"
        >
          <ArrowLeft size={16} />
          Zurück zur Übersicht
        </a>

        {/* Profilkopf */}
        <section className="relative overflow-hidden rounded-3xl border border-sky-300/15 bg-gradient-to-br from-sky-400/10 via-[#101d30] to-[#0b1422] p-8">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl" />

          <div className="relative flex flex-col items-center gap-6 sm:flex-row">
            <div className="rounded-full border-2 border-sky-300/40 bg-sky-400/10 p-1">
              <Image
                src="/eiswolfth-logo.png"
                alt="Eiswolfth"
                width={112}
                height={112}
                loading="eager"
                className="rounded-full object-contain"
              />
            </div>

            <div className="text-center sm:text-left">
              <div className="mb-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h1 className="text-3xl font-bold">{dbUser.displayName}</h1>
                <span className="rounded-full border border-sky-300/20 bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-200">
                  Community-Mitglied
                </span>
              </div>
              <p className="text-slate-400">
                Willkommen im eigenen Rudel!
              </p>
              <p className="mt-2 text-sm text-slate-500">
                Mitglied seit {dbUser.createdAt.toLocaleDateString("de-DE", {
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        </section>

        {/* Statistiken */}
        <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {
          stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-sky-300/10 bg-[#101b2b] p-5"
              >
                <Icon className="mb-3 text-sky-300" size={22} />
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="mt-1 text-sm text-slate-400">{stat.label}</p>
              </div>
            );
          })}
        </section>

        {/* Achievements */}
        <section className="mt-12">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Achievements</h2>
              <p className="mt-1 text-sm text-slate-400">
                Erfolge und persönliche Fortschritte
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-sky-300">
              <Trophy size={18} />
              {achievements.filter((achievement) => achievement.unlocked).length} freigeschaltet
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {achievements.map((achievement) => {
              const Icon = achievement.unlocked ? Star : Lock;
              const percentage = Math.round(
                (achievement.progress / achievement.target) * 100
              );

              return (
                <div
                  key={achievement.id}
                  className={`rounded-2xl border p-5 ${
                    achievement.unlocked
                      ? "border-sky-300/25 bg-sky-400/5"
                      : "border-slate-700/60 bg-[#101b2b]"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`rounded-xl p-3 ${
                        achievement.unlocked
                          ? "bg-sky-400/15 text-sky-300"
                          : "bg-slate-700/40 text-slate-400"
                      }`}
                    >
                      <Icon size={24} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold">{achievement.name}</h3>
                        {achievement.unlocked ? (
                          <Star className="shrink-0 text-sky-300" size={18} />
                        ) : (
                          <Lock className="shrink-0 text-slate-500" size={16} />
                        )}
                      </div>

                      <p className="mt-1 text-sm text-slate-400">
                        {achievement.description}
                      </p>

                      <div className="mt-4">
                        <div className="mb-2 flex justify-between text-xs text-slate-400">
                          <span>
                            {achievement.progress} / {achievement.target}
                          </span>
                          <span>{percentage}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-700/70">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Seltene Erfolge */}
        <section className="mt-12 rounded-2xl border border-sky-300/15 bg-gradient-to-r from-sky-400/10 to-transparent p-6">
          <div className="flex items-center gap-3">
            <Crown className="text-sky-300" size={26} />
            <div>
              <h2 className="font-bold">Besondere Erfolge</h2>
              <p className="mt-1 text-sm text-slate-400">
                Hier werden später besonders seltene Achievements hervorgehoben.
              </p>
            </div>
          </div>
        </section>

      </div>
    </main>
  );
}


export default function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#080e18] p-10 text-white">
          Profil wird geladen...
        </main>
      }
    >
      <UserProfileContent params={params} />
    </Suspense>
  );
}