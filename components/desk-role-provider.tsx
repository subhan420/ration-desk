"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { DeskRole } from "@/lib/desk-types";

const DeskRoleContext = createContext<DeskRole | null>(null);

export function DeskRoleProvider({ role, children }: { role: DeskRole | null; children: ReactNode }) {
  return <DeskRoleContext.Provider value={role}>{children}</DeskRoleContext.Provider>;
}

export function useDeskRole() {
  return useContext(DeskRoleContext);
}
