import Link from "next/link";
import PayButton from "@/components/PayButton";
import { sql } from "@/lib/db";
import { F, ORDER_STATUS, PAY_STATUS } from "@/lib/format";
import { getKkiapayConfig } from "@/lib/kkiapay";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Ok({ searchParams: searchParamsP }: { searchParams: Promise<{ n?: string; k?: string }> }) {
  const searchParams = await searchParamsP;
  const n = (searchParams.n ?? "").replace(/[^A-Z0-9-]/gi, "").slice(0, 20), k = (searchParams.k ?? "").replace(/[^a-f0-9]/gi, "").slice(0, 64);
  const [o] = n && k ? await sql`SELECT o.total, o.status, o.public_token, p.status AS pay_status, p.provider
      FROM orders o JOIN payments p ON p.order_id = o.id WHERE o.number = ${n} AND o.public_token = ${k} LIMIT 1` : [];
  const st = await getSettings();
  const wa = st.whatsapp && `https://wa.me/${st.whatsapp}?text=${encodeURIComponent(`Bonjour, je viens de passer la commande ${n}.`)}`;
  if (!o) return (
    <main className="wrap" style={{ maxWidth: 560 }}><h1>Commande introuvable</h1>
      <p className="muted" style={{ margin: "10px 0 14px" }}>Ce lien n’est plus valide. Tu peux suivre ta commande avec son numéro et ton téléphone.</p>
      <Link className="btn" href="/suivi">Suivre ma commande</Link></main>);
  const cfg = await getKkiapayConfig();
  const payNow = o.provider === "kkiapay" && o.pay_status !== "paye" && o.status !== "annulee" && cfg !== null;
  return (
    <main className="wrap" style={{ maxWidth: 560 }}>
      <h1>{o.pay_status === "paye" ? `Paiement reçu · ${n}` : `Commande ${n} reçue`}</h1>
      <div className="panel" style={{ margin: "14px 0" }}>
        <div className="row"><span>Total</span><b>{F(o.total)}</b></div>
        <div className="row"><span>Commande</span><span className="badge">{ORDER_STATUS[o.status]}</span></div>
        <div className="row"><span>Paiement</span><span className="badge">{PAY_STATUS[o.pay_status]}</span></div>
        <p className="muted" style={{ marginTop: 10 }}>Garde ce numéro : il te permet de suivre ta commande avec ton téléphone.</p>
      </div>
      {payNow && <div className="panel"><PayButton number={n} token={o.public_token} amount={o.total} publicKey={cfg!.publicKey} sandbox={cfg!.sandbox} />
        <p className="muted" style={{ marginTop: 8 }}>Ta commande est réservée 24 h. Sans paiement, elle est annulée automatiquement.</p></div>}
      {!payNow && o.pay_status !== "paye" && <p className="muted">La boutique te contacte pour confirmer la commande et le paiement.</p>}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
        <Link className="btn" href={`/facture/${n}?k=${k}`}>{o.pay_status === "paye" ? "Voir la facture" : "Voir la facture proforma"}</Link>
        {wa && <a className="btn alt" href={wa}>Écrire sur WhatsApp</a>}
        <Link className="btn alt" href="/suivi">Suivre ma commande</Link>
      </div>
    </main>
  );
}
