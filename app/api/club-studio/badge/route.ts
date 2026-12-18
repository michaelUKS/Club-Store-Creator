import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createClient } from "@supabase/supabase-js";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function setting(name: string) {
  let env: Record<string, unknown> = {};
  try { env = getCloudflareContext().env as Record<string, unknown>; } catch {}
  const value = env[name];
  return (typeof value === "string" && value) || process.env[name] || "";
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

async function authorised() {
  const jar = await cookies();
  return isValidSession(jar.get(SESSION_COOKIE)?.value, setting("CLUB_STORE_SESSION_SECRET"));
}

export async function POST(request: Request) {
  let stage = "authentication";
  try {
    if (!(await authorised())) {
      return NextResponse.json({ error: "Please sign in again.", stage }, { status: 401 });
    }

    stage = "request validation";
    const clubId = request.headers.get("x-club-id") || "";
    const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (!clubId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(clubId)) {
      return NextResponse.json({ error: "A valid saved club is required.", stage }, { status: 400 });
    }
    if (contentType !== "image/png") {
      return NextResponse.json({ error: "Send the badge as a PNG image.", stage }, { status: 415 });
    }
    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "The badge must be 5 MB or smaller.", stage }, { status: 413 });
    }

    stage = "reading PNG";
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length < 8 || bytes.length > 5 * 1024 * 1024 ||
        bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47 ||
        bytes[4] !== 0x0d || bytes[5] !== 0x0a || bytes[6] !== 0x1a || bytes[7] !== 0x0a) {
      return NextResponse.json({ error: "The uploaded file is not a valid PNG between 8 bytes and 5 MB.", stage }, { status: 400 });
    }

    stage = "connecting to Supabase";
    const secret = setting("SUPABASE_SECRET_KEY") || setting("SUPABASE_SERVICE_ROLE_KEY");
    if (!secret) throw new Error("The Supabase server key is missing from the production Worker runtime secrets.");
    const supabaseUrl = (setting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co").replace(/\/$/, "");
    const supabase = createClient(supabaseUrl, secret, { auth: { persistSession: false, autoRefreshToken: false } });

    stage = "checking club";
    const { data: club, error: clubError } = await supabase
      .from("clubs")
      .select("id")
      .eq("id", clubId)
      .abortSignal(AbortSignal.timeout(5000))
      .maybeSingle();
    if (clubError) throw new Error("Could not verify the selected club: " + errorMessage(clubError));
    if (!club) return NextResponse.json({ error: "Club not found. Save the club details first.", stage }, { status: 404 });

    stage = "uploading to Storage";
    const path = "club-badges/" + clubId + "/badge.png";
    const storageUrl = supabaseUrl + "/storage/v1/object/product-catalogue/" +
      path.split("/").map(encodeURIComponent).join("/");
    const headers = {
      apikey: secret,
      Authorization: "Bearer " + secret,
      "Content-Type": "image/png",
      "x-upsert": "true",
      "cache-control": "0"
    };
    const uploaded = await fetch(storageUrl, {
      method: "POST",
      headers,
      body: bytes,
      signal: AbortSignal.timeout(12000)
    });
    if (!uploaded.ok) {
      const detail = await uploaded.text().catch(() => "");
      return NextResponse.json({
        error: "Supabase Storage rejected the badge (" + uploaded.status + "). " + detail.slice(0, 400),
        stage
      }, { status: 502 });
    }
    await uploaded.body?.cancel();

    stage = "verifying saved image";
    const verification = await fetch(storageUrl, {
      method: "GET",
      headers: { apikey: secret, Authorization: "Bearer " + secret },
      signal: AbortSignal.timeout(7000)
    });
    if (!verification.ok) {
      const detail = await verification.text().catch(() => "");
      return NextResponse.json({
        error: "Storage accepted the upload but could not read the saved badge (" + verification.status + "). " + detail.slice(0, 300),
        stage
      }, { status: 502 });
    }
    const savedBytes = new Uint8Array(await verification.arrayBuffer());
    if (savedBytes.length < 8 || savedBytes[0] !== 0x89 || savedBytes[1] !== 0x50 ||
        savedBytes[2] !== 0x4e || savedBytes[3] !== 0x47 || savedBytes[4] !== 0x0d ||
        savedBytes[5] !== 0x0a || savedBytes[6] !== 0x1a || savedBytes[7] !== 0x0a) {
      return NextResponse.json({ error: "The saved object could not be verified as a PNG image.", stage }, { status: 502 });
    }

    const badgeUrl = supabase.storage.from("product-catalogue").getPublicUrl(path).data.publicUrl + "?v=" + Date.now();
    return NextResponse.json({ badge_url: badgeUrl });
  } catch (error) {
    return NextResponse.json({
      error: "Badge upload failed during " + stage + ": " + errorMessage(error),
      stage
    }, { status: 500 });
  }
}
