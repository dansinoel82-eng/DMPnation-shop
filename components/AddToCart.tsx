"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { readCart, writeCart } from "@/lib/cart";
import { F } from "@/lib/format";

type V = { id: string; label: string; stock: number; price: number };

export default function AddToCart({ variants }: { variants: V[] }) {
  const router = useRouter();
  const first = variants.find(v => v.stock > 0) ?? variants[0];
  const [sel, setSel] = useState(first?.id);
  const [msg, setMsg] = useState("");
  const v = variants.find(x => x.id === sel);
  if (!v) return <p className="muted">Ce produit n’est pas disponible.</p>;

  function add() {
    if (!v || v.stock < 1) return;
    const c = readCart(), n = (c[v.id] ?? 0) + 1;
    if (n > v.stock) { setMsg(`Il n’en reste que ${v.stock}.`); return; }
    c[v.id] = n; writeCart(c); router.push("/panier");
  }

  return (
    <div>
      {variants.length > 1 && (
        <>
          <p><b>Choix</b></p>
          <div className="chips">
            {variants.map(x => (
              <button key={x.id} type="button" className="chip" aria-pressed={x.id === sel} onClick={() => { setSel(x.id); setMsg(""); }}>
                {x.label}{x.stock < 1 ? " (épuisé)" : ""}
              </button>
            ))}
          </div>
        </>
      )}
      <button className="btn full" onClick={add} disabled={v.stock < 1}>
        {v.stock < 1 ? "Indisponible" : `Ajouter au panier · ${F(v.price)}`}
      </button>
      {msg && <p className="err" role="alert">{msg}</p>}
    </div>
  );
}
