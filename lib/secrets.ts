import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/** Clé de chiffrement dérivée d'AUTH_SECRET (jamais stockée). Sans AUTH_SECRET on refuse de chiffrer. */
function key(): Buffer {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET manquant : ajoute-le dans les variables d'environnement Vercel.");
  return createHash("sha256").update(`dmp-payment-keys:${s}`).digest();
}

/** AES-256-GCM → « iv.tag.donnees » en base64. */
export function encryptSecret(text: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map(b => b.toString("base64")).join(".");
}

/** Renvoie null si la valeur est illisible (AUTH_SECRET changé, donnée altérée). */
export function decryptSecret(payload: unknown): string | null {
  if (typeof payload !== "string") return null;
  try {
    const [iv, tag, enc] = payload.split(".").map(p => Buffer.from(p, "base64"));
    const d = createDecipheriv("aes-256-gcm", key(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
  } catch { return null; }
}
