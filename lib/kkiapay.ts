import { timingSafeEqual } from "node:crypto";

export const kkiapayConfigured = () =>
  !!(process.env.KKIAPAY_PUBLIC_KEY && process.env.KKIAPAY_PRIVATE_KEY && process.env.KKIAPAY_SECRET);
export const kkiapaySandbox = () => process.env.KKIAPAY_SANDBOX !== "false";

export type KkiaTx = { transactionId: string; status: string; amount: number; state: string | null };

/** Vérifie une transaction auprès de KkiaPay (serveur à serveur) : on ne croit jamais le navigateur. */
export async function verifyTransaction(transactionId: string): Promise<KkiaTx | null> {
  const base = process.env.KKIAPAY_API_URL || (kkiapaySandbox() ? "https://api-sandbox.kkiapay.me" : "https://api.kkiapay.me");
  try {
    const res = await fetch(`${base}/api/v1/transactions/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.KKIAPAY_PUBLIC_KEY ?? "", "x-private-key": process.env.KKIAPAY_PRIVATE_KEY ?? "", "x-secret-key": process.env.KKIAPAY_SECRET ?? "",
      },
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
