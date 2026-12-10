import { SignJWT, jwtVerify } from "jose";

export type Role = "client" | "secretaire" | "proprietaire";
export type Session = { id: string; role: Role };
export const COOKIE = "dmp_session";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET ?? "dev-only-change-me");

export const signSession = (s: Session) =>
  new SignJWT({ role: s.role }).setProtectedHeader({ alg: "HS256" })
    .setSubject(s.id).setExpirationTime("12h").sign(key());

export async function readSession(token?: string): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return { id: String(payload.sub), role: payload.role as Role };
  } catch { return null; }
}
