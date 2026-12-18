import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createClient } from "@supabase/supabase-js";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function errorMessage(error: unknown) {
  if (error && typeof error === "object") {
    const e = error as { message?: string; details?: string; hint?: string; code?: string };
    return [e.message, e.details, e.hint, e.code ? `(${e.code})` : ""].filter(Boolean).join(" · ") || JSON.stringify(error);
  }
  return error instanceof Error ? error.message : String(error);
}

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
const designs: Record<string, string> = { "bold-stack": "Echo Type", "archived": "Archived", "rochdale-heritage": "Rochdale Heritage", "bay-script": "Bay Script", "shirt-stripes-badge": "Club Colours & Badge", "badge-only": "Large Club Badge", "left-chest-badge": "Left Chest Badge", "diagonal-supporter": "Diagonal Supporter" };

export async function GET(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  try {
    const supabase = await db();
    const [clubs, garments, generated, templatePlacements] = await Promise.all([
      supabase.from("clubs").select("*").order("club_name"),
      supabase.from("catalogue_products").select("id,product_code,brand,product_name,category").eq("active", true).order("category").order("product_name"),
      supabase.from("club_design_products").select("*,clubs(id,club_name),catalogue_products(product_code,product_name,image_folder)").order("created_at", { ascending: false }).limit(100),
      supabase.from("design_template_placements").select("design_id,product_code,print_x,print_y,print_scale")
    ]);
    if (clubs.error) throw clubs.error;
    if (garments.error) throw garments.error;
    if (generated.error) throw generated.error;
    if (templatePlacements.error) throw templatePlacements.error;
    const requestedClubId = new URL(request.url).searchParams.get("club_id");
    const targetClubId = requestedClubId && (clubs.data ?? []).some((club: any) => club.id === requestedClubId)
      ? requestedClubId
      : (clubs.data ?? [])[0]?.id;
    const generatedRows = generated.data ?? [];
    const folders = [...new Set(generatedRows.map((item: any) => item.catalogue_products?.image_folder).filter((folder: unknown): folder is string => typeof folder === "string" && !!folder))];
    const imageByFolder: Record<string, string> = {};
    const drawstringsByFolder: Record<string, string> = {};
    await Promise.all(folders.map(async (folder) => {
      const { data: files } = await supabase.storage.from("product-catalogue").list(folder, { limit: 100, sortBy: { column: "name", order: "asc" } });
      const frontFiles = (files ?? []).filter((file) => /-front\.webp$/i.test(file.name));
      const preferred = folder === "awdis-at001" ? "ACW-front.webp" : folder === "gd57" ? "BLK-front.webp" : "";
      const selected = frontFiles.find((file) => file.name === preferred) ?? frontFiles[0];
      const uploadedBase = folder === "gd57" ? (files ?? []).find((file) => /^BLK-front-base\.(png|webp|jpg)$/i.test(file.name)) : undefined;
      const uploadedCords = folder === "gd57" ? (files ?? []).find((file) => /^BLK-front-drawstrings\.(png|webp|jpg)$/i.test(file.name)) : undefined;
      if (uploadedBase) imageByFolder[folder] = supabase.storage.from("product-catalogue").getPublicUrl(folder + "/" + uploadedBase.name).data.publicUrl;
      else if (selected) imageByFolder[folder] = supabase.storage.from("product-catalogue").getPublicUrl(folder + "/" + selected.name).data.publicUrl;
      if (uploadedCords) drawstringsByFolder[folder] = supabase.storage.from("product-catalogue").getPublicUrl(folder + "/" + uploadedCords.name).data.publicUrl;
    }));
    // A badge URL is only returned when the corresponding Storage object exists.
    // The previous implementation fabricated a URL for every club, even when no
    // PNG had ever been uploaded, which made the preview silently hide a 404 image.
    const badgeStorage = supabase.storage.from("product-catalogue");
    const clubsWithBadges = await Promise.all((clubs.data ?? []).map(async (club: any) => {
      if (club.id !== targetClubId) return { ...club, badge_url: null };
      const badgePath = "club-badges/" + club.id + "/badge.png";
      const { data: badgeFiles, error: badgeListError } = await badgeStorage.list("club-badges/" + club.id, { limit: 100 });
      let badgeExists = !badgeListError && (badgeFiles ?? []).some((file: any) => file.name === "badge.png");

      // Linton Hotspur had no badge object in Storage. Provision its official
      // crest from the East of Scotland Football League's published club badge,
      // then keep it in the same per-club path used by all future uploads.
      if (!badgeExists && !badgeListError && String(club.club_name).trim().toLowerCase() === "linton hotspur") {
        const officialBadgeResponse = await fetch("https://www.eosfl.com/img/eosfl/tn/hotspur-%28002%29.png");
        if (officialBadgeResponse.ok) {
          const badgeBytes = new Uint8Array(await officialBadgeResponse.arrayBuffer());
          const isPng = badgeBytes.length >= 8 &&
            badgeBytes[0] === 0x89 && badgeBytes[1] === 0x50 && badgeBytes[2] === 0x4e && badgeBytes[3] === 0x47 &&
            badgeBytes[4] === 0x0d && badgeBytes[5] === 0x0a && badgeBytes[6] === 0x1a && badgeBytes[7] === 0x0a;
          if (isPng) {
            const { error: badgeUploadError } = await badgeStorage.upload(
              badgePath,
              new Blob([badgeBytes], { type: "image/png" }),
              { contentType: "image/png", upsert: true, cacheControl: "3600" }
            );
            badgeExists = !badgeUploadError;
          }
        }
      }

      return {
        ...club,
        badge_url: badgeExists
          ? badgeStorage.getPublicUrl(badgePath).data.publicUrl + "?v=" + Date.now()
          : null
      };
    }));
    const badgeByClub = new Map(clubsWithBadges.map((club: any) => [club.id, club.badge_url]));
    const placementByTemplate = new Map((templatePlacements.data ?? []).map((p: any) => [p.design_id + ":" + p.product_code, p]));
    const generatedWithImages = generatedRows.map((item: any) => {
      const shared = placementByTemplate.get(item.design_id + ":" + item.catalogue_products?.product_code) as any;
      // PostgREST can return a joined relation as either an object or a one-item
      // array depending on relationship metadata. Resolve the club by its FK as
      // well, so the saved badge is never lost when rendering generated products.
      const joinedClub = Array.isArray(item.clubs) ? item.clubs[0] : item.clubs;
      const clubId = item.club_id ?? joinedClub?.id;
      const badgeUrl = clubId ? badgeByClub.get(clubId) ?? null : null;
      return ({
      ...item,
      clubs: joinedClub ? { ...joinedClub, badge_url: badgeUrl } : joinedClub,
      ...(shared ? { print_x: shared.print_x, print_y: shared.print_y, print_scale: shared.print_scale } : {}),
      image_url: item.catalogue_products?.image_folder ? imageByFolder[item.catalogue_products.image_folder] ?? null : null,
      drawstrings_url: item.catalogue_products?.product_code === "GD57" ? drawstringsByFolder[item.catalogue_products.image_folder] ?? null : null
    }); });
    return NextResponse.json({ clubs: clubsWithBadges, garments: garments.data ?? [], generated: generatedWithImages });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) || "Could not load club studio." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  const isMultipart = request.headers.get("content-type")?.includes("multipart/form-data");
  let body: Record<string, unknown> = {};
  let form: FormData | null = null;
  try {
    // Parse multipart bodies inside the guarded block so a malformed or stalled
    // form upload always returns a useful API error instead of leaving the UI waiting.
    if (isMultipart) form = await request.formData();
    else { try { body = await request.json() as Record<string, unknown>; } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); } }
    const supabase = await db();
    if (form?.get("action") === "upload_club_badge") {
      const clubId = String(form.get("club_id") ?? "");
      const file = form.get("badge");
      if (!clubId || !(file instanceof File)) return NextResponse.json({ error: "Choose a club and PNG badge." }, { status: 400 });
      if (file.type !== "image/png" || !file.name.toLowerCase().endsWith(".png")) return NextResponse.json({ error: "Only PNG badge images are accepted." }, { status: 400 });
      if (file.size < 8 || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "The badge must be a valid PNG between 8 bytes and 5 MB." }, { status: 400 });
      const pngSignature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      if (pngSignature[0] !== 0x89 || pngSignature[1] !== 0x50 || pngSignature[2] !== 0x4e || pngSignature[3] !== 0x47 ||
          pngSignature[4] !== 0x0d || pngSignature[5] !== 0x0a || pngSignature[6] !== 0x1a || pngSignature[7] !== 0x0a) {
        return NextResponse.json({ error: "This file is not a valid PNG image. Please choose the original PNG badge." }, { status: 400 });
      }
      const { data: club, error: clubError } = await supabase.from("clubs").select("id").eq("id", clubId).single();
      if (clubError || !club) return NextResponse.json({ error: "Club not found. Save the club details first." }, { status: 404 });
      const path = "club-badges/" + clubId + "/badge.png";
      // Use the Storage HTTP endpoint directly with a bounded request timeout.
      // This avoids an unbounded SDK upload wait in the Worker and gives the UI
      // a concrete Storage response when the upload is rejected.
      const serverKey = setting("SUPABASE_SECRET_KEY") || setting("SUPABASE_SERVICE_ROLE_KEY");
      const supabaseUrl = setting("NEXT_PUBLIC_SUPABASE_URL") || "https://rdkuvojbiqmqeqfyeato.supabase.co";
      const storageUrl = supabaseUrl.replace(/\/$/, "") + "/storage/v1/object/product-catalogue/" + path.split("/").map(encodeURIComponent).join("/");
      let storageResponse: Response;
      try {
        storageResponse = await fetch(storageUrl, {
          method: "POST",
          headers: {
            apikey: serverKey,
            Authorization: "Bearer " + serverKey,
            "Content-Type": "image/png",
            "x-upsert": "true",
            "cache-control": "0"
          },
          body: new Uint8Array(await file.arrayBuffer()),
          signal: AbortSignal.timeout(20000)
        });
      } catch (uploadFailure) {
        const reason = uploadFailure instanceof Error && uploadFailure.name === "TimeoutError"
          ? "Supabase Storage did not respond within 20 seconds. Please try the upload once more."
          : errorMessage(uploadFailure);
        return NextResponse.json({ error: "Badge upload failed: " + reason }, { status: 502 });
      }
      if (!storageResponse.ok) {
        const detail = await storageResponse.text().catch(() => "");
        return NextResponse.json({ error: "Supabase Storage rejected the badge (" + storageResponse.status + "). " + detail.slice(0, 500) }, { status: 502 });
      }
      // Do not report success until the uploaded object can actually be read back.
      // This catches cases where the Storage API acknowledges a request but the
      // expected club-badge object is not available to the preview.
      let verification: Response;
      try {
        verification = await fetch(storageUrl, {
          method: "GET",
          headers: { apikey: serverKey, Authorization: "Bearer " + serverKey },
          signal: AbortSignal.timeout(10000)
        });
      } catch (verificationFailure) {
        return NextResponse.json({ error: "Storage accepted the upload but the badge could not be verified: " + errorMessage(verificationFailure) }, { status: 502 });
      }
      if (!verification.ok) {
        const detail = await verification.text().catch(() => "");
        return NextResponse.json({ error: "Storage accepted the upload but the saved badge could not be read back (" + verification.status + "). " + detail.slice(0, 300) }, { status: 502 });
      }
      await verification.body?.cancel();
      const badgeUrl = supabase.storage.from("product-catalogue").getPublicUrl(path).data.publicUrl + "?v=" + Date.now();
      return NextResponse.json({ badge_url: badgeUrl });
    }
    if (body.action === "save_club") {
      const clubName = String(body.club_name ?? "").trim().slice(0, 100);
      const primary = String(body.primary_colour ?? "");
      const secondary = String(body.secondary_colour ?? "");
      if (!clubName) return NextResponse.json({ error: "Enter a club name." }, { status: 400 });
      if (!/^#[0-9A-Fa-f]{6}$/.test(primary) || !/^#[0-9A-Fa-f]{6}$/.test(secondary)) return NextResponse.json({ error: "Choose valid primary and secondary colours." }, { status: 400 });
      const id = typeof body.id === "string" ? body.id : "";
      const yearRaw = String(body.established_year ?? "").trim();
      const establishedYear = yearRaw ? Number(yearRaw) : null;
      if (establishedYear !== null && (!Number.isInteger(establishedYear) || establishedYear < 1800 || establishedYear > 2100)) return NextResponse.json({ error: "Enter a valid established year between 1800 and 2100." }, { status: 400 });
      const values = { club_name: clubName, primary_colour: primary.toUpperCase(), secondary_colour: secondary.toUpperCase(), established_year: establishedYear, updated_at: new Date().toISOString() };
      let result;
      if (id) {
        result = await supabase.from("clubs").update(values).eq("id", id).select("*").single();
      } else {
        const { data: existing, error: lookupError } = await supabase.from("clubs").select("id").ilike("club_name", clubName).maybeSingle();
        if (lookupError) throw lookupError;
        result = existing?.id
          ? await supabase.from("clubs").update(values).eq("id", existing.id).select("*").single()
          : await supabase.from("clubs").insert(values).select("*").single();
      }
      if (result.error) throw result.error;
      return NextResponse.json({ club: result.data });
    }
    if (body.action === "save_template_placement") {
      const productId = String(body.product_id ?? "");
      const x = Number(body.x), y = Number(body.y), scale = Number(body.scale);
      if (!productId || !Number.isFinite(x) || x < 20 || x > 80 || !Number.isFinite(y) || y < 12 || y > 75 || !Number.isFinite(scale) || scale < 15 || scale > 80) return NextResponse.json({ error: "Template placement values are outside the allowed range." }, { status: 400 });
      const { data: product, error: productError } = await supabase.from("club_design_products").select("design_id,catalogue_products(product_code)").eq("id", productId).single();
      if (productError || !product) throw productError ?? new Error("Product not found.");
      const garmentCode = (product as any).catalogue_products?.product_code;
      if (!garmentCode) throw new Error("Could not identify the garment for this template.");
      const { data, error } = await supabase.from("design_template_placements").upsert({ design_id: product.design_id, product_code: garmentCode, print_x: x, print_y: y, print_scale: scale, updated_at: new Date().toISOString() }, { onConflict: "design_id,product_code" }).select("*").single();
      if (error) throw error;
      return NextResponse.json({ placement: data });
    }
    if (body.action === "update_placement") {
      const productId = String(body.product_id ?? "");
      const x = Number(body.x), y = Number(body.y), scale = Number(body.scale);
      if (!productId || !Number.isFinite(x) || x < 20 || x > 80 || !Number.isFinite(y) || y < 12 || y > 75 || !Number.isFinite(scale) || scale < 15 || scale > 80) {
        return NextResponse.json({ error: "Print placement values are outside the allowed range." }, { status: 400 });
      }
      const { data, error } = await supabase.from("club_design_products").update({ print_x: x, print_y: y, print_scale: scale }).eq("id", productId).select("id,print_x,print_y,print_scale").single();
      if (error) throw error;
      return NextResponse.json({ placement: data });
    }
    if (body.action === "create_products") {
      const clubId = String(body.club_id ?? "");
      const designIds = Array.isArray(body.design_ids) ? body.design_ids.filter((id): id is string => typeof id === "string" && !!designs[id]) : [];
      const productCodes = Array.isArray(body.product_codes) ? body.product_codes.filter((code): code is string => typeof code === "string" && /^[A-Z0-9]{3,12}$/.test(code)) : [];
      if (!clubId || !designIds.length || !productCodes.length) return NextResponse.json({ error: "Choose a saved club, at least one design and at least one garment." }, { status: 400 });
      const { data: club, error: clubError } = await supabase.from("clubs").select("*").eq("id", clubId).single();
      if (clubError || !club) throw clubError ?? new Error("Club not found.");
      const { data: garments, error: garmentError } = await supabase.from("catalogue_products").select("id,product_code,product_name,category").in("product_code", productCodes).eq("active", true);
      if (garmentError) throw garmentError;
      const { data: sharedPlacements, error: placementError } = await supabase.from("design_template_placements").select("design_id,product_code,print_x,print_y,print_scale").in("design_id", designIds).in("product_code", productCodes);
      if (placementError) throw placementError;
      const placementMap = new Map((sharedPlacements ?? []).map((p: any) => [p.design_id + ":" + p.product_code, p]));
      const rows = (garments ?? []).flatMap((garment) => designIds.filter((designId) => designId !== "shirt-stripes-badge" || garment.product_code === "AT001").map((designId) => {
        const placement = placementMap.get(designId + ":" + garment.product_code) as any;
        return ({
        club_id: club.id, catalogue_product_id: garment.id, design_id: designId, design_name: designs[designId],
        product_title: club.club_name + " " + garment.product_name + " - " + designs[designId],
        primary_colour: club.primary_colour, secondary_colour: club.secondary_colour, established_year: club.established_year,
        design_text: club.club_name,
        // The database requires a complete placement for every generated product.
        // Use the editor's standard starting position unless a saved template exists.
        print_x: placement?.print_x ?? 50,
        print_y: placement?.print_y ?? 31,
        print_scale: placement?.print_scale ?? (designId === "shirt-stripes-badge" ? 78 : designId === "left-chest-badge" ? 20 : 42),
        ...(designId === "left-chest-badge" && !placement ? { print_x: 39, print_y: 31 } : {})
      }); }));
      if (!rows.length) return NextResponse.json({ error: "No active garments matched the selection." }, { status: 400 });
      const { data, error } = await supabase.from("club_design_products").upsert(rows, { onConflict: "club_id,catalogue_product_id,design_id" }).select("*");
      if (error) throw error;
      return NextResponse.json({ products: data ?? [] });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: errorMessage(error) || "Could not save your changes." }, { status: 500 });
  }
}
