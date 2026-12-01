
import { initializeAuth } from "./auth.js";
import { chatClient } from "./chat.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { getChannelStream } from "./api.js";
import {
  saveStream,
  syncStreamCategory,
} from "./stream.js";

const POLLING_INTERVAL = 60_000;

async function closeStream(streamId: string) {
  const endedAt = new Date();

  await prisma.streamCategorySession.updateMany({
    where: {
      streamId,
      endedAt: null,
    },
    data: {
      endedAt,
    },
  });

  await prisma.stream.update({
    where: {
      id: streamId,
    },
    data: {
      endedAt,
    },
  });

  console.log(`Stream ${streamId} wurde beendet.`);
}

async function main() {
  console.log("WolfiAchievements Twitch-Bot wird gestartet...");

  try {
    const userId = await initializeAuth();

    console.log("Twitch-Authentifizierung erfolgreich!");
    console.log(`Bot-Twitch-ID: ${userId}`);

    const channel = await prisma.twitchChannel.findUnique({
      where: {
        login: config.twitch.channel,
      },
    });

    if (!channel) {
      throw new Error(
        `Twitch-Kanal ${config.twitch.channel} wurde nicht in der Datenbank gefunden.`,
      );
    }

    const channelId = channel.id;

    console.log("Twitch-Kanal erfolgreich aus der Datenbank geladen!");
    console.log(`Kanal: ${channel.displayName}`);
    console.log(`Twitch-Kanal-ID: ${channel.twitchId}`);

    let activeStream = await prisma.stream.findFirst({
      where: {
        channelId,
        endedAt: null,
      },
      orderBy: {
        startedAt: "desc",
      },
    });

    await chatClient.connect();

    console.log("Verbindung zum Twitch-Chat wird hergestellt...");

    async function checkStream() {
      const stream = await getChannelStream();

      if (!stream) {
        if (activeStream) {
          await closeStream(activeStream.id);
          activeStream = null;
        }

        console.log("Kanal ist aktuell OFFLINE.");
        return;
      }

      if (activeStream && activeStream.twitchId !== stream.id) {
        await closeStream(activeStream.id);
        activeStream = null;
      }

      const savedStream = await saveStream(stream, channelId);

      await syncStreamCategory(
        savedStream.id,
        stream.categoryId,
        stream.categoryName,
      );

      activeStream = savedStream;

      console.log("Stream ist LIVE!");
      console.log(`Stream-ID: ${stream.id}`);
      console.log(`Titel: ${stream.title}`);
      console.log(`Kategorie: ${stream.categoryName}`);
    }

    while (true) {
      try {
        await checkStream();
      } catch (error) {
        console.error("Fehler bei der Stream-Überwachung:");

        if (error instanceof Error) {
          console.error(error.message);
        }
      }

      await new Promise((resolve) =>
        setTimeout(resolve, POLLING_INTERVAL),
      );
    }
  } catch (error) {
    console.error("Twitch-Bot konnte nicht gestartet werden.");

    if (error instanceof Error) {
      console.error(error.message);
    }

    process.exitCode = 1;
  }
}

main();
