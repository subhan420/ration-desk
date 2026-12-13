"use client";

import { SignOutButton } from "./sign-out-button";

type ActivePage = "families" | "stock" | "distribution" | "report";

export function AppNavigation({ active }: { active: ActivePage }) {
  return (
    <nav className="topbar-nav" aria-label="Main navigation">
      <a className={`nav-link${active === "families" ? " nav-link-active" : ""}`} href="/">Families</a>
      <a className={`nav-link${active === "stock" ? " nav-link-active" : ""}`} href="/stock">Stock</a>
      <a className={`nav-link${active === "distribution" ? " nav-link-active" : ""}`} href="/distribution">Distribution</a>
      <a className={`nav-link${active === "report" ? " nav-link-active" : ""}`} href="/report">Monthly report</a>
      <SignOutButton />
    </nav>
  );
}
