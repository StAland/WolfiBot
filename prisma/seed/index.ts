import { config } from "dotenv";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client.js";
import { achievementGroups } from "./achievements.js";


config({
  path: path.resolve(process.cwd(), ".env"),
});

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL wurde nicht gefunden.");
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,
});

const prisma = new PrismaClient({
  adapter,
});



async function main() {
  const channel = await prisma.twitchChannel.upsert({
    where: {
        login: "eiswolfth",
    },
    update: {
        displayName: "Eiswolfth",
    },
    create: {
        twitchId: "test-eiswolfth-channel-001",
        login: "eiswolfth",
        displayName: "Eiswolfth",
    },
    });

  for (const groupData of achievementGroups) {
    const group = await prisma.achievementGroup.upsert({
      where: {
        channelId_code: {
          channelId: channel.id,
          code: groupData.code,
        },
      },
      update: {
        name: groupData.name,
        description: groupData.description,
        sortOrder: groupData.sortOrder,
      },
      create: {
        channelId: channel.id,
        code: groupData.code,
        name: groupData.name,
        description: groupData.description,
        sortOrder: groupData.sortOrder,
      },
    });

    for (const achievementData of groupData.achievements) {
      await prisma.achievement.upsert({
        where: {
          channelId_code: {
            channelId: channel.id,
            code: achievementData.code,
          },
        },
        update: {
          groupId: group.id,
          name: achievementData.name,
          description: achievementData.description,
          type: achievementData.type,
          target: achievementData.target,
          sortOrder: achievementData.sortOrder,
        },
        create: {
          channelId: channel.id,
          groupId: group.id,
          code: achievementData.code,
          name: achievementData.name,
          description: achievementData.description,
          type: achievementData.type,
          target: achievementData.target,
          sortOrder: achievementData.sortOrder,
        },
      });
    }
  }

  console.log("Achievement-Gruppen und Level wurden erfolgreich gespeichert.");
}

main()
  .catch((error) => {
    console.error("Fehler beim Eintragen der Achievements:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
