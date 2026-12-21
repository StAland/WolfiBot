
import { ApiClient } from "@twurple/api";
import { authProvider } from "./auth.js";
import { config } from "./config.js";

export const apiClient = new ApiClient({
  authProvider,
});

export async function getChannelUser() {
  const user = await apiClient.users.getUserByName(
    config.twitch.channel,
  );

  if (!user) {
    throw new Error(
      `Twitch-Kanal ${config.twitch.channel} wurde nicht gefunden.`,
    );
  }

  return {
    twitchId: user.id,
    login: user.name,
    displayName: user.displayName,
  };
}

export async function getChannelStream() {
  const streams = await apiClient.streams.getStreams({
    userName: config.twitch.channel,
    limit: 1,
  });

  const stream = streams.data[0];

  if (!stream) {
    return null;
  }

  return {
    id: stream.id,
    title: stream.title,
    startDate: stream.startDate,
    categoryId: stream.gameId || null,
    categoryName: stream.gameName || "Unbekannte Kategorie",
  };
}

/**
 * Ruft Twitch-Profilbilder für mehrere Nutzer gleichzeitig ab.
 * Twitch erlaubt bis zu 100 Nutzer-IDs pro Anfrage.
 */
export async function getTwitchUserProfileImages(
  twitchIds: string[],
): Promise<Map<string, string>> {
  const profileImages = new Map<string, string>();

  if (twitchIds.length === 0) {
    return profileImages;
  }

  const users = await apiClient.users.getUsersByIds(twitchIds);

  for (const user of users) {
    profileImages.set(user.id, user.profilePictureUrl);
  }

  return profileImages;
}
