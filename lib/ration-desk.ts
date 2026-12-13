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

export function getRationPackageSize(members: number): "Small" | "Large" {
  return members <= 4 ? "Small" : "Large";
}

export function getRationPackage(members: number): Record<Item, number> {
  return getRationPackageSize(members) === "Small"
    ? { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 }
    : { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 };
}

/** All saved data. The page saves this (for example in localStorage) and gives it back next time. */
export type DeskData = unknown;

export type RationDesk = {
  registerFamily(input: FamilyInput): Result<{ status: Status }>;
  getFamily(cnic: string): Family | undefined;
  resolveFamilyReview(cnic: string, status: "eligible" | "not_eligible"): Result<{ status: Status }>;
  addStock(item: string, quantity: number): Result;
  getStock(): Record<Item, number>;
  getLowStockItems(): Item[];
  distribute(cnic: string, date: string): Result<{ slip: string; package: Record<Item, number> }>; // date like "2026-12-14"
  getMonthlyReport(month: string): MonthlyReport; // month like "2026-12"
  getData(): DeskData;
};

type RationRecord = {
  cnic: string;
  date: string;
  slip: string;
  package: Record<Item, number>;
};

function dateToUtcDay(date: string): number | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    return undefined;
  }
  return Math.floor(timestamp / 86_400_000);
}

/** Days until the next ration is allowed under the rolling 30-day rule. */
export function getDaysUntilNextRation(lastDistributionDate: string | null, today: string): number | null {
  if (lastDistributionDate === null) return null;
  const lastDay = dateToUtcDay(lastDistributionDate);
  const todayDay = dateToUtcDay(today);
  if (lastDay === undefined || todayDay === undefined || todayDay < lastDay) return null;
  return Math.max(0, 31 - (todayDay - lastDay));
}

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
  type DeskState = {
    families: Family[];
    stock: Record<Item, number>;
    totalReceived: Record<Item, number>;
    rations: RationRecord[];
    lastSlipNumber: number;
  };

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
  const isRation = (value: unknown): value is RationRecord => {
    if (!isRecord(value) || !isRecord(value.package)) return false;
    const packageAmounts = value.package;
    return (
      typeof value.cnic === "string" &&
      typeof value.date === "string" &&
      dateToUtcDay(value.date) !== undefined &&
      typeof value.slip === "string" &&
      ITEMS.every((item) => typeof packageAmounts[item] === "number" && Number.isInteger(packageAmounts[item]) && packageAmounts[item] >= 0)
    );
  };
  const savedRations = isRecord(saved) && Array.isArray(saved.rations) && saved.rations.every(isRation)
    ? saved.rations.map((ration) => ({ ...ration, package: { ...ration.package } }))
    : [];
  const savedSlipNumber = isRecord(saved) && typeof saved.lastSlipNumber === "number" && Number.isSafeInteger(saved.lastSlipNumber) && saved.lastSlipNumber >= 0
    ? saved.lastSlipNumber
    : 0;
  const recordedSlipNumber = savedRations.reduce((highest, ration) => {
    const match = /^RD-\d{6}-(\d+)$/.exec(ration.slip);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  const state: DeskState = {
    families: initialFamilies,
    stock: initialStock,
    totalReceived: initialReceived,
    rations: savedRations,
    lastSlipNumber: Math.max(savedSlipNumber, recordedSlipNumber),
  };

  const failure = (error: string): Fail => ({ ok: false, error });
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

    resolveFamilyReview(cnic, status) {
      const family = state.families.find((entry) => entry.cnic === cnic);
      if (!family) return failure("This family is not registered.");
      if (family.status !== "review") return failure("This family is not awaiting review.");
      if (status !== "eligible" && status !== "not_eligible") return failure("Choose Eligible or Not eligible.");
      family.status = status;
      return { ok: true, status };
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
      return ITEMS.filter((item) => state.stock[item] < 50);
    },

    distribute(cnic, date) {
      const requestedDay = dateToUtcDay(date);
      if (requestedDay === undefined) return failure("Enter a valid date in YYYY-MM-DD format.");

      const family = state.families.find((entry) => entry.cnic === cnic);
      if (!family) return failure("This family is not registered.");
      if (family.status !== "eligible") {
        return failure(`This family is not eligible to receive ration (${family.status.replace("_", " ")}).`);
      }

      const previousRation = state.rations
        .filter((ration) => ration.cnic === cnic)
        .reduce<RationRecord | undefined>((latest, ration) => {
          if (!latest) return ration;
          return (dateToUtcDay(ration.date) ?? 0) > (dateToUtcDay(latest.date) ?? 0) ? ration : latest;
        }, undefined);
      if (previousRation) {
        const previousDay = dateToUtcDay(previousRation.date) ?? requestedDay;
        if (requestedDay - previousDay <= 30) {
          return failure("This family has already received ration. Wait 30 full days before the next distribution.");
        }
      }

      const rationPackage = getRationPackage(family.members);
      const shortage = ITEMS.filter((item) => state.stock[item] < rationPackage[item]);
      if (shortage.length > 0) {
        return failure(`Not enough stock for: ${shortage.join(", ")}.`);
      }

      const nextSlipNumber = state.lastSlipNumber + 1;
      const yearMonth = date.slice(0, 7).replace("-", "");
      const slip = `RD-${yearMonth}-${String(nextSlipNumber).padStart(4, "0")}`;
      for (const item of ITEMS) state.stock[item] -= rationPackage[item];
      state.rations.push({ cnic, date, slip, package: { ...rationPackage } });
      state.lastSlipNumber = nextSlipNumber;
      return { ok: true, slip, package: rationPackage };
    },

    getMonthlyReport(month) {
      const byArea: Record<Area, number> = { "Naya Nazimabad": 0, Orangi: 0, Korangi: 0, Lyari: 0, Malir: 0 };
      const stockUsed: Record<Item, number> = { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 };
      const monthMatches = /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
      const rations = monthMatches ? state.rations.filter((ration) => ration.date.slice(0, 7) === month) : [];
      const served = new Set<string>();

      for (const ration of rations) {
        served.add(ration.cnic);
        const family = state.families.find((entry) => entry.cnic === ration.cnic);
        if (family && (AREAS as readonly string[]).includes(family.area)) {
          byArea[family.area as Area] += 1;
        }
        for (const item of ITEMS) stockUsed[item] += ration.package[item];
      }

      return {
        familiesServed: rations.length,
        byArea,
        stockUsed,
        notServed: state.families
          .filter((family) => family.status === "eligible" && !served.has(family.cnic))
          .map((family) => family.cnic),
      };
    },

    getData() {
      return {
        families: state.families.map((family) => ({ ...family })),
        stock: { ...state.stock },
        totalReceived: { ...state.totalReceived },
        rations: state.rations.map((ration) => ({ ...ration, package: { ...ration.package } })),
        lastSlipNumber: state.lastSlipNumber,
      };
    },
  };
}
