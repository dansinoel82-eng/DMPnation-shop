import Link from "next/link";
import Notice from "@/components/Notice";
import { guard } from "@/lib/auth";
import { sql } from "@/lib/db";
import { F } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Produits({ searchParams: searchParamsP }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const searchParams = await searchParamsP;
  await guard("products.manage");
  const rows = await sql`SELECT p.id, p.name, p.price, p.is_active, c.name AS category,
      COALESCE((SELECT SUM(stock) FROM product_variants v WHERE v.product_id = p.id), 0)::int AS stock
    FROM products p LEFT JOIN categories c ON c.id = p.category_id ORDER BY p.created_at DESC NULLS LAST, p.name`;
  return (
    <>
      <div className="head"><h1>Produits et packs</h1><Link className="btn" href="/admin/produits/nouveau">Nouveau produit</Link></div>
      <Notice sp={searchParams} />
      {rows.length ? (
        <div className="tablewrap"><table className="tbl"><thead><tr><th>Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>État</th></tr></thead>
          <tbody>{rows.map(p => (
            <tr key={p.id}><td><Link href={`/admin/produits/${p.id}`}>{p.name}</Link></td><td>{p.category ?? "—"}</td><td>{F(p.price)}</td>
              <td>{p.stock}</td><td><span className="badge">{p.is_active ? "Visible" : "Masqué"}</span></td></tr>))}</tbody></table></div>
      ) : <p className="empty">Aucun produit. Crée le premier pour ouvrir la boutique.</p>}
      <p className="muted" style={{ marginTop: 14 }}>Les packs et compositions seront ajoutés à l’étape 2b du développement.</p>
    </>
  );
}
