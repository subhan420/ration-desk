import type { Family, Item } from "./ration-desk";

export type DeskFamily = Family & { id: string; created_at: string };
export type InventoryRow = { item: Item; unit: "kg" | "litres"; quantity: number; total_received: number };
export type DeskRole = "volunteer" | "supervisor";
export type ReportFamily = Pick<Family, "name" | "cnic" | "area" | "status">;
