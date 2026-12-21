
"use server";

import { revalidatePath } from "next/cache";
import { hasPermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface UpdateAchievementInput {
  achievementId: string;
  name: string;
  description: string;
  target: number;
  isActive: boolean;
  showOnProfile: boolean;
  announceInTwitch: boolean;
  announceInDiscord: boolean;
}

interface CreateAchievementInput {
  groupId: string;
  name: string;
  description: string;
  target: number;
}

interface UpdateAchievementGroupInput {
  groupId: string;
  name: string;
  description: string;
}

const MAX_ID_LENGTH = 128;
const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_TARGET = 2_147_483_647;

function isObject(
  value: unknown,
): value is Record<string, unknown> {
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

  if (required && !trimmed) {
    return false;
  }

  return trimmed.length <= maxLength;
}

function validateTarget(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= MAX_TARGET
  );
}

function validateBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

function validateUpdateAchievementInput(
  input: unknown,
): input is UpdateAchievementInput {
  if (!isObject(input)) {
    return false;
  }

  return (
    validateId(input.achievementId) &&
    validateText(input.name, MAX_NAME_LENGTH) &&
    validateText(input.description, MAX_DESCRIPTION_LENGTH) &&
    validateTarget(input.target) &&
    validateBoolean(input.isActive) &&
    validateBoolean(input.showOnProfile) &&
    validateBoolean(input.announceInTwitch) &&
    validateBoolean(input.announceInDiscord)
  );
}

function validateCreateAchievementInput(
  input: unknown,
): input is CreateAchievementInput {
  if (!isObject(input)) {
    return false;
  }

  return (
    validateId(input.groupId) &&
    validateText(input.name, MAX_NAME_LENGTH) &&
    validateText(input.description, MAX_DESCRIPTION_LENGTH) &&
    validateTarget(input.target)
  );
}

function validateUpdateAchievementGroupInput(
  input: unknown,
): input is UpdateAchievementGroupInput {
  if (!isObject(input)) {
    return false;
  }

  return (
    validateId(input.groupId) &&
    validateText(input.name, MAX_NAME_LENGTH) &&
    validateText(
      input.description,
      MAX_DESCRIPTION_LENGTH,
      false,
    )
  );
}

export async function updateAchievement(
  input: UpdateAchievementInput,
) {
  if (!validateUpdateAchievementInput(input)) {
    return {
      success: false,
      error: "Bitte überprüfe deine Eingaben.",
    };
  }

  const canEdit = await hasPermission("achievements.edit");

  if (!canEdit) {
    return {
      success: false,
      error: "Keine Berechtigung.",
    };
  }

  const name = input.name.trim();
  const description = input.description.trim();
  const target = input.target;

  const channel = await prisma.twitchChannel.findUnique({
    where: {
      login: "eiswolfth",
    },
    select: {
      id: true,
    },
  });

  if (!channel) {
    return {
      success: false,
      error: "Twitch-Kanal nicht gefunden.",
    };
  }

  const existingAchievement =
    await prisma.achievement.findFirst({
      where: {
        id: input.achievementId,
        channelId: channel.id,
      },
      select: {
        id: true,
        groupId: true,
        isActive: true,
      },
    });

  if (!existingAchievement) {
    return {
      success: false,
      error: "Achievement nicht gefunden.",
    };
  }

  if (input.isActive !== existingAchievement.isActive) {
    const permission = input.isActive
      ? "achievements.enable"
      : "achievements.disable";

    const canChangeStatus = await hasPermission(permission);

    if (!canChangeStatus) {
      return {
        success: false,
        error: "Keine Berechtigung.",
      };
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.achievement.update({
      where: {
        id: existingAchievement.id,
      },
      data: {
        name,
        description,
        target,
        isActive: input.isActive,
        showOnProfile: input.showOnProfile,
        announceInTwitch: input.announceInTwitch,
        announceInDiscord: input.announceInDiscord,
      },
    });

    if (!existingAchievement.groupId) {
      return;
    }

    const achievements = await tx.achievement.findMany({
      where: {
        groupId: existingAchievement.groupId,
        channelId: channel.id,
      },
      orderBy: [
        {
          target: "asc",
        },
        {
          sortOrder: "asc",
        },
      ],
      select: {
        id: true,
      },
    });

    for (const [index, achievement] of
      achievements.entries()) {
      await tx.achievement.update({
        where: {
          id: achievement.id,
        },
        data: {
          sortOrder: index,
        },
      });
    }
  });

  revalidatePath("/admin/achievements");

  return {
    success: true,
  };
}

export async function updateAchievementGroup(
  input: UpdateAchievementGroupInput,
) {
  if (!validateUpdateAchievementGroupInput(input)) {
    return {
      success: false,
      error: "Bitte überprüfe deine Eingaben.",
    };
  }

  const canEdit = await hasPermission("achievements.edit");

  if (!canEdit) {
    return {
      success: false,
      error: "Keine Berechtigung.",
    };
  }

  const name = input.name.trim();
  const description = input.description.trim();

  const channel = await prisma.twitchChannel.findUnique({
    where: {
      login: "eiswolfth",
    },
    select: {
      id: true,
    },
  });

  if (!channel) {
    return {
      success: false,
      error: "Twitch-Kanal nicht gefunden.",
    };
  }

  const result = await prisma.achievementGroup.updateMany({
    where: {
      id: input.groupId,
      channelId: channel.id,
    },
    data: {
      name,
      description: description || null,
    },
  });

  if (result.count !== 1) {
    return {
      success: false,
      error: "Kategorie nicht gefunden.",
    };
  }

  revalidatePath("/admin/achievements");

  return {
    success: true,
  };
}

export async function createAchievement(
  input: CreateAchievementInput,
) {
  if (!validateCreateAchievementInput(input)) {
    return {
      success: false,
      error: "Bitte überprüfe deine Eingaben.",
    };
  }

  const canCreate = await hasPermission("achievements.create");

  if (!canCreate) {
    return {
      success: false,
      error: "Keine Berechtigung.",
    };
  }

  const name = input.name.trim();
  const description = input.description.trim();
  const target = input.target;

  const channel = await prisma.twitchChannel.findUnique({
    where: {
      login: "eiswolfth",
    },
    select: {
      id: true,
    },
  });

  if (!channel) {
    return {
      success: false,
      error: "Twitch-Kanal nicht gefunden.",
    };
  }

  const group = await prisma.achievementGroup.findFirst({
    where: {
      id: input.groupId,
      channelId: channel.id,
    },
    select: {
      id: true,
    },
  });

  if (!group) {
    return {
      success: false,
      error: "Kategorie nicht gefunden.",
    };
  }

  const baseCode =
    name
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "achievement";

  let code = baseCode;
  let suffix = 2;

  while (
    await prisma.achievement.findFirst({
      where: {
        channelId: channel.id,
        code,
      },
      select: {
        id: true,
      },
    })
  ) {
    code = `${baseCode}-${suffix}`;
    suffix++;
  }

  await prisma.$transaction(async (tx) => {
    const existingAchievements =
      await tx.achievement.findMany({
        where: {
          groupId: group.id,
          channelId: channel.id,
        },
        orderBy: [
          {
            target: "asc",
          },
          {
            sortOrder: "asc",
          },
        ],
        select: {
          id: true,
          target: true,
          sortOrder: true,
        },
      });

    const newAchievement = await tx.achievement.create({
      data: {
        channelId: channel.id,
        groupId: group.id,
        code,
        name,
        description,
        target,
        isActive: true,
        sortOrder: existingAchievements.length,
      },
      select: {
        id: true,
        target: true,
        sortOrder: true,
      },
    });

    const sortedAchievements = [
      ...existingAchievements,
      newAchievement,
    ].sort((a, b) => {
      if (a.target !== b.target) {
        return a.target - b.target;
      }

      return a.sortOrder - b.sortOrder;
    });

    for (const [index, achievement] of
      sortedAchievements.entries()) {
      await tx.achievement.update({
        where: {
          id: achievement.id,
        },
        data: {
          sortOrder: index,
        },
      });
    }
  });

  revalidatePath("/admin/achievements");

  return {
    success: true,
  };
}
