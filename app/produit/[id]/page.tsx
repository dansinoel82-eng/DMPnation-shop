import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "@/components/AddToCart";
import { sql } from "@/lib/db";
import { F } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Produit({ params: paramsP }: { params: Promise<{ id: string }> }) {
  const params = await paramsP;
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) notFound();
  const [p] = await sql`SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id = p.category_id
                        WHERE p.id = ${params.id} AND p.is_active`;
  if (!p) notFound();
  const vs = await sql`SELECT id, label, stock, COALESCE(price, ${p.price}) AS price FROM product_variants WHERE product_id = ${p.id} ORDER BY label`;
  const available = vs.some(v => v.stock > 0);
  return (
    <main className="wrap" style={{ maxWidth: 640 }}>
      <Link href="/boutique" className="back">← Boutique</Link>
      {p.image_url ? <img className="hero-img" src={p.image_url} alt={p.name} /> : <div className="ph big">Photo à venir</div>}
      <h1>{p.name}</h1>
      <p className="price big-price">{F(p.price)}</p>
      <p className="muted">{available ? "Disponible" : "Indisponible"}{p.category ? ` · ${p.category}` : ""}</p>
      {p.description && <p style={{ margin: "14px 0", whiteSpace: "pre-line" }}>{p.description}</p>}
      <AddToCart variants={vs as { id: string; label: string; stock: number; price: number }[]} />
    </main>
  );
}
