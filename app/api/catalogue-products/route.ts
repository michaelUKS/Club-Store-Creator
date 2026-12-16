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
async function client() {
  const secret = setting("SUPABASE_SECRET_KEY") || setting("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is missing from the production Worker runtime secrets.");
  return createClient(setting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co", secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function authorised() {
  const jar = await cookies();
  return isValidSession(jar.get(SESSION_COOKIE)?.value, setting("CLUB_STORE_SESSION_SECRET"));
}

export async function GET() {
  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  try {
    const supabase = await client();
    const { data, error } = await supabase.from("catalogue_products").select("*").order("category").order("product_name");
    if (error) throw error;
    return NextResponse.json({ products: data ?? [] });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load products." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Enter the product details and try again." }, { status: 400 }); }
  const productCode = String(body.product_code ?? "").trim().toUpperCase();
  const brand = String(body.brand ?? "").trim();
  const productName = String(body.product_name ?? "").trim();
  const category = String(body.category ?? "").trim();
  const supplier = String(body.supplier ?? "PenCarrie").trim();
  const supplierUrl = String(body.supplier_url ?? "").trim();
  const description = String(body.description ?? "").trim();
  if (!/^[A-Z0-9]{3,12}$/.test(productCode)) return NextResponse.json({ error: "Use the supplier product code, 3–12 letters or numbers." }, { status: 400 });
  if (!brand || !productName) return NextResponse.json({ error: "Brand and product name are required." }, { status: 400 });
  if (!["T-shirts","Sweatshirts","Hoodies","Polos","Other"].includes(category)) return NextResponse.json({ error: "Choose a valid product category." }, { status: 400 });
  if (supplierUrl && !/^https:\/\//i.test(supplierUrl)) return NextResponse.json({ error: "Supplier link must start with https://." }, { status: 400 });
  const imageFolder = productCode === "AT001" || productCode === "AT001B" ? "awdis-at001" : productCode.toLowerCase();
  try {
    const supabase = await client();
    const { data, error } = await supabase.from("catalogue_products").upsert({
      product_code: productCode, brand, product_name: productName, category, supplier, supplier_url: supplierUrl || null,
      description: description || null, image_folder: imageFolder, active: true, updated_at: new Date().toISOString(),
    }, { onConflict: "product_code" }).select("*").single();
    if (error) throw error;
    return NextResponse.json({ product: data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not save this product." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  let body: { product_code?: string; active?: boolean };
  try { body = await request.json() as typeof body; } catch { return NextResponse.json({ error: "Invalid update." }, { status: 400 }); }
  const productCode = String(body.product_code ?? "").toUpperCase();
  if (!/^[A-Z0-9]{3,12}$/.test(productCode) || typeof body.active !== "boolean") return NextResponse.json({ error: "Invalid product status update." }, { status: 400 });
  try {
    const supabase = await client();
    const { error } = await supabase.from("catalogue_products").update({ active: body.active, updated_at: new Date().toISOString() }).eq("product_code", productCode);
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not update product." }, { status: 500 });
  }
}
