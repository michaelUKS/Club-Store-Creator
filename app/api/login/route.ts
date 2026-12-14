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

  // OpenNext exposes Worker bindings through getCloudflareContext. Cloudflare's
  // nodejs_compat runtime also exposes the same runtime bindings via process.env.
  // Read both so the login works across the supported OpenNext request contexts.
  let workerEnv: Record<string, unknown> = {};
  try {
    workerEnv = getCloudflareContext().env as Record<string, unknown>;
  } catch {
    // process.env below is the supported Node.js compatibility fallback.
  }
  const runtimeEnv = process.env as Record<string, string | undefined>;
  const expectedPassword =
    (typeof workerEnv.CLUB_STORE_PASSWORD === "string" && workerEnv.CLUB_STORE_PASSWORD) ||
    runtimeEnv.CLUB_STORE_PASSWORD || "";
  const sessionSecret =
    (typeof workerEnv.CLUB_STORE_SESSION_SECRET === "string" && workerEnv.CLUB_STORE_SESSION_SECRET) ||
    runtimeEnv.CLUB_STORE_SESSION_SECRET || "";

  const missingSettings = [
    !expectedPassword ? "CLUB_STORE_PASSWORD" : null,
    !sessionSecret ? "CLUB_STORE_SESSION_SECRET" : null,
  ].filter((setting): setting is string => setting !== null);

  if (missingSettings.length > 0) {
    return NextResponse.json({
      error: `Worker runtime cannot read: ${missingSettings.join(", ")}. Confirm these secrets are attached to the active production Worker version.`,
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
