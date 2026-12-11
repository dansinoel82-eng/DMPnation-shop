import { sql } from "./db";
export type Zone = { name: string; fee: number };
export type Settings = {
  store_name: string; whatsapp: string; pay_on_delivery: boolean; delivery_zones: Zone[];
  legal_name: string; address: string; phone: string; ifu: string; invoice_note: string;
};

export async function getSettings(): Promise<Settings> {
  const rows = await sql`SELECT key, value FROM settings`;
  const m = Object.fromEntries(rows.map(r => [r.key, r.value]));
  const str = (k: string) => (typeof m[k] === "string" ? (m[k] as string) : "");
  return {
    store_name: str("store_name") || "DMPnation Shop", whatsapp: str("whatsapp"), pay_on_delivery: m.pay_on_delivery === true,
    delivery_zones: Array.isArray(m.delivery_zones) ? m.delivery_zones : [],
    legal_name: str("legal_name"), address: str("address"), phone: str("phone"), ifu: str("ifu"), invoice_note: str("invoice_note"),
  };
}
