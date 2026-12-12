"use client";

import { useEffect, useMemo, useState } from "react";
import { AREAS, createRationDesk, ITEMS, maskCnic, type Area, type Family, type Item } from "@/lib/ration-desk";

const STORAGE_KEY = "ration-desk-data";
const units: Record<Item, string> = { flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" };

function localMonthValue() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
}

function csvCell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export default function MonthlyReportPage() {
  const [desk, setDesk] = useState(() => createRationDesk());
  const [families, setFamilies] = useState<Family[]>([]);
  const [month, setMonth] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let restored = createRationDesk();
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) restored = createRationDesk(JSON.parse(saved));
    } catch {
      // Fall back to an empty desk when saved data cannot be read.
    }
    setDesk(restored);
    const data = restored.getData() as { families?: Family[] };
    setFamilies(data.families ?? []);
    setMonth(localMonthValue());
    setReady(true);
  }, []);

  const report = useMemo(() => desk.getMonthlyReport(month), [desk, month]);
  const familiesByCnic = useMemo(() => new Map(families.map((family) => [family.cnic, family])), [families]);

  function downloadCsv() {
    const rows: (string | number)[][] = [
      ["Section", "Name", "Value", "Unit", "Details"],
      ["Summary", "Month", month, "", ""],
      ["Summary", "Successful distributions", report.familiesServed, "", ""],
      ...AREAS.map((area) => ["Distributions by area", area, report.byArea[area], "families", ""]),
      ...ITEMS.map((item) => ["Items used", item, report.stockUsed[item], units[item], ""]),
      ...report.notServed.map((cnic) => {
        const family = familiesByCnic.get(cnic);
        return ["Eligible, not served", family?.name ?? "Registered family", maskCnic(cnic), "", family?.area ?? ""];
      }),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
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
        <nav className="topbar-nav" aria-label="Main navigation">
          <a className="nav-link" href="/">Families</a>
          <a className="nav-link" href="/stock">Stock</a>
          <a className="nav-link" href="/distribution">Distribution</a>
          <a className="nav-link nav-link-active" href="/report">Monthly report</a>
        </nav>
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
