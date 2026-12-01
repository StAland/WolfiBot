
import { prisma } from "./db.js";

interface TwitchStreamData {
  id: string;
  title: string;
  startDate: Date;
}

export async function saveStream(
  streamData: TwitchStreamData,
  channelId: string,
) {
  const stream = await prisma.stream.upsert({
    where: {
      twitchId: streamData.id,
    },
    update: {
      title: streamData.title,
      startedAt: streamData.startDate,
      endedAt: null,
    },
    create: {
      twitchId: streamData.id,
      title: streamData.title,
      startedAt: streamData.startDate,
      channelId,
    },
  });

  return stream;
}

export async function syncStreamCategory(
  streamId: string,
  categoryId: string | null,
  categoryName: string,
) {
  const latestSession = await prisma.streamCategorySession.findFirst({
    where: {
      streamId,
    },
    orderBy: {
      startedAt: "desc",
    },
  });

  // Kategorie hat sich nicht geändert
  if (
    latestSession &&
    latestSession.endedAt === null &&
    latestSession.categoryId === categoryId &&
    latestSession.categoryName === categoryName
  ) {
    return latestSession;
  }

  const detectedAt = new Date();

  // Vorherigen Kategorieabschnitt beenden
  if (latestSession && latestSession.endedAt === null) {
    await prisma.streamCategorySession.update({
      where: {
        id: latestSession.id,
      },
      data: {
        endedAt: detectedAt,
      },
    });
  }

  // Neuen Kategorieabschnitt anlegen
  return prisma.streamCategorySession.create({
    data: {
      streamId,
      categoryId,
      categoryName,
      startedAt: detectedAt,
    },
  });
}
