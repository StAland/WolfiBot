
import { config } from "dotenv";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

config({
  path: path.resolve(process.cwd(), "../../.env"),
});

interface TwitchTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string[];
  error?: string;
  message?: string;
}

interface TwitchValidationResponse {
  client_id: string;
  login: string;
  scopes: string[];
  user_id: string;
}

function redirectWithStatus(
  request: NextRequest,
  status: string,
) {
  const response = NextResponse.redirect(
    new URL(`/?twitch_auth=${status}`, request.url),
  );

  response.cookies.delete("twitch_oauth_state");

  return response;
}

export async function GET(request: NextRequest) {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  const redirectUri = process.env.TWITCH_REDIRECT_URI;
  const channelLogin = process.env.TWITCH_CHANNEL;

  if (
    !clientId ||
    !clientSecret ||
    !redirectUri ||
    !channelLogin
  ) {
    console.error("Twitch OAuth-Konfiguration fehlt.");

    return redirectWithStatus(request, "configuration_error");
  }

  const searchParams = request.nextUrl.searchParams;

  const code = searchParams.get("code");
  const returnedState = searchParams.get("state");
  const savedState = request.cookies.get(
    "twitch_oauth_state",
  )?.value;

  // Prüfen, ob Twitch die Autorisierung abgelehnt hat
  if (searchParams.has("error")) {
    return redirectWithStatus(request, "denied");
  }

  // OAuth-State gegen CSRF prüfen
  if (
    !returnedState ||
    !savedState ||
    returnedState !== savedState
  ) {
    return redirectWithStatus(request, "invalid_state");
  }

  if (!code) {
    return redirectWithStatus(request, "missing_code");
  }

  try {
    // Autorisierungscode gegen Tokens tauschen
    const tokenResponse = await fetch(
      "https://id.twitch.tv/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
        }),
        cache: "no-store",
      },
    );

    if (!tokenResponse.ok) {
      console.error("Twitch-Token-Austausch fehlgeschlagen.");

      return redirectWithStatus(request, "token_error");
    }

    const tokens =
      (await tokenResponse.json()) as TwitchTokenResponse;

    if (
      !tokens.access_token ||
      !tokens.refresh_token ||
      !tokens.expires_in
    ) {
      return redirectWithStatus(request, "invalid_token");
    }

    // Access-Token bei Twitch überprüfen
    const validationResponse = await fetch(
      "https://id.twitch.tv/oauth2/validate",
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
        },
        cache: "no-store",
      },
    );

    if (!validationResponse.ok) {
      return redirectWithStatus(request, "validation_error");
    }

    const validation =
      (await validationResponse.json()) as TwitchValidationResponse;

    // Sicherstellen, dass das Token zu unserer Anwendung gehört
    if (validation.client_id !== clientId) {
      return redirectWithStatus(request, "wrong_application");
    }

    // Nur den vorgesehenen OAuth-Scope akzeptieren
    if (
      !validation.scopes.includes("channel:read:redemptions")
    ) {
      return redirectWithStatus(request, "missing_scope");
    }

    // Twitch-Kanal aus der Datenbank laden
    const channel = await prisma.twitchChannel.findUnique({
      where: {
        login: channelLogin.toLowerCase(),
      },
    });

    if (!channel) {
      return redirectWithStatus(request, "channel_not_found");
    }

    // Ausschließlich Eiswolfth darf autorisieren
    if (validation.user_id !== channel.twitchId) {
      return redirectWithStatus(request, "wrong_account");
    }

    // Tokens sicher serverseitig in PostgreSQL speichern
    await prisma.twitchChannelAuth.upsert({
      where: {
        channelId: channel.id,
      },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: new Date(
          Date.now() + tokens.expires_in * 1000,
        ),
        scopes: validation.scopes,
      },
      create: {
        channelId: channel.id,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt: new Date(
          Date.now() + tokens.expires_in * 1000,
        ),
        scopes: validation.scopes,
      },
    });

    console.log(
      `Twitch-Kanal ${channel.displayName} wurde erfolgreich autorisiert.`,
    );

    return redirectWithStatus(request, "success");
  } catch (error) {
    console.error("Fehler bei der Twitch OAuth-Autorisierung:");

    if (error instanceof Error) {
      console.error(error.message);
    }

    return redirectWithStatus(request, "server_error");
  }
}
