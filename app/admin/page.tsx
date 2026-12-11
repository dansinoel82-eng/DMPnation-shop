import Link from "next/link";
import Notice from "@/components/Notice";
import { can, staffCtx } from "@/lib/auth";
import { sql } from "@/lib/db";
import { dt, F, ORDER_STATUS } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams: searchParamsP }: { searchParams: Promise<{ refus?: string }> }) {
  const searchParams = await searchParamsP;
  const c = await staffCtx();
  const [k] = await sql`SELECT
    (SELECT COALESCE(SUM(amount_snapshot),0) FROM payments WHERE status='paye' AND (paid_at AT TIME ZONE 'Africa/Porto-Novo')::date = (now() AT TIME ZONE 'Africa/Porto-Novo')::date)::int AS ventes,
    (SELECT COUNT(*) FROM orders WHERE status NOT IN ('livree','annulee'))::int AS en_cours,
    (SELECT COUNT(*) FROM vision_requests WHERE status = 'payee')::int AS visions,
    (SELECT COUNT(*) FROM appointments WHERE (starts_at AT TIME ZONE 'Africa/Porto-Novo')::date = (now() AT TIME ZONE 'Africa/Porto-Novo')::date)::int AS rdv,
    (SELECT COUNT(*) FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.read_at IS NULL AND u.role = 'client')::int AS non_lus,
    (SELECT COUNT(*) FROM product_variants v JOIN products p ON p.id = v.product_id WHERE p.is_active AND v.stock <= v.low_stock_alert)::int AS alertes`;
  // Chaque indicateur n'apparaît que pour les personnes qui y ont droit (ex. les ventes : permission « paiements »).
  const kpis = ([
    ["Ventes encaissées aujourd’hui", F(k.ventes), "payments.validate"], ["Commandes en cours", k.en_cours, "orders.manage"],
    ["Visions payées à traiter", k.visions, "appointments.manage"], ["Rendez-vous du jour", k.rdv, "appointments.manage"],
    ["Messages non lus", k.non_lus, "messages.reply"], ["Alertes de stock", k.alertes, "products.manage"],
  ] as [string, string | number, string][]).filter(([, , perm]) => can(c, perm));
  const recent = can(c, "orders.manage") ? await sql`SELECT id, number, ship_name, total, status, created_at FROM orders ORDER BY created_at DESC LIMIT 6` : [];
  const low = can(c, "products.manage") ? await sql`SELECT p.id, p.name, v.label, v.stock FROM product_variants v JOIN products p ON p.id = v.product_id
      WHERE p.is_active AND v.stock <= v.low_stock_alert ORDER BY v.stock LIMIT 6` : [];
  let todo: { ok: boolean; text: string; href: string }[] = [];
  if (c.role === "proprietaire") {
    const st = await getSettings();
    const [n] = await sql`SELECT COUNT(*)::int AS n FROM products WHERE is_active`;
    todo = [
      { ok: n.n > 0, text: "Publier ton premier produit", href: "/admin/produits/nouveau" },
      { ok: st.delivery_zones.length > 0, text: "Définir les zones et frais de livraison", href: "/admin/parametres" },
      { ok: !!st.whatsapp, text: "Renseigner le numéro WhatsApp professionnel", href: "/admin/parametres" },
    ];
  }
  return (
    <>
      <h1>Tableau de bord</h1>
      <Notice sp={searchParams} />
      {kpis.length ? <div className="kpis">{kpis.map(([l, v]) => <div className="kpi" key={l}><strong>{v}</strong>{l}</div>)}</div>
        : <p className="empty">Aucun indicateur n’est activé pour ton compte. Demande une permission au propriétaire.</p>}
      {todo.some(t => !t.ok) && (
        <div className="panel" style={{ marginTop: 18 }}><b>Pour ouvrir la boutique</b>
          {todo.map(t => <div className="row" key={t.text}><span>{t.ok ? "✓" : "○"} {t.text}</span>{!t.ok && <Link href={t.href}>Faire</Link>}</div>)}</div>
      )}
      {can(c, "orders.manage") && (
        <div className="panel" style={{ marginTop: 18 }}><b>Commandes récentes</b>
          {recent.length ? recent.map(o => (
            <div className="row" key={o.id}><Link href={`/admin/commandes/${o.id}`}>{o.number}</Link><span className="muted">{o.ship_name}</span><span>{F(o.total)}</span><span className="badge">{ORDER_STATUS[o.status]}</span><span className="muted">{dt(o.created_at)}</span></div>
          )) : <p className="muted">Aucune commande pour l’instant.</p>}</div>
      )}
      {low.length > 0 && (
        <div className="panel" style={{ marginTop: 18 }}><b>Stock faible</b>
          {low.map(l => <div className="row" key={l.id + l.label}><Link href={`/admin/produits/${l.id}`}>{l.name}{l.label !== "Standard" ? ` – ${l.label}` : ""}</Link><span className="badge warn">{l.stock} en stock</span></div>)}</div>
      )}
    </>
  );
}
