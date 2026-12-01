
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const websiteDirectory = path.resolve(scriptDirectory, "..");

const dataDirectory = path.join(websiteDirectory, "src", "data");

const pcGamePassPath = path.join(
  dataDirectory,
  "gamepass-raw",
  "formattedGameProperties_pc_DE.json"
);

const eaPlayPath = path.join(dataDirectory, "ea-play-games.json");

const outputPath = path.join(dataDirectory, "gamepass-games.json");

function normalizeName(name) {
  return name
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("de-DE");
}

function readGames(filePath, propertyName) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Datei nicht gefunden: ${filePath}`);
  }

  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

  if (!Array.isArray(data)) {
    throw new Error(`Ungültiges Datenformat: ${filePath}`);
  }

  return data
    .map((game) => game[propertyName])
    .filter((name) => typeof name === "string" && name.trim());
}

function importGamePassGames() {
  console.log("Lese PC-Game-Pass-Daten ...");

  const pcGames = readGames(pcGamePassPath, "productTitle");

  console.log("Lese EA-Play-Daten ...");

  const eaPlayGames = readGames(eaPlayPath, "name");

  const uniqueGames = new Map();

  for (const name of [...pcGames, ...eaPlayGames]) {
    const cleanName = name.trim();
    const key = normalizeName(cleanName);

    if (!uniqueGames.has(key)) {
      uniqueGames.set(key, {
        name: cleanName,
      });
    }
  }

  const games = [...uniqueGames.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "de-DE", {
      numeric: true,
      sensitivity: "base",
    })
  );

  fs.writeFileSync(
    outputPath,
    JSON.stringify(games, null, 2),
    "utf8"
  );

  console.log("\nPC-Game-Pass-Import abgeschlossen!");
  console.log(`Microsoft-Katalog: ${pcGames.length}`);
  console.log(`EA-Play-Katalog: ${eaPlayGames.length}`);
  console.log(`Eindeutige Spiele: ${games.length}`);
  console.log(`Ausgabedatei: ${outputPath}`);
}

try {
  importGamePassGames();
} catch (error) {
  console.error("Fehler beim Game-Pass-Import:", error);
  process.exitCode = 1;
}
