import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Tâche planifiée Vercel : annule les commandes « payer en ligne » impayées depuis plus de 24 h et remet le stock. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ ok: false }, { status: 401 });
  const [r] = await sql`SELECT expire_unpaid_orders(24) AS n`;
  return NextResponse.json({ ok: true, annulees: r.n });
}
