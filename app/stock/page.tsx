"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createRationDesk, ITEMS, type Item, type RationDesk } from "@/lib/ration-desk";

const STORAGE_KEY = "ration-desk-data";
const units: Record<Item, string> = { flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" };
const packages: Array<{ name: string; members: string; amounts: Record<Item, number> }> = [
  { name: "Small", members: "1–4 members", amounts: { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 } },
  { name: "Large", members: "5+ members", amounts: { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 } },
];

export default function StockPage() {
  const [desk, setDesk] = useState<RationDesk>(() => createRationDesk());
  const [stock, setStock] = useState<Record<Item, number>>({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
  const [item, setItem] = useState<Item>("flour");
  const [quantity, setQuantity] = useState("");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [ready, setReady] = useState(false);
  const lowStockItems = desk.getLowStockItems();

  useEffect(() => {
    let restored = createRationDesk();
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) restored = createRationDesk(JSON.parse(saved));
    } catch {
      setNotice({ kind: "error", text: "Saved data could not be read. Starting with the current stock." });
    }
    setDesk(restored);
    setStock(restored.getStock());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(desk.getData()));
    } catch {
      setNotice({ kind: "error", text: "This browser could not save your data. It may not remain after refresh." });
    }
  }, [desk, stock, ready]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = desk.addStock(item, Number(quantity));
    if (!result.ok) {
      setNotice({ kind: "error", text: result.error });
      return;
    }
    setStock(desk.getStock());
    setQuantity("");
    setNotice({ kind: "success", text: `Added stock for ${item}.` });
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Ration Desk home">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>Ration Desk</span>
        </a>
        <nav className="topbar-nav" aria-label="Main navigation">
          <a className="nav-link" href="/">Families</a>
          <a className="nav-link nav-link-active" href="/stock">Stock</a>
          <a className="nav-link" href="/distribution">Distribution</a>
          <a className="nav-link" href="/report">Monthly report</a>
        </nav>
      </header>

      <section className="intro">
        <div>
          <p className="eyebrow">INVENTORY</p>
          <h1>Stock</h1>
          <p className="intro-copy">Record incoming supplies and check what is available for distribution.</p>
        </div>
        <div className="record-count">
          <span className="record-count-value">05</span>
          <span className="record-count-label">tracked ration items</span>
        </div>
      </section>

      <div className="stock-layout">
        <section className="panel form-panel stock-form-panel" aria-labelledby="add-stock-title">
          <div className="panel-heading">
            <div><p className="eyebrow">INCOMING SUPPLY</p><h2 id="add-stock-title">Add stock</h2></div>
            <span className="step-badge">02</span>
          </div>
          <form onSubmit={handleSubmit}>
            <label className="field field-wide">
              <span>Ration item</span>
              <select value={item} onChange={(event) => setItem(event.target.value as Item)}>
                {ITEMS.map((stockItem) => <option key={stockItem} value={stockItem}>{stockItem[0].toUpperCase() + stockItem.slice(1)} ({units[stockItem]})</option>)}
              </select>
            </label>
            <label className="field field-wide">
              <span>Quantity <small>({units[item]})</small></span>
              <input type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="Enter whole quantity" required />
            </label>
            {notice && <div className={`notice notice-${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}><span aria-hidden="true">{notice.kind === "success" ? "✓" : "!"}</span>{notice.text}</div>}
            <button className="submit-button" type="submit" disabled={!ready}>Add stock <span aria-hidden="true">→</span></button>
          </form>
        </section>

        <section className="panel inventory-panel" aria-labelledby="inventory-title">
          <div className="panel-heading list-heading">
            <div><p className="eyebrow">CURRENT SUPPLY</p><h2 id="inventory-title">Inventory</h2></div>
            <span className="list-count">05 ITEMS</span>
          </div>
          <div className="inventory-table-wrap">
            <table>
              <thead><tr><th>Item</th><th>Available</th><th>Unit</th></tr></thead>
              <tbody>{ITEMS.map((stockItem) => (
                <tr key={stockItem}>
                  <td><span className="inventory-item"><span className={`item-icon item-${stockItem}`} aria-hidden="true">{stockItem === "oil" ? "◉" : "✳"}</span>{stockItem[0].toUpperCase() + stockItem.slice(1)}</span></td>
                  <td className="inventory-quantity">{stock[stockItem]}</td>
                  <td>{units[stockItem]}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>

        {lowStockItems.length > 0 && (
          <section className="panel warning-panel" aria-labelledby="warning-title" role="status">
            <div className="warning-icon" aria-hidden="true">!</div>
            <div><p className="eyebrow">STOCK ALERTS</p><h2 id="warning-title">Items running low</h2>
              <p>{lowStockItems.map((stockItem) => `${stockItem[0].toUpperCase() + stockItem.slice(1)} (${stock[stockItem]} ${units[stockItem]})`).join(", ")}. Each listed item is below 50 in its unit.</p>
            </div>
          </section>
        )}

        <section className="panel package-panel" aria-labelledby="package-title">
          <div className="panel-heading package-heading">
            <div><p className="eyebrow">DISTRIBUTION GUIDE</p><h2 id="package-title">Ration packages</h2></div>
            <span className="package-note">PER FAMILY</span>
          </div>
          <div className="package-grid">
            {packages.map((rationPackage) => (
              <article className="package-card" key={rationPackage.name}>
                <div className="package-card-heading"><div><h3>{rationPackage.name}</h3><p>{rationPackage.members}</p></div><span className="package-tag">PACKAGE</span></div>
                <ul>{ITEMS.map((stockItem) => <li key={stockItem}><span>{stockItem[0].toUpperCase() + stockItem.slice(1)}</span><strong>{rationPackage.amounts[stockItem]} <small>{units[stockItem]}</small></strong></li>)}</ul>
              </article>
            ))}
          </div>
        </section>
      </div>
      <footer className="page-footer"><span>RATION DESK</span><span>Supporting families, together.</span></footer>
    </main>
  );
}
