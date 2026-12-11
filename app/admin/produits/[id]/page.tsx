import Link from "next/link";
import Notice from "@/components/Notice";
import { can, guard } from "@/lib/auth";
import { sql } from "@/lib/db";
import { saveProduct } from "../actions";

export const dynamic = "force-dynamic";

export default async function ProduitForm({ params: paramsP, searchParams: searchParamsP }: { params: Promise<{ id: string }>, searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const params = await paramsP;
  const searchParams = await searchParamsP;
  const c = await guard("products.manage");
  const isNew = params.id === "nouveau";
  const [p] = isNew ? [null] : await sql`SELECT p.*, c.name AS category FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ${params.id}`;
  if (!isNew && !p) return <><h1>Produit introuvable</h1><Link href="/admin/produits">← Produits</Link></>;
  const vs = isNew ? [] : await sql`SELECT label, stock, price FROM product_variants WHERE product_id = ${params.id} ORDER BY label`;
  const simple = vs.length <= 1 && (vs[0]?.label ?? "Standard") === "Standard";
  const canPrice = can(c, "prices.manage");
  return (
    <>
      <Link href="/admin/produits" className="back">← Produits</Link>
      <h1>{isNew || !p ? "Nouveau produit" : p.name}</h1>
      <Notice sp={searchParams} />
      <form action={saveProduct} className="panel formcol" encType="multipart/form-data">
        <input type="hidden" name="id" value={isNew ? "" : params.id} />
        <label>Nom<input name="name" required minLength={2} defaultValue={p?.name ?? ""} /></label>
        <label>Catégorie<input name="category" defaultValue={p?.category ?? ""} placeholder="Ex. : Soins" /></label>
        <label>Prix (F CFA){!canPrice && <small className="muted"> — réservé au propriétaire</small>}
          <input name="price" type="number" min={0} step={1} inputMode="numeric" defaultValue={p?.price ?? 0} disabled={!canPrice} /></label>
        <label>Description<textarea name="description" rows={4} defaultValue={p?.description ?? ""} /></label>
        {simple ? <label>Stock<input name="stock" type="number" min={0} defaultValue={vs[0]?.stock ?? 0} /></label> : null}
        <label>Variantes (facultatif) <small className="muted">— une par ligne : Libellé | stock{canPrice ? " | prix" : ""}</small>
          <textarea name="variants" rows={3} defaultValue={simple ? "" : vs.map(v => `${v.label} | ${v.stock}${v.price ? ` | ${v.price}` : ""}`).join("\n")} placeholder={"30 ml | 12\n60 ml | 8"} /></label>
        <label>Photo (4 Mo maximum){p?.image_url && <img src={p.image_url} alt="" className="thumb" />}<input name="image" type="file" accept="image/*" /></label>
        <label className="check"><input type="checkbox" name="is_active" defaultChecked={p?.is_active ?? canPrice} disabled={isNew && !canPrice} /> Visible dans la boutique</label>
        <label className="check"><input type="checkbox" name="is_featured" defaultChecked={p?.is_featured} /> Produit mis en avant</label>
        <label className="check"><input type="checkbox" name="is_new" defaultChecked={p?.is_new} /> Nouveauté</label>
        {!canPrice && isNew && <p className="muted">Le produit sera créé masqué : le propriétaire fixera le prix puis le publiera.</p>}
        <button className="btn">Enregistrer</button>
      </form>
    </>
  );
}
