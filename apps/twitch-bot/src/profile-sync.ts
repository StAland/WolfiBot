
import { prisma } from "./db.js";
import { getTwitchUserProfileImages } from "./api.js";

const BATCH_SIZE = 100;

/**
 * Synchronisiert Twitch-Profilbilder aller Nutzer.
 *
 * - Ergänzt fehlende Profilbilder.
 * - Aktualisiert geänderte Profilbilder.
 * - Überspringt Nutzer mit aktivem Opt-out.
 */
export async function syncMissingProfileImages(): Promise<void> {
  const users = await prisma.twitchUser.findMany({
    where: {
      achievementsOptOut: false,
    },
    select: {
      id: true,
      twitchId: true,
      profileImageUrl: true,
    },
  });

  if (users.length === 0) {
    console.log("Keine Nutzer für die Profilbild-Synchronisierung gefunden.");
    return;
  }

  console.log(
    `Prüfe Twitch-Profilbilder für ${users.length} Nutzer...`,
  );

  let updatedCount = 0;
  let unchangedCount = 0;

  for (let i = 0; i < users.length; i += BATCH_SIZE) {
    const batch = users.slice(i, i + BATCH_SIZE);
    const twitchIds = batch.map((user) => user.twitchId);

    try {
      const profileImages =
        await getTwitchUserProfileImages(twitchIds);

      for (const user of batch) {
        const profileImageUrl = profileImages.get(user.twitchId);

        if (!profileImageUrl) {
          continue;
        }

        if (profileImageUrl === user.profileImageUrl) {
          unchangedCount++;
          continue;
        }

        const result = await prisma.twitchUser.updateMany({
          where: {
            id: user.id,
            achievementsOptOut: false,
          },
          data: {
            profileImageUrl,
          },
        });

        updatedCount += result.count;
      }
    } catch (error) {
      console.error(
        "Fehler bei der Synchronisierung eines Profilbild-Batches:",
        error,
      );
    }
  }

  console.log("Profilbild-Synchronisierung abgeschlossen.");
  console.log(`Aktualisierte Profilbilder: ${updatedCount}`);
  console.log(`Unveränderte Profilbilder: ${unchangedCount}`);
}
