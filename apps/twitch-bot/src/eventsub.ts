
import { ApiClient } from "@twurple/api";
import { EventSubWsListener } from "@twurple/eventsub-ws";
import {
  authProvider,
  channelAuthProvider,
} from "./auth.js";
import { prisma } from "./db.js";
import { updateWatchStreakAchievements } from "./achievements.js";

export async function startChannelPointEventSub(
  channelTwitchId: string,
  botTwitchId: string,
) {
  const channelApiClient = new ApiClient({
    authProvider: channelAuthProvider,
  });

  const botApiClient = new ApiClient({
    authProvider,
  });

  const listener = new EventSubWsListener({
    apiClient: channelApiClient,
  });

  listener.onSubscriptionCreateSuccess(
    (_subscription, apiSubscription) => {
      console.log(
        "EventSub-Abonnement erfolgreich eingerichtet:",
        apiSubscription.type,
      );
    },
  );

  listener.onSubscriptionCreateFailure(
    (_subscription, error) => {
      console.error(
        "EventSub-Abonnement konnte nicht eingerichtet werden:",
        error.message,
      );
    },
  );

  listener.start();

  // Kanalpunkte-Einlösungen abonnieren
  listener.onChannelRedemptionAdd(
    channelTwitchId,
    async (event) => {
      try {
        const result = await prisma.$transaction(async (tx) => {
          const twitchUser = await tx.twitchUser.upsert({
            where: {
              twitchId: event.userId,
            },
            update: {},
            create: {
              twitchId: event.userId,
              username: null,
              displayName: null,
            },
            select: {
              id: true,
            },
          });

          const users = await tx.$queryRaw<
            { id: string; achievementsOptOut: boolean }[]
          >`
            SELECT id, "achievementsOptOut"
            FROM "TwitchUser"
            WHERE id = ${twitchUser.id}
            FOR UPDATE
          `;

          const user = users[0];

          if (!user || user.achievementsOptOut) {
            return false;
          }

          // Profil aktualisieren
          await tx.twitchUser.update({
            where: {
              id: user.id,
            },
            data: {
              username: event.userName,
              displayName: event.userDisplayName,
            },
          });

          // Kanal und aktiven Stream ermitteln
          const channel = await tx.twitchChannel.findUniqueOrThrow({
            where: {
              twitchId: channelTwitchId,
            },
            select: {
              id: true,
            },
          });

          const activeStream = await tx.stream.findFirst({
            where: {
              channelId: channel.id,
              endedAt: null,
            },
            orderBy: {
              startedAt: "desc",
            },
            select: {
              id: true,
            },
          });

          // Einlösung atomar anlegen oder Status aktualisieren
          await tx.channelPointRedemption.upsert({
            where: {
              id: event.id,
            },
            update: {
              status: event.status,
            },
            create: {
              id: event.id,
              userId: user.id,
              channelId: channel.id,
              streamId: activeStream?.id ?? null,
              rewardId: event.rewardId,
              rewardTitle: event.rewardTitle,
              cost: event.rewardCost,
              status: event.status,
              redeemedAt: event.redemptionDate,
            },
          });

          return true;
        });

        if (!result) {
          console.log(
            `Kanalpunkte-Einlösung wegen Opt-out ignoriert: ${event.userId}`,
          );
          return;
        }

        console.log(
          `Kanalpunkte-Einlösung erfasst: ${event.userName} – ${event.rewardTitle} (${event.rewardCost} Punkte)`,
        );
      } catch (error) {
        console.error(
          "Fehler beim Speichern einer Kanalpunkte-Einlösung:",
        );

        if (error instanceof Error) {
          console.error(error.message);
        }
      }
    },
  );

  // Geteilte Watchstreaks abonnieren
  listener.onChannelChatNotification(
    channelTwitchId,
    channelTwitchId,
    async (event) => {
      if (event.type !== "watch_streak") {
        return;
      }

      try {
        const newlyUnlocked = await prisma.$transaction(
          async (tx) => {
            const twitchUser = await tx.twitchUser.upsert({
              where: {
                twitchId: event.chatterId,
              },
              update: {},
              create: {
                twitchId: event.chatterId,
                username: null,
                displayName: null,
              },
              select: {
                id: true,
              },
            });

            const users = await tx.$queryRaw<
              { id: string; achievementsOptOut: boolean }[]
            >`
              SELECT id, "achievementsOptOut"
              FROM "TwitchUser"
              WHERE id = ${twitchUser.id}
              FOR UPDATE
            `;

            const user = users[0];

            if (!user || user.achievementsOptOut) {
              return [];
            }

            // Profil aktualisieren
            await tx.twitchUser.update({
              where: {
                id: user.id,
              },
              data: {
                username: event.chatterName,
                displayName: event.chatterDisplayName,
              },
            });

            return updateWatchStreakAchievements(
              user.id,
              event.streakCount,
              tx,
            );
          },
        );

        if (newlyUnlocked.length === 0) {
          console.log(
            `Watchstreak verarbeitet oder ignoriert: ${event.chatterDisplayName}`,
          );
        }

        // Nur das höchste neu freigeschaltete Achievement ankündigen
        const highestUnlocked = newlyUnlocked.reduce(
          (highest, current) => {
            if (!highest || current.target > highest.target) {
              return current;
            }

            return highest;
          },
          null as (typeof newlyUnlocked)[number] | null,
        );

        if (highestUnlocked?.announceInTwitch) {
          await botApiClient.asUser(
            botTwitchId,
            async (userClient) => {
              await userClient.chat.sendChatMessage(
                channelTwitchId,
                `🐺 ${event.chatterDisplayName} hat das Achievement "${highestUnlocked.name}" freigeschaltet! 🎉`,
              );
            },
          );

          console.log(
            `Watchstreak-Achievement über Botwolfth angekündigt: ${event.chatterDisplayName} – ${highestUnlocked.name}`,
          );
        }
      } catch (error) {
        console.error(
          "Fehler bei der Verarbeitung einer Watchstreak:",
        );

        if (error instanceof Error) {
          console.error(error.message);
        }
      }
    },
  );

  console.log(
    "EventSub für Kanalpunkte und geteilte Watchstreaks wurde gestartet.",
  );

  return listener;
}
