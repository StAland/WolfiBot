
import "dotenv/config";

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Umgebungsvariable ${name} fehlt.`);
  }

  return value;
}

export const config = {
  twitch: {
    clientId: getRequiredEnv("TWITCH_CLIENT_ID"),
    clientSecret: getRequiredEnv("TWITCH_CLIENT_SECRET"),
    botUsername: getRequiredEnv("TWITCH_BOT_USERNAME"),
    refreshToken: getRequiredEnv("TWITCH_REFRESH_TOKEN"),
    channel: getRequiredEnv("TWITCH_CHANNEL"),
  },
};
