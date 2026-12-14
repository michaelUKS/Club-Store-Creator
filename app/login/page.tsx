import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <a className="brand" href="/">Club Store Creator</a>
        <p className="eyebrow">PRIVATE WORKSPACE</p>
        <h1>Enter your password</h1>
        <p className="muted">Use the shared password to access Club Store Creator.</p>
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <AuthForm />
        </Suspense>
      </section>
    </main>
  );
}
