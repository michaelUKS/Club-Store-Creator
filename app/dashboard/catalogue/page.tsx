import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";
import { SignOutButton } from "@/components/sign-out-button";
import { ProductCatalogue } from "@/components/product-catalogue";

export const dynamic = "force-dynamic";

export default async function CataloguePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  let workerSecret = "";
  try {
    const workerEnv = getCloudflareContext().env as Record<string, unknown>;
    if (typeof workerEnv.CLUB_STORE_SESSION_SECRET === "string") workerSecret = workerEnv.CLUB_STORE_SESSION_SECRET;
  } catch {
    // Use the Node.js compatibility environment fallback below.
  }
  const sessionSecret = workerSecret || process.env.CLUB_STORE_SESSION_SECRET || "";
  if (!(await isValidSession(token, sessionSecret))) redirect("/login");

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <a className="brand" href="/dashboard">Club Store Creator</a>
        <div className="header-actions"><a href="/dashboard/catalogue" className="header-link">Catalogue</a><a href="/dashboard/club-studio" className="header-link">Design studio</a><a href="/dashboard/mock-stores" className="header-link">Mock stores</a><a href="/dashboard/products" className="header-link">Manage products</a><a href="/dashboard" className="header-link">Dashboard</a><SignOutButton /></div>
      </header>
      <ProductCatalogue />
    </main>
  );
}
