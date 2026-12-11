import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import { audit, fail } from "@/lib/auth";
import { rateLimit } from "@/lib/ratelimit";
import { COOKIE, signSession } from "@/lib/session";

const Body = z.object({
  full_name: z.string().min(2), phone: z.string().min(8), password: z.string().min(8),
  email: z.string().email().optional(), accept_privacy: z.literal(true),
});

export async function POST(req: Request) {
  if (!(await rateLimit("register", 10, 3600))) return fail("Trop de créations de compte. Réessaie plus tard.", 429);
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return fail("Vérifie les champs et accepte la politique de confidentialité.", 422);
  const b = p.data;
  if ((await sql`SELECT 1 FROM users WHERE phone = ${b.phone}`).length)
    return fail("Ce numéro a déjà un compte. Connecte-toi.", 409);
  const [u] = await sql`INSERT INTO users(full_name, phone, email, password_hash)
    VALUES (${b.full_name}, ${b.phone}, ${b.email ?? null}, ${await bcrypt.hash(b.password, 12)}) RETURNING id`;
  await sql`INSERT INTO consents(user_id, kind, version) VALUES (${u.id}, 'privacy', 'v1')`;
  await audit(u.id, "register", "users", u.id);
  const res = NextResponse.json({ role: "client" }, { status: 201 });
  res.cookies.set(COOKIE, await signSession({ id: u.id, role: "client" }),
    { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 43200 });
  return res;
}
