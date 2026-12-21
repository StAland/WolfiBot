import { prisma } from "./db.js";

interface TwitchStreamData {
  id: string;
  startDate: Date;
}

export async function saveStream(
  streamData: TwitchStreamData,
  channelId: string,
) {
  return prisma.stream.upsert({
    where: {
      twitchId: streamData.id,
    },
    update: {
      startedAt: streamData.startDate,
      endedAt: null,
    },
    create: {
      twitchId: streamData.id,
      startedAt: streamData.startDate,
      channelId,
    },
  });
}

export async function syncStreamTitle(
  streamId: string,
  title: string,
) {
  const latestSession = await prisma.streamTitleSession.findFirst({
    where: {
      streamId,
    },
    orderBy: {
      startedAt: "desc",
    },
  });

  // Titel hat sich nicht geändert
  if (
    latestSession &&
    latestSession.endedAt === null &&
    latestSession.title === title
  ) {
    return latestSession;
  }

  const detectedAt = new Date();

  // Vorherigen Titelabschnitt beenden
  if (latestSession && latestSession.endedAt === null) {
    await prisma.streamTitleSession.update({
      where: {
        id: latestSession.id,
      },
      data: {
        endedAt: detectedAt,
      },
    });
  }

  // Neuen Titelabschnitt anlegen
  return prisma.streamTitleSession.create({
    data: {
      streamId,
      title,
      startedAt: detectedAt,
    },
  });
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