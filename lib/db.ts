import "server-only";

import { ITEMS, createRationDesk, getDaysUntilNextRation, getRationPackageSize, type DeskData, type FamilyInput, type Item, type MonthlyReport, type Status } from "./ration-desk";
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

function karachiToday(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

async function requireSupervisor() {
  if (await getDeskRole() !== "supervisor") throw new Error("This feature is available to Supervisors only.");
}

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
  const { data, error } = await (await createClient()).from("families")
    .select("id,name,cnic,phone,area,members,income,status,created_at").order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as DeskFamily[];
}

export async function getOwnFamilyOverview(): Promise<{
  family: DeskFamily | null;
  lastDistributionDate: string | null;
  daysUntilNextRation: number | null;
}> {
  if (await getDeskRole() !== "volunteer") throw new Error("This family view is for Volunteers only.");
  const supabase = await createClient();
  const { data: family, error: familyError } = await supabase.from("families")
    .select("id,name,cnic,phone,area,members,income,status,created_at").maybeSingle();
  if (familyError) throw new Error(familyError.message);
  if (!family) return { family: null, lastDistributionDate: null, daysUntilNextRation: null };
  const { data: latest, error: rationError } = await supabase.from("ration_distributions")
    .select("distributed_on").eq("family_id", family.id).order("distributed_on", { ascending: false }).limit(1).maybeSingle();
  if (rationError) throw new Error(rationError.message);
  const lastDistributionDate = latest?.distributed_on ?? null;
  return {
    family: family as DeskFamily,
    lastDistributionDate,
    daysUntilNextRation: getDaysUntilNextRation(lastDistributionDate, karachiToday()),
  };
}

export async function getFamily(cnic: string): Promise<DeskFamily | undefined> {
  await requireSupervisor();
  return (await loadSnapshot()).families.find((family) => family.cnic === cnic);
}

export async function registerFamily(input: FamilyInput): Promise<{ ok: true; status: Status } | { ok: false; error: string }> {
  const role = await getDeskRole();
  const snapshot = role === "supervisor" ? await loadSnapshot() : null;
  const domain = createRationDesk(snapshot?.deskData);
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
  await requireSupervisor();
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
  await requireSupervisor();
  return readInventory();
}

export async function getLowStockItems(): Promise<Item[]> {
  await requireSupervisor();
  const inventory = await readInventory();
  return getLowStockForInventory(inventory);
}

async function readInventory(): Promise<InventoryRow[]> {
  const { data, error } = await (await createClient()).from("inventory")
    .select("item,unit,quantity,total_received").order("item");
  if (error) throw new Error(error.message);
  return (data ?? []) as InventoryRow[];
}

function getLowStockForInventory(inventory: InventoryRow[]): Item[] {
  const stock = Object.fromEntries(ITEMS.map((item) => [item, inventory.find((row) => row.item === item)?.quantity ?? 0])) as Record<Item, number>;
  const totalReceived = Object.fromEntries(ITEMS.map((item) => [item, inventory.find((row) => row.item === item)?.total_received ?? 0])) as Record<Item, number>;
  return createRationDesk({ stock, totalReceived } as unknown as DeskData).getLowStockItems();
}

export async function getInventoryOverview() {
  await requireSupervisor();
  const inventory = await readInventory();
  return { inventory, lowStockItems: getLowStockForInventory(inventory) };
}

export async function addStock(item: Item, quantity: number): Promise<
  | { ok: true; inventory?: InventoryRow[]; lowStockItems?: Item[]; refreshWarning?: string }
  | { ok: false; error: string }
> {
  const decision = createRationDesk().addStock(item, quantity);
  if (!decision.ok) return decision;
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_stock", { p_item: item, p_quantity: quantity });
  if (error) return failed(error.message.replace(/^.*?: /, ""));
  try {
    const inventory = await readInventory();
    return { ok: true as const, inventory, lowStockItems: getLowStockForInventory(inventory) };
  } catch {
    return { ok: true as const, refreshWarning: "Stock was added, but the inventory could not refresh. Reload the page to see the latest amount." };
  }
}

export async function distributeRation(cnic: string, date: string) {
  await requireSupervisor();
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
  await requireSupervisor();
  const snapshot = await loadSnapshot();
  const domain = createRationDesk(snapshot.deskData);
  const report = domain.getMonthlyReport(month);
  const notServed = new Set(report.notServed);
  return { report, notServedFamilies: snapshot.families.filter((family) => notServed.has(family.cnic)).map(({ name, cnic, area, status }) => ({ name, cnic, area, status })) };
}
