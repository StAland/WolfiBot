
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const websiteDirectory = path.resolve(scriptDirectory, "..");

const outputPath = path.join(
  websiteDirectory,
  "src",
  "data",
  "ea-play-games.json"
);

const url =
  "https://www.pcgamingwiki.com/w/api.php?action=parse&page=List_of_EA_Play_games&prop=text&format=json";

function decodeHtmlEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function normalizeName(name) {
  return name
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("de-DE");
}

async function importEaPlayGames() {
  console.log("Lade EA-Play-Spieleliste von PCGamingWiki ...");

  const response = await fetch(url);

  console.log("HTTP-Status:", response.status);

  if (!response.ok) {
    throw new Error(`PCGamingWiki antwortete mit HTTP ${response.status}`);
  }

  const data = await response.json();
  const html = data.parse?.text?.["*"];

  if (!html) {
    throw new Error("Kein HTML in der API-Antwort gefunden.");
  }

  const rows = [
    ...html.matchAll(
      /<tr class="template-infotable-body table-origin-body-row">([\s\S]*?)<\/tr>/g
    ),
  ];

  const uniqueGames = new Map();

  for (const [, row] of rows) {
    const rawName = row.match(
      /<th[^>]*class="table-origin-body-game"[^>]*><a[^>]*title="([^"]+)"/
    )?.[1];

    const included =
      /<td data-sort-value="true" class="table-origin-body-EAPlay-Origin"/.test(
        row
      );

    if (!rawName || !included) {
      continue;
    }

    const name = decodeHtmlEntities(rawName);
    const key = normalizeName(name);

    if (!uniqueGames.has(key)) {
      uniqueGames.set(key, { name });
    }
  }

  const games = [...uniqueGames.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "de-DE", {
      numeric: true,
      sensitivity: "base",
    })
  );

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });

  fs.writeFileSync(
    outputPath,
    JSON.stringify(games, null, 2),
    "utf8"
  );

  console.log("\nEA-Play-Import abgeschlossen!");
  console.log(`Gefundene Tabellenzeilen: ${rows.length}`);
  console.log(`Normale EA-Play-Spiele: ${games.length}`);
  console.log(`Ausgabedatei: ${outputPath}`);
}

importEaPlayGames().catch((error) => {
  console.error("Fehler beim EA-Play-Import:", error);
  process.exitCode = 1;
});
