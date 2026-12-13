import { describe, expect, it } from "vitest";
import { AREAS, createRationDesk, maskCnic, type FamilyInput } from "../lib/ration-desk";

const validFamily: FamilyInput = {
  name: "Sample Family",
  cnic: "42101-1234567-1",
  phone: "03001234567",
  area: "Orangi",
  members: 4,
  income: 20000,
};

function register(overrides: Partial<FamilyInput> = {}) {
  const desk = createRationDesk();
  const result = desk.registerFamily({ ...validFamily, ...overrides });
  return { desk, result };
}

describe("Feature 1: Families", () => {
  it("R1-a: a family with a non-empty head name is saved", () => {
    const { desk, result } = register();
    expect(result.ok).toBe(true);
    expect(desk.getFamily(validFamily.cnic)?.name).toBe(validFamily.name);
  });

  it("R1-b: an empty or whitespace-only name is refused", () => {
    for (const name of ["", "   ", "\t\n"]) {
      const { desk, result } = register({ name });
      expect(result.ok).toBe(false);
      expect(desk.getFamily(validFamily.cnic)).toBeUndefined();
    }
  });

  it("R2-a: a CNIC in the required format is accepted", () => {
    const { result } = register({ cnic: "42101-1234567-1" });
    expect(result.ok).toBe(true);
  });

  it("R2-b: malformed CNICs are refused", () => {
    for (const cnic of ["42101-123456-1", "42101-12345678-1", "4210112345671", " 42101-1234567-1"]) {
      const { result } = register({ cnic });
      expect(result.ok).toBe(false);
    }
  });

  it("R3-a: an 11-digit phone starting with 03 is accepted", () => {
    const { result } = register({ phone: "03001234567" });
    expect(result.ok).toBe(true);
  });

  it("R3-b: phones with the wrong length or prefix are refused", () => {
    for (const phone of ["0300123456", "030012345678", "04001234567", "03abcdefgh1"]) {
      const { result } = register({ phone });
      expect(result.ok).toBe(false);
    }
  });

  it("R4-a: each of the five client areas is accepted", () => {
    for (const area of AREAS) {
      const { result } = register({ area });
      expect(result.ok).toBe(true);
    }
  });

  it("R4-b: an area outside the client list is refused", () => {
    const { result } = register({ area: "Gulshan" });
    expect(result.ok).toBe(false);
  });

  it("R5-a: member counts 1 and 20 are accepted", () => {
    for (const members of [1, 20]) {
      const { result } = register({ members });
      expect(result.ok).toBe(true);
    }
  });

  it("R5-b: member counts below 1, above 20, or fractional are refused", () => {
    for (const members of [0, 21, 2.5]) {
      const { result } = register({ members });
      expect(result.ok).toBe(false);
    }
  });

  it("R6-a: zero and positive whole-rupee incomes are accepted", () => {
    for (const income of [0, 20000]) {
      const { result } = register({ income });
      expect(result.ok).toBe(true);
    }
  });

  it("R6-b: negative or fractional income is refused", () => {
    for (const income of [-1, 20000.5]) {
      const { result } = register({ income });
      expect(result.ok).toBe(false);
    }
  });

  it("R7-a: a duplicate CNIC is refused without replacing the original family", () => {
    const desk = createRationDesk();
    expect(desk.registerFamily(validFamily).ok).toBe(true);
    const duplicate = desk.registerFamily({ ...validFamily, name: "Different Name" });
    expect(duplicate.ok).toBe(false);
    expect(desk.getFamily(validFamily.cnic)?.name).toBe(validFamily.name);
  });

  it("R8-a: income of exactly Rs 8,000 per person is eligible", () => {
    const { result } = register({ members: 5, income: 40000 });
    expect(result).toMatchObject({ ok: true, status: "eligible" });
  });

  it("R8-b: income above Rs 8,000 per person is review", () => {
    const { result } = register({ members: 5, income: 40001 });
    expect(result).toMatchObject({ ok: true, status: "review" });
  });

  it("R8-c: income of exactly Rs 12,000 per person is review", () => {
    const { result } = register({ members: 5, income: 60000 });
    expect(result).toMatchObject({ ok: true, status: "review" });
  });

  it("R8-d: income above Rs 12,000 per person is not eligible", () => {
    const { result } = register({ members: 5, income: 60001 });
    expect(result).toMatchObject({ ok: true, status: "not_eligible" });
  });

  it("R8-e: fractional per-person income is classified without rounding", () => {
    const { result } = register({ members: 3, income: 24001 });
    expect(result).toMatchObject({ ok: true, status: "review" });
  });

  it("R9-a: a CNIC is masked in the required format", () => {
    expect(maskCnic("42101-1234567-1")).toBe("42101-*******-1");
  });

  it("R10-a: invalid registration returns a readable failure", () => {
    const { result } = register({ phone: "123" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.trim().length).toBeGreaterThan(0);
  });

  it("R10-b: invalid registration leaves serialized desk data unchanged", () => {
    const desk = createRationDesk();
    const before = desk.getData();
    desk.registerFamily({ ...validFamily, members: 2.5 });
    expect(desk.getData()).toEqual(before);
  });

  it("R10-c: desks keep separate family data", () => {
    const first = createRationDesk();
    const second = createRationDesk();
    first.registerFamily(validFamily);
    expect(second.getFamily(validFamily.cnic)).toBeUndefined();
  });

  it("R10-d: a new desk restores saved family data", () => {
    const first = createRationDesk();
    first.registerFamily(validFamily);
    const restored = createRationDesk(first.getData());
    expect(restored.getFamily(validFamily.cnic)).toEqual({ ...validFamily, status: "eligible" });
  });

  it("AUTH2-c: only a family awaiting review can be resolved", () => {
    const desk = createRationDesk();
    const reviewFamily = { ...validFamily, cnic: "42101-1234567-2", members: 1, income: 10000 };
    desk.registerFamily(reviewFamily);
    expect(desk.resolveFamilyReview(reviewFamily.cnic, "eligible")).toEqual({ ok: true, status: "eligible" });
    expect(desk.getFamily(reviewFamily.cnic)?.status).toBe("eligible");
    expect(desk.resolveFamilyReview(reviewFamily.cnic, "not_eligible")).toMatchObject({ ok: false });
  });
});
