import { headers } from "next/headers";
import { sql } from "./db";

/** true si l'appel est autorisé ; sinon la limite est atteinte (max appels par fenêtre, en secondes). */
export async function rateLimit(action: string, max: number, windowSec: number): Promise<boolean> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${action}:${ip}`;
  const [r] = await sql`SELECT COUNT(*)::int AS n FROM journal_activite
    WHERE action = 'rl' AND entity_id = ${key} AND created_at > now() - make_interval(secs => ${windowSec})`;
  if (r.n >= max) return false;
  await sql`INSERT INTO journal_activite(action, entity, entity_id) VALUES ('rl', ${action}, ${key})`;
  return true;
}
