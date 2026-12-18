import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";
import { MockClubStore } from "@/components/mock-club-store";

export const dynamic = "force-dynamic";

export default async function MockStorePage({ params }: { params: Promise<{ clubId: string }> }) {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  let workerSecret = "";
  try {
    const env = getCloudflareContext().env as Record<string, unknown>;
    if (typeof env.CLUB_STORE_SESSION_SECRET === "string") workerSecret = env.CLUB_STORE_SESSION_SECRET;
  } catch {}
  const secret = workerSecret || process.env.CLUB_STORE_SESSION_SECRET || "";
  if (!(await isValidSession(token, secret))) redirect("/login");
  const { clubId } = await params;
  return <MockClubStore clubId={clubId} />;
}
