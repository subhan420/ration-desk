import { describe, expect, it } from "vitest";
import { createRationDesk, type FamilyInput, type Item } from "../lib/ration-desk";

const stockItems: Item[] = ["flour", "rice", "sugar", "oil", "daal"];
const family: FamilyInput = {
  name: "Sample Household",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Orangi",
  members: 4,
  income: 20000,
};

describe("Feature 2: Stock", () => {
  it("R11-a: every item starts at zero", () => {
    const desk = createRationDesk();
    expect(desk.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 });
  });

  it("R11-b: an unknown item is refused without changing stock", () => {
    const desk = createRationDesk();
    const before = desk.getStock();
    const result = desk.addStock("beans", 10);
    expect(result.ok).toBe(false);
    expect(desk.getStock()).toEqual(before);
  });

  it("R12-a: a positive whole quantity is added and repeated deliveries accumulate", () => {
    const desk = createRationDesk();
    expect(desk.addStock("rice", 5).ok).toBe(true);
    expect(desk.addStock("rice", 2).ok).toBe(true);
    expect(desk.getStock().rice).toBe(7);
  });

  it("R12-b: zero, negative, and fractional quantities are refused without mutation", () => {
    const desk = createRationDesk();
    desk.addStock("rice", 3);
    const before = desk.getStock();
    for (const quantity of [0, -1, 2.5]) {
      expect(desk.addStock("rice", quantity).ok).toBe(false);
      expect(desk.getStock()).toEqual(before);
    }
  });

  it("R15-a: all tracked quantities remain nonnegative after refused additions", () => {
    const desk = createRationDesk();
    desk.addStock("flour", -5);
    expect(stockItems.every((item) => desk.getStock()[item] >= 0)).toBe(true);
  });

  it("R11-a, R15-a: saved stock and family records restore into an independent desk", () => {
    const desk = createRationDesk();
    desk.registerFamily(family);
    desk.addStock("oil", 8);
    const restored = createRationDesk(desk.getData());
    expect(restored.getStock()).toEqual({ flour: 0, rice: 0, sugar: 0, oil: 8, daal: 0 });
    expect(restored.getFamily(family.cnic)?.name).toBe(family.name);
    expect(restored.addStock("oil", 1).ok).toBe(true);
    expect(desk.getStock().oil).toBe(8);
  });

  it("R12-c, R14-c: accepted stock additions increase that item's cumulative received total", () => {
    const desk = createRationDesk();
    desk.addStock("flour", 4);
    desk.addStock("flour", 6);
    expect(desk.getData()).toMatchObject({ totalReceived: { flour: 10 } });
  });

  it("R14-a: stock exactly at 10% of receipts is not low", () => {
    const desk = createRationDesk({
      families: [],
      stock: { flour: 1, rice: 0, sugar: 0, oil: 0, daal: 0 },
      totalReceived: { flour: 10, rice: 0, sugar: 0, oil: 0, daal: 0 },
    });
    expect(desk.getLowStockItems()).not.toContain("flour");
  });

  it("R14-b: stock below 10% of receipts is low", () => {
    const desk = createRationDesk({
      families: [],
      stock: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
      totalReceived: { flour: 10, rice: 0, sugar: 0, oil: 0, daal: 0 },
    });
    expect(desk.getLowStockItems()).toContain("flour");
  });

  it("R14-c: each item is compared with its own received total", () => {
    const desk = createRationDesk({
      families: [],
      stock: { flour: 0, rice: 1, sugar: 0, oil: 0, daal: 0 },
      totalReceived: { flour: 100, rice: 10, sugar: 0, oil: 0, daal: 0 },
    });
    expect(desk.getLowStockItems()).toEqual(["flour"]);
  });

  it("R14-d: an item with no received stock is not low", () => {
    const desk = createRationDesk();
    expect(desk.getLowStockItems()).toEqual([]);
  });
});
