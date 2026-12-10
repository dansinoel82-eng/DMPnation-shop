import { neon } from "@neondatabase/serverless";
import { readFileSync, readdirSync } from "node:fs";
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL manquant");
const sql = neon(process.env.DATABASE_URL);
let n = 0;
for (const f of readdirSync("db").filter(f => f.endsWith(".sql")).sort()) {
  const text = readFileSync(`db/${f}`, "utf8");
  // Les fonctions (002) s'exécutent d'un bloc ; le schéma (001) instruction par instruction.
  const parts = f.startsWith("002")
    ? [text]
    : text.split(/;\s*(?:\r?\n|$)/).map(s => s.replace(/^\s*--.*$/gm, "").trim()).filter(Boolean);
  for (const p of parts) { await sql.query(p); n++; }
}
console.log(`Base prête (${n} blocs exécutés).`);
