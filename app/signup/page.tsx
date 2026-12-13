"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error: signupError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });

      if (signupError) {
        setError(`Supabase could not create the account: ${signupError.message}`);
        return;
      }
      if (data.user?.identities?.length === 0) {
        setError("An account may already exist with this email. Sign in or use a different email address.");
        return;
      }
      if (data.session) {
        router.replace("/");
        router.refresh();
        return;
      }
      setNotice("Check your email for a confirmation link. Your account will have Volunteer access.");
    } catch {
      setError("Could not connect to account registration. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell auth-shell">
      <section className="panel auth-panel">
        <a className="brand auth-brand" href="/" aria-label="Ration Desk"><span className="brand-mark" aria-hidden="true">R</span><span>Ration Desk</span></a>
        <p className="eyebrow">VOLUNTEER ACCESS</p>
        <h1>Create an account</h1>
        <p className="intro-copy">Register as a Volunteer to use the family desk. Supervisor access is invite-only.</p>
        <form onSubmit={handleSubmit}>
          <label className="field field-wide"><span>Email</span><input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label className="field field-wide"><span>Password</span><input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} /></label>
          <label className="field field-wide"><span>Confirm password</span><input type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required minLength={8} /></label>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          {notice && <p className="notice notice-success" role="status">{notice}</p>}
          <button className="submit-button" type="submit" disabled={busy}>{busy ? "Creating account…" : "Create Volunteer account"}</button>
        </form>
        <p className="intro-copy"><a href="/login">Already have an account? Sign in</a></p>
      </section>
    </main>
  );
}
