import { AREAS, ITEMS, maskCnic, type Family, type Item, type MonthlyReport } from "./ration-desk";

const units: Record<Item, string> = { flour: "kg", rice: "kg", sugar: "kg", oil: "litres", daal: "kg" };

function csvCell(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export function buildMonthlyReportCsv(month: string, report: MonthlyReport, families: Pick<Family, "cnic" | "name" | "area">[]): string {
  const familiesByCnic = new Map(families.map((family) => [family.cnic, family]));
  const rows: (string | number)[][] = [
    ["Section", "Name", "Value", "Unit", "Details"],
    ["Summary", "Month", month, "", ""],
    ["Summary", "Successful distributions", report.familiesServed, "", ""],
    ...AREAS.map((area) => ["Distributions by area", area, report.byArea[area], "families", ""]),
    ...ITEMS.map((item) => ["Items used", item, report.stockUsed[item], units[item], ""]),
    ...report.notServed.map((cnic) => {
      const family = familiesByCnic.get(cnic);
      return ["Eligible, not served", family?.name ?? "Registered family", maskCnic(cnic), "", family?.area ?? ""];
    }),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
