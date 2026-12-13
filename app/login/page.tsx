"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [nextPath, setNextPath] = useState("/");
  const [confirmationError, setConfirmationError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedPath = params.get("next");
    if (requestedPath?.startsWith("/") && !requestedPath.startsWith("//") && !requestedPath.includes("\\")) setNextPath(requestedPath);
    setConfirmationError(params.get("error") === "confirmation");
  }, []);
  const displayError = error || (confirmationError ? "That invitation link is invalid or expired. Ask the administrator for a new invite." : "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) {
        setError("Sign-in failed. Check your email and password or contact the desk administrator.");
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Supabase is not configured. Check the setup instructions and restart the app.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell auth-shell">
      <section className="panel auth-panel">
        <a className="brand auth-brand" href="/" aria-label="Ration Desk"><span className="brand-mark" aria-hidden="true">R</span><span>Ration Desk</span></a>
        <p className="eyebrow">STAFF ACCESS</p>
        <h1>Sign in</h1>
        <p className="intro-copy">Sign in to register families and manage the desk. Supervisor accounts are provided by an administrator.</p>
        <form onSubmit={handleSubmit}>
          <label className="field field-wide"><span>Email</span><input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label className="field field-wide"><span>Password</span><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {displayError && <p className="notice notice-error" role="alert">{displayError}</p>}
          <button className="submit-button" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
        <p className="intro-copy"><a href="/signup">New to the desk? Create a Volunteer account</a></p>
      </section>
    </main>
  );
}
