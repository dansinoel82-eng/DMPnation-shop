import Link from "next/link";
import { redirect } from "next/navigation";
import InstallApp from "@/components/InstallApp";
import { getSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dt, F, ORDER_STATUS } from "@/lib/format";
import { logoutClient } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon compte – DMPnation Shop" };

export default async function Compte() {
  const s = await getSession();
  if (!s) redirect("/login");
  const [u] = await sql`SELECT full_name, phone, role FROM users WHERE id = ${s.id}`;
  if (!u) redirect("/login");
  const orders = await sql`SELECT number, total, status, created_at, public_token FROM orders WHERE user_id = ${s.id} ORDER BY created_at DESC LIMIT 20`;
  return (
    <main className="wrap" style={{ maxWidth: 640 }}>
      <h1>Mon compte</h1>
      <div className="panel"><b>{u.full_name}</b><p className="muted">{u.phone}</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
          {u.role !== "client" && <Link className="btn sm" href="/admin">Espace administration</Link>}
          <form action={logoutClient}><button className="btn sm alt">Se déconnecter</button></form></div></div>
      <h2 className="sec">Mes commandes</h2>
      {orders.length ? orders.map(o => (
        <div className="panel" key={o.number} style={{ marginTop: 10 }}>
          <div className="row"><b>{o.number}</b><span className="badge">{ORDER_STATUS[o.status]}</span></div>
          <div className="row"><span className="muted">{dt(o.created_at)}</span><b>{F(o.total)}</b></div>
          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <Link className="btn sm" href={`/commande/ok?n=${o.number}&k=${o.public_token}`}>Détails</Link>
            <Link className="btn sm alt" href={`/facture/${o.number}?k=${o.public_token}`}>Facture</Link></div></div>
      )) : <p className="empty">Aucune commande avec ce compte pour l’instant.</p>}
      <InstallApp />
    </main>
  );
}
