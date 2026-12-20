
import { Prisma } from "../../../generated/prisma/client.js";

export type UnlockedAchievement = {
  id: string;
  name: string;
  description: string;
  announceInTwitch: boolean;
  announceInDiscord: boolean;
};

/**
 * Aktualisiert die Nachrichten-Achievements eines Nutzers.
 *
 * Bereits freigeschaltete Achievements bleiben unverändert.
 * Weitere Aktivität zählt für die nächsten Achievements.
 *
 * Muss innerhalb einer bestehenden Prisma-Transaktion aufgerufen werden.
 * Der Aufrufer muss zuvor die zugehörige TwitchUser-Zeile sperren
 * und den Opt-out-Status prüfen.
 */
export async function updateMessageAchievements(
  userId: string,
  db: Prisma.TransactionClient,
): Promise<UnlockedAchievement[]> {
  const channel = await db.twitchChannel.findUnique({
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

  const activities = await db.chatActivity.findMany({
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

  const totalMessageCount = activities.reduce(
    (total, activity) => total + activity.messageCount,
    0,
  );

  const highestMessageCount = activities.reduce(
    (highest, activity) =>
      Math.max(highest, activity.messageCount),
    0,
  );

  const activeStreamCount = activities.length;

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

  const newlyUnlocked: UnlockedAchievement[] = [];

  for (const groupConfig of groups) {
    const group = await db.achievementGroup.findUnique({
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

    if (!group) {
      continue;
    }

    for (const achievement of group.achievements) {
      const existing = await db.userAchievement.findUnique({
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

      // Freigeschaltete Achievements bleiben unverändert.
      if (existing?.unlockedAt) {
        continue;
      }

      // Fortschritt aktualisieren oder Datensatz anlegen.
      await db.userAchievement.upsert({
        where: {
          userId_achievementId: {
            userId,
            achievementId: achievement.id,
          },
        },
        update: {
          progress: groupConfig.progress,
        },
        create: {
          userId,
          achievementId: achievement.id,
          progress: groupConfig.progress,
          unlockedAt: null,
        },
      });

      if (groupConfig.progress < achievement.target) {
        continue;
      }

      // Nur ein Aufruf kann das Achievement freischalten.
      const unlockResult = await db.userAchievement.updateMany({
        where: {
          userId,
          achievementId: achievement.id,
          unlockedAt: null,
        },
        data: {
          progress: groupConfig.progress,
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
  }

  return newlyUnlocked;
}

/**
 * Aktualisiert die geteilten Watchstreak-Achievements.
 *
 * Bereits freigeschaltete Achievements bleiben unverändert.
 * Muss innerhalb einer bestehenden Prisma-Transaktion aufgerufen werden.
 * Der Aufrufer muss zuvor die zugehörige TwitchUser-Zeile sperren
 * und den Opt-out-Status prüfen.
 */
export async function updateWatchStreakAchievements(
  userId: string,
  streakCount: number,
  db: Prisma.TransactionClient,
): Promise<UnlockedAchievement[]> {
  if (!Number.isInteger(streakCount) || streakCount <= 0) {
    return [];
  }

  await db.twitchUser.updateMany({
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

  const twitchUser = await db.twitchUser.findUnique({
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

  const channel = await db.twitchChannel.findUnique({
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

  const group = await db.achievementGroup.findUnique({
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

  if (!group) {
    return [];
  }

  const newlyUnlocked: UnlockedAchievement[] = [];

  for (const achievement of group.achievements) {
    const existing = await db.userAchievement.findUnique({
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

    // Freigeschaltete Achievements bleiben unverändert.
    if (existing?.unlockedAt) {
      continue;
    }

    await db.userAchievement.upsert({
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

    if (progress < achievement.target) {
      continue;
    }

    const unlockResult = await db.userAchievement.updateMany({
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
