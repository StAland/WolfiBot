
import { config } from "dotenv";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";

// Root-.env laden
config({
  path: path.resolve(process.cwd(), "../../.env"),
});

export async function GET() {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const redirectUri = process.env.TWITCH_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    console.error("Twitch OAuth-Konfiguration fehlt.");

    return NextResponse.json(
      { message: "Twitch OAuth ist nicht konfiguriert." },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  // Zufälligen State zur Absicherung des OAuth-Vorgangs erzeugen
  const state = randomBytes(32).toString("hex");

  const twitchUrl = new URL(
    "https://id.twitch.tv/oauth2/authorize",
  );

  twitchUrl.searchParams.set("client_id", clientId);
  twitchUrl.searchParams.set("redirect_uri", redirectUri);
  twitchUrl.searchParams.set("response_type", "code");
  twitchUrl.searchParams.set(
    "scope",
    "channel:read:redemptions",
  );
  twitchUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(twitchUrl);

  // State sicher im Browser hinterlegen
  response.cookies.set("twitch_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");

  return response;
}
