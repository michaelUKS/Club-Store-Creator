import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";
import { SignOutButton } from "@/components/sign-out-button";
import { ClubStudio } from "@/components/club-studio";

export const dynamic = "force-dynamic";

export default async function ClubStudioPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  let workerSecret = "";
  try {
    const workerEnv = getCloudflareContext().env as Record<string, unknown>;
    if (typeof workerEnv.CLUB_STORE_SESSION_SECRET === "string") workerSecret = workerEnv.CLUB_STORE_SESSION_SECRET;
  } catch {}
  const sessionSecret = workerSecret || process.env.CLUB_STORE_SESSION_SECRET || "";
  if (!(await isValidSession(token, sessionSecret))) redirect("/login");
  return <main className="dashboard-shell">
    <header className="dashboard-header"><a className="brand" href="/dashboard">Club Store Creator</a><div className="header-actions"><a className="header-link" href="/dashboard/catalogue">Catalogue</a><a className="header-link" href="/dashboard/club-studio">Design studio</a><a href="/dashboard/mock-stores" className="header-link">Mock stores</a><a className="header-link" href="/dashboard/products">Manage garments</a><a className="header-link" href="/dashboard">Dashboard</a><SignOutButton /></div></header>
    <ClubStudio />
  </main>;
}
