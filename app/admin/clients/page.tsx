import { guard } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dt, F } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Clients() {
  await guard("orders.manage");
  const buyers = await sql`SELECT MAX(ship_name) AS name, ship_phone AS phone, COUNT(*)::int AS orders,
      COALESCE(SUM(total) FILTER (WHERE status <> 'annulee'), 0)::int AS spent, MAX(created_at) AS last
    FROM orders GROUP BY ship_phone ORDER BY last DESC LIMIT 200`;
  const [acc] = await sql`SELECT COUNT(*)::int AS n FROM users WHERE role = 'client'`;
  return (
    <>
      <h1>Clients</h1>
      <p className="muted" style={{ margin: "6px 0 14px" }}>{acc.n} compte{acc.n > 1 ? "s" : ""} créé{acc.n > 1 ? "s" : ""}. La liste ci-dessous regroupe les acheteurs par numéro de téléphone.</p>
      {buyers.length ? (
        <div className="tablewrap"><table className="tbl"><thead><tr><th>Nom</th><th>Téléphone</th><th>Commandes</th><th>Total dépensé</th><th>Dernière commande</th></tr></thead>
          <tbody>{buyers.map(b => <tr key={b.phone}><td>{b.name}</td><td><a href={`tel:${b.phone}`}>{b.phone}</a></td><td>{b.orders}</td><td>{F(b.spent)}</td><td>{dt(b.last)}</td></tr>)}</tbody></table></div>
      ) : <p className="empty">Aucun client pour l’instant.</p>}
    </>
  );
}
