"use client";
import { useState } from "react";
import Link from "next/link";
import { F, ORDER_STATUS, PAY_STATUS } from "@/lib/format";

type R = { number: string; status: string; total: number; pay_status: string; token: string };

export default function Suivi() {
  const [r, setR] = useState<R | null>(null);
  const [error, setError] = useState("");
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setR(null);
    const f = new FormData(e.currentTarget);
    const res = await fetch(`/api/orders/track?number=${encodeURIComponent(String(f.get("number")))}&phone=${encodeURIComponent(String(f.get("phone")))}`);
    const b = await res.json().catch(() => ({}));
    if (res.ok) setR(b); else setError(b.detail ?? "Erreur. Réessaie.");
  }
  return (
    <main className="wrap" style={{ maxWidth: 480 }}>
      <h1>Suivre ma commande</h1>
      <form onSubmit={go} style={{ marginTop: 14 }}>
        <label>Numéro de commande<input name="number" required placeholder="DMP-00001" /></label>
        <label>Téléphone utilisé pour la commande<input name="phone" type="tel" required inputMode="tel" /></label>
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn full">Voir le suivi</button>
      </form>
      {r && (
        <div className="panel" style={{ marginTop: 16 }}>
          <b>{r.number}</b>
          <div className="row"><span>Commande</span><span className="badge">{ORDER_STATUS[r.status]}</span></div>
          <div className="row"><span>Paiement</span><span className="badge">{PAY_STATUS[r.pay_status] ?? "—"}</span></div>
          <div className="row"><span>Total</span><b>{F(r.total)}</b></div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            <Link className="btn sm" href={`/commande/ok?n=${r.number}&k=${r.token}`}>{r.pay_status === "paye" ? "Détails" : "Détails et paiement"}</Link>
            <Link className="btn sm alt" href={`/facture/${r.number}?k=${r.token}`}>Facture</Link>
          </div>
        </div>
      )}
    </main>
  );
}
