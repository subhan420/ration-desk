"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AREAS, ITEMS, maskCnic, type Area, type Item, type MonthlyReport } from "@/lib/ration-desk";
import { AppNavigation } from "@/components/app-navigation";
import { getDeskRole, loadMonthlyReport } from "@/app/actions/desk";
import type { ReportFamily } from "@/lib/desk-types";
import { buildMonthlyReportCsv } from "@/lib/monthly-report-csv";

const units: Record<Item, string> = { flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" };
const emptyReport: MonthlyReport = {
  familiesServed: 0,
  byArea: { "Naya Nazimabad": 0, Orangi: 0, Korangi: 0, Lyari: 0, Malir: 0 },
  stockUsed: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
  notServed: [],
};

function localMonthValue() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
}

export default function MonthlyReportPage() {
  const router = useRouter();
  const [report, setReport] = useState<MonthlyReport>(emptyReport);
  const [families, setFamilies] = useState<ReportFamily[]>([]);
  const [month, setMonth] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [supervisor, setSupervisor] = useState(false);

  useEffect(() => {
    let active = true;
    getDeskRole().then((role) => {
      if (!active) return;
      if (role !== "supervisor") router.replace("/");
      else setSupervisor(true);
    }).catch((loadError: unknown) => { if (active) setError(loadError instanceof Error ? loadError.message : "Could not verify access."); });
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    setMonth(localMonthValue());
  }, []);

  useEffect(() => {
    if (!month || !supervisor) return;
    let active = true;
    setReady(false);
    setError("");
    loadMonthlyReport(month).then(({ report: nextReport, notServedFamilies }) => {
      if (!active) return;
      setReport(nextReport);
      setFamilies(notServedFamilies);
      setReady(true);
    }).catch((loadError: unknown) => {
      if (!active) return;
      setError(loadError instanceof Error ? loadError.message : "Could not load the monthly report.");
      setReady(true);
    });
    return () => { active = false; };
  }, [month, supervisor]);

  const familiesByCnic = useMemo(() => new Map(families.map((family) => [family.cnic, family])), [families]);

  function downloadCsv() {
    const csv = buildMonthlyReportCsv(month, report, families);
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ration-report-${month || "month"}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Ration Desk home"><span className="brand-mark" aria-hidden="true">R</span><span>Ration Desk</span></a>
        <AppNavigation active="report" />
      </header>

      <section className="intro report-intro">
        <div>
          <p className="eyebrow">DESK ACTIVITY</p>
          <h1>Monthly report</h1>
          <p className="intro-copy">Review distributions, area coverage, and item usage for a month.</p>
        </div>
        <label className="field report-month-field">
          <span>Report month</span>
          <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} disabled={!ready} />
        </label>
      </section>

      <section className="report-summary panel" aria-live="polite">
        <p className="eyebrow">SERVICE TOTAL</p>
        <div className="report-total">{report.familiesServed}</div>
        <p>{report.familiesServed === 1 ? "successful ration distribution" : "successful ration distributions"}</p>
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        <button className="submit-button report-download" type="button" onClick={downloadCsv} disabled={!ready || !month}>
          Download CSV <span aria-hidden="true">↓</span>
        </button>
      </section>

      <div className="report-grid">
        <section className="panel report-panel" aria-labelledby="area-report-title">
          <div className="report-panel-heading"><p className="eyebrow">COVERAGE</p><h2 id="area-report-title">Distributions by area</h2></div>
          <div className="report-rows">
            {AREAS.map((area: Area) => <div className="report-row" key={area}><span>{area}</span><strong>{report.byArea[area]}</strong></div>)}
          </div>
        </section>

        <section className="panel report-panel" aria-labelledby="stock-report-title">
          <div className="report-panel-heading"><p className="eyebrow">INVENTORY</p><h2 id="stock-report-title">Items distributed</h2></div>
          <div className="report-rows">
            {ITEMS.map((item: Item) => <div className="report-row" key={item}><span className="report-item-name">{item}</span><strong>{report.stockUsed[item]} <small>{units[item]}</small></strong></div>)}
          </div>
        </section>
      </div>

      <section className="panel report-unserved" aria-labelledby="unserved-title">
        <div className="list-heading report-panel-heading">
          <div><p className="eyebrow">FOLLOW UP</p><h2 id="unserved-title">Eligible families not served</h2></div>
          <span className="list-count">{report.notServed.length.toString().padStart(2, "0")}</span>
        </div>
        {report.notServed.length === 0 ? (
          <div className="report-empty">No currently eligible families are missing a distribution for this month.</div>
        ) : (
          <div className="table-wrap">
            <table><thead><tr><th>Family</th><th>CNIC</th><th>Area</th></tr></thead>
              <tbody>{report.notServed.map((cnic) => {
                const family = familiesByCnic.get(cnic);
                return <tr key={cnic}><td>{family?.name ?? "Registered family"}</td><td className="masked-cnic">{maskCnic(cnic)}</td><td>{family?.area ?? "—"}</td></tr>;
              })}</tbody>
            </table>
          </div>
        )}
      </section>
      <footer className="page-footer"><span>RATION DESK</span><span>Monthly desk summary.</span></footer>
    </main>
  );
}
