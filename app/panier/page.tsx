"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { readCart, writeCart, type Cart } from "@/lib/cart";
import { F } from "@/lib/format";

type Line = { id: string; label: string; stock: number; price: number; name: string; image_url: string | null };

export default function Panier() {
  const [cart, setCart] = useState<Cart>({});
  const [lines, setLines] = useState<Line[] | null>(null);

  useEffect(() => {
    const c = readCart(); const ids = Object.keys(c);
    if (!ids.length) { setLines([]); return; }
    fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) })
      .then(r => r.json()).then((rows: Line[]) => {
        const ok = Object.fromEntries(ids.filter(i => rows.some(r => r.id === i)).map(i => [i, c[i]]));
        if (Object.keys(ok).length !== ids.length) writeCart(ok);
        setCart(ok); setLines(rows);
      }).catch(() => setLines([]));
  }, []);

  function change(id: string, d: number, stock: number) {
    const n = Math.min((cart[id] ?? 0) + d, stock), next = { ...cart };
    if (n <= 0) delete next[id]; else next[id] = n;
    setCart(next); writeCart(next);
  }

  if (lines === null) return <main className="wrap"><p>Chargement…</p></main>;
  const shown = lines.filter(l => cart[l.id]);
  const sub = shown.reduce((a, l) => a + l.price * cart[l.id], 0);
  if (!shown.length) return (
    <main className="wrap"><h1>Panier</h1>
      <div className="empty"><p>Ton panier est vide.</p><Link className="btn" href="/boutique">Voir la boutique</Link></div></main>
  );
  return (
    <main className="wrap" style={{ maxWidth: 640 }}>
      <h1>Panier</h1>
      {shown.map(l => (
        <div className="row" key={l.id}>
          <div><b>{l.name}</b><span className="muted" style={{ display: "block" }}>{l.label !== "Standard" ? l.label + " · " : ""}{F(l.price)}</span></div>
          <div className="qty">
            <button onClick={() => change(l.id, -1, l.stock)} aria-label="Retirer un">−</button>
            <span aria-live="polite">{cart[l.id]}</span>
            <button onClick={() => change(l.id, 1, l.stock)} aria-label="Ajouter un" disabled={cart[l.id] >= l.stock}>+</button>
          </div>
        </div>
      ))}
      <div className="row"><span>Sous-total</span><b>{F(sub)}</b></div>
      <p className="muted" style={{ margin: "8px 0 14px" }}>Les frais de livraison sont ajoutés à l’étape suivante.</p>
      <Link className="btn full" href="/commande">Commander · {F(sub)}</Link>
    </main>
  );
}
