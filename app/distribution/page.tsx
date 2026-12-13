"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ITEMS, maskCnic, type Item } from "@/lib/ration-desk";
import { AppNavigation } from "@/components/app-navigation";
import { useDeskRole } from "@/components/desk-role-provider";
import { distributeRation, getFamily, getInventoryOverview } from "@/app/actions/desk";
import type { DeskFamily } from "@/lib/desk-types";

const units: Record<Item, string> = { flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" };

function localDateValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function DistributionPage() {
  const router = useRouter();
  const role = useDeskRole();
  const [cnic, setCnic] = useState("");
  const [date, setDate] = useState("");
  const [stock, setStock] = useState<Record<Item, number>>({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
  const [lowStockItems, setLowStockItems] = useState<Item[]>([]);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [slip, setSlip] = useState<{ family: DeskFamily; date: string; slip: string; package: Record<Item, number>; packageSize: "Small" | "Large" } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDate(localDateValue());
    if (role === "volunteer") { router.replace("/"); return; }
    if (role !== "supervisor") return;
    let active = true;
    getInventoryOverview().then(({ inventory, lowStockItems: lowItems }) => {
      if (!active) return;
      setStock(Object.fromEntries(inventory.map((entry) => [entry.item, entry.quantity])) as Record<Item, number>);
      setLowStockItems(lowItems);
      setReady(true);
    }).catch((error: unknown) => {
      if (!active) return;
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not load desk data." });
      setReady(true);
    });
    return () => { active = false; };
  }, [role, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let family: DeskFamily | undefined;
    let result: Awaited<ReturnType<typeof distributeRation>>;
    try {
      [family, result] = await Promise.all([getFamily(cnic), distributeRation(cnic, date)]);
    } catch (error) {
      setSlip(null);
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not process the distribution." });
      return;
    }
    if (!result.ok) {
      setSlip(null);
      setNotice({ kind: "error", text: result.error });
      return;
    }

    if (!family) {
      setNotice({ kind: "error", text: "The family record could not be loaded after distribution." });
      return;
    }
    try {
      const { inventory, lowStockItems: lowItems } = await getInventoryOverview();
      setStock(Object.fromEntries(inventory.map((entry) => [entry.item, entry.quantity])) as Record<Item, number>);
      setLowStockItems(lowItems);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Ration was distributed, but inventory could not refresh." });
    }
    setSlip({ family, date, slip: result.slip, package: result.package, packageSize: result.packageSize });
    setNotice({ kind: "success", text: "Ration distributed successfully." });
  }

  const packageSize = slip?.packageSize ?? "";

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Ration Desk home"><span className="brand-mark" aria-hidden="true">R</span><span>Ration Desk</span></a>
        <AppNavigation active="distribution" />
      </header>

      <section className="intro">
        <div><p className="eyebrow">DISTRIBUTION DAY</p><h1>Give ration</h1><p className="intro-copy">Check eligibility and prepare the family’s ration handover.</p></div>
        <div className="record-count"><span className="record-count-value">05</span><span className="record-count-label">ration items tracked</span></div>
      </section>

      <div className="distribution-layout">
        <section className="panel form-panel distribution-form-panel" aria-labelledby="distribution-title">
          <div className="panel-heading"><div><p className="eyebrow">FAMILY CHECK</p><h2 id="distribution-title">Start a distribution</h2></div><span className="step-badge">03</span></div>
          <form onSubmit={handleSubmit}>
            <label className="field field-wide"><span>Family CNIC</span><input inputMode="numeric" value={cnic} onChange={(event) => setCnic(event.target.value)} placeholder="42101-1234567-1" required /><small>Enter the registered family’s CNIC.</small></label>
            <label className="field field-wide"><span>Distribution date</span><input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
            {notice && <div className={`notice notice-${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}><span aria-hidden="true">{notice.kind === "success" ? "✓" : "!"}</span>{notice.text}</div>}
            <button className="submit-button" type="submit" disabled={!ready}>Give ration <span aria-hidden="true">→</span></button>
            <p className="privacy-note"><span aria-hidden="true">▣</span> CNICs stay masked in distribution slips.</p>
          </form>
        </section>

        <section className="panel handover-panel" aria-labelledby="handover-title">
          <div className="panel-heading list-heading"><div><p className="eyebrow">HANDOVER SUMMARY</p><h2 id="handover-title">Ration slip</h2></div>{slip && <span className="slip-number">{slip.slip}</span>}</div>
          {slip ? (
            <div className="slip-content">
              <div className="slip-family"><div><span className="slip-label">FAMILY</span><strong>{slip.family.name}</strong><span className="masked-cnic">{maskCnic(slip.family.cnic)}</span></div><div className="slip-area"><span className="slip-label">AREA</span><strong>{slip.family.area}</strong></div></div>
              <div className="slip-meta"><span><small>DATE</small><strong>{slip.date}</strong></span><span><small>PACKAGE</small><strong>{packageSize} · {slip.family.members} members</strong></span></div>
              <p className="slip-label contents-label">PACKAGE CONTENTS</p>
              <ul className="slip-items">{ITEMS.map((item) => <li key={item}><span>{item[0].toUpperCase() + item.slice(1)}</span><strong>{slip.package[item]} <small>{units[item]}</small></strong></li>)}</ul>
            </div>
          ) : (
            <div className="empty-state slip-empty"><span className="empty-icon" aria-hidden="true">▤</span><h3>No ration issued yet</h3><p>After a successful eligibility and stock check, the handover details will appear here.</p></div>
          )}
        </section>

        {lowStockItems.length > 0 && (
          <section className="panel distribution-alert distribution-alert-low" aria-live="polite" role="status">
            <div className="warning-icon" aria-hidden="true">!</div>
            <div><p className="eyebrow">STOCK ALERTS</p><h2>Items running low</h2><p>{lowStockItems.map((item) => `${item[0].toUpperCase() + item.slice(1)} (${stock[item]} ${units[item]})`).join(", ")}. Each listed item is below 50 in its unit.</p></div>
          </section>
        )}
      </div>
      <footer className="page-footer"><span>RATION DESK</span><span>Supporting families, together.</span></footer>
    </main>
  );
}
