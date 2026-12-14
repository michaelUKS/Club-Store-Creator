import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <a className="brand" href="/">Club Store Creator</a>
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Sign in to your workspace</h1>
        <p className="muted">Manage your club store from one place.</p>
        <Suspense fallback={<p className="muted">Loading sign-in form…</p>}>
          <AuthForm mode="login" />
        </Suspense>
      </section>
    </main>
  );
}
