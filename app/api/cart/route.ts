import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import { fail } from "@/lib/auth";

export async function POST(req: Request) {
  const p = z.object({ ids: z.array(z.string().uuid()).max(50) }).safeParse(await req.json().catch(() => ({})));
  if (!p.success) return fail("Panier invalide.", 422);
  if (!p.data.ids.length) return NextResponse.json([]);
  const rows = await sql`SELECT pv.id, pv.label, pv.stock, COALESCE(pv.price, p.price) AS price,
      p.name, p.image_url, p.id AS product_id
    FROM product_variants pv JOIN products p ON p.id = pv.product_id
    WHERE pv.id = ANY(${p.data.ids}::uuid[]) AND p.is_active`;
  return NextResponse.json(rows);
}
