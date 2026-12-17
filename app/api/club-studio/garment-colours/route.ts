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
export async function GET() {\n  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });\n  try {\n    const secret = setting("SUPABASE_SECRET_KEY") || setting("SUPABASE_SERVICE_ROLE_KEY");\n    if (!secret) throw new Error("Supabase server key is missing from the production Worker runtime secrets.");\n    const supabase = createClient(setting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co", secret, { auth: { persistSession: false, autoRefreshToken: false } });\n    const { data: files, error } = await supabase.storage.from("product-catalogue").list("gd57", { limit: 1000 });\n    if (error) throw error;\n    const templates = (files ?? []).map(file => { const match = file.name.match(/^([A-Z0-9-]+)-([0-9A-F]{6})-front\\.webp$/i); return match ? { code: match[1].toUpperCase(), name: match[1].replace(/-/g, " "), hex: "#" + match[2].toUpperCase(), image_url: supabase.storage.from("product-catalogue").getPublicUrl("gd57/" + file.name).data.publicUrl } : null; }).filter(Boolean);\n    return NextResponse.json({ templates });\n  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load hoodie colour templates." }, { status: 500 }); }\n}\n\nexport async function POST(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  try {
    const form = await request.formData();
    const image = form.get("image");
    const colourName = String(form.get("colour_name") ?? "").trim().slice(0, 40);
    const hex = String(form.get("hex") ?? "").toUpperCase();
    if (!(image instanceof File) || image.type !== "image/webp" || image.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "The recoloured template must be a WebP image no larger than 15 MB." }, { status: 400 });
    }
    if (!colourName || !/^#[0-9A-F]{6}$/.test(hex)) return NextResponse.json({ error: "Enter a colour name and choose a valid colour." }, { status: 400 });
    const slug = colourName.normalize("NFKD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toUpperCase();
    if (!slug || slug === "BLK" || slug === "BLACK") return NextResponse.json({ error: "Choose a different name; the original black template is protected." }, { status: 400 });
    const secret = setting("SUPABASE_SECRET_KEY") || setting("SUPABASE_SERVICE_ROLE_KEY");
    if (!secret) throw new Error("Supabase server key is missing from the production Worker runtime secrets.");
    const supabase = createClient(setting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co", secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const path = "gd57/" + slug + "-" + hex.slice(1) + "-front.webp";
    const { error } = await supabase.storage.from("product-catalogue").upload(path, image, { contentType: "image/webp", upsert: true, cacheControl: "3600" });
    if (error) throw error;
    const url = supabase.storage.from("product-catalogue").getPublicUrl(path).data.publicUrl;
    return NextResponse.json({ success: true, colour_name: colourName, hex, image_url: url, message: colourName + " hoodie template saved to the product catalogue." });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save the colour template." }, { status: 500 });
  }
}
