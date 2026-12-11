import Link from "next/link";
import { guard } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dt, F, ORDER_STATUS, PAY_STATUS } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Commandes({ searchParams: searchParamsP }: { searchParams: Promise<{ statut?: string }> }) {
  const searchParams = await searchParamsP;
  await guard("orders.manage");
  const st = searchParams.statut && ORDER_STATUS[searchParams.statut] ? searchParams.statut : null;
  const rows = await sql`SELECT o.id, o.number, o.ship_name, o.total, o.status, o.created_at,
      (SELECT status FROM payments WHERE order_id = o.id LIMIT 1) AS pay_status
    FROM orders o WHERE (${st}::text IS NULL OR o.status::text = ${st}) ORDER BY o.created_at DESC LIMIT 200`;
  return (
    <>
      <h1>Commandes</h1>
      <div className="chips">
        <Link className="chip" aria-pressed={!st} href="/admin/commandes">Toutes</Link>
        {Object.entries(ORDER_STATUS).map(([k, l]) => <Link key={k} className="chip" aria-pressed={st === k} href={`/admin/commandes?statut=${k}`}>{l}</Link>)}
      </div>
      {rows.length ? (
        <div className="tablewrap"><table className="tbl"><thead><tr><th>N°</th><th>Date</th><th>Client</th><th>Total</th><th>Commande</th><th>Paiement</th></tr></thead>
          <tbody>{rows.map(o => (
            <tr key={o.id}><td><Link href={`/admin/commandes/${o.id}`}>{o.number}</Link></td><td>{dt(o.created_at)}</td><td>{o.ship_name}</td>
              <td>{F(o.total)}</td><td><span className="badge">{ORDER_STATUS[o.status]}</span></td><td><span className="badge">{PAY_STATUS[o.pay_status] ?? "—"}</span></td></tr>))}</tbody></table></div>
      ) : <p className="empty">Aucune commande{st ? " avec ce statut" : " pour l’instant"}.</p>}
    </>
  );
}
