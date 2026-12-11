"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readCart, writeCart } from "@/lib/cart";
import { F } from "@/lib/format";

type Line = { id: string; price: number; name: string; label: string };
type Pub = { whatsapp: string; pay_on_delivery: boolean; online_payment: boolean; delivery_zones: { name: string; fee: number }[] };

export default function Commande() {
  const router = useRouter();
  const [lines, setLines] = useState<Line[] | null>(null);
  const [pub, setPub] = useState<Pub | null>(null);
  const [zone, setZone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const cart = typeof window !== "undefined" ? readCart() : {};

  useEffect(() => {
    const c = readCart(), ids = Object.keys(c);
    fetch("/api/settings").then(r => r.json()).then((p: Pub) => { setPub(p); setZone(p.delivery_zones[0]?.name ?? ""); });
    if (!ids.length) { setLines([]); return; }
    fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) })
      .then(r => r.json()).then(setLines).catch(() => setLines([]));
  }, []);

  if (!lines || !pub) return <main className="wrap"><p>Chargement…</p></main>;
  const shown = lines.filter(l => cart[l.id]);
  if (!shown.length) return <main className="wrap"><div className="empty"><p>Ton panier est vide.</p><Link className="btn" href="/boutique">Voir la boutique</Link></div></main>;
  const sub = shown.reduce((a, l) => a + l.price * cart[l.id], 0);
  const fee = pub.delivery_zones.find(z => z.name === zone)?.fee ?? 0;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
      name: f.get("name"), phone: f.get("phone"), address: f.get("address"), notes: f.get("notes") || undefined,
      zone, payment: f.get("payment"), items: shown.map(l => ({ variantId: l.id, qty: cart[l.id] })) }) });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(body.detail ?? "Une erreur est survenue. Réessaie."); return; }
    writeCart({}); router.push(`/commande/ok?n=${encodeURIComponent(body.number)}&k=${encodeURIComponent(body.token)}`);
  }

  return (
    <main className="wrap" style={{ maxWidth: 560 }}>
      <Link href="/panier" className="back">← Panier</Link>
      <h1>Commande</h1>
      <p className="muted" style={{ margin: "6px 0 14px" }}>Pas besoin de compte.</p>
      {pub.delivery_zones.length === 0 ? (
        <div className="empty"><p>La livraison n’est pas encore configurée. Contacte la boutique pour commander.</p></div>
      ) : (
        <form onSubmit={submit}>
          <label>Nom complet<input name="name" required minLength={2} autoComplete="name" /></label>
          <label>Téléphone<input name="phone" type="tel" required inputMode="tel" autoComplete="tel" /></label>
          <label>Zone de livraison
            <select value={zone} onChange={e => setZone(e.target.value)}>
              {pub.delivery_zones.map(z => <option key={z.name} value={z.name}>{z.name} · {z.fee ? F(z.fee) : "gratuit"}</option>)}
            </select></label>
          <label>Adresse ou point de repère<input name="address" required minLength={3} autoComplete="street-address" /></label>
          <label>Instructions (facultatif)<input name="notes" maxLength={300} /></label>
          <fieldset className="radios"><legend>Paiement</legend>
            {pub.online_payment && <label className="radio"><input type="radio" name="payment" value="kkiapay" defaultChecked /> Payer maintenant (Mobile Money ou carte)</label>}
            {pub.pay_on_delivery && <label className="radio"><input type="radio" name="payment" value="livraison" defaultChecked={!pub.online_payment} /> Payer à la livraison</label>}
            <label className="radio"><input type="radio" name="payment" value="a_convenir" defaultChecked={!pub.online_payment && !pub.pay_on_delivery} /> Être contacté pour régler</label>
          </fieldset>
          <div className="panel">
            {shown.map(l => <div className="row" key={l.id}><span>{cart[l.id]} × {l.name}{l.label !== "Standard" ? ` – ${l.label}` : ""}</span><span>{F(l.price * cart[l.id])}</span></div>)}
            <div className="row"><span>Livraison</span><span>{F(fee)}</span></div>
            <div className="row"><b>Total</b><b className="total">{F(sub + fee)}</b></div>
          </div>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn full" disabled={busy}>{busy ? "Envoi…" : `Valider la commande · ${F(sub + fee)}`}</button>
        </form>
      )}
    </main>
  );
}
