
"use server";

import { revalidatePath } from "next/cache";
import { hasPermission } from "@/lib/auth";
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

const MIN_GAME_DURATION = 15 * 60 * 1000;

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
      endsAt.getTime() - startsAt.getTime() < MIN_GAME_DURATION
    ) {
      return null;
    }

    games.push({
      name,
      startsAt,
      endsAt,
    });
  }

  // Der Stream beginnt exakt mit dem ersten Spiel.
  if (scheduledAt.getTime() !== games[0].startsAt.getTime()) {
    return null;
  }

  // Alle Spiele müssen direkt aufeinanderfolgen.
  for (let index = 1; index < games.length; index++) {
    const previousGame = games[index - 1];
    const currentGame = games[index];

    if (
      previousGame.endsAt.getTime() !==
      currentGame.startsAt.getTime()
    ) {
      return null;
    }
  }

  return {
    scheduledAt,
    title: input.title.trim(),
    description: input.description?.trim().slice(0, 2000) || null,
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
  const canCreate = await hasPermission("streamplan.create");

  if (!canCreate) {
    return { success: false, error: "Keine Berechtigung." };
  }

  const data = validateInput(input);

  if (!data) {
    return {
      success: false,
      error:
        "Bitte überprüfe deine Eingaben. Spiele müssen mindestens 15 Minuten dauern und lückenlos aufeinanderfolgen.",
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
  const canEdit = await hasPermission("streamplan.edit");

  if (!canEdit) {
    return { success: false, error: "Keine Berechtigung." };
  }

  const data = validateInput(input);

  if (!input.plannedStreamId || !data) {
    return {
      success: false,
      error:
        "Bitte überprüfe deine Eingaben. Spiele müssen mindestens 15 Minuten dauern und lückenlos aufeinanderfolgen.",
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

    await tx.plannedStreamGame.createMany({
      data: data.games.map((game) => ({
        ...game,
        plannedStreamId: existing.id,
      })),
    });
  });

  revalidateStreamplan();

  return { success: true };
}

export async function deletePlannedStream(
  plannedStreamId: string,
) {
  const canDelete = await hasPermission("streamplan.delete");

  if (!canDelete) {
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
  if (
    !plannedStreamId ||
    typeof isCancelled !== "boolean"
  ) {
    return {
      success: false,
      error: "Ungültige Eingabe.",
    };
  }

  const permission = isCancelled
    ? "streamplan.disable"
    : "streamplan.enable";

  const canChangeStatus = await hasPermission(permission);

  if (!canChangeStatus) {
    return { success: false, error: "Keine Berechtigung." };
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
