/**
 * Ration Desk: the business rules.
 *
 * This file is the "contract". The lead's hidden tests call these exact names,
 * so keep every name, input and output below. You build the insides.
 *
 * Rules for this file:
 * - Only rules and data here. No React, no page code, no localStorage, no database.
 * - Every function returns a result. It never shows anything on the screen.
 */

export const AREAS = ["Naya Nazimabad", "Orangi", "Korangi", "Lyari", "Malir"] as const;
export const ITEMS = ["flour", "rice", "sugar", "oil", "daal"] as const;

export type Area = (typeof AREAS)[number];
export type Item = (typeof ITEMS)[number];
export type Status = "eligible" | "review" | "not_eligible";

/** What the volunteer types when registering a family. */
export type FamilyInput = {
  name: string;
  cnic: string; // like "42101-1234567-1"
  phone: string; // like "03001234567"
  area: string;
  members: number;
  income: number; // monthly income of the whole family, in rupees
};

export type Family = FamilyInput & { status: Status };

/** Every action returns { ok: true, ... } or { ok: false, error: "clear message" }. */
export type Fail = { ok: false; error: string };
export type Result<T = object> = ({ ok: true } & T) | Fail;

export type MonthlyReport = {
  familiesServed: number;
  byArea: Record<Area, number>; // every area, 0 if nobody was served there
  stockUsed: Record<Item, number>; // every item, 0 if none was used
  notServed: string[]; // CNICs of eligible families not served in this month, in the order they were registered
};

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

/** Hides the middle of a CNIC: "42101-1234567-1" becomes "42101-*******-1". */
export function maskCnic(cnic: string): string {
  const match = /^(\d{5})-(\d{7})-(\d)$/.exec(cnic);
  return match ? `${match[1]}-*******-${match[3]}` : "Invalid CNIC";
}

/**
 * Makes a desk. With saved data (from getData), it continues from that data.
 * Each desk keeps its own data: two desks never share families, stock or slips.
 */
export function createRationDesk(saved?: DeskData): RationDesk {
  type DeskState = { families: Family[]; stock: Record<Item, number>; totalReceived: Record<Item, number> };

  const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

  const isFamily = (value: unknown): value is Family => {
    if (!isRecord(value)) return false;
    return (
      typeof value.name === "string" &&
      typeof value.cnic === "string" &&
      typeof value.phone === "string" &&
      typeof value.area === "string" &&
      typeof value.members === "number" &&
      typeof value.income === "number" &&
      (value.status === "eligible" || value.status === "review" || value.status === "not_eligible")
    );
  };

  const initialFamilies =
    isRecord(saved) && Array.isArray(saved.families) && saved.families.every(isFamily)
      ? saved.families.map((family) => ({ ...family }))
      : [];
  const defaultStock: Record<Item, number> = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
  const savedStock = isRecord(saved) && isRecord(saved.stock) ? saved.stock : undefined;
  const initialStock = savedStock
    ? Object.fromEntries(ITEMS.map((item) => {
        const quantity = savedStock[item];
        return [item, typeof quantity === "number" && Number.isInteger(quantity) && quantity >= 0 ? quantity : 0];
      })) as Record<Item, number>
    : defaultStock;
  const savedReceived = isRecord(saved) && isRecord(saved.totalReceived) ? saved.totalReceived : undefined;
  const initialReceived = savedReceived
    ? Object.fromEntries(ITEMS.map((item) => {
        const received = savedReceived[item];
        const validReceived = typeof received === "number" && Number.isInteger(received) && received >= 0
          ? received
          : initialStock[item];
        return [item, Math.max(validReceived, initialStock[item])];
      })) as Record<Item, number>
    : { ...initialStock };
  const state: DeskState = { families: initialFamilies, stock: initialStock, totalReceived: initialReceived };

  const failure = (error: string): Fail => ({ ok: false, error });
  const notBuilt = (): never => {
    throw new Error("This feature is not built yet");
  };

  return {
    registerFamily(input) {
      if (typeof input.name !== "string" || input.name.trim().length === 0) {
        return failure("Enter the head of family's name.");
      }
      if (typeof input.cnic !== "string" || !/^\d{5}-\d{7}-\d$/.test(input.cnic)) {
        return failure("Enter a CNIC in the format 42101-1234567-1.");
      }
      if (typeof input.phone !== "string" || !/^03\d{9}$/.test(input.phone)) {
        return failure("Enter an 11-digit phone number starting with 03.");
      }
      if (!(AREAS as readonly string[]).includes(input.area)) {
        return failure("Choose one of the listed areas.");
      }
      if (!Number.isInteger(input.members) || input.members < 1 || input.members > 20) {
        return failure("Family members must be a whole number from 1 to 20.");
      }
      if (!Number.isInteger(input.income) || input.income < 0) {
        return failure("Monthly income must be a whole number of rupees, zero or more.");
      }
      if (state.families.some((family) => family.cnic === input.cnic)) {
        return failure("A family with this CNIC is already registered.");
      }

      const incomePerPerson = input.income / input.members;
      const status: Status =
        incomePerPerson <= 8000 ? "eligible" : incomePerPerson <= 12000 ? "review" : "not_eligible";
      state.families.push({ ...input, status });
      return { ok: true, status };
    },

    getFamily(cnic) {
      const family = state.families.find((entry) => entry.cnic === cnic);
      return family ? { ...family } : undefined;
    },

    addStock(item, quantity) {
      if (!(ITEMS as readonly string[]).includes(item)) {
        return failure("Choose one of the five listed stock items.");
      }
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return failure("Quantity must be a whole number greater than zero.");
      }
      state.stock[item as Item] += quantity;
      state.totalReceived[item as Item] += quantity;
      return { ok: true };
    },

    getStock() {
      return { ...state.stock };
    },

    getLowStockItems() {
      return ITEMS.filter((item) =>
        state.totalReceived[item] > 0 && state.stock[item] < state.totalReceived[item] * 0.1,
      );
    },

    distribute() {
      return notBuilt();
    },

    getMonthlyReport() {
      return notBuilt();
    },

    getData() {
      return {
        families: state.families.map((family) => ({ ...family })),
        stock: { ...state.stock },
        totalReceived: { ...state.totalReceived },
      };
    },
  };
}
