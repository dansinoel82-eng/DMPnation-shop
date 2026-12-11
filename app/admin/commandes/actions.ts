"use server";
import { redirect } from "next/navigation";
import { audit, guard } from "@/lib/auth";
import { sql } from "@/lib/db";

const ORDER = ["recue", "confirmee", "preparation", "livraison", "livree", "annulee"];
const PAY = ["en_attente", "paye", "echoue", "rembourse", "partiellement_rembourse"];

export async function setOrderStatus(fd: FormData) {
  const c = await guard("orders.manage");
  const id = String(fd.get("id")), status = String(fd.get("status"));
  if (!ORDER.includes(status)) redirect(`/admin/commandes/${id}?erreur=Statut invalide`);
  const [o] = await sql`SELECT status FROM orders WHERE id = ${id}`;
  if (!o) redirect("/admin/commandes");
  if (o.status === "annulee") redirect(`/admin/commandes/${id}?erreur=${encodeURIComponent("Une commande annulée ne peut plus changer de statut.")}`);
  if (status === "annulee") {
    // Remet les quantités en stock.
    await sql`UPDATE product_variants v SET stock = v.stock + i.quantity FROM order_items i WHERE i.order_id = ${id} AND i.variant_id = v.id`;
  }
  await sql`UPDATE orders SET status = ${status} WHERE id = ${id}`;
  await audit(c.id, `order_status:${status}`, "orders", id);
  redirect(`/admin/commandes/${id}?ok=1`);
}

export async function setPaymentStatus(fd: FormData) {
  const c = await guard("payments.validate");
  const id = String(fd.get("id")), status = String(fd.get("status"));
  if (!PAY.includes(status)) redirect(`/admin/commandes/${id}?erreur=Statut invalide`);
  await sql`UPDATE payments SET status = ${status}, paid_at = CASE WHEN ${status} = 'paye' THEN COALESCE(paid_at, now()) ELSE paid_at END WHERE order_id = ${id}`;
  await audit(c.id, `payment_status:${status}`, "orders", id);
  redirect(`/admin/commandes/${id}?ok=1`);
}
