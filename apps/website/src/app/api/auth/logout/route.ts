
import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE_NAME = "wolfiachievements_session";

export async function POST(request: NextRequest) {
  // CSRF-Schutz: Nur Anfragen von derselben Origin erlauben
  const origin = request.headers.get("origin");

  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json(
      { message: "Ungültige Anfrage." },
      { status: 403 },
    );
  }

  const sessionToken = request.cookies.get(
    SESSION_COOKIE_NAME,
  )?.value;

  if (sessionToken) {
    const tokenHash = createHash("sha256")
      .update(sessionToken)
      .digest("hex");

    await prisma.userSession.deleteMany({
      where: {
        tokenHash,
      },
    });
  }

  const response = NextResponse.redirect(
    new URL("/", request.url),
    { status: 303 },
  );

  response.cookies.delete(SESSION_COOKIE_NAME);

  return response;
}
