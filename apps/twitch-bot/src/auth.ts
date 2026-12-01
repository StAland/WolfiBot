
import { RefreshingAuthProvider } from "@twurple/auth";
import { config } from "./config.js";
import { prisma } from "./db.js";

// Authentifizierung für Botwolfth
export const authProvider = new RefreshingAuthProvider({
  clientId: config.twitch.clientId,
  clientSecret: config.twitch.clientSecret,
});

// Authentifizierung für den Kanalinhaber Eiswolfth
export const channelAuthProvider = new RefreshingAuthProvider({
  clientId: config.twitch.clientId,
  clientSecret: config.twitch.clientSecret,
});

authProvider.onRefresh((userId) => {
  console.log(
    `Twitch-Token für Botwolfth (${userId}) wurde erneuert.`,
  );
});

// Erneuerte Tokens von Eiswolfth in PostgreSQL speichern
channelAuthProvider.onRefresh(async (userId, newTokenData) => {
  try {
    const channel = await prisma.twitchChannel.findUnique({
      where: {
        twitchId: userId,
      },
      select: {
        id: true,
      },
    });

    if (!channel) {
      throw new Error(
        `Twitch-Kanal mit ID ${userId} wurde nicht gefunden.`,
      );
    }

    await prisma.twitchChannelAuth.update({
      where: {
        channelId: channel.id,
      },
      data: {
        accessToken: newTokenData.accessToken,

        ...(newTokenData.refreshToken
          ? { refreshToken: newTokenData.refreshToken }
          : {}),

        ...(newTokenData.expiresIn !== null
          ? {
              expiresAt: new Date(
                newTokenData.obtainmentTimestamp +
                  newTokenData.expiresIn * 1000,
              ),
            }
          : {}),
      },
    });

    console.log(
      `Twitch-Token für Eiswolfth (${userId}) wurde erneuert und gespeichert.`,
    );
  } catch (error) {
    console.error(
      "Erneuerter Twitch-Token konnte nicht gespeichert werden:",
      error,
    );
  }
});

// Botwolfth authentifizieren
export async function initializeAuth(): Promise<string> {
  const userId = await authProvider.addUserForToken(
    {
      refreshToken: config.twitch.refreshToken,
      expiresIn: 0,
      obtainmentTimestamp: 0,
    },
    ["chat"],
  );

  console.log(`Bot-Authentifizierung vorbereitet: ${userId}`);

  return userId;
}

// Eiswolfth anhand des Datenbank-Tokens authentifizieren
export async function initializeChannelAuth(
  channelId: string,
): Promise<string> {
  const channelAuth = await prisma.twitchChannelAuth.findUnique({
    where: {
      channelId,
    },
  });

  if (!channelAuth) {
    throw new Error(
      "Keine Twitch-Autorisierung für Eiswolfth in der Datenbank gefunden.",
    );
  }

  // Benötigte Berechtigungen für EventSub
  const requiredScopes = [
    "channel:read:redemptions",
    "user:read:chat",
  ];

  const missingScopes = requiredScopes.filter(
    (scope) => !channelAuth.scopes.includes(scope),
  );

  if (missingScopes.length > 0) {
    throw new Error(
      `Die Twitch-Autorisierung besitzt nicht alle benötigten Berechtigungen. Fehlend: ${missingScopes.join(", ")}`,
    );
  }

  const userId = await channelAuthProvider.addUserForToken({
    refreshToken: channelAuth.refreshToken,
    expiresIn: 0,
    obtainmentTimestamp: 0,
  });

  console.log(`Kanal-Authentifizierung vorbereitet: ${userId}`);

  return userId;
}
