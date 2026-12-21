
"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface PlannedStreamGameInput {
  name: string;
  startsAt: string;
  endsAt: string;
}

interface PlannedStreamInput {
  scheduledAt: string;
  title: string;
  description: string;
  games: PlannedStreamGameInput[];
}

interface UpdatePlannedStreamInput extends PlannedStreamInput {
  plannedStreamId: string;
}

function validateInput(input: PlannedStreamInput) {
  const scheduledAt = new Date(input.scheduledAt);

  if (
    !input.title?.trim() ||
    input.title.trim().length > 150 ||
    Number.isNaN(scheduledAt.getTime()) ||
    !Array.isArray(input.games) ||
    input.games.length < 1 ||
    input.games.length > 30
  ) {
    return null;
  }

  const games = [];

  for (const game of input.games) {
    const name = game.name?.trim();
    const startsAt = new Date(game.startsAt);
    const endsAt = new Date(game.endsAt);

    if (
      !name ||
      name.length > 100 ||
      Number.isNaN(startsAt.getTime()) ||
      Number.isNaN(endsAt.getTime()) ||
      endsAt <= startsAt
    ) {
      return null;
    }

    games.push({
      name,
      startsAt,
      endsAt,
    });
  }

  return {
    scheduledAt,
    title: input.title.trim(),
    description: input.description.trim().slice(0, 2000) || null,
    games,
  };
}

function revalidateStreamplan() {
  revalidatePath("/admin/streamplan");
  revalidatePath("/streamplan");
}

export async function createPlannedStream(
  input: PlannedStreamInput,
) {
  const admin = await requireAdmin();

  if (!admin) {
    return { success: false, error: "Keine Berechtigung." };
  }

  const data = validateInput(input);

  if (!data) {
    return {
      success: false,
      error: "Bitte überprüfe deine Eingaben und Spielzeiten.",
    };
  }

  await prisma.plannedStream.create({
    data: {
      scheduledAt: data.scheduledAt,
      title: data.title,
      description: data.description,
      games: {
        create: data.games,
      },
    },
  });

  revalidateStreamplan();

  return { success: true };
}

export async function updatePlannedStream(
  input: UpdatePlannedStreamInput,
) {
  const admin = await requireAdmin();

  if (!admin) {
    return { success: false, error: "Keine Berechtigung." };
  }

  const data = validateInput(input);

  if (!input.plannedStreamId || !data) {
    return {
      success: false,
      error: "Bitte überprüfe deine Eingaben.",
    };
  }

  const existing = await prisma.plannedStream.findUnique({
    where: { id: input.plannedStreamId },
    select: { id: true },
  });

  if (!existing) {
    return {
      success: false,
      error: "Streamplan nicht gefunden.",
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.plannedStream.update({
      where: { id: existing.id },
      data: {
        scheduledAt: data.scheduledAt,
        title: data.title,
        description: data.description,
      },
    });

    await tx.plannedStreamGame.deleteMany({
      where: { plannedStreamId: existing.id },
    });

    if (data.games.length > 0) {
      await tx.plannedStreamGame.createMany({
        data: data.games.map((game) => ({
          ...game,
          plannedStreamId: existing.id,
        })),
      });
    }
  });

  revalidateStreamplan();

  return { success: true };
}

export async function deletePlannedStream(
  plannedStreamId: string,
) {
  const admin = await requireAdmin();

  if (!admin) {
    return { success: false, error: "Keine Berechtigung." };
  }

  if (!plannedStreamId) {
    return {
      success: false,
      error: "Ungültiger Streamplan.",
    };
  }

  const result = await prisma.plannedStream.deleteMany({
    where: { id: plannedStreamId },
  });

  if (result.count !== 1) {
    return {
      success: false,
      error: "Streamplan nicht gefunden.",
    };
  }

  revalidateStreamplan();

  return { success: true };
}

export async function cancelPlannedStream(
  plannedStreamId: string,
  isCancelled: boolean,
) {
  const admin = await requireAdmin();

  if (!admin) {
    return { success: false, error: "Keine Berechtigung." };
  }

  if (
    !plannedStreamId ||
    typeof isCancelled !== "boolean"
  ) {
    return {
      success: false,
      error: "Ungültige Eingabe.",
    };
  }

  const result = await prisma.plannedStream.updateMany({
    where: { id: plannedStreamId },
    data: { isCancelled },
  });

  if (result.count !== 1) {
    return {
      success: false,
      error: "Streamplan nicht gefunden.",
    };
  }

  revalidateStreamplan();

  return { success: true };
}
