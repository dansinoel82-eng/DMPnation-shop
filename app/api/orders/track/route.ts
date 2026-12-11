import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { fail } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";

export async function GET(req: Request) {
  if (!(await rateLimit("track", 30, 900))) return fail("Trop de tentatives. Réessaie dans quelques minutes.", 429);
  const u = new URL(req.url), number = (u.searchParams.get("number") ?? "").trim().toUpperCase();
  const digits = (u.searchParams.get("phone") ?? "").replace(/\D/g, "");
  if (!number || digits.length < 8) return fail("Indique le numéro de commande et ton téléphone.", 422);
  const [o] = await sql`SELECT o.number, o.status, o.total, o.created_at, o.public_token AS token,
      (SELECT status FROM payments WHERE order_id = o.id ORDER BY created_at LIMIT 1) AS pay_status
    FROM orders o WHERE o.number = ${number} AND regexp_replace(o.ship_phone, '\\D', '', 'g') = ${digits}`;
  return o ? NextResponse.json(o) : fail("Aucune commande ne correspond. Vérifie le numéro et le téléphone.", 404);
}
