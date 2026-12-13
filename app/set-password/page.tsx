"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: updateError } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError("The password could not be set. Request a new invite from the desk administrator.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="app-shell auth-shell">
      <section className="panel auth-panel">
        <p className="eyebrow">ACCOUNT SETUP</p>
        <h1>Choose a password</h1>
        <p className="intro-copy">Finish setting up your invited desk account.</p>
        <form onSubmit={handleSubmit}>
          <label className="field field-wide"><span>Password</span><input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          <label className="field field-wide"><span>Confirm password</span><input type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></label>
          {error && <p className="notice notice-error" role="alert">{error}</p>}
          <button className="submit-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
        </form>
      </section>
    </main>
  );
}
