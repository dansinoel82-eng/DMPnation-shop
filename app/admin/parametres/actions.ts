"use server";
import { redirect } from "next/navigation";
import { audit, guard } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function saveSettings(fd: FormData) {
  const c = await guard("owner");
  const zones = String(fd.get("zones") || "").split("\n").map(l => l.trim()).filter(Boolean).map(l => {
    const [name, fee] = l.split("|").map(s => s.trim());
    return { name, fee: Math.max(0, parseInt(fee || "0") || 0) };
  }).filter(z => z.name);
  const whatsapp = String(fd.get("whatsapp") || "").replace(/\D/g, "");
  const kv: [string, unknown][] = [
    ["store_name", String(fd.get("store_name") || "DMPnation Shop").trim()], ["whatsapp", whatsapp],
    ["pay_on_delivery", fd.get("pay_on_delivery") === "on"], ["delivery_zones", zones],
    ["legal_name", String(fd.get("legal_name") || "").trim()], ["address", String(fd.get("address") || "").trim()],
    ["phone", String(fd.get("phone") || "").trim()], ["ifu", String(fd.get("ifu") || "").trim()],
    ["invoice_note", String(fd.get("invoice_note") || "").trim().slice(0, 500)],
  ];
  for (const [k, v] of kv) await sql`INSERT INTO settings(key, value) VALUES (${k}, ${JSON.stringify(v)}::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
  await audit(c.id, "settings_saved", "settings");
  redirect("/admin/parametres?ok=1");
}
