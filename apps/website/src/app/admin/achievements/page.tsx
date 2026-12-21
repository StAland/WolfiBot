
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Trophy } from "lucide-react";
import { hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AchievementEditor from "./AchievementEditor";
import AchievementGroupEditor from "./AchievementGroupEditor";

async function AchievementsContent() {
  const canView = await hasPermission("achievements.view");

  if (!canView) {
    redirect("/");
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
            orderBy: {
              sortOrder: "asc",
            },
          },
        },
      },
      achievements: {
        where: {
          groupId: null,
        },
        orderBy: {
          sortOrder: "asc",
        },
      },
    },
  });

  if (!channel) {
    return (
      <main className="mx-auto w-full max-w-7xl px-6 py-10">
        <Link
          href="/admin"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
        >
          <ArrowLeft size={17} />
          Zurück zum Adminbereich
        </Link>

        <h1 className="text-3xl font-bold">
          Achievements
        </h1>

        <p className="mt-4 text-muted">
          Der Twitch-Kanal Eiswolfth wurde in der Datenbank
          nicht gefunden.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <Link
        href="/admin"
        className="mb-8 inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
      >
        <ArrowLeft size={17} />
        Zurück zum Adminbereich
      </Link>

      <div className="mb-10">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
          <Trophy size={18} />
          Administration
        </div>

        <h1 className="text-3xl font-bold tracking-tight">
          Achievements
        </h1>

        <p className="mt-2 text-muted">
          Verwalte die Kategorien und Achievements von Eiswolfth.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Kategorien ({channel.achievementGroups.length})
        </h2>

        {channel.achievementGroups.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
            Es wurden noch keine Kategorien angelegt.
          </div>
        )}

        {channel.achievementGroups.map((group) => (
          <AchievementGroupEditor
            key={group.id}
            group={group}
          />
        ))}
      </section>

      {channel.achievements.length > 0 && (
        <section className="mt-10 space-y-4">
          <h2 className="text-lg font-semibold">
            Ohne Kategorie ({channel.achievements.length})
          </h2>

          {channel.achievements.map((achievement) => (
            <AchievementEditor
              key={achievement.id}
              achievement={achievement}
            />
          ))}
        </section>
      )}
    </main>
  );
}

export default function AdminAchievementsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-muted">
          Achievements werden geladen...
        </div>
      }
    >
      <AchievementsContent />
    </Suspense>
  );
}
