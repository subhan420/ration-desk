"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AREAS,
  createRationDesk,
  maskCnic,
  type Family,
  type FamilyInput,
  type RationDesk,
  type Status,
} from "@/lib/ration-desk";

const STORAGE_KEY = "ration-desk-data";

const statusLabels: Record<Status, string> = {
  eligible: "Eligible",
  review: "Needs supervisor review",
  not_eligible: "Not eligible",
};

const emptyForm: FamilyInput = {
  name: "",
  cnic: "",
  phone: "",
  area: "",
  members: 1,
  income: 0,
};

export default function Home() {
  const [desk, setDesk] = useState<RationDesk>(() => createRationDesk());
  const [families, setFamilies] = useState<Family[]>([]);
  const [form, setForm] = useState<FamilyInput>(emptyForm);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let restored = createRationDesk();
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) restored = createRationDesk(JSON.parse(saved));
    } catch {
      setNotice({ kind: "error", text: "Saved data could not be read. Starting with an empty family list." });
    }
    setDesk(restored);
    const savedData = restored.getData() as { families?: Family[] };
    setFamilies(savedData.families ?? []);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    } catch {
      setNotice({ kind: "error", text: "This browser could not save your data. It may not remain after refresh." });
    }
  }, [desk, families, ready]);

  function updateForm<K extends keyof FamilyInput>(key: K, value: FamilyInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = desk.registerFamily(form);
    if (!result.ok) {
      setNotice({ kind: "error", text: result.error });
      return;
    }

    setFamilies((desk.getData() as { families: Family[] }).families);
    setNotice({ kind: "success", text: `Family registered. Status: ${statusLabels[result.status]}.` });
    setForm(emptyForm);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Ration Desk home">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>Ration Desk</span>
        </a>
        <nav className="topbar-nav" aria-label="Main navigation">
          <a className="nav-link nav-link-active" href="/">Families</a>
          <a className="nav-link" href="/stock">Stock</a>
          <a className="nav-link" href="/distribution">Distribution</a>
          <a className="nav-link" href="/report">Monthly report</a>
        </nav>
      </header>

      <section className="intro" id="home">
        <div>
          <p className="eyebrow">FAMILY SERVICES</p>
          <h1>Families</h1>
          <p className="intro-copy">Register a household and check its monthly ration eligibility.</p>
        </div>
        <div className="record-count" aria-live="polite">
          <span className="record-count-value">{families.length}</span>
          <span className="record-count-label">{families.length === 1 ? "family registered" : "families registered"}</span>
        </div>
      </section>

      <div className="content-grid">
        <section className="panel form-panel" aria-labelledby="register-title">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">NEW HOUSEHOLD</p>
              <h2 id="register-title">Register a family</h2>
            </div>
            <span className="step-badge">01</span>
          </div>

          <form onSubmit={handleSubmit}>
            <label className="field field-wide">
              <span>Head of family</span>
              <input
                autoComplete="name"
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                placeholder="Enter full name"
                required
              />
            </label>

            <div className="field-row">
              <label className="field">
                <span>CNIC</span>
                <input
                  inputMode="numeric"
                  value={form.cnic}
                  onChange={(event) => updateForm("cnic", event.target.value)}
                  placeholder="42101-1234567-1"
                  aria-describedby="cnic-help"
                  required
                />
                <small id="cnic-help">Format: 5 digits - 7 digits - 1 digit</small>
              </label>
              <label className="field">
                <span>Phone number</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={form.phone}
                  onChange={(event) => updateForm("phone", event.target.value)}
                  placeholder="03001234567"
                  required
                />
              </label>
            </div>

            <div className="field-row">
              <label className="field">
                <span>Area</span>
                <select value={form.area} onChange={(event) => updateForm("area", event.target.value)} required>
                  <option value="" disabled>Select an area</option>
                  {AREAS.map((area) => <option key={area} value={area}>{area}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Family members</span>
                <input
                  type="number"
                  min="1"
                  max="20"
                  step="1"
                  value={form.members}
                  onChange={(event) => updateForm("members", Number(event.target.value))}
                  required
                />
              </label>
            </div>

            <label className="field field-wide">
              <span>Monthly family income <small>(PKR)</small></span>
              <input
                type="number"
                min="0"
                step="1"
                value={form.income}
                onChange={(event) => updateForm("income", Number(event.target.value))}
                required
              />
            </label>

            {notice && (
              <div className={`notice notice-${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
                <span aria-hidden="true">{notice.kind === "success" ? "✓" : "!"}</span>
                {notice.text}
              </div>
            )}

            <button className="submit-button" type="submit" disabled={!ready}>
              Register family <span aria-hidden="true">→</span>
            </button>
            <p className="privacy-note"><span aria-hidden="true">▣</span> CNICs are masked in the family register.</p>
          </form>
        </section>

        <section className="panel list-panel" aria-labelledby="families-title">
          <div className="panel-heading list-heading">
            <div>
              <p className="eyebrow">HOUSEHOLD RECORDS</p>
              <h2 id="families-title">Registered families</h2>
            </div>
            <span className="list-count">{families.length.toString().padStart(2, "0")}</span>
          </div>

          {families.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon" aria-hidden="true">⌂</span>
              <h3>No families yet</h3>
              <p>Registered households will appear here with their eligibility status.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Family</th><th>Area</th><th>Members</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {families.map((family) => (
                    <tr key={family.cnic}>
                      <td>
                        <span className="family-name">{family.name}</span>
                        <span className="masked-cnic">{maskCnic(family.cnic)}</span>
                      </td>
                      <td>{family.area}</td>
                      <td>{family.members}</td>
                      <td><span className={`status-pill status-${family.status}`}>{statusLabels[family.status]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="list-footer"><span className="privacy-dot" /> Personal identifiers are protected</div>
        </section>
      </div>
      <footer className="page-footer"><span>RATION DESK</span><span>Supporting families, together.</span></footer>
    </main>
  );
}
