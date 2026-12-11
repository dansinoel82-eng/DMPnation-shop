import Link from "next/link";
import { notFound } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import { getSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { F, PAY_STATUS } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Facture – DMPnation Shop", robots: { index: false, follow: false } };

const day = (d: string | Date) => new Date(d).toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Africa/Porto-Novo" });

export default async function Facture({ params: paramsP, searchParams: searchParamsP }: { params: Promise<{ number: string }>, searchParams: Promise<{ k?: string }> }) {
  const params = await paramsP;
  const searchParams = await searchParamsP;
  const num = params.number.replace(/[^A-Z0-9-]/gi, "").slice(0, 20);
  const [o] = await sql`SELECT o.id, o.number, o.total, o.subtotal, o.delivery_fee, o.created_at, o.ship_name, o.ship_phone, o.ship_address,
      o.public_token, p.status AS pay_status, p.provider, p.paid_at
    FROM orders o JOIN payments p ON p.order_id = o.id WHERE o.number = ${num} LIMIT 1`;
  if (!o) notFound();
  let allowed = !!searchParams.k && searchParams.k === o.public_token;
  if (!allowed) {   // accès du personnel autorisé
    const s = await getSession();
    if (s?.role === "proprietaire") allowed = true;
    else if (s?.role === "secretaire") allowed = (await sql`SELECT 1 FROM user_permissions WHERE user_id = ${s.id} AND code = 'orders.manage'`).length > 0;
  }
  if (!allowed) notFound();
  const [items, st] = await Promise.all([sql`SELECT label, unit_price, quantity FROM order_items WHERE order_id = ${o.id} ORDER BY id`, getSettings()]);
  const paid = o.pay_status === "paye", invNo = "FAC-" + o.number.replace(/\D/g, "");
  return (
    <main className="invoice-page">
      <div className="no-print inv-actions"><Link href="/" className="back">← Boutique</Link><PrintButton /></div>
      <article className="invoice">
        <header className="inv-head">
          <div><h1>{st.legal_name || st.store_name}</h1>
            {st.address && <p>{st.address}</p>}{st.phone && <p>Tél. {st.phone}</p>}{st.ifu && <p>IFU : {st.ifu}</p>}</div>
          <div className="inv-title"><h2>{paid ? "FACTURE" : "FACTURE PROFORMA"}</h2><p><b>{invNo}</b></p>
            <p>Date : {day(paid && o.paid_at ? o.paid_at : o.created_at)}</p><p>Commande {o.number}</p></div>
        </header>
        <section className="inv-client"><b>Facturé à</b><p>{o.ship_name}</p><p>{o.ship_phone}</p><p>{o.ship_address}</p></section>
        <table className="inv-table"><thead><tr><th>Désignation</th><th>Qté</th><th>Prix unitaire</th><th>Total</th></tr></thead>
          <tbody>{items.map((i, n) => <tr key={n}><td>{i.label}</td><td>{i.quantity}</td><td>{F(i.unit_price)}</td><td>{F(i.unit_price * i.quantity)}</td></tr>)}</tbody></table>
        <dl className="inv-totals">
          <div><dt>Sous-total</dt><dd>{F(o.subtotal)}</dd></div><div><dt>Livraison</dt><dd>{F(o.delivery_fee)}</dd></div>
          <div className="grand"><dt>Total à payer</dt><dd>{F(o.total)}</dd></div></dl>
        <p className="inv-pay">Paiement : <b>{PAY_STATUS[o.pay_status]}</b>{paid && o.paid_at ? ` le ${day(o.paid_at)}` : ""}{o.provider === "livraison" ? " · à la livraison" : ""}</p>
        {st.invoice_note && <p className="inv-note">{st.invoice_note}</p>}
        {!paid && <p className="inv-note">Document proforma : il devient une facture lorsque le paiement est reçu.</p>}
      </article>
    </main>
  );
}
