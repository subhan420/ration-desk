import { describe, expect, it } from "vitest";
import { createRationDesk, type FamilyInput, type Item } from "../lib/ration-desk";
import { buildMonthlyReportCsv } from "../lib/monthly-report-csv";

const items: Item[] = ["flour", "rice", "sugar", "oil", "daal"];

function family(id: number, area = "Orangi", income = 20000): FamilyInput {
  return {
    name: `Sample Household ${id}`,
    cnic: `42101-${String(id).padStart(7, "0")}-1`,
    phone: "03001234567",
    area,
    members: 4,
    income,
  };
}

function stockDesk() {
  const desk = createRationDesk();
  for (const item of items) desk.addStock(item, 500);
  return desk;
}

describe("Feature 4: Monthly Report", () => {
  it("R22-a: counts successful distributions dated in the selected month only", () => {
    const desk = stockDesk();
    const households = [family(1), family(2), family(3), family(4)];
    for (const household of households) desk.registerFamily(household);
    for (const [index, date] of ["2026-12-01", "2026-12-02", "2026-12-03", "2027-01-01"].entries()) {
      expect(desk.distribute(households[index].cnic, date).ok).toBe(true);
    }
    expect(desk.getMonthlyReport("2026-12").familiesServed).toBe(3);
  });

  it("R23-a: counts distributions by area and includes every area with zeroes", () => {
    const desk = stockDesk();
    const households = [family(1, "Orangi"), family(2, "Orangi")];
    for (const household of households) desk.registerFamily(household);
    desk.distribute(households[0].cnic, "2026-12-01");
    desk.distribute(households[1].cnic, "2026-12-02");

    expect(desk.getMonthlyReport("2026-12").byArea).toEqual({
      "Naya Nazimabad": 0,
      Orangi: 2,
      Korangi: 0,
      Lyari: 0,
      Malir: 0,
    });
  });

  it("R24-a: sums every ration item used in the selected month", () => {
    const desk = stockDesk();
    const households = [family(1), family(2)];
    for (const household of households) desk.registerFamily(household);
    desk.distribute(households[0].cnic, "2026-12-01");
    desk.distribute(households[1].cnic, "2026-12-02");

    expect(desk.getMonthlyReport("2026-12").stockUsed).toEqual({
      flour: 20,
      rice: 10,
      sugar: 4,
      oil: 4,
      daal: 4,
    });
  });

  it("R25-a/b: lists only currently eligible families without a distribution that month", () => {
    const desk = stockDesk();
    const served = family(1);
    const eligibleUnserved = family(2, "Lyari");
    const reviewUnserved = family(3, "Korangi", 40000);
    const ineligibleUnserved = family(4, "Malir", 52000);
    for (const household of [served, eligibleUnserved, reviewUnserved, ineligibleUnserved]) desk.registerFamily(household);
    desk.distribute(served.cnic, "2026-12-01");

    expect(desk.getMonthlyReport("2026-12").notServed).toEqual([eligibleUnserved.cnic]);
  });

  it("R22/R23/R24/R25: an empty month returns zeroed totals and all currently eligible families", () => {
    const desk = createRationDesk();
    const household = family(1, "Lyari");
    desk.registerFamily(household);

    expect(desk.getMonthlyReport("2026-12")).toEqual({
      familiesServed: 0,
      byArea: { "Naya Nazimabad": 0, Orangi: 0, Korangi: 0, Lyari: 0, Malir: 0 },
      stockUsed: { flour: 0, rice: 0, sugar: 0, oil: 0, daal: 0 },
      notServed: [household.cnic],
    });
  });

  it("R26-a: exports report totals, all area and item rows, and masked not-served CNICs as CSV", () => {
    const desk = stockDesk();
    const served = family(1, "Orangi");
    const eligibleUnserved = family(2, "Lyari");
    desk.registerFamily(served);
    desk.registerFamily(eligibleUnserved);
    desk.distribute(served.cnic, "2026-12-01");
    const report = desk.getMonthlyReport("2026-12");
    const csv = buildMonthlyReportCsv("2026-12", report, [served, eligibleUnserved]);

    expect(csv).toContain('"Summary","Successful distributions","1"');
    expect(csv).toContain('"Distributions by area","Naya Nazimabad","0"');
    expect(csv).toContain('"Distributions by area","Orangi","1"');
    expect(csv).toContain('"Items used","flour","10","kg"');
    expect(csv).toContain('"Eligible, not served","Sample Household 2","42101-*******-1"');
    expect(csv).not.toContain(eligibleUnserved.cnic);
  });
});
