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
  const [emailToConfirm, setEmailToConfirm] = useState("");
  const [resending, setResending] = useState(false);

  function explainEmailError(code: string | undefined, message: string) {
    if (code === "email_address_not_authorized") {
      return "Supabase's default email service only sends to authorized project team addresses. The project administrator needs to configure custom SMTP to send confirmation links to other addresses.";
    }
    if (code === "over_email_send_rate_limit" || code === "email_rate_limit_exceeded") {
      return "Supabase's email sending limit has been reached. Wait before trying again, or ask the project administrator to configure custom SMTP and a suitable sending limit.";
    }
    return `Supabase could not create the account: ${message}`;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setEmailToConfirm("");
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
        setError(explainEmailError(signupError.code, signupError.message));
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
      setEmailToConfirm(email.trim());
      setNotice("Supabase accepted the signup request, but that does not guarantee delivery. Check your inbox and spam folder. If no message arrives, the project administrator may need to configure custom SMTP. Your account will have Volunteer access.");
    } catch {
      setError("Could not connect to account registration. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    if (!emailToConfirm) return;
    setError("");
    setNotice("");
    setResending(true);
    try {
      const { error: resendError } = await createClient().auth.resend({ type: "signup", email: emailToConfirm });
      if (resendError) {
        setError(explainEmailError(resendError.code, resendError.message));
      } else {
        setNotice("Supabase accepted another confirmation request. Check your inbox and spam folder; delivery depends on the project's email provider.");
      }
    } catch {
      setError("Could not request another confirmation email. Please try again later.");
    } finally {
      setResending(false);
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
          {emailToConfirm && <button className="submit-button" type="button" onClick={resendConfirmation} disabled={resending}>{resending ? "Requesting…" : "Resend confirmation email"}</button>}
        </form>
        <p className="intro-copy"><a href="/login">Already have an account? Sign in</a></p>
      </section>
    </main>
  );
}
