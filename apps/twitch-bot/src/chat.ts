
import { ChatClient } from "@twurple/chat";
import { authProvider } from "./auth.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { updateMessageAchievements } from "./achievements.js";
import {
  optInTwitchUser,
  optOutTwitchUser,
} from "./privacy/opt-out.js";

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

    const twitchUserId = msg.userInfo.userId;

    if (!twitchUserId) {
      return;
    }

    // Opt-out-Befehle unabhängig vom Streamstatus verarbeiten
    const command = message.trim().toLowerCase();

    if (command === "!achievements off") {
      await optOutTwitchUser(twitchUserId);

      await chatClient.say(
        channel,
        `🐺 ${msg.userInfo.displayName}: Deine Achievement-Datenerfassung wurde deaktiviert. Deine bisherigen persönlichen Daten wurden gelöscht.`,
      );

      console.log(`Achievement-Opt-out aktiviert: ${twitchUserId}`);
      return;
    }

    if (command === "!achievements on") {
      await optInTwitchUser(
        twitchUserId,
        user,
        msg.userInfo.displayName,
      );

      await chatClient.say(
        channel,
        `🐺 ${msg.userInfo.displayName}: Deine Teilnahme am Achievement-System ist wieder aktiviert. Du startest ohne alte Fortschritte.`,
      );

      console.log(`Achievement-Opt-in aktiviert: ${twitchUserId}`);
      return;
    }

    // Nachrichtenaktivität und Achievement-Fortschritt atomar verarbeiten
    const newlyUnlocked = await prisma.$transaction(async (tx) => {
      // Nutzer anlegen, falls er noch nicht existiert.
      await tx.twitchUser.upsert({
        where: {
          twitchId: twitchUserId,
        },
        update: {},
        create: {
          twitchId: twitchUserId,
          username: user,
          displayName: msg.userInfo.displayName,
        },
      });

      // Nutzerzeile sperren und aktuellen Opt-out-Status lesen.
      const users = await tx.$queryRaw<
        { id: string; achievementsOptOut: boolean }[]
      >`
        SELECT id, "achievementsOptOut"
        FROM "TwitchUser"
        WHERE "twitchId" = ${twitchUserId}
        FOR UPDATE
      `;

      const twitchUser = users[0];

      if (!twitchUser || twitchUser.achievementsOptOut) {
        return [];
      }

      // Aktiven Stream ermitteln
      const activeStream = await tx.stream.findFirst({
        where: {
          endedAt: null,
          channel: {
            login: config.twitch.channel,
          },
        },
        orderBy: {
          startedAt: "desc",
        },
        select: {
          id: true,
        },
      });

      if (!activeStream) {
        return [];
      }

      // Profil aktualisieren
      await tx.twitchUser.update({
        where: {
          id: twitchUser.id,
        },
        data: {
          username: user,
          displayName: msg.userInfo.displayName,
        },
      });

      // Nachrichtenanzahl pro Zuschauer und Stream erhöhen
      await tx.chatActivity.upsert({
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

      // Achievement-Fortschritt innerhalb derselben Transaktion aktualisieren
      return updateMessageAchievements(twitchUser.id, tx);
    });

    // Neue Achievements erst nach erfolgreichem Commit ankündigen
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

    if (newlyUnlocked.length > 0) {
      console.log(`Neue Achievements für ${user}: ${newlyUnlocked.length}`);
    }

    console.log(`Chat-Aktivität verarbeitet: ${user}`);
  } catch (error) {
    console.error("Fehler bei der Verarbeitung einer Chatnachricht:");

    if (error instanceof Error) {
      console.error(error.message);
    }
  }
});
