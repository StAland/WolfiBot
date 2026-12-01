
import { prisma } from "./db.js";

export type UnlockedAchievement = {
  id: string;
  name: string;
  description: string;
  announceInTwitch: boolean;
  announceInDiscord: boolean;
};

export async function updateMessageAchievements(
  userId: string,
): Promise<UnlockedAchievement[]> {
  // Twitch-Kanal ermitteln
  const channel = await prisma.twitchChannel.findUnique({
    where: {
      login: "eiswolfth",
    },
    select: {
      id: true,
    },
  });

  if (!channel) {
    throw new Error("Der Twitch-Kanal Eiswolfth wurde nicht gefunden.");
  }

  // Alle Nachrichtenaktivitäten des Nutzers laden
  const activities = await prisma.chatActivity.findMany({
    where: {
      userId,
      stream: {
        channelId: channel.id,
      },
    },
    select: {
      messageCount: true,
    },
  });

  // Nachrichtenanzahl über alle Streams
  const totalMessageCount = activities.reduce(
    (total, activity) => total + activity.messageCount,
    0,
  );

  // Höchste Nachrichtenanzahl in einem einzelnen Stream
  const highestMessageCount = activities.reduce(
    (highest, activity) =>
      Math.max(highest, activity.messageCount),
    0,
  );

  // Anzahl unterschiedlicher Streams mit Chataktivität
  const activeStreamCount = activities.length;

  const newlyUnlocked: UnlockedAchievement[] = [];

  // Drei Achievement-Gruppen verarbeiten
  const groups = [
    {
      code: "wolfis_plauderecke",
      progress: highestMessageCount,
    },
    {
      code: "wolfis_labertasche",
      progress: totalMessageCount,
    },
    {
      code: "rudeltreffen",
      progress: activeStreamCount,
    },
  ];

  for (const groupConfig of groups) {
    const group = await prisma.achievementGroup.findUnique({
      where: {
        channelId_code: {
          channelId: channel.id,
          code: groupConfig.code,
        },
      },
      include: {
        achievements: {
          where: {
            isActive: true,
          },
          orderBy: {
            sortOrder: "asc",
          },
        },
      },
    });

    if (!group || group.achievements.length === 0) {
      continue;
    }

    for (const achievement of group.achievements) {
      const unlocked = groupConfig.progress >= achievement.target;

      const existing = await prisma.userAchievement.findUnique({
        where: {
          userId_achievementId: {
            userId,
            achievementId: achievement.id,
          },
        },
        select: {
          unlockedAt: true,
        },
      });

      // Bereits freigeschaltete Achievements nicht erneut melden
      if (existing?.unlockedAt) {
        await prisma.userAchievement.update({
          where: {
            userId_achievementId: {
              userId,
              achievementId: achievement.id,
            },
          },
          data: {
            progress: groupConfig.progress,
          },
        });

        continue;
      }

      const unlockedAt = unlocked ? new Date() : null;

      await prisma.userAchievement.upsert({
        where: {
          userId_achievementId: {
            userId,
            achievementId: achievement.id,
          },
        },
        update: {
          progress: groupConfig.progress,
          ...(unlocked ? { unlockedAt } : {}),
        },
        create: {
          userId,
          achievementId: achievement.id,
          progress: groupConfig.progress,
          unlockedAt,
        },
      });

      if (unlocked) {
        newlyUnlocked.push({
          id: achievement.id,
          name: achievement.name,
          description: achievement.description,
          announceInTwitch: achievement.announceInTwitch,
          announceInDiscord: achievement.announceInDiscord,
        });
      }
    }
  }

  return newlyUnlocked;
}

// Geteilte Watchstreak-Achievements aktualisieren
export async function updateWatchStreakAchievements(
  userId: string,
  streakCount: number,
): Promise<UnlockedAchievement[]> {
  if (!Number.isInteger(streakCount) || streakCount <= 0) {
    return [];
  }

  // Höchste jemals geteilte Watchstreak speichern.
  // Ein niedrigerer Wert überschreibt keinen höheren.
  await prisma.twitchUser.updateMany({
    where: {
      id: userId,
      highestSharedWatchStreak: {
        lt: streakCount,
      },
    },
    data: {
      highestSharedWatchStreak: streakCount,
    },
  });

  const twitchUser = await prisma.twitchUser.findUnique({
    where: {
      id: userId,
    },
    select: {
      highestSharedWatchStreak: true,
    },
  });

  if (!twitchUser) {
    throw new Error(
      `Twitch-Nutzer mit Datenbank-ID ${userId} wurde nicht gefunden.`,
    );
  }

  const progress = twitchUser.highestSharedWatchStreak;

  // Twitch-Kanal ermitteln
  const channel = await prisma.twitchChannel.findUnique({
    where: {
      login: "eiswolfth",
    },
    select: {
      id: true,
    },
  });

  if (!channel) {
    throw new Error("Der Twitch-Kanal Eiswolfth wurde nicht gefunden.");
  }

  // Treue-Seele-Gruppe laden
  const group = await prisma.achievementGroup.findUnique({
    where: {
      channelId_code: {
        channelId: channel.id,
        code: "treue_seele",
      },
    },
    include: {
      achievements: {
        where: {
          isActive: true,
        },
        orderBy: {
          sortOrder: "asc",
        },
      },
    },
  });

  if (!group || group.achievements.length === 0) {
    return [];
  }

  const newlyUnlocked: UnlockedAchievement[] = [];

  for (const achievement of group.achievements) {
    // Fortschritt anlegen oder aktualisieren
    await prisma.userAchievement.upsert({
      where: {
        userId_achievementId: {
          userId,
          achievementId: achievement.id,
        },
      },
      update: {
        progress,
      },
      create: {
        userId,
        achievementId: achievement.id,
        progress,
        unlockedAt: null,
      },
    });

    // Noch nicht erreicht: nur Fortschritt speichern
    if (progress < achievement.target) {
      continue;
    }

    // Freischaltung atomar durchführen.
    // Nur ein paralleler Aufruf kann unlockedAt setzen.
    const unlockResult = await prisma.userAchievement.updateMany({
      where: {
        userId,
        achievementId: achievement.id,
        unlockedAt: null,
      },
      data: {
        progress,
        unlockedAt: new Date(),
      },
    });

    if (unlockResult.count === 1) {
      newlyUnlocked.push({
        id: achievement.id,
        name: achievement.name,
        description: achievement.description,
        announceInTwitch: achievement.announceInTwitch,
        announceInDiscord: achievement.announceInDiscord,
      });
    }
  }

  return newlyUnlocked;
}
