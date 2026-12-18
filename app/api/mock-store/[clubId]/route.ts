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
async function db() {
  const secret = setting("SUPABASE_SECRET_KEY") || setting("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new Error("Supabase server key is missing from the production Worker runtime secrets.");
  return createClient(setting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co", secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function authorised() {
  const jar = await cookies();
  return isValidSession(jar.get(SESSION_COOKIE)?.value, setting("CLUB_STORE_SESSION_SECRET"));
}

export async function GET(_request: Request, { params }: { params: Promise<{ clubId: string }> }) {
  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  try {
    const { clubId } = await params;
    const supabase = await db();
    const [{ data: club, error: clubError }, { data: rows, error: rowsError }, { data: templatePlacements, error: placementError }] = await Promise.all([
      supabase.from("clubs").select("*").eq("id", clubId).single(),
      supabase.from("club_design_products").select("id,design_id,design_name,product_title,primary_colour,secondary_colour,established_year,print_x,print_y,print_scale,created_at,catalogue_products(id,product_code,product_name,brand,category,description,image_folder)").eq("club_id", clubId).order("created_at", { ascending: false }).limit(100),
      supabase.from("design_template_placements").select("design_id,product_code,print_x,print_y,print_scale")
    ]);
    if (clubError || !club) return NextResponse.json({ error: "Club store not found." }, { status: 404 });
    if (rowsError) throw rowsError;
    if (placementError) throw placementError;
    const placementByTemplate = new Map((templatePlacements ?? []).map((placement: any) => [placement.design_id + ":" + placement.product_code, placement]));
    const badgePath = "club-badges/" + club.id + "/badge.png";
    const { data: badgeFiles } = await supabase.storage.from("product-catalogue").list("club-badges/" + club.id, { limit: 20 });
    const hasBadge = (badgeFiles ?? []).some((file) => file.name === "badge.png");
    const badgeUrl = hasBadge ? supabase.storage.from("product-catalogue").getPublicUrl(badgePath).data.publicUrl + "?v=" + Date.now() : null;
    const folders = [...new Set((rows ?? []).map((row: any) => row.catalogue_products?.image_folder).filter((value: unknown): value is string => typeof value === "string" && !!value))];
    const images: Record<string, { code: string; url: string }[]> = {};
    const drawstrings: Record<string, string> = {};
    await Promise.all(folders.map(async (folder) => {
      const { data: files } = await supabase.storage.from("product-catalogue").list(folder, { limit: 100, sortBy: { column: "name", order: "asc" } });
      const fronts = (files ?? []).filter((file) => /-front\.(webp|png|jpe?g)$/i.test(file.name));
      const base = (files ?? []).find((file) => /^BLK-front-base\.(png|webp|jpe?g)$/i.test(file.name));
      images[folder] = fronts.map((file) => ({
        code: file.name.replace(/-front\.(webp|png|jpe?g)$/i, ""),
        url: supabase.storage.from("product-catalogue").getPublicUrl(folder + "/" + file.name).data.publicUrl
      }));
      if (base) {
        const baseUrl = supabase.storage.from("product-catalogue").getPublicUrl(folder + "/" + base.name).data.publicUrl;
        const blackIndex = images[folder].findIndex((image) => image.code === "BLK");
        if (blackIndex >= 0) images[folder][blackIndex] = { code: "BLK", url: baseUrl };
        else images[folder].push({ code: "BLK", url: baseUrl });
      }
      const strings = (files ?? []).find((file) => /^BLK-front-drawstrings\.(png|webp|jpe?g)$/i.test(file.name));
      if (strings) drawstrings[folder] = supabase.storage.from("product-catalogue").getPublicUrl(folder + "/" + strings.name).data.publicUrl;
    }));
    const products = (rows ?? []).map((row: any) => {
      const garment = Array.isArray(row.catalogue_products) ? row.catalogue_products[0] : row.catalogue_products;
      const options = garment?.image_folder ? images[garment.image_folder] ?? [] : [];
      const preferredCode = garment?.product_code === "AT001" ? "ACW" : garment?.product_code === "GD57" ? "BLK" : "";
      const selected = options.find((image) => image.code === preferredCode) ?? options[0] ?? null;
      const templatePlacement = placementByTemplate.get(row.design_id + ":" + garment?.product_code) as any;
      return {
        ...row,
        catalogue_products: garment,
        ...(templatePlacement ? {
          print_x: templatePlacement.print_x,
          print_y: templatePlacement.print_y,
          print_scale: templatePlacement.print_scale
        } : {}),
        image_url: selected?.url ?? null,
        colour_options: options,
        drawstrings_url: garment?.product_code === "GD57" ? drawstrings[garment.image_folder] ?? null : null
      };
    });
    return NextResponse.json({ club: { ...club, badge_url: badgeUrl }, products });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load this club store." }, { status: 500 });
  }
}
