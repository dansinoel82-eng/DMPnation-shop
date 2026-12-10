import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { fail, getSession } from "@/lib/auth";

export async function GET() {
  const s = await getSession();
  if (!s) return fail("Connexion requise.", 401);
  const [u] = await sql`SELECT id, full_name, phone, email, role FROM users WHERE id = ${s.id}`;
  return u ? NextResponse.json(u) : fail("Compte introuvable.", 404);
}
