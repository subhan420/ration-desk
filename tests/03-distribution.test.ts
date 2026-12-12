import { describe, expect, it } from "vitest";
import { createRationDesk, type FamilyInput, type Item } from "../lib/ration-desk";

const smallPackage = { flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 } as const;
const largePackage = { flour: 20, rice: 10, sugar: 4, oil: 4, daal: 4 } as const;
const items: Item[] = ["flour", "rice", "sugar", "oil", "daal"];

function family(id: number, members = 4, income = 20000): FamilyInput {
  return {
    name: `Sample Family ${id}`,
    cnic: `42101-${String(id).padStart(7, "0")}-1`,
    phone: "03001234567",
    area: "Orangi",
    members,
    income,
  };
}

function addPackageStock(desk: ReturnType<typeof createRationDesk>, packageAmounts: Record<Item, number> = smallPackage, multiplier = 1, shortItem?: Item) {
  for (const item of items) {
    const amount = packageAmounts[item] * multiplier - (item === shortItem ? 1 : 0);
    if (amount > 0) desk.addStock(item, amount);
  }
}

function readyDesk(members = 4, income = 20000, packageAmounts: Record<Item, number> = smallPackage, multiplier = 1, shortItem?: Item) {
  const desk = createRationDesk();
  const registeredFamily = family(1, members, income);
  desk.registerFamily(registeredFamily);
  addPackageStock(desk, packageAmounts, multiplier, shortItem);
  return { desk, registeredFamily };
}

describe("Feature 3: Distribution", () => {
  it("R16-a: an eligible registered family can receive ration", () => {
    const { desk, registeredFamily } = readyDesk();
    expect(desk.distribute(registeredFamily.cnic, "2026-12-14").ok).toBe(true);
  });

  it("R16-b: a review family is refused without changing any data", () => {
    const { desk, registeredFamily } = readyDesk(4, 40000);
    const before = desk.getData();
    const result = desk.distribute(registeredFamily.cnic, "2026-12-14");
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/eligible|review/i) });
    expect(desk.getData()).toEqual(before);
  });

  it("R16-c: a not-eligible family is refused without changing any data", () => {
    const { desk, registeredFamily } = readyDesk(4, 52000);
    const before = desk.getData();
    const result = desk.distribute(registeredFamily.cnic, "2026-12-14");
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/eligible/i) });
    expect(desk.getData()).toEqual(before);
  });

  it("R17-a: an unregistered CNIC is refused before other checks", () => {
    const desk = createRationDesk();
    const result = desk.distribute("42101-9999999-1", "2026-12-14");
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/registered/i) });
  });

  it("R19-a: a family of 4 receives the Small package", () => {
    const { desk, registeredFamily } = readyDesk(4, 20000);
    expect(desk.distribute(registeredFamily.cnic, "2026-12-14")).toMatchObject({ ok: true, package: smallPackage });
  });

  it("R19-b: a family of 5 receives the Large package", () => {
    const { desk, registeredFamily } = readyDesk(5, 25000, largePackage);
    expect(desk.distribute(registeredFamily.cnic, "2026-12-14")).toMatchObject({ ok: true, package: largePackage });
  });

  it("R19-c: stock exactly equal to the package is sufficient", () => {
    const { desk, registeredFamily } = readyDesk();
    expect(desk.distribute(registeredFamily.cnic, "2026-12-14").ok).toBe(true);
    expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
  });

  it("R19-d: one item short refuses and leaves all state unchanged", () => {
    const { desk, registeredFamily } = readyDesk(4, 20000, smallPackage, 1, "rice");
    const before = desk.getData();
    expect(desk.distribute(registeredFamily.cnic, "2026-12-14").ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("R20-a: a successful distribution reduces every item by its package amount", () => {
    const { desk, registeredFamily } = readyDesk(4, 20000, smallPackage, 2);
    desk.distribute(registeredFamily.cnic, "2026-12-14");
    expect(desk.getStock()).toEqual({ flour: 10, rice: 5, sugar: 2, oil: 2, daal: 2 });
  });

  it("R18-a: a second distribution 30 days later is refused", () => {
    const { desk, registeredFamily } = readyDesk(4, 20000, smallPackage, 2);
    expect(desk.distribute(registeredFamily.cnic, "2026-12-01").ok).toBe(true);
    const before = desk.getData();
    expect(desk.distribute(registeredFamily.cnic, "2026-12-31").ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("R18-b: a second distribution is allowed on day 31", () => {
    const { desk, registeredFamily } = readyDesk(4, 20000, smallPackage, 2);
    expect(desk.distribute(registeredFamily.cnic, "2026-12-01").ok).toBe(true);
    expect(desk.distribute(registeredFamily.cnic, "2027-01-01").ok).toBe(true);
  });

  it("R18-c: an invalid date is refused without changing state", () => {
    const { desk, registeredFamily } = readyDesk();
    const before = desk.getData();
    expect(desk.distribute(registeredFamily.cnic, "2026-02-30").ok).toBe(false);
    expect(desk.getData()).toEqual(before);
  });

  it("R21-a: slip numbers use the date and a sequence that continues across months", () => {
    const desk = createRationDesk();
    const first = family(1);
    const second = family(2);
    desk.registerFamily(first);
    desk.registerFamily(second);
    addPackageStock(desk, smallPackage, 2);
    expect(desk.distribute(first.cnic, "2026-12-01")).toMatchObject({ ok: true, slip: "RD-202612-0001" });
    expect(desk.distribute(second.cnic, "2027-01-01")).toMatchObject({ ok: true, slip: "RD-202701-0002" });
  });

  it("R21-b: a refused attempt does not consume the next slip number", () => {
    const { desk, registeredFamily } = readyDesk(4, 20000, smallPackage, 1, "flour");
    expect(desk.distribute(registeredFamily.cnic, "2026-12-14").ok).toBe(false);
    desk.addStock("flour", 1);
    expect(desk.distribute(registeredFamily.cnic, "2026-12-14")).toMatchObject({ ok: true, slip: "RD-202612-0001" });
  });

  it("R16/R18: eligibility and the monthly limit take priority over insufficient stock", () => {
    const { desk, registeredFamily } = readyDesk(4, 20000, smallPackage, 1, "flour");
    desk.addStock("flour", 1);
    expect(desk.distribute(registeredFamily.cnic, "2026-12-01").ok).toBe(true);
    const result = desk.distribute(registeredFamily.cnic, "2026-12-31");
    expect(result).toMatchObject({ ok: false, error: expect.stringMatching(/30|days|month/i) });
  });

  it("R21-c: saved ration history restores the global slip sequence", () => {
    const desk = createRationDesk();
    const first = family(1);
    const second = family(2);
    desk.registerFamily(first);
    desk.registerFamily(second);
    addPackageStock(desk, smallPackage, 2);
    desk.distribute(first.cnic, "2026-12-01");
    const restored = createRationDesk(desk.getData());
    expect(restored.distribute(second.cnic, "2026-12-02")).toMatchObject({ ok: true, slip: "RD-202612-0002" });
  });
});
