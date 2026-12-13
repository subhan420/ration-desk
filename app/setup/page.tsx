export default function SetupPage() {
  return (
    <main className="app-shell auth-shell">
      <section className="panel auth-panel">
        <p className="eyebrow">DATABASE SETUP</p>
        <h1>Connect your Supabase project</h1>
        <p className="intro-copy">Copy <code>.env.example</code> to <code>.env.local</code>, then add the project URL and publishable key from your Supabase project settings. Restart the development server when done.</p>
      </section>
    </main>
  );
}
