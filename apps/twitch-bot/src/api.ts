
import { ApiClient } from "@twurple/api";
import { authProvider } from "./auth.js";
import { config } from "./config.js";

export const apiClient = new ApiClient({
  authProvider,
});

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
