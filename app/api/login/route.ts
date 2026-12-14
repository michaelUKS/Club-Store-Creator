import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/password-session";

function safeEqual(left: string, right: string) {
  const encoder = new TextEncoder();
  return (async () => {
    const [a, b] = await Promise.all([
      crypto.subtle.digest("SHA-256", encoder.encode(left)),
      crypto.subtle.digest("SHA-256", encoder.encode(right)),
    ]);
    const x = new Uint8Array(a);
    const y = new Uint8Array(b);
    let difference = 0;
    for (let i = 0; i < x.length; i++) difference |= x[i] ^ y[i];
    return difference === 0;
  })();
}

export async function POST(request: Request) {
  let suppliedPassword = "";
  try {
    const body = await request.json() as { password?: unknown };
    if (typeof body.password === "string") suppliedPassword = body.password;
  } catch {
    return NextResponse.json({ error: "Enter the password to continue." }, { status: 400 });
  }

  const env = getCloudflareContext().env as Record<string, unknown>;
  const expectedPassword = typeof env.CLUB_STORE_PASSWORD === "string" ? env.CLUB_STORE_PASSWORD : "";
  const sessionSecret = typeof env.CLUB_STORE_SESSION_SECRET === "string" ? env.CLUB_STORE_SESSION_SECRET : "";

  const missingSettings = [
    !expectedPassword ? "CLUB_STORE_PASSWORD" : null,
    !sessionSecret ? "CLUB_STORE_SESSION_SECRET" : null,
  ].filter((setting): setting is string => setting !== null);

  if (missingSettings.length > 0) {
    return NextResponse.json({
      error: `Cloudflare is not providing this Worker secret: ${missingSettings.join(", ")}. Check the secrets on the club-store-creator Worker.`,
    }, { status: 503 });
  }
  if (!(await safeEqual(suppliedPassword, expectedPassword))) {
    return NextResponse.json({ error: "That password is not correct." }, { status: 401 });
  }

  const token = await createSessionToken(sessionSecret);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: new URL(request.url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}
