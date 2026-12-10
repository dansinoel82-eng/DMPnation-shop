"use server";
import { put } from "@vercel/blob";
import { redirect } from "next/navigation";
import { audit, can, guard } from "@/lib/auth";
import { sql } from "@/lib/db";
import { slug } from "@/lib/format";

const to = (id: string, k: "ok" | "erreur", v = "1") => redirect(`/admin/produits/${id}?${k}=${encodeURIComponent(v)}`);

export async function saveProduct(fd: FormData) {
  const c = await guard("products.manage");
  const id = String(fd.get("id") || ""), back = id || "nouveau";
  const name = String(fd.get("name") || "").trim();
  if (name.length < 2) return to(back, "erreur", "Le nom du produit est obligatoire.");
  const canPrice = can(c, "prices.manage");
  const price = Math.max(0, Math.round(Number(fd.get("price") || 0)));
  const catName = String(fd.get("category") || "").trim();
  let catId: number | null = null;
  if (catName) {
    const [r] = await sql`INSERT INTO categories(name, slug) VALUES (${catName}, ${slug(catName)})
      ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`;
    catId = r.id;
  }
  let image: string | null = null;
  const file = fd.get("image");
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith("image/") || file.size > 4_000_000) return to(back, "erreur", "Photo : image de 4 Mo maximum.");
    if (!process.env.BLOB_READ_WRITE_TOKEN) return to(back, "erreur", "Le stockage des photos n’est pas encore activé (Vercel Blob).");
    image = (await put(`produits/${Date.now()}-${slug(file.name.replace(/\.[^.]+$/, ""))}.${file.type.split("/")[1]}`, file, { access: "public" })).url;
  }
  const f = { desc: String(fd.get("description") || "").trim() || null, feat: fd.get("is_featured") === "on", isNew: fd.get("is_new") === "on", active: fd.get("is_active") === "on" };
  let pid = id;
  if (id) {
    const [old] = await sql`SELECT price FROM products WHERE id = ${id}`;
    if (!old) return to("nouveau", "erreur", "Produit introuvable.");
    await sql`UPDATE products SET name=${name}, description=${f.desc}, category_id=${catId}, price=${canPrice ? price : old.price},
      is_featured=${f.feat}, is_new=${f.isNew}, is_active=${f.active}, image_url=COALESCE(${image}, image_url) WHERE id=${id}`;
  } else {
    const [r] = await sql`INSERT INTO products(name, description, category_id, price, is_featured, is_new, is_active, image_url)
      VALUES (${name}, ${f.desc}, ${catId}, ${canPrice ? price : 0}, ${f.feat}, ${f.isNew}, ${canPrice ? f.active : false}, ${image}) RETURNING id`;
    pid = r.id;
  }
  // Variantes : « Libellé | stock | prix (facultatif) », une par ligne ; sinon une variante « Standard ».
  const parsed = String(fd.get("variants") || "").split("\n").map(l => l.trim()).filter(Boolean).map(l => {
    const [label, stock, vp] = l.split("|").map(s => s.trim());
    return { label, stock: Math.max(0, parseInt(stock || "0") || 0), price: vp ? Math.max(0, parseInt(vp) || 0) : null };
  }).filter(v => v.label);
  const wanted = parsed.length ? parsed : [{ label: "Standard", stock: Math.max(0, parseInt(String(fd.get("stock") || "0")) || 0), price: null }];
  const existing = await sql`SELECT id, label FROM product_variants WHERE product_id = ${pid}`;
  for (const v of wanted) {
    const e = existing.find(x => x.label === v.label);
    if (e) {
      if (canPrice) await sql`UPDATE product_variants SET stock=${v.stock}, price=${v.price} WHERE id=${e.id}`;
      else await sql`UPDATE product_variants SET stock=${v.stock} WHERE id=${e.id}`;
    }
    else await sql`INSERT INTO product_variants(product_id, label, stock, price) VALUES (${pid}, ${v.label}, ${v.stock}, ${canPrice ? v.price : null})`;
  }
  for (const e of existing.filter(x => !wanted.some(v => v.label === x.label))) {
    try { await sql`DELETE FROM product_variants WHERE id = ${e.id}`; } catch { await sql`UPDATE product_variants SET stock = 0 WHERE id = ${e.id}`; }
  }
  await audit(c.id, id ? "product_updated" : "product_created", "products", pid);
  return to(pid, "ok");
}
