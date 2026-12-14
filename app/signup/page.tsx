import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <a className="brand" href="/">Club Store Creator</a>
        <p className="eyebrow">GET STARTED</p>
        <h1>Create your account</h1>
        <p className="muted">Set up your secure Club Store Creator workspace.</p>
        <Suspense fallback={<p className="muted">Loading sign-up form…</p>}>
          <AuthForm mode="signup" />
        </Suspense>
      </section>
    </main>
  );
}
