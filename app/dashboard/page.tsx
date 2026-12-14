import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/sign-out-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/login");
  }

  const email = typeof data.claims.email === "string" ? data.claims.email : "Signed-in user";

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <a className="brand" href="/dashboard">Club Store Creator</a>
        <SignOutButton />
      </header>
      <section className="dashboard-content">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>Welcome to Club Store Creator</h1>
        <p className="muted">You are signed in as <strong>{email}</strong>.</p>
        <div className="welcome-panel">
          <span className="status-dot" />
          <div>
            <h2>Your workspace is ready</h2>
            <p>Authentication is active. Your dashboard is protected and your session is kept up to date.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
