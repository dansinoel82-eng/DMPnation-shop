import { sql } from "./db";

export type Product = { id: string; name: string; price: number; image_url: string | null; category: string | null; in_stock: boolean };

export async function listProducts(opts: { q?: string; cat?: string; featured?: boolean; limit?: number } = {}): Promise<Product[]> {
  const q = opts.q ? `%${opts.q}%` : null;
  const rows = await sql`SELECT p.id, p.name, p.price, p.image_url, c.name AS category,
      EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.stock > 0) AS in_stock
    FROM products p LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.is_active AND (${q}::text IS NULL OR p.name ILIKE ${q})
      AND (${opts.cat ?? null}::text IS NULL OR c.slug = ${opts.cat ?? null})
      AND (NOT ${opts.featured ?? false} OR p.is_featured)
    ORDER BY p.is_featured DESC, p.name LIMIT ${opts.limit ?? 60}`;
  return rows as Product[];
}

export async function listCategories() {
  return sql`SELECT c.name, c.slug FROM categories c
    WHERE EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id AND p.is_active) ORDER BY c.name`;
}
