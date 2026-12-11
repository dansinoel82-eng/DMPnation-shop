import { sql } from "./db";
import { verifyTransaction } from "./kkiapay";

export type PayResult = { ok: true; already?: boolean } | { ok: false; code: number; message: string };

/** Confirme le paiement d'une commande à partir d'un identifiant de transaction KkiaPay (vérifié côté serveur). */
export async function confirmKkiapay(number: string, transactionId: string, token?: string): Promise<PayResult> {
  const [o] = await sql`SELECT o.id, o.total, o.status, o.public_token, p.status AS pay_status, p.provider
      FROM orders o JOIN payments p ON p.order_id = o.id WHERE o.number = ${number} LIMIT 1`;
  if (!o || (token !== undefined && token !== o.public_token)) return { ok: false, code: 404, message: "Commande introuvable." };
  if (o.pay_status === "paye") return { ok: true, already: true };
  if (o.status === "annulee") return { ok: false, code: 409, message: "Cette commande est annulée." };
  const tx = await verifyTransaction(transactionId);
  if (!tx) return { ok: false, code: 502, message: "Impossible de vérifier le paiement pour le moment. Réessaie dans un instant." };
  if (tx.status === "FAILED") {
    await sql`UPDATE payments SET status = 'echoue' WHERE order_id = ${o.id} AND status = 'en_attente'`;
    return { ok: false, code: 402, message: "Le paiement a échoué. Tu peux réessayer." };
  }
  if (tx.status !== "SUCCESS") return { ok: false, code: 202, message: "Paiement en cours de traitement. Actualise dans un instant." };
  if (tx.amount !== o.total) return { ok: false, code: 409, message: "Le montant payé ne correspond pas à la commande." };
  if (tx.state && tx.state !== number) return { ok: false, code: 409, message: "Ce paiement correspond à une autre commande." };
  try {
    await sql`UPDATE payments SET status = 'paye', provider = 'kkiapay', provider_ref = ${tx.transactionId}, paid_at = now() WHERE order_id = ${o.id}`;
  } catch {
    return { ok: false, code: 409, message: "Cette transaction a déjà été utilisée." };
  }
  await sql`UPDATE orders SET status = 'confirmee' WHERE id = ${o.id} AND status = 'recue'`;
  await sql`INSERT INTO journal_activite(user_id, action, entity, entity_id) VALUES (NULL, 'payment_confirmed', 'orders', ${number})`;
  return { ok: true };
}
