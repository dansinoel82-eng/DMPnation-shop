"use server";
import { redirect } from "next/navigation";
import { audit, guard } from "@/lib/auth";
import { sql } from "@/lib/db";
import { KKIAPAY_SETTING } from "@/lib/kkiapay";
import { encryptSecret } from "@/lib/secrets";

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

const bad = (m: string): never => redirect(`/admin/parametres?erreur=${encodeURIComponent(m)}#paiements`);

/** Enregistre (ou efface) les clés KkiaPay. Les clés privée et secrète sont chiffrées avant d'aller en base. */
export async function savePayments(fd: FormData) {
  const c = await guard("owner");
  if (fd.get("clear") === "on") {
    await sql`DELETE FROM settings WHERE key = ${KKIAPAY_SETTING}`;
    await audit(c.id, "payment_keys_cleared", "settings", "kkiapay");
    redirect("/admin/parametres?ok=1#paiements");
  }
  const clean = (k: string) => String(fd.get(k) || "").trim();
  const [row] = await sql`SELECT value FROM settings WHERE key = ${KKIAPAY_SETTING}`;
  const old = (row?.value ?? {}) as { public_key?: string; private_enc?: string; secret_enc?: string };
  const publicKey = clean("public_key") || old.public_key || "";
  const newPrivate = clean("private_key"), newSecret = clean("secret_key");
  for (const v of [publicKey, newPrivate, newSecret]) if (/\s/.test(v) || v.length > 300) bad("Une clé contient des espaces ou est trop longue : recopie-la sans espace.");
  if (!publicKey) bad("Renseigne la clé publique KkiaPay.");
  let privateEnc = old.private_enc, secretEnc = old.secret_enc;
  try {
    if (newPrivate) privateEnc = encryptSecret(newPrivate);
    if (newSecret) secretEnc = encryptSecret(newSecret);
  } catch (e) { bad(e instanceof Error ? e.message : "Chiffrement impossible."); }
  if (!privateEnc || !secretEnc) bad("Renseigne aussi la clé privée et la clé secrète.");
  const value = { public_key: publicKey, private_enc: privateEnc, secret_enc: secretEnc, sandbox: fd.get("mode") !== "live" };
  await sql`INSERT INTO settings(key, value) VALUES (${KKIAPAY_SETTING}, ${JSON.stringify(value)}::jsonb) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
  await audit(c.id, "payment_keys_saved", "settings", "kkiapay");
  redirect("/admin/parametres?ok=1#paiements");
}
