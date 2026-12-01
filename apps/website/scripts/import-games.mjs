
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const websiteDirectory = path.resolve(scriptDirectory, "..");

const inputPath = path.join(
  websiteDirectory,
  "src",
  "data",
  "games.txt"
);

const outputPath = path.join(
  websiteDirectory,
  "src",
  "data",
  "steam-games.json"
);

if (!fs.existsSync(inputPath)) {
  console.error("Fehler: games.txt wurde nicht gefunden.");
  process.exit(1);
}

const content = fs.readFileSync(inputPath, "utf8");

const games = content
  .split(/\r?\n/)
  .map((name) => name.trim())
  .filter(Boolean);

function normalizeName(name) {
  return name
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("de-DE");
}

const uniqueGames = new Map();
const duplicates = [];

for (const name of games) {
  const key = normalizeName(name);

  if (uniqueGames.has(key)) {
    duplicates.push(name);
    continue;
  }

  uniqueGames.set(key, {
    name,
  });
}

const result = [...uniqueGames.values()].sort((a, b) =>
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

console.log("Steam-Spieleimport abgeschlossen!");
console.log(`Gefundene Einträge: ${games.length}`);
console.log(`Eindeutige Spiele: ${result.length}`);
console.log(`Entfernte Dopplungen: ${duplicates.length}`);
console.log(`Ausgabedatei: ${outputPath}`);

if (duplicates.length > 0) {
  console.log("\nErkannte Dopplungen:");

  for (const duplicate of duplicates) {
    console.log(`- ${duplicate}`);
  }
}
