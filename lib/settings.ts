import { sql } from "./db";
export type Zone = { name: string; fee: number };
export type Settings = { store_name: string; whatsapp: string; pay_on_delivery: boolean; delivery_zones: Zone[] };

export async function getSettings(): Promise<Settings> {
  const rows = await sql`SELECT key, value FROM settings`;
  const m = Object.fromEntries(rows.map(r => [r.key, r.value]));
  return { store_name: m.store_name ?? "DMPnation Shop", whatsapp: m.whatsapp ?? "", pay_on_delivery: m.pay_on_delivery === true, delivery_zones: Array.isArray(m.delivery_zones) ? m.delivery_zones : [] };
}
