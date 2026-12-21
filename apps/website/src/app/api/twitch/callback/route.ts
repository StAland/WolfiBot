
import { config } from "dotenv";
import path from "node:path";
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

config({
  path: path.resolve(process.cwd(), "../../.env"),
});

interface TwitchTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

interface TwitchValidationResponse {
  client_id?: string;
  login?: string;
  scopes?: string[];
  user_id?: string;
}

const STATE_COOKIE_NAME = "twitch_oauth_state";
const MAX_CODE_LENGTH = 2048;
const REQUEST_TIMEOUT_MS = 10_000;

function redirectWithStatus(
  request: NextRequest,
  status: string,
) {
  const response = NextResponse.redirect(
    new URL(`/?twitch_auth=${status}`, request.url),
  );

  response.cookies.delete(STATE_COOKIE_NAME);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");

  return response;
}

function isValidState(
  returnedState: string | null,
  savedState: string | undefined,
): boolean {
  if (
    !returnedState ||
    !savedState ||
    returnedState.length !== savedState.length ||
    returnedState.length < 32 ||
    returnedState.length > 256
  ) {
    return false;
  }

  return timingSafeEqual(
    Buffer.from(returnedState),
    Buffer.from(savedState),
  );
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
    STATE_COOKIE_NAME,
  )?.value;

  if (searchParams.has("error")) {
    return redirectWithStatus(request, "denied");
  }

  if (!isValidState(returnedState, savedState)) {
    return redirectWithStatus(request, "invalid_state");
  }

  if (
    !code ||
    code.length > MAX_CODE_LENGTH
  ) {
    return redirectWithStatus(request, "missing_code");
  }

  try {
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
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      },
    );

    if (!tokenResponse.ok) {
      console.error("Twitch-Token-Austausch fehlgeschlagen.");

      return redirectWithStatus(request, "token_error");
    }

    const tokens =
      (await tokenResponse.json()) as TwitchTokenResponse;

    if (
      typeof tokens.access_token !== "string" ||
      !tokens.access_token ||
      typeof tokens.refresh_token !== "string" ||
      !tokens.refresh_token ||
      typeof tokens.expires_in !== "number" ||
      !Number.isSafeInteger(tokens.expires_in) ||
      tokens.expires_in <= 0
    ) {
      return redirectWithStatus(request, "invalid_token");
    }

    const validationResponse = await fetch(
      "https://id.twitch.tv/oauth2/validate",
      {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      },
    );

    if (!validationResponse.ok) {
      return redirectWithStatus(request, "validation_error");
    }

    const validation =
      (await validationResponse.json()) as TwitchValidationResponse;

    if (
      validation.client_id !== clientId ||
      typeof validation.user_id !== "string" ||
      !validation.user_id ||
      !Array.isArray(validation.scopes) ||
      typeof validation.login !== "string"
    ) {
      return redirectWithStatus(request, "wrong_application");
    }

    if (
      !validation.scopes.includes("channel:read:redemptions")
    ) {
      return redirectWithStatus(request, "missing_scope");
    }

    const channel = await prisma.twitchChannel.findUnique({
      where: {
        login: channelLogin.toLowerCase(),
      },
    });

    if (!channel) {
      return redirectWithStatus(request, "channel_not_found");
    }

    if (validation.user_id !== channel.twitchId) {
      return redirectWithStatus(request, "wrong_account");
    }

    const expiresAt = new Date(
      Date.now() + tokens.expires_in * 1000,
    );

    if (Number.isNaN(expiresAt.getTime())) {
      return redirectWithStatus(request, "invalid_token");
    }

    await prisma.twitchChannelAuth.upsert({
      where: {
        channelId: channel.id,
      },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt,
        scopes: validation.scopes,
      },
      create: {
        channelId: channel.id,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt,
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
