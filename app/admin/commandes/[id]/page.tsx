import Link from "next/link";
import Notice from "@/components/Notice";
import { can, guard } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dt, F, ORDER_STATUS, PAY_STATUS } from "@/lib/format";
import { setOrderStatus, setPaymentStatus } from "../actions";

export const dynamic = "force-dynamic";

export default async function Commande({ params: paramsP, searchParams: searchParamsP }: { params: Promise<{ id: string }>, searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const params = await paramsP;
  const searchParams = await searchParamsP;
  const c = await guard("orders.manage");
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return <p className="empty">Commande introuvable.</p>;
  const [o] = await sql`SELECT * FROM orders WHERE id = ${params.id}`;
  if (!o) return <><h1>Commande introuvable</h1><Link href="/admin/commandes">← Commandes</Link></>;
  const items = await sql`SELECT label, unit_price, quantity FROM order_items WHERE order_id = ${o.id} ORDER BY id`;
  const [pay] = await sql`SELECT status, provider FROM payments WHERE order_id = ${o.id} LIMIT 1`;
  const canPay = can(c, "payments.validate");
  return (
    <>
      <Link href="/admin/commandes" className="back">← Commandes</Link>
      <div className="head"><h1>Commande {o.number}</h1><Link className="btn sm alt" href={`/facture/${o.number}`} target="_blank">Voir la facture</Link></div>
      <Notice sp={searchParams} />
      <div className="two">
        <div className="panel"><b>Client</b>
          <p>{o.ship_name}</p><p><a href={`tel:${o.ship_phone}`}>{o.ship_phone}</a></p><p>{o.ship_address}</p>
          {o.ship_notes && <p className="muted">Instructions : {o.ship_notes}</p>}
          <p className="muted">Passée le {dt(o.created_at)} · {o.pay_on_delivery ? "paiement à la livraison" : "règlement à convenir"}</p></div>
        <div className="panel"><b>Statuts</b>
          <form action={setOrderStatus} className="inline"><input type="hidden" name="id" value={o.id} />
            <label>Commande<select name="status" defaultValue={o.status}>{Object.entries(ORDER_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <button className="btn sm">Mettre à jour</button></form>
          <form action={setPaymentStatus} className="inline"><input type="hidden" name="id" value={o.id} />
            <label>Paiement{!canPay && <small className="muted"> — validation réservée</small>}
              <select name="status" defaultValue={pay?.status} disabled={!canPay}>{Object.entries(PAY_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            {canPay && <button className="btn sm">Mettre à jour</button>}</form></div>
      </div>
      <div className="panel" style={{ marginTop: 14 }}><b>Articles</b>
        {items.map((i, n) => <div className="row" key={n}><span>{i.quantity} × {i.label}</span><span>{F(i.unit_price * i.quantity)}</span></div>)}
        <div className="row"><span>Livraison</span><span>{F(o.delivery_fee)}</span></div>
        <div className="row"><b>Total</b><b>{F(o.total)}</b></div></div>
    </>
  );
}
