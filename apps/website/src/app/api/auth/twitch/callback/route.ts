
import { config } from "dotenv";
import path from "node:path";
import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Root-.env laden
config({
  path: path.resolve(process.cwd(), "../../.env"),
});

interface TwitchTokenResponse {
  access_token?: string;
  error?: string;
}

interface TwitchValidationResponse {
  client_id: string;
  login: string;
  user_id: string;
}

interface TwitchUserResponse {
  data?: Array<{
    id: string;
    login: string;
    display_name: string;
  }>;
}

const SESSION_DURATION_DAYS = 30;
const SESSION_COOKIE_NAME = "wolfiachievements_session";

function redirectWithStatus(
  request: NextRequest,
  status: string,
) {
  const response = NextResponse.redirect(
    new URL(`/?login=${status}`, request.url),
  );

  response.cookies.delete("twitch_login_state");

  return response;
}

export async function GET(request: NextRequest) {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;
  const redirectUri = process.env.TWITCH_LOGIN_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    console.error("Twitch-Login-Konfiguration fehlt.");

    return redirectWithStatus(request, "configuration_error");
  }

  const searchParams = request.nextUrl.searchParams;

  const code = searchParams.get("code");
  const returnedState = searchParams.get("state");

  const savedState = request.cookies.get(
    "twitch_login_state",
  )?.value;

  // Prüfen, ob Twitch die Anmeldung abgelehnt hat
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
    // Autorisierungscode gegen Access-Token tauschen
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

    if (!tokens.access_token) {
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
    if (
      validation.client_id !== clientId ||
      !validation.user_id ||
      !validation.login
    ) {
      return redirectWithStatus(request, "invalid_identity");
    }

    // Twitch-Profilinformationen abrufen
    const userResponse = await fetch(
      "https://api.twitch.tv/helix/users",
      {
        headers: {
          "Client-ID": clientId,
          Authorization: `Bearer ${tokens.access_token}`,
        },
        cache: "no-store",
      },
    );

    if (!userResponse.ok) {
      return redirectWithStatus(request, "profile_error");
    }

    const twitchData =
      (await userResponse.json()) as TwitchUserResponse;

    const twitchUser = twitchData.data?.[0];

    if (
      !twitchUser ||
      twitchUser.id !== validation.user_id
    ) {
      return redirectWithStatus(request, "invalid_profile");
    }

    // Eigenes Session-Token erzeugen
    const sessionToken = randomBytes(32).toString("hex");

    // Ausschließlich den Hash in der Datenbank speichern
    const tokenHash = createHash("sha256")
      .update(sessionToken)
      .digest("hex");

    const expiresAt = new Date(
      Date.now() +
        SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000,
    );

    // Benutzer anlegen oder bestehende Profildaten aktualisieren
    // und anschließend die Session erstellen
    await prisma.$transaction(async (transaction) => {
      const user = await transaction.twitchUser.upsert({
        where: {
          twitchId: twitchUser.id,
        },
        update: {
          username: twitchUser.login,
          displayName: twitchUser.display_name,
        },
        create: {
          twitchId: twitchUser.id,
          username: twitchUser.login,
          displayName: twitchUser.display_name,
        },
      });

      await transaction.userSession.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });
    });

    // Login-Cookie setzen
    const response = NextResponse.redirect(
      new URL("/?login=success", request.url),
    );

    response.cookies.delete("twitch_login_state");

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_DAYS * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("Fehler beim Twitch-Login:");

    if (error instanceof Error) {
      console.error(error.message);
    }

    return redirectWithStatus(request, "server_error");
  }
}
