"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AREAS, maskCnic, type FamilyInput, type Status } from "@/lib/ration-desk";
import { AppNavigation } from "@/components/app-navigation";
import { getDeskRole, getOwnFamilyOverview, listFamilies, registerFamily, resolveFamilyReview } from "@/app/actions/desk";
import type { DeskFamily, DeskRole } from "@/lib/desk-types";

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
  const [families, setFamilies] = useState<DeskFamily[]>([]);
  const [role, setRole] = useState<DeskRole | null>(null);
  const [daysUntilNextRation, setDaysUntilNextRation] = useState<number | null>(null);
  const [lastDistributionDate, setLastDistributionDate] = useState<string | null>(null);
  const [form, setForm] = useState<FamilyInput>(emptyForm);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getDeskRole(), listFamilies()])
      .then(async ([savedRole, savedFamilies]) => {
        if (!active) return;
        if (savedRole === "volunteer") {
          const overview = await getOwnFamilyOverview();
          if (!active) return;
          setFamilies(overview.family ? [overview.family] : []);
          setDaysUntilNextRation(overview.daysUntilNextRation);
          setLastDistributionDate(overview.lastDistributionDate);
        } else setFamilies(savedFamilies);
        setRole(savedRole);
        setReady(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not load desk data." });
        setReady(true);
      });
    return () => { active = false; };
  }, []);

  function updateForm<K extends keyof FamilyInput>(key: K, value: FamilyInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let result: Awaited<ReturnType<typeof registerFamily>>;
    try {
      result = await registerFamily(form);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not save the family." });
      return;
    }
    if (!result.ok) {
      setNotice({ kind: "error", text: result.error });
      return;
    }

    try {
      setFamilies(await listFamilies());
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Family saved, but the list could not refresh." });
      return;
    }
    setNotice({ kind: "success", text: `Family registered. Status: ${statusLabels[result.status]}.` });
    setForm(emptyForm);
  }

  async function handleReviewDecision(family: DeskFamily, status: "eligible" | "not_eligible") {
    let result: Awaited<ReturnType<typeof resolveFamilyReview>>;
    try {
      result = await resolveFamilyReview(family.id, status);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not update the review decision." });
      return;
    }
    if (!result.ok) {
      setNotice({ kind: "error", text: result.error });
      return;
    }
    try {
      setFamilies(await listFamilies());
      setNotice({ kind: "success", text: `${family.name}'s status updated to ${statusLabels[status]}.` });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Status updated, but the family list could not refresh." });
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Ration Desk home">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>Ration Desk</span>
        </a>
        <AppNavigation active="families" />
      </header>

      <section className="intro" id="home">
        <div>
          <p className="eyebrow">FAMILY SERVICES</p>
          <h1>Families</h1>
          <p className="intro-copy">{role === "volunteer" ? "Register your household and check its ration status." : "Register households and check their monthly ration eligibility."}</p>
        </div>
        <div className="record-count" aria-live="polite">
          <span className="record-count-value">{families.length}</span>
          <span className="record-count-label">{families.length === 1 ? "family registered" : "families registered"}</span>
        </div>
      </section>

      <div className="content-grid">
        {role === "volunteer" && families.length > 0 ? (
          <section className="panel form-panel" aria-labelledby="volunteer-family-title">
            <div className="panel-heading"><div><p className="eyebrow">YOUR HOUSEHOLD</p><h2 id="volunteer-family-title">Family registered</h2></div><span className="step-badge">01</span></div>
            <p className="family-name">{families[0].name}</p>
            <p className="masked-cnic">{maskCnic(families[0].cnic)}</p>
            <p><span className={`status-pill status-${families[0].status}`}>{statusLabels[families[0].status]}</span></p>
            <div className="notice" role="status">
              {families[0].status !== "eligible"
                ? families[0].status === "review" ? "A Supervisor must review this family before ration can be requested." : "This family is not currently eligible for ration."
                : daysUntilNextRation === null
                  ? "No previous ration distribution is recorded. A Supervisor manages ration distribution."
                  : daysUntilNextRation > 0
                    ? `${daysUntilNextRation} ${daysUntilNextRation === 1 ? "day" : "days"} left until the next ration can be requested. (Last distribution: ${lastDistributionDate})`
                    : "Ready to request ration. A Supervisor manages ration distribution."}
            </div>
            <p className="privacy-note">Your Volunteer account can register one family.</p>
          </section>
        ) : (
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

            <button className="submit-button" type="submit" disabled={!ready || role === null || (role === "volunteer" && families.length > 0)}>
              Register family <span aria-hidden="true">→</span>
            </button>
            <p className="privacy-note"><span aria-hidden="true">▣</span> CNICs are masked in the family register.</p>
          </form>
        </section>
        )}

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
                      <td>
                        <span className={`status-pill status-${family.status}`}>{statusLabels[family.status]}</span>
                        {role === "supervisor" && family.status === "review" && (
                          <div className="review-actions">
                            <button type="button" onClick={() => handleReviewDecision(family, "eligible")}>Mark eligible</button>
                            <button type="button" onClick={() => handleReviewDecision(family, "not_eligible")}>Not eligible</button>
                          </div>
                        )}
                      </td>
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
