
import { RefreshingAuthProvider } from "@twurple/auth";
import { config } from "./config.js";

export const authProvider = new RefreshingAuthProvider({
  clientId: config.twitch.clientId,
  clientSecret: config.twitch.clientSecret,
});

authProvider.onRefresh((userId, newTokenData) => {
  console.log(
    `Twitch-Token für Benutzer ${userId} wurde erneuert.`,
  );

  // Dauerhafte Speicherung ergänzen wir im nächsten Schritt.
});

export async function initializeAuth(): Promise<string> {
  const userId = await authProvider.addUserForToken(
    {
      refreshToken: config.twitch.refreshToken,
      expiresIn: 0,
      obtainmentTimestamp: 0,
    },
    ["chat"],
  );

  console.log(`Twitch-Authentifizierung vorbereitet: ${userId}`);

  return userId;
}
