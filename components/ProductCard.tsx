import Link from "next/link";
import { F } from "@/lib/format";
import type { Product } from "@/lib/catalog";

export default function ProductCard({ p }: { p: Product }) {
  return (
    <Link href={`/produit/${p.id}`} className="pcard">
      {p.image_url ? <img src={p.image_url} alt={p.name} loading="lazy" /> : <div className="ph">Photo à venir</div>}
      <b>{p.name}</b>
      <span className="price">{F(p.price)}</span>
      {!p.in_stock && <span className="muted">Indisponible</span>}
    </Link>
  );
}
