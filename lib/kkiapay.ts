import { timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import { decryptSecret } from "./secrets";

/** Clé de la ligne `settings` qui contient les clés KkiaPay saisies dans l'administration (secrets chiffrés). */
export const KKIAPAY_SETTING = "payment_kkiapay";

export type KkiaConfig = { publicKey: string; privateKey: string; secret: string; sandbox: boolean; source: "admin" | "env" };

/** Clés enregistrées dans Administration → Paramètres (priorité), sinon variables d'environnement Vercel. */
export async function getKkiapayConfig(): Promise<KkiaConfig | null> {
  try {
    const [r] = await sql`SELECT value FROM settings WHERE key = ${KKIAPAY_SETTING}`;
    const v = r?.value as { public_key?: string; private_enc?: string; secret_enc?: string; sandbox?: boolean } | undefined;
    if (v?.public_key) {
      const privateKey = decryptSecret(v.private_enc), secret = decryptSecret(v.secret_enc);
      if (privateKey && secret) return { publicKey: v.public_key, privateKey, secret, sandbox: v.sandbox !== false, source: "admin" };
    }
  } catch { /* base indisponible : on tente les variables d'environnement */ }
  const e = process.env;
  if (e.KKIAPAY_PUBLIC_KEY && e.KKIAPAY_PRIVATE_KEY && e.KKIAPAY_SECRET)
    return { publicKey: e.KKIAPAY_PUBLIC_KEY, privateKey: e.KKIAPAY_PRIVATE_KEY, secret: e.KKIAPAY_SECRET, sandbox: e.KKIAPAY_SANDBOX !== "false", source: "env" };
  return null;
}
export const kkiapayConfigured = async () => (await getKkiapayConfig()) !== null;

export type KkiaTx = { transactionId: string; status: string; amount: number; state: string | null };

/** Vérifie une transaction auprès de KkiaPay (serveur à serveur) : on ne croit jamais le navigateur. */
export async function verifyTransaction(transactionId: string): Promise<KkiaTx | null> {
  const cfg = await getKkiapayConfig();
  if (!cfg) return null;
  const base = process.env.KKIAPAY_API_URL || (cfg.sandbox ? "https://api-sandbox.kkiapay.me" : "https://api.kkiapay.me");
  try {
    const res = await fetch(`${base}/api/v1/transactions/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": cfg.publicKey, "x-private-key": cfg.privateKey, "x-secret-key": cfg.secret },
      body: JSON.stringify({ transactionId }), cache: "no-store",
    });
    if (!res.ok) return null;
    const t = await res.json();
    const state = typeof t.state === "string" ? t.state : typeof t.stateData === "string" ? t.stateData : null;
    return { transactionId: String(t.transactionId ?? transactionId), status: String(t.status ?? ""), amount: Number(t.amount), state };
  } catch { return null; }
}

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
