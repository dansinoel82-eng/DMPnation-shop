import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { sql } from "./db";
import { COOKIE, readSession, type Role, type Session } from "./session";

export const fail = (message: string, status: number) => NextResponse.json({ detail: message }, { status });
export const getSession = async () => readSession((await cookies()).get(COOKIE)?.value);

export async function audit(userId: string | null, action: string, entity?: string, entityId?: string) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  await sql`INSERT INTO journal_activite(user_id, action, entity, entity_id, ip)
            VALUES (${userId}, ${action}, ${entity ?? null}, ${entityId ?? null}, ${ip})`;
}

export async function requireRole(...roles: Role[]): Promise<Session | NextResponse> {
  const s = await getSession();
  if (!s) return fail("Connexion requise.", 401);
  if (!roles.includes(s.role)) return fail("Accès refusé.", 403);
  return s;
}

export type Ctx = { id: string; role: Role; name: string; perms: Set<string> };

/** Contexte du personnel connecté (pages et actions d'administration). */
export async function staffCtx(): Promise<Ctx> {
  const s = await getSession();
  if (!s || s.role === "client") redirect("/login");
  const [u] = await sql`SELECT full_name, is_active FROM users WHERE id = ${s.id}`;
  if (!u || !u.is_active) redirect("/login");
  const p = await sql`SELECT code FROM user_permissions WHERE user_id = ${s.id}`;
  return { id: s.id, role: s.role, name: u.full_name, perms: new Set(p.map(r => r.code as string)) };
}
export const can = (c: Ctx, code: string) => c.role === "proprietaire" || c.perms.has(code);

/** Garde d'une page ou d'une action : redirige si la permission manque. */
export async function guard(code: string | "owner"): Promise<Ctx> {
  const c = await staffCtx();
  if (code === "owner" ? c.role !== "proprietaire" : !can(c, code)) redirect("/admin?refus=1");
  return c;
}
