import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createClient } from "@supabase/supabase-js";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

export async function GET() {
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
      error: "Storage monitoring is not configured. Add SUPABASE_SERVICE_ROLE_KEY as a Runtime secret on the production Worker.",
      code: "SUPABASE_KEY_MISSING",
    }, { status: 503 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc("get_storage_usage_summary");

  if (error) {
    return NextResponse.json({
      error: `Could not read Supabase storage usage: ${error.message}`,
    }, { status: 502 });
  }

  const buckets = (data ?? []).map((row: { bucket_id: string; object_count: number | string; total_bytes: number | string }) => ({
    bucket: row.bucket_id,
    files: Number(row.object_count),
    bytes: Number(row.total_bytes),
  }));
  const totalBytes = buckets.reduce((sum: number, bucket: { bytes: number }) => sum + bucket.bytes, 0);

  return NextResponse.json({
    totalBytes,
    totalFiles: buckets.reduce((sum: number, bucket: { files: number }) => sum + bucket.files, 0),
    buckets,
    warningBytes: 900 * 1024 * 1024,
    limitBytes: 1024 * 1024 * 1024,
    measuredAt: new Date().toISOString(),
    measurement: "current-stored-files",
  }, {
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}
