import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createClient } from "@supabase/supabase-js";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";

export const runtime = "nodejs";

const allowedCodes = new Set([
  "ACW", "AIR", "BOT", "BPI", "BUR", "COR", "DBK", "DSN", "DUL", "ERG",
  "FIR", "HEA", "HPK", "KEL", "MOC", "NFN", "NTS", "OCR", "PUR", "ROY",
  "SAP", "SDC", "SEF", "SKY", "SNY",
]);

function runtimeSetting(name: string) {
  let workerEnv: Record<string, unknown> = {};
  try {
    workerEnv = getCloudflareContext().env as Record<string, unknown>;
  } catch {
    // Fall back to the Node.js compatibility environment.
  }
  const value = workerEnv[name];
  return (typeof value === "string" && value) || process.env[name] || "";
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const sessionSecret = runtimeSetting("CLUB_STORE_SESSION_SECRET");
  if (!(await isValidSession(token, sessionSecret))) {
    return NextResponse.json({ error: "Your session has expired. Sign in again." }, { status: 401 });
  }

  const supabaseUrl = runtimeSetting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co";
  const serviceKey = runtimeSetting("SUPABASE_SERVICE_ROLE_KEY") || runtimeSetting("SUPABASE_SECRET_KEY");
  if (!serviceKey) {
    return NextResponse.json({
      code: "SUPABASE_KEY_MISSING",
      error: "The image uploader is not connected to Supabase yet. Add SUPABASE_SECRET_KEY as a Runtime secret on the production Worker (recommended), or use SUPABASE_SERVICE_ROLE_KEY. This is a one-time server setting.",
    }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "The upload could not be read. Please choose the image folder again." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image file was received." }, { status: 400 });
  }

  const match = /^([A-Z]{3})-(front|back)\.webp$/i.exec(file.name);
  if (!match || !allowedCodes.has(match[1].toUpperCase())) {
    return NextResponse.json({ error: `Unexpected filename: ${file.name}. Choose the supplied awdis-at001 image folder.` }, { status: 400 });
  }
  if (file.type !== "image/webp" || file.size === 0 || file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: `${file.name} is not a valid WebP image or exceeds the 5 MB limit.` }, { status: 400 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const path = `awdis-at001/${match[1].toUpperCase()}-${match[2].toLowerCase()}.webp`;
  const { error } = await supabase.storage
    .from("product-catalogue")
    .upload(path, file, { contentType: "image/webp", cacheControl: "31536000", upsert: true });

  if (error) {
    return NextResponse.json({ error: `Supabase could not save ${file.name}: ${error.message}` }, { status: 502 });
  }

  return NextResponse.json({ ok: true, path });
}
