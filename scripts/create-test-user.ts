
import { config } from "dotenv";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

// .env aus dem Hauptverzeichnis laden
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
  const user = await prisma.twitchUser.upsert({
    where: {
      twitchId: "test-eiswolfth-001",
    },
    update: {
      username: "eiswolfth",
      displayName: "Eiswolfth",
    },
    create: {
      twitchId: "test-eiswolfth-001",
      username: "eiswolfth",
      displayName: "Eiswolfth",
    },
  });

  console.log("Benutzer erfolgreich angelegt:");
  console.log(user);
}

main()
  .catch((error) => {
    console.error("Fehler beim Anlegen des Benutzers:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
