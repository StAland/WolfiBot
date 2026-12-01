
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const websiteDirectory = path.resolve(scriptDirectory, "..");

const dataDirectory = path.join(websiteDirectory, "src", "data");

const steamPath = path.join(dataDirectory, "steam-games.json");
const gamePassPath = path.join(dataDirectory, "gamepass-games.json");

const additionalGamesPath = path.join(
  dataDirectory,
  "ea-ubisoft-amazon-games.json"
);

const outputPath = path.join(dataDirectory, "games.json");

const validPlatforms = [
  "steam",
  "gamepass",
  "amazon",
  "ea",
  "ubisoft",
];

function normalizeName(name) {
  return name
    .normalize("NFC")
    .replace(/[™®©]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("de-DE");
}

function readGames(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Datei nicht gefunden: ${filePath}`);
  }

  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

  if (!Array.isArray(data)) {
    throw new Error(`Ungültiges Datenformat: ${filePath}`);
  }

  return data;
}

function mergeGames() {
  console.log("Lese Steam-Spiele ...");
  const steamGames = readGames(steamPath);

  console.log("Lese PC-Game-Pass-Spiele ...");
  const gamePassGames = readGames(gamePassPath);

  console.log("Lese Amazon-, EA- und Ubisoft-Spiele ...");
  const additionalGames = readGames(additionalGamesPath);

  const mergedGames = new Map();

  function addGame(name, platforms) {
    if (typeof name !== "string" || !name.trim()) {
      return;
    }

    const cleanName = name.trim();
    const key = normalizeName(cleanName);

    if (!mergedGames.has(key)) {
      mergedGames.set(key, {
        name: cleanName,
        platforms: [],
      });
    }

    const game = mergedGames.get(key);

    for (const platform of platforms) {
      if (!validPlatforms.includes(platform)) {
        throw new Error(
          `Unbekannte Plattform "${platform}" bei Spiel "${cleanName}"`
        );
      }

      if (!game.platforms.includes(platform)) {
        game.platforms.push(platform);
      }
    }
  }

  for (const game of steamGames) {
    addGame(game.name, ["steam"]);
  }

  for (const game of gamePassGames) {
    addGame(game.name, ["gamepass"]);
  }

  for (const game of additionalGames) {
    if (!Array.isArray(game.platforms)) {
      throw new Error(
        `Ungültige Plattformzuordnung bei Spiel "${game.name}"`
      );
    }

    addGame(game.name, game.platforms);
  }

  const games = [...mergedGames.values()]
    .map((game) => ({
      ...game,
      platforms: validPlatforms.filter((platform) =>
        game.platforms.includes(platform)
      ),
    }))
    .sort((a, b) =>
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

  const platformCounts = Object.fromEntries(
    validPlatforms.map((platform) => [
      platform,
      games.filter((game) => game.platforms.includes(platform)).length,
    ])
  );

  const multiplePlatforms = games.filter(
    (game) => game.platforms.length > 1
  ).length;

  console.log("\nSpielelisten-Zusammenführung abgeschlossen!");
  console.log(`Steam-Einträge: ${steamGames.length}`);
  console.log(`Game-Pass-Einträge: ${gamePassGames.length}`);
  console.log(`Amazon-/EA-/Ubisoft-Einträge: ${additionalGames.length}`);

  console.log("\nSpiele pro Plattform:");

  for (const platform of validPlatforms) {
    console.log(`${platform}: ${platformCounts[platform]}`);
  }

  console.log(`\nGesamtzahl eindeutiger Spiele: ${games.length}`);
  console.log(`Spiele auf mehreren Plattformen: ${multiplePlatforms}`);
  console.log(`Ausgabedatei: ${outputPath}`);
}

try {
  mergeGames();
} catch (error) {
  console.error("Fehler bei der Zusammenführung:", error);
  process.exitCode = 1;
}
