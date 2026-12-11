import { neon } from "@neondatabase/serverless";

// Valeur de secours : le build ne plante pas si DATABASE_URL manque ; les requêtes échouent alors clairement.
const url = process.env.DATABASE_URL || "postgresql://missing:missing@missing.invalid/missing";
export const sql = neon(url);
// Notes privées : connexion séparée (rôle de base dédié) dès qu'elle est configurée.
export const sqlPrivate = process.env.DATABASE_URL_PRIVATE ? neon(process.env.DATABASE_URL_PRIVATE) : sql;
