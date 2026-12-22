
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

type ActionResult =
  | { success: true }
  | { success: false; error: string };

const MIN_GAME_DURATION = 15 * 60 * 1000;
const MIN_WEEK_INTERVAL = 6 * 24 * 60 * 60 * 1000 + 23 * 60 * 60 * 1000;
const MAX_WEEK_INTERVAL = 7 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000;
const MAX_GAMES = 30;
const MAX_SERIES_STREAMS = 53;
const MAX_TITLE_LENGTH = 150;
const MAX_GAME_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_ID_LENGTH = 128;

function isObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function validateId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= MAX_ID_LENGTH
  );
}

function validateText(
  value: unknown,
  maxLength: number,
  required = true,
): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const trimmed = value.trim();

  if (required && trimmed.length === 0) {
    return false;
  }

  return trimmed.length <= maxLength;
}

function validateDate(value: unknown): Date | null {
  if (
    typeof value !== "string" ||
    value.trim().length === 0
  ) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function validateInput(input: unknown) {
  if (!isObject(input)) {
    return null;
  }

  if (
    !validateText(input.title, MAX_TITLE_LENGTH) ||
    !validateText(
      input.description,
      MAX_DESCRIPTION_LENGTH,
      false,
    ) ||
    !Array.isArray(input.games) ||
    input.games.length < 1 ||
    input.games.length > MAX_GAMES
  ) {
    return null;
  }

  const scheduledAt = validateDate(input.scheduledAt);

  if (!scheduledAt) {
    return null;
  }

  const games: {
    name: string;
    startsAt: Date;
    endsAt: Date;
  }[] = [];

  for (const game of input.games) {
    if (!isObject(game)) {
      return null;
    }

    if (!validateText(game.name, MAX_GAME_NAME_LENGTH)) {
      return null;
    }

    const startsAt = validateDate(game.startsAt);
    const endsAt = validateDate(game.endsAt);

    if (!startsAt || !endsAt) {
      return null;
    }

    if (
      endsAt.getTime() - startsAt.getTime() <
      MIN_GAME_DURATION
    ) {
      return null;
    }

    games.push({
      name: game.name.trim(),
      startsAt,
      endsAt,
    });
  }

  if (scheduledAt.getTime() !== games[0].startsAt.getTime()) {
    return null;
  }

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
    description: input.description.trim() || null,
    games,
  };
}

function revalidateStreamplan() {
  revalidatePath("/admin/streamplan");
  revalidatePath("/streamplan");
}

function invalidInputResponse(): ActionResult {
  return {
    success: false,
    error:
      "Bitte überprüfe deine Eingaben. Spiele müssen mindestens 15 Minuten dauern und lückenlos aufeinanderfolgen.",
  };
}

export async function createPlannedStream(
  input: PlannedStreamInput,
): Promise<ActionResult> {
  const data = validateInput(input);

  if (!data) {
    return invalidInputResponse();
  }

  const canCreate = await hasPermission("streamplan.create");

  if (!canCreate) {
    return { success: false, error: "Keine Berechtigung." };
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

export async function createPlannedStreamSeries(
  inputs: unknown,
): Promise<ActionResult> {
  if (
    !Array.isArray(inputs) ||
    inputs.length < 2 ||
    inputs.length > MAX_SERIES_STREAMS
  ) {
    return {
      success: false,
      error: "Die wöchentliche Serie muss zwischen 2 und 53 Terminen enthalten.",
    };
  }

  const validatedStreams = inputs.map(validateInput);

  if (validatedStreams.some((stream) => stream === null)) {
    return invalidInputResponse();
  }

  const streams = validatedStreams.filter(
    (stream): stream is NonNullable<typeof stream> => stream !== null,
  );

  const firstStream = streams[0];

  for (let index = 1; index < streams.length; index++) {
    const previous = streams[index - 1];
    const current = streams[index];
    const interval =
      current.scheduledAt.getTime() -
      previous.scheduledAt.getTime();

    if (
      interval < MIN_WEEK_INTERVAL ||
      interval > MAX_WEEK_INTERVAL ||
      current.title !== firstStream.title ||
      current.description !== firstStream.description ||
      current.games.length !== firstStream.games.length
    ) {
      return {
        success: false,
        error: "Die Serientermine sind ungültig oder nicht wöchentlich.",
      };
    }

    for (let gameIndex = 0; gameIndex < current.games.length; gameIndex++) {
      if (
        current.games[gameIndex].name !==
        firstStream.games[gameIndex].name
      ) {
        return {
          success: false,
          error: "Die Spiele müssen bei allen Serienterminen übereinstimmen.",
        };
      }
    }
  }

  const canCreate = await hasPermission("streamplan.create");

  if (!canCreate) {
    return { success: false, error: "Keine Berechtigung." };
  }

  await prisma.$transaction(async (tx) => {
    for (const stream of streams) {
      await tx.plannedStream.create({
        data: {
          scheduledAt: stream.scheduledAt,
          title: stream.title,
          description: stream.description,
          games: {
            create: stream.games,
          },
        },
      });
    }
  });

  revalidateStreamplan();

  return { success: true };
}

export async function updatePlannedStream(
  input: UpdatePlannedStreamInput,
): Promise<ActionResult> {
  if (!isObject(input) || !validateId(input.plannedStreamId)) {
    return invalidInputResponse();
  }

  const data = validateInput(input);

  if (!data) {
    return invalidInputResponse();
  }

  const canEdit = await hasPermission("streamplan.edit");

  if (!canEdit) {
    return { success: false, error: "Keine Berechtigung." };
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
): Promise<ActionResult> {
  if (!validateId(plannedStreamId)) {
    return {
      success: false,
      error: "Ungültiger Streamplan.",
    };
  }

  const canDelete = await hasPermission("streamplan.delete");

  if (!canDelete) {
    return { success: false, error: "Keine Berechtigung." };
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
): Promise<ActionResult> {
  if (
    !validateId(plannedStreamId) ||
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
