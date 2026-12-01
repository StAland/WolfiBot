
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const websiteDirectory = path.resolve(scriptDirectory, "..");

const inputPath = path.join(
  websiteDirectory,
  "src",
  "data",
  "ea-ubisoft-amazon-games.txt"
);

const outputPath = path.join(
  websiteDirectory,
  "src",
  "data",
  "ea-ubisoft-amazon-games.json"
);

const platformSections = {
  Amazon: "amazon",
  EA: "ea",
  Ubisoft: "ubisoft",
};

function normalizeName(name) {
  return name
    .normalize("NFC")
    .replace(/[™®©]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("de-DE");
}

function importGames() {
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Datei nicht gefunden: ${inputPath}`);
  }

  const content = fs.readFileSync(inputPath, "utf8");
  const lines = content.split(/\r?\n/);

  const games = new Map();
  let currentPlatform = null;
  let sectionCounts = {
    amazon: 0,
    ea: 0,
    ubisoft: 0,
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) continue;

    const sectionMatch = line.match(/^===\s*(Amazon|EA|Ubisoft)\s*\(\d+\)\s*===$/i);

    if (sectionMatch) {
      const sectionName = Object.keys(platformSections).find(
        (name) => name.toLowerCase() === sectionMatch[1].toLowerCase()
      );

      currentPlatform = platformSections[sectionName];
      continue;
    }

    if (line.startsWith("===")) {
      throw new Error(`Unbekannter Listenabschnitt: ${line}`);
    }

    if (!currentPlatform) {
      throw new Error(`Spiel ohne Plattformabschnitt: ${line}`);
    }

    const key = normalizeName(line);

    if (!key) continue;

    if (!games.has(key)) {
      games.set(key, {
        name: line,
        platforms: [],
      });
    }

    const game = games.get(key);

    if (!game.platforms.includes(currentPlatform)) {
      game.platforms.push(currentPlatform);
      sectionCounts[currentPlatform]++;
    }
  }

  const result = [...games.values()]
    .map((game) => ({
      ...game,
      platforms: game.platforms.sort(),
    }))
    .sort((a, b) =>
      a.name.localeCompare(b.name, "de-DE", {
        numeric: true,
        sensitivity: "base",
      })
    );

  fs.writeFileSync(
    outputPath,
    JSON.stringify(result, null, 2),
    "utf8"
  );

  console.log("\nEA-, Ubisoft- und Amazon-Import abgeschlossen!");
  console.log(`Amazon-Einträge: ${sectionCounts.amazon}`);
  console.log(`EA-Einträge: ${sectionCounts.ea}`);
  console.log(`Ubisoft-Einträge: ${sectionCounts.ubisoft}`);
  console.log(`Eindeutige Spiele: ${result.length}`);
  console.log(`Ausgabedatei: ${outputPath}`);
}

try {
  importGames();
} catch (error) {
  console.error("Fehler beim Import:", error);
  process.exitCode = 1;
}
