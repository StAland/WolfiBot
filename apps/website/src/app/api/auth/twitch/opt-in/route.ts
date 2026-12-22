
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SESSION_DURATION_DAYS = 30;
const SESSION_COOKIE_NAME = "wolfiachievements_session";
const OPT_IN_COOKIE_NAME = "twitch_opt_in_challenge";

interface OptInChallenge {
  twitchId: string;
  expiresAt: number;
}

function isValidChallenge(
  challenge: string | undefined,
  clientSecret: string,
): OptInChallenge | null {
  if (!challenge || challenge.length > 2048) {
    return null;
  }

  const parts = challenge.split(".");

  if (parts.length !== 2) {
    return null;
  }

  const [payload, signature] = parts;

  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = createHmac(
    "sha256",
    clientSecret,
  )
    .update(payload)
    .digest("base64url");

  const expectedBuffer = Buffer.from(expectedSignature);
  const actualBuffer = Buffer.from(signature);

  if (
    expectedBuffer.length !== actualBuffer.length ||
    !timingSafeEqual(expectedBuffer, actualBuffer)
  ) {
    return null;
  }

  try {
    const decoded = Buffer.from(
      payload,
      "base64url",
    ).toString("utf8");

    const parsed = JSON.parse(decoded) as OptInChallenge;

    if (
      typeof parsed.twitchId !== "string" ||
      !/^\d{1,32}$/.test(parsed.twitchId) ||
      !Number.isSafeInteger(parsed.expiresAt) ||
      parsed.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

function redirectWithStatus(
  request: NextRequest,
  status: string,
) {
  const response = NextResponse.redirect(
    new URL(`/?login=${status}`, request.url),
    { status: 303 },
  );

  response.cookies.delete(OPT_IN_COOKIE_NAME);

  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");

  return response;
}

export async function POST(request: NextRequest) {
  // CSRF-Schutz: Nur Anfragen von derselben Origin erlauben.
  const origin = request.headers.get("origin");

  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json(
      { message: "Ungültige Anfrage." },
      {
        status: 403,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const clientSecret = process.env.TWITCH_CLIENT_SECRET;

  if (!clientSecret) {
    console.error("Twitch-Client-Secret fehlt.");

    return redirectWithStatus(
      request,
      "configuration_error",
    );
  }

  const challenge = isValidChallenge(
    request.cookies.get(OPT_IN_COOKIE_NAME)?.value,
    clientSecret,
  );

  if (!challenge) {
    return redirectWithStatus(
      request,
      "invalid_opt_in",
    );
  }

  const sessionToken = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(sessionToken)
    .digest("hex");

  const expiresAt = new Date(
    Date.now() +
      SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000,
  );

  try {
    const result = await prisma.$transaction(async (transaction) => {
      // Benutzer anhand der verifizierten Twitch-ID suchen
      // und die Datenbankzeile gegen parallele Änderungen sperren.
      const users = await transaction.$queryRaw<
        { id: string; achievementsOptOut: boolean }[]
      >`
        SELECT id, "achievementsOptOut"
        FROM "TwitchUser"
        WHERE "twitchId" = ${challenge.twitchId}
        FOR UPDATE
      `;

      const user = users[0];

      if (!user || !user.achievementsOptOut) {
        return false;
      }

      // Opt-out nur aufheben, wenn der Status weiterhin aktiv ist.
      const updateResult = await transaction.twitchUser.updateMany({
        where: {
          id: user.id,
          achievementsOptOut: true,
        },
        data: {
          achievementsOptOut: false,
        },
      });

      // Ohne genau eine erfolgreiche Statusänderung
      // darf keine Sitzung erstellt werden.
      if (updateResult.count !== 1) {
        return false;
      }

      // Neue Sitzung innerhalb derselben Transaktion erstellen.
      // Alte Sitzungen und Rollenzuweisungen bleiben gelöscht.
      await transaction.userSession.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      return true;
    });

    if (!result) {
      return redirectWithStatus(
        request,
        "invalid_opt_in",
      );
    }

    const response = NextResponse.redirect(
      new URL("/?login=opted_in", request.url),
      { status: 303 },
    );

    response.cookies.delete(OPT_IN_COOKIE_NAME);

    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DURATION_DAYS * 24 * 60 * 60,
    });

    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");

    return response;
  } catch (error) {
    console.error("Fehler beim Twitch-Opt-in:");

    if (error instanceof Error) {
      console.error(error.message);
    }

    return redirectWithStatus(
      request,
      "server_error",
    );
  }
}
