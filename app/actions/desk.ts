"use server";

import * as database from "@/lib/db";
import type { FamilyInput, Item } from "@/lib/ration-desk";

export async function getDeskRole() { return database.getDeskRole(); }
export async function listFamilies() { return database.listFamilies(); }
export async function getOwnFamilyOverview() { return database.getOwnFamilyOverview(); }
export async function getFamily(cnic: string) { return database.getFamily(cnic); }
export async function registerFamily(input: FamilyInput) { return database.registerFamily(input); }
export async function resolveFamilyReview(id: string, status: "eligible" | "not_eligible") { return database.resolveFamilyReview(id, status); }
export async function listInventory() { return database.listInventory(); }
export async function getLowStockItems() { return database.getLowStockItems(); }
export async function getInventoryOverview() { return database.getInventoryOverview(); }
export async function addStock(item: Item, quantity: number) { return database.addStock(item, quantity); }
export async function distributeRation(cnic: string, date: string) { return database.distributeRation(cnic, date); }
export async function loadMonthlyReport(month: string) { return database.loadMonthlyReport(month); }
