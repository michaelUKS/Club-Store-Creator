import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createClient } from "@supabase/supabase-js";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";

export const runtime = "nodejs";

function runtimeSetting(name: string) {
  let workerEnv: Record<string, unknown> = {};
  try { workerEnv = getCloudflareContext().env as Record<string, unknown>; } catch {}
  const value = workerEnv[name];
  return (typeof value === "string" && value) || process.env[name] || "";
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const sessionSecret = runtimeSetting("CLUB_STORE_SESSION_SECRET");
  if (!(await isValidSession(token, sessionSecret))) return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });

  const supabaseUrl = runtimeSetting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co";
  const secretKey = runtimeSetting("SUPABASE_SECRET_KEY") || runtimeSetting("SUPABASE_SERVICE_ROLE_KEY");
  if (!secretKey) return NextResponse.json({
    code: "SUPABASE_KEY_MISSING",
    error: "The image uploader is not connected to Supabase. Check the SUPABASE_SECRET_KEY Runtime secret on the production Worker.",
  }, { status: 503 });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "The upload could not be read. Please choose the ZIP again." }, { status: 400 }); }
  const file = form.get("file");
  const productCode = String(form.get("productCode") ?? "").toUpperCase();
  const colourCode = String(form.get("colourCode") ?? "").toUpperCase();
  if (!(file instanceof File)) return NextResponse.json({ error: "No image file was received." }, { status: 400 });
  if (!/^[A-Z0-9]{3,12}$/.test(productCode) || !/^[A-Z0-9]{2,6}$/.test(colourCode)) return NextResponse.json({ error: "The product code or colour code in this image filename is not recognised." }, { status: 400 });
  const match = /^([A-Z0-9]{2,6})-(front|back)\.webp$/i.exec(file.name);
  if (!match || match[1].toUpperCase() !== colourCode) return NextResponse.json({ error: "The converted image filename does not match its colour code." }, { status: 400 });
  if (file.type !== "image/webp" || file.size === 0 || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: file.name + " is not a valid WebP image or exceeds the 5 MB limit." }, { status: 400 });

  const supabase = createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  // Adult AT001 and children's AT001B deliberately share one image set.
  const folder = productCode === "AT001" || productCode === "AT001B" ? "awdis-at001" : productCode.toLowerCase();
  const path = folder + "/" + colourCode.toLowerCase() + "-" + match[2].toLowerCase() + ".webp";
  const { error } = await supabase.storage.from("product-catalogue").upload(path, file, {
    contentType: "image/webp", cacheControl: "31536000", upsert: true,
  });
  if (error) return NextResponse.json({ error: "Supabase could not save " + file.name + ": " + error.message }, { status: 502 });
  return NextResponse.json({ ok: true, path });
}
