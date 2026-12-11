import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import { audit, fail } from "@/lib/auth";
import { COOKIE, signSession, type Role } from "@/lib/session";

const Body = z.object({ phone: z.string().min(1), password: z.string().min(1) });

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return fail("Renseigne ton numéro et ton mot de passe.", 422);
  const [recent] = await sql`SELECT COUNT(*)::int AS n FROM journal_activite WHERE action = 'login_failed' AND entity_id = ${p.data.phone} AND created_at > now() - interval '15 minutes'`;
  if (recent.n >= 5) return fail("Trop d’essais. Réessaie dans 15 minutes.", 429);
  const [u] = await sql`SELECT id, role, password_hash, is_active FROM users WHERE phone = ${p.data.phone}`;
  if (!u || !u.is_active || !(await bcrypt.compare(p.data.password, u.password_hash)))
  {
    await sql`INSERT INTO journal_activite(action, entity, entity_id) VALUES ('login_failed', 'users', ${p.data.phone})`;
    return fail("Numéro ou mot de passe incorrect.", 401);
  }
  await audit(u.id, "login", "users", u.id);
  const res = NextResponse.json({ role: u.role });
  res.cookies.set(COOKIE, await signSession({ id: u.id, role: u.role as Role }),
    { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 43200 });
  return res;
}
