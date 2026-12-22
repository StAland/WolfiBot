
import { config } from "dotenv";
import path from "node:path";
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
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
  client_id?: string;
  login?: string;
  user_id?: string;
}

interface TwitchUserResponse {
  data?: Array<{
    id?: string;
    login?: string;
    display_name?: string;
  }>;
}

const SESSION_DURATION_DAYS = 30;
const SESSION_COOKIE_NAME = "wolfiachievements_session";
const STATE_COOKIE_NAME = "twitch_login_state";
const OPT_IN_COOKIE_NAME = "twitch_opt_in_challenge";
const OPT_IN_CHALLENGE_DURATION_SECONDS = 600;
const MAX_OAUTH_CODE_LENGTH = 2048;

function redirectWithStatus(
  request: NextRequest,
  status: string,
) {
  const response = NextResponse.redirect(
    new URL(`/?login=${status}`, request.url),
  );

  response.cookies.delete(STATE_COOKIE_NAME);

  return response;
}

function createOptInChallenge(
  twitchId: string,
  clientSecret: string,
): string {
  const expiresAt =
    Math.floor(Date.now() / 1000) +
    OPT_IN_CHALLENGE_DURATION_SECONDS;

  const payload = Buffer.from(
    JSON.stringify({
      twitchId,
      expiresAt,
    }),
  ).toString("base64url");

  const signature = createHmac("sha256", clientSecret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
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
  const redirectUri = process.env.TWITCH_LOGIN_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    console.error("Twitch-Login-Konfiguration fehlt.");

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
    code.length > MAX_OAUTH_CODE_LENGTH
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
        signal: AbortSignal.timeout(10_000),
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
      tokens.access_token.length === 0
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
        signal: AbortSignal.timeout(10_000),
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
      typeof validation.login !== "string" ||
      !validation.login
    ) {
      return redirectWithStatus(request, "invalid_identity");
    }

    const userResponse = await fetch(
      "https://api.twitch.tv/helix/users",
      {
        headers: {
          "Client-ID": clientId,
          Authorization: `Bearer ${tokens.access_token}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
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
      typeof twitchUser.id !== "string" ||
      twitchUser.id !== validation.user_id ||
      typeof twitchUser.login !== "string" ||
      !twitchUser.login ||
      typeof twitchUser.display_name !== "string" ||
      !twitchUser.display_name
    ) {
      return redirectWithStatus(request, "invalid_profile");
    }

    const sessionToken = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(sessionToken)
      .digest("hex");

    const expiresAt = new Date(
      Date.now() +
        SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000,
    );

    const result = await prisma.$transaction(async (transaction) => {
      // Datensatz bei Bedarf anlegen, aber bestehende Opt-out-Daten
      // zunächst keinesfalls verändern.
      const user = await transaction.twitchUser.upsert({
        where: {
          twitchId: twitchUser.id!,
        },
        update: {},
        create: {
          twitchId: twitchUser.id!,
          username: twitchUser.login!,
          displayName: twitchUser.display_name!,
        },
        select: {
          id: true,
        },
      });

      // Benutzerzeile sperren, damit parallele Opt-out-Vorgänge
      // nicht zwischen Prüfung und Sitzungserstellung geraten.
      const lockedUsers = await transaction.$queryRaw<
        { id: string; achievementsOptOut: boolean }[]
      >`
        SELECT id, "achievementsOptOut"
        FROM "TwitchUser"
        WHERE id = ${user.id}
        FOR UPDATE
      `;

      const lockedUser = lockedUsers[0];

      if (!lockedUser) {
        throw new Error("Twitch-Benutzer konnte nicht geladen werden.");
      }

      if (lockedUser.achievementsOptOut) {
        return {
          optedOut: true,
        };
      }

      await transaction.twitchUser.update({
        where: {
          id: user.id,
        },
        data: {
          username: twitchUser.login!,
          displayName: twitchUser.display_name!,
        },
      });

      await transaction.userSession.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      return {
        optedOut: false,
      };
    });

    if (result.optedOut) {
      const response = redirectWithStatus(
        request,
        "opted_out",
      );

      response.cookies.set(
        OPT_IN_COOKIE_NAME,
        createOptInChallenge(
          twitchUser.id,
          clientSecret,
        ),
        {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "strict",
          path: "/",
          maxAge: OPT_IN_CHALLENGE_DURATION_SECONDS,
        },
      );

      response.cookies.delete(SESSION_COOKIE_NAME);

      response.headers.set("Cache-Control", "no-store");

      return response;
    }

    const response = NextResponse.redirect(
      new URL("/?login=success", request.url),
    );

    response.cookies.delete(STATE_COOKIE_NAME);
    response.cookies.delete(OPT_IN_COOKIE_NAME);

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_DAYS * 24 * 60 * 60,
    });

    response.headers.set("Cache-Control", "no-store");

    return response;
  } catch (error) {
    console.error("Fehler beim Twitch-Login:");

    if (error instanceof Error) {
      console.error(error.message);
    }

    return redirectWithStatus(request, "server_error");
  }
}
