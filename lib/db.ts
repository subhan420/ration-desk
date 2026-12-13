import "server-only";

import { ITEMS, createRationDesk, getRationPackageSize, type DeskData, type FamilyInput, type Item, type MonthlyReport, type Status } from "./ration-desk";
import type { DeskFamily, DeskRole, InventoryRow, ReportFamily } from "./desk-types";
import { createClient } from "./supabase/server";

type SavedRation = { cnic: string; date: string; slip: string; package: Record<Item, number> };
type DeskSnapshot = {
  families: DeskFamily[];
  inventory: InventoryRow[];
  rations: SavedRation[];
  lastSlipNumber: number;
  deskData: DeskData;
};
type DatabaseRationRow = {
  distributed_on: string;
  slip: string;
  families: { cnic: string } | null;
  ration_items: { item: Item; quantity: number }[];
};

const failed = (error: string) => ({ ok: false as const, error });

async function loadSnapshot(): Promise<DeskSnapshot> {
  const supabase = await createClient();
  const [familyResult, inventoryResult, rationResult, counterResult] = await Promise.all([
    supabase.from("families").select("id,name,cnic,phone,area,members,income,status,created_at").order("created_at", { ascending: true }),
    supabase.from("inventory").select("item,unit,quantity,total_received").order("item"),
    supabase.from("ration_distributions").select("distributed_on,slip,families!inner(cnic),ration_items(item,quantity)").order("distributed_on"),
    supabase.from("desk_counters").select("last_slip_number").eq("singleton", true).single(),
  ]);
  if (familyResult.error) throw new Error(familyResult.error.message);
  if (inventoryResult.error) throw new Error(inventoryResult.error.message);
  if (rationResult.error) throw new Error(rationResult.error.message);
  if (counterResult.error) throw new Error(counterResult.error.message);

  const families = (familyResult.data ?? []) as DeskFamily[];
  const inventory = (inventoryResult.data ?? []) as InventoryRow[];
  const databaseRations = (rationResult.data ?? []) as unknown as DatabaseRationRow[];
  const stock = Object.fromEntries(ITEMS.map((item) => [item, inventory.find((row) => row.item === item)?.quantity ?? 0])) as Record<Item, number>;
  const totalReceived = Object.fromEntries(ITEMS.map((item) => [item, inventory.find((row) => row.item === item)?.total_received ?? 0])) as Record<Item, number>;
  const rations = databaseRations.flatMap((row) => {
    if (!row.families?.cnic) return [];
    const packageAmounts = Object.fromEntries(ITEMS.map((item) => [item, row.ration_items.find((line) => line.item === item)?.quantity ?? 0])) as Record<Item, number>;
    return [{ cnic: row.families.cnic, date: row.distributed_on, slip: row.slip, package: packageAmounts }];
  });
  const rawSlipNumber = Number(counterResult.data.last_slip_number);
  const lastSlipNumber = Number.isSafeInteger(rawSlipNumber) && rawSlipNumber >= 0 ? rawSlipNumber : 0;
  const domainFamilies = families.map(({ id: _id, created_at: _createdAt, ...family }) => family);
  const deskData = { families: domainFamilies, stock, totalReceived, rations, lastSlipNumber } as unknown as DeskData;

  return { families, inventory, rations, lastSlipNumber, deskData };
}

export async function getDeskRole(): Promise<DeskRole> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) throw new Error("Your session has ended. Sign in again.");
  const { data, error } = await supabase.from("profiles").select("role").eq("user_id", user.id).single();
  if (error) throw new Error("Your desk role could not be loaded. Contact the administrator.");
  return data.role as DeskRole;
}

export async function listFamilies(): Promise<DeskFamily[]> {
  return (await loadSnapshot()).families;
}

export async function getFamily(cnic: string): Promise<DeskFamily | undefined> {
  return (await loadSnapshot()).families.find((family) => family.cnic === cnic);
}

export async function registerFamily(input: FamilyInput): Promise<{ ok: true; status: Status } | { ok: false; error: string }> {
  const snapshot = await loadSnapshot();
  const domain = createRationDesk(snapshot.deskData);
  const decision = domain.registerFamily(input);
  if (!decision.ok) return decision;

  const { error } = await (await createClient()).rpc("register_family", {
    p_name: input.name,
    p_cnic: input.cnic,
    p_phone: input.phone,
    p_area: input.area,
    p_members: input.members,
    p_income: input.income,
    p_status: decision.status,
  });
  if (error?.code === "23505") return failed("A family with this CNIC is already registered.");
  if (error) return failed(error.message.replace(/^.*?: /, ""));
  return { ok: true, status: decision.status };
}

export async function resolveFamilyReview(id: string, status: "eligible" | "not_eligible") {
  const snapshot = await loadSnapshot();
  const family = snapshot.families.find((entry) => entry.id === id);
  if (!family) return failed("This family could not be found.");
  const domain = createRationDesk(snapshot.deskData);
  const decision = domain.resolveFamilyReview(family.cnic, status);
  if (!decision.ok) return decision;
  const { error } = await (await createClient()).rpc("resolve_family_review", { p_family_id: id, p_status: status });
  return error ? failed(error.message.replace(/^.*?: /, "")) : { ok: true as const };
}

export async function listInventory(): Promise<InventoryRow[]> {
  return (await loadSnapshot()).inventory;
}

export async function getLowStockItems(): Promise<Item[]> {
  return createRationDesk((await loadSnapshot()).deskData).getLowStockItems();
}

export async function addStock(item: Item, quantity: number) {
  const snapshot = await loadSnapshot();
  const decision = createRationDesk(snapshot.deskData).addStock(item, quantity);
  if (!decision.ok) return decision;
  const { error } = await (await createClient()).rpc("add_stock", { p_item: item, p_quantity: quantity });
  return error ? failed(error.message.replace(/^.*?: /, "")) : { ok: true as const };
}

export async function distributeRation(cnic: string, date: string) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const snapshot = await loadSnapshot();
    const domain = createRationDesk(snapshot.deskData);
    const decision = domain.distribute(cnic, date);
    if (!decision.ok) return decision;
    const family = snapshot.families.find((entry) => entry.cnic === cnic);
    if (!family) return failed("This family is not registered.");
    const lastDate = snapshot.rations.filter((ration) => ration.cnic === cnic).map((ration) => ration.date).sort().at(-1) ?? null;
    const expectedStock = Object.fromEntries(ITEMS.map((item) => [item, snapshot.inventory.find((row) => row.item === item)?.quantity ?? 0]));
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("record_distribution", {
      p_cnic: cnic,
      p_date: date,
      p_package: decision.package,
      p_package_size: getRationPackageSize(family.members),
      p_expected_stock: expectedStock,
      p_expected_last_date: lastDate,
      p_expected_slip_number: snapshot.lastSlipNumber,
    });
    if (error?.message.includes("DESK_STATE_CHANGED")) continue;
    if (error) return failed(error.message.replace(/^.*?: /, ""));
    return { ok: true as const, slip: data as string, package: decision.package, packageSize: getRationPackageSize(family.members) };
  }
  return failed("Desk data changed during the handover. Please review the latest stock and try again.");
}

export async function loadMonthlyReport(month: string): Promise<{ report: MonthlyReport; notServedFamilies: ReportFamily[] }> {
  const snapshot = await loadSnapshot();
  const domain = createRationDesk(snapshot.deskData);
  const report = domain.getMonthlyReport(month);
  const notServed = new Set(report.notServed);
  return { report, notServedFamilies: snapshot.families.filter((family) => notServed.has(family.cnic)).map(({ name, cnic, area, status }) => ({ name, cnic, area, status })) };
}
