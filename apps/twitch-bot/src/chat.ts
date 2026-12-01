
import { ChatClient } from "@twurple/chat";
import { authProvider } from "./auth.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { updateMessageAchievements } from "./achievements.js";

export const chatClient = new ChatClient({
  authProvider,
  channels: [config.twitch.channel],
});

chatClient.onConnect(() => {
  console.log(
    `WolfiAchievements ist mit dem Chat von ${config.twitch.channel} verbunden.`,
  );
});

chatClient.onDisconnect((manually, reason) => {
  console.log("Twitch-Chat-Verbindung getrennt.", {
    manually,
    reason,
  });
});

chatClient.onMessage(async (channel, user, message, msg) => {
  try {
    // Bot-Nachrichten ignorieren
    if (user.toLowerCase() === config.twitch.botUsername.toLowerCase()) {
      return;
    }

    // Aktiven Stream ermitteln
    const activeStream = await prisma.stream.findFirst({
      where: {
        endedAt: null,
        channel: {
          login: config.twitch.channel,
        },
      },
      orderBy: {
        startedAt: "desc",
      },
    });

    // Nachrichten außerhalb eines Streams vollständig ignorieren
    if (!activeStream) {
      return;
    }

    const twitchUserId = msg.userInfo.userId;

    if (!twitchUserId) {
      return;
    }

    // Zuschauer anlegen oder vorhandene Daten aktualisieren
    const twitchUser = await prisma.twitchUser.upsert({
      where: {
        twitchId: twitchUserId,
      },
      update: {
        username: user,
        displayName: msg.userInfo.displayName,
      },
      create: {
        twitchId: twitchUserId,
        username: user,
        displayName: msg.userInfo.displayName,
      },
    });

    // Nachrichtenanzahl pro Zuschauer und Stream erhöhen
    await prisma.chatActivity.upsert({
      where: {
        userId_streamId: {
          userId: twitchUser.id,
          streamId: activeStream.id,
        },
      },
      update: {
        messageCount: {
          increment: 1,
        },
      },
      create: {
        userId: twitchUser.id,
        streamId: activeStream.id,
        messageCount: 1,
      },
    });

    // Fortschritt aktualisieren und neue Achievements ermitteln
    const newlyUnlocked = await updateMessageAchievements(twitchUser.id);

    // Neue Achievements im Twitch-Chat ankündigen
    for (const achievement of newlyUnlocked) {
      if (!achievement.announceInTwitch) {
        continue;
      }

      await chatClient.say(
        channel,
        `🐺 ${msg.userInfo.displayName} hat das Achievement "${achievement.name}" freigeschaltet! 🎉`,
      );

      console.log(
        `Achievement freigeschaltet: ${user} - ${achievement.name}`,
      );
    }

    console.log(`Chat-Aktivität erfasst: ${user}`);
  } catch (error) {
    console.error("Fehler bei der Verarbeitung einer Chatnachricht:");

    if (error instanceof Error) {
      console.error(error.message);
    }
  }
});
