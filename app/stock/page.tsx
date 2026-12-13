"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ITEMS, getRationPackage, type Item } from "@/lib/ration-desk";
import { AppNavigation } from "@/components/app-navigation";
import { addStock, getDeskRole, getLowStockItems, listInventory } from "@/app/actions/desk";

const units: Record<Item, string> = { flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" };
const packages: Array<{ name: string; members: string; amounts: Record<Item, number> }> = [
  { name: "Small", members: "1–4 members", amounts: getRationPackage(4) },
  { name: "Large", members: "5+ members", amounts: getRationPackage(5) },
];

export default function StockPage() {
  const router = useRouter();
  const [stock, setStock] = useState<Record<Item, number>>({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
  const [lowStockItems, setLowStockItems] = useState<Item[]>([]);
  const [item, setItem] = useState<Item>("flour");
  const [quantity, setQuantity] = useState("");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    getDeskRole().then(async (role) => {
      if (role !== "supervisor") { router.replace("/"); return; }
      const [inventory, lowItems] = await Promise.all([listInventory(), getLowStockItems()]);
      if (!active) return;
      setStock(Object.fromEntries(inventory.map((entry) => [entry.item, entry.quantity])) as Record<Item, number>);
      setLowStockItems(lowItems);
      setReady(true);
    }).catch((error: unknown) => {
      if (!active) return;
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not load inventory." });
      setReady(true);
    });
    return () => { active = false; };
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let result: Awaited<ReturnType<typeof addStock>>;
    try {
      result = await addStock(item, Number(quantity));
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not add stock." });
      return;
    }
    if (!result.ok) {
      setNotice({ kind: "error", text: result.error });
      return;
    }
    try {
      const [inventory, lowItems] = await Promise.all([listInventory(), getLowStockItems()]);
      setStock(Object.fromEntries(inventory.map((entry) => [entry.item, entry.quantity])) as Record<Item, number>);
      setLowStockItems(lowItems);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Stock was added, but inventory could not refresh." });
      return;
    }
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
        <AppNavigation active="stock" />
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
