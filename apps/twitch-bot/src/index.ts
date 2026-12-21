
import {
  initializeAuth,
  initializeChannelAuth,
} from "./auth.js";
import { chatClient } from "./chat.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import {
  getChannelStream,
  getChannelUser,
} from "./api.js";
import { startChannelPointEventSub } from "./eventsub.js";
import {
  saveStream,
  syncStreamCategory,
  syncStreamTitle,
} from "./stream.js";
import { syncMissingProfileImages } from "./profile-sync.js";

const POLLING_INTERVAL = 60_000;
const PROFILE_SYNC_INTERVAL = 24 * 60 * 60 * 1000;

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

  await prisma.streamTitleSession.updateMany({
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

    // Twitch-Profilbilder beim Start synchronisieren
    try {
      await syncMissingProfileImages();
    } catch (error) {
      console.error(
        "Twitch-Profilbilder konnten nicht synchronisiert werden:",
        error,
      );
    }

    // Twitch-Kanal über die Twitch-API ermitteln
    const twitchChannel = await getChannelUser();

    // Twitch-Kanal in Supabase anlegen oder aktualisieren
    const channel = await prisma.twitchChannel.upsert({
      where: {
        twitchId: twitchChannel.twitchId,
      },
      update: {
        login: twitchChannel.login,
        displayName: twitchChannel.displayName,
      },
      create: {
        twitchId: twitchChannel.twitchId,
        login: twitchChannel.login,
        displayName: twitchChannel.displayName,
      },
    });

    const channelId = channel.id;

    console.log("Twitch-Kanal erfolgreich in Supabase geladen!");
    console.log(`Kanal: ${channel.displayName}`);
    console.log(`Twitch-Kanal-ID: ${channel.twitchId}`);

    // EventSub starten, wenn Eiswolfth seinen Kanal autorisiert hat
    try {
      const channelUserId = await initializeChannelAuth(channel.id);

      if (channelUserId !== channel.twitchId) {
        throw new Error(
          "Der Twitch-Token gehört nicht zum konfigurierten Kanal Eiswolfth.",
        );
      }

      await startChannelPointEventSub(channel.twitchId, userId);
    } catch (error) {
      console.error(
        "EventSub für Kanalpunkte konnte nicht gestartet werden:",
      );

      if (error instanceof Error) {
        console.error(error.message);
      }

      console.log(
        "Die Stream- und Chatüberwachung wird trotzdem fortgesetzt.",
      );
    }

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

    // Zeitpunkt der letzten Profilbild-Synchronisierung
    let lastProfileSync = Date.now();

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

      const savedStream = await saveStream(
        {
          id: stream.id,
          startDate: stream.startDate,
        },
        channelId,
      );

      await syncStreamTitle(
        savedStream.id, 
        stream.title,
        stream.startDate,);

      await syncStreamCategory(
        savedStream.id,
        stream.categoryId,
        stream.categoryName,
        stream.startDate,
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

      // Twitch-Profilbilder alle 24 Stunden synchronisieren
      if (Date.now() - lastProfileSync >= PROFILE_SYNC_INTERVAL) {
        try {
          console.log(
            "Starte planmäßige Twitch-Profilbild-Synchronisierung...",
          );

          await syncMissingProfileImages();

          lastProfileSync = Date.now();
        } catch (error) {
          console.error(
            "Fehler bei der planmäßigen Profilbild-Synchronisierung:",
            error,
          );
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
