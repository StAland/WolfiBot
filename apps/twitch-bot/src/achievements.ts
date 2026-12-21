
import { Prisma } from "../../../generated/prisma/client.js";

export type UnlockedAchievement = {
  id: string;
  name: string;
  description: string;
  target: number;
  announceInTwitch: boolean;
  announceInDiscord: boolean;
};

async function processGroupAchievements(
  userId: string,
  group: {
    achievements: {
      id: string;
      name: string;
      description: string;
      target: number;
      announceInTwitch: boolean;
      announceInDiscord: boolean;
    }[];
  },
  progress: number,
  db: Prisma.TransactionClient,
): Promise<UnlockedAchievement[]> {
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
        target: achievement.target,
        announceInTwitch: achievement.announceInTwitch,
        announceInDiscord: achievement.announceInDiscord,
      });
    }
  }

  return newlyUnlocked;
}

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

  const progressByType: Record<string, number> = {
    max_messages_per_stream: highestMessageCount,
    total_messages: totalMessageCount,
    active_streams: activeStreamCount,
  };

  const groups = await db.achievementGroup.findMany({
    where: {
      channelId: channel.id,
      type: {
        in: Object.keys(progressByType),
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

  const newlyUnlocked: UnlockedAchievement[] = [];

  for (const group of groups) {
    const progress = progressByType[group.type];

    if (progress === undefined) {
      continue;
    }

    const unlocked = await processGroupAchievements(
      userId,
      group,
      progress,
      db,
    );

    newlyUnlocked.push(...unlocked);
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

  const groups = await db.achievementGroup.findMany({
    where: {
      channelId: channel.id,
      type: "shared_watch_streak",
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

  const newlyUnlocked: UnlockedAchievement[] = [];

  for (const group of groups) {
    const unlocked = await processGroupAchievements(
      userId,
      group,
      twitchUser.highestSharedWatchStreak,
      db,
    );

    newlyUnlocked.push(...unlocked);
  }

  return newlyUnlocked;
}
