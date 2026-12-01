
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
  // EventSub und Twitch-API für Ereignisse über Eiswolfth
  const channelApiClient = new ApiClient({
    authProvider: channelAuthProvider,
  });

  // Twitch-API für Chatnachrichten über Botwolfth
  const botApiClient = new ApiClient({
    authProvider,
  });

  // EventSub-WebSocket starten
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
        const twitchUser = await prisma.twitchUser.upsert({
          where: {
            twitchId: event.userId,
          },
          update: {
            username: event.userName,
            displayName: event.userDisplayName,
          },
          create: {
            twitchId: event.userId,
            username: event.userName,
            displayName: event.userDisplayName,
          },
        });

        const activeStream = await prisma.stream.findFirst({
          where: {
            channel: {
              twitchId: channelTwitchId,
            },
            endedAt: null,
          },
          orderBy: {
            startedAt: "desc",
          },
        });

        await prisma.channelPointRedemption.upsert({
          where: {
            id: event.id,
          },
          update: {
            status: event.status,
          },
          create: {
            id: event.id,
            userId: twitchUser.id,
            channelId: activeStream?.channelId ??
              (await prisma.twitchChannel.findUniqueOrThrow({
                where: {
                  twitchId: channelTwitchId,
                },
                select: {
                  id: true,
                },
              })).id,
            streamId: activeStream?.id ?? null,
            rewardId: event.rewardId,
            rewardTitle: event.rewardTitle,
            cost: event.rewardCost,
            status: event.status,
            redeemedAt: event.redemptionDate,
          },
        });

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
        const twitchUser = await prisma.twitchUser.upsert({
          where: {
            twitchId: event.chatterId,
          },
          update: {
            username: event.chatterName,
            displayName: event.chatterDisplayName,
          },
          create: {
            twitchId: event.chatterId,
            username: event.chatterName,
            displayName: event.chatterDisplayName,
          },
        });

        const newlyUnlocked =
          await updateWatchStreakAchievements(
            twitchUser.id,
            event.streakCount,
          );

        console.log(
          `Geteilte Watchstreak erfasst: ${event.chatterDisplayName} – ${event.streakCount} Streams`,
        );

        // Neue Achievements ausschließlich über Botwolfth ankündigen
        for (const achievement of newlyUnlocked) {
          if (!achievement.announceInTwitch) {
            continue;
          }

          await botApiClient.asUser(
            botTwitchId,
            async (userClient) => {
              await userClient.chat.sendChatMessage(
                channelTwitchId,
                `🐺 ${event.chatterDisplayName} hat das Achievement "${achievement.name}" freigeschaltet! 🎉`,
              );
            },
          );

          console.log(
            `Watchstreak-Achievement über Botwolfth angekündigt: ${event.chatterDisplayName} – ${achievement.name}`,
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
