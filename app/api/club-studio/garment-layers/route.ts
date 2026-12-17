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
async function authorised() {
  const jar = await cookies();
  return isValidSession(jar.get(SESSION_COOKIE)?.value, setting("CLUB_STORE_SESSION_SECRET"));
}
async function db() {
  const secret = setting("SUPABASE_SECRET_KEY") || setting("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new Error("Supabase server key is missing from the production Worker runtime secrets.");
  return createClient(setting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co", secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function POST(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  try {
    const form = await request.formData();
    const base = form.get("base_image");
    const cords = form.get("drawstrings_image");
    if (!(base instanceof File) || !(cords instanceof File)) return NextResponse.json({ error: "Choose both the hoodie base image and the transparent drawstrings image." }, { status: 400 });
    const allowed = ["image/png", "image/webp", "image/jpeg"];
    if (!allowed.includes(base.type) || !allowed.includes(cords.type)) return NextResponse.json({ error: "Use PNG, WebP or JPEG images. The drawstrings image should be a transparent PNG or WebP." }, { status: 400 });
    if (base.size > 15 * 1024 * 1024 || cords.size > 15 * 1024 * 1024) return NextResponse.json({ error: "Each image must be 15 MB or smaller." }, { status: 413 });
    const supabase = await db();
    const ext = (file: File) => file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : "webp";
    const basePath = "gd57/BLK-front-base." + ext(base);
    const cordsPath = "gd57/BLK-front-drawstrings." + ext(cords);
    const [baseUpload, cordsUpload] = await Promise.all([
      supabase.storage.from("product-catalogue").upload(basePath, base, { contentType: base.type, upsert: true, cacheControl: "3600" }),
      supabase.storage.from("product-catalogue").upload(cordsPath, cords, { contentType: cords.type, upsert: true, cacheControl: "3600" })
    ]);
    if (baseUpload.error) throw baseUpload.error;
    if (cordsUpload.error) throw cordsUpload.error;
    const baseUrl = supabase.storage.from("product-catalogue").getPublicUrl(basePath).data.publicUrl;
    const cordsUrl = supabase.storage.from("product-catalogue").getPublicUrl(cordsPath).data.publicUrl;
    return NextResponse.json({ success: true, base_url: baseUrl, drawstrings_url: cordsUrl, message: "Hoodie base and drawstrings layers uploaded." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not upload hoodie layers.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
