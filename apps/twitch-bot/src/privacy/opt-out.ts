
import { prisma } from "../db.js";


/**
 * Aktiviert das Opt-out.
 *
 * PostgreSQL übernimmt automatisch:
 * - das Bereinigen der Profildaten
 * - das Löschen der Chataktivitäten
 * - das Löschen der Achievements
 * - das Löschen der Kanalpunkte-Einlösungen
 */
export async function optOutTwitchUser(
  twitchId: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.twitchUser.upsert({
      where: {
        twitchId,
      },
      update: {},
      create: {
        twitchId,
        username: null,
        displayName: null,
        achievementsOptOut: true,
      },
    });

    const users = await tx.$queryRaw<{ id: string }[]>`
      SELECT id
      FROM "TwitchUser"
      WHERE "twitchId" = ${twitchId}
      FOR UPDATE
    `;

    if (!users[0]) {
      throw new Error(
        "Twitch-Nutzer konnte nicht gesperrt werden.",
      );
    }

    await tx.twitchUser.update({
      where: {
        id: users[0].id,
      },
      data: {
        achievementsOptOut: true,
      },
    });
  });
}

/**
 * Hebt das Opt-out auf.
 *
 * Bereits gelöschte Daten werden nicht wiederhergestellt.
 */
export async function optInTwitchUser(
  twitchId: string,
  username: string,
  displayName: string,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.twitchUser.upsert({
      where: {
        twitchId,
      },
      update: {},
      create: {
        twitchId,
        username: null,
        displayName: null,
        achievementsOptOut: true,
      },
    });

    const users = await tx.$queryRaw<{ id: string }[]>`
      SELECT id
      FROM "TwitchUser"
      WHERE "twitchId" = ${twitchId}
      FOR UPDATE
    `;

    if (!users[0]) {
      throw new Error(
        "Twitch-Nutzer konnte nicht gesperrt werden.",
      );
    }

    await tx.twitchUser.update({
      where: {
        id: users[0].id,
      },
      data: {
        achievementsOptOut: false,
        username,
        displayName,
        followedAt: null,
        isSubscriber: false,
        subscriptionTier: null,
        highestSharedWatchStreak: 0,
      },
    });
  });
}
