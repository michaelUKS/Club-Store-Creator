import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The catalogue source images are already public. Keep this proxy deliberately
// narrow: it exposes only the existing front/back WebP assets by known codes.
const allowed = new Set(["ACW", "ABK", "ANV", "RED", "ROY", "WHI"]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const colour = String(searchParams.get("colour") ?? "ACW").toUpperCase();
  const view = String(searchParams.get("view") ?? "front").toLowerCase();
  if (!allowed.has(colour) || !["front", "back"].includes(view)) {
    return NextResponse.json({ error: "Unknown catalogue image." }, { status: 400 });
  }

  const source = `https://rdkuvojbiqmqeqfyeato.supabase.co/storage/v1/object/public/product-catalogue/awdis-at001/${colour}-${view}.webp`;
  try {
    const response = await fetch(source, { cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: "The original catalogue image could not be retrieved.", status: response.status }, { status: 502 });
    const image = await response.arrayBuffer();
    return new Response(image, {
      status: 200,
      headers: {
        "Content-Type": response.headers.get("content-type") || "image/webp",
        "Content-Length": String(image.byteLength),
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="${colour}-${view}.webp"`,
        "X-Source-Image": "product-catalogue/awdis-at001",
      },
    });
  } catch {
    return NextResponse.json({ error: "Could not reach the catalogue image store." }, { status: 502 });
  }
}
