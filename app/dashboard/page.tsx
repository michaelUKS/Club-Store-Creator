import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { isValidSession, SESSION_COOKIE } from "@/lib/password-session";
import { SignOutButton } from "@/components/sign-out-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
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
        <div className="header-actions"><a href="/dashboard/catalogue" className="header-link">Catalogue</a><a href="/dashboard/club-studio" className="header-link">Design studio</a><a href="/dashboard/mock-stores" className="header-link">Mock stores</a><a href="/dashboard/products" className="header-link">Manage products</a><SignOutButton /></div>
      </header>
      <section className="dashboard-content">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>Welcome to Club Store Creator</h1>
        <p className="muted">Your made-to-order club merchandise workspace.</p>
        <a className="catalogue-launch" href="/dashboard/catalogue">
          <span className="catalogue-launch-icon">▦</span>
          <span><strong>Product catalogue</strong><small>Browse blank garments and available colours</small></span>
          <span className="catalogue-launch-arrow">→</span>
        </a>
        <a className="catalogue-launch" href="/dashboard/club-studio">
          <span className="catalogue-launch-icon">✳</span>
          <span><strong>Club design studio</strong><small>Save club colours, choose a design and create branded products</small></span>
          <span className="catalogue-launch-arrow">→</span>
        </a>
        <a className="catalogue-launch" href="/dashboard/mock-stores">
          <span className="catalogue-launch-icon">◈</span>
          <span><strong>Mock club stores</strong><small>Preview a branded storefront for every club</small></span>
          <span className="catalogue-launch-arrow">→</span>
        </a>
        <a className="catalogue-launch" href="/dashboard/products">
          <span className="catalogue-launch-icon">＋</span>
          <span><strong>Product management</strong><small>Add products, edit supplier details and manage image attachments</small></span>
          <span className="catalogue-launch-arrow">→</span>
        </a>
        <div className="welcome-panel">
          <span className="status-dot" />
          <div>
            <h2>Your workspace is ready</h2>
            <p>Password access is active. Your session is protected by a secure, signed cookie.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
