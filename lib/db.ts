import { neon } from "@neondatabase/serverless";

export const sql = neon(process.env.DATABASE_URL!);
// Notes privées : connexion séparée (rôle de base dédié) dès qu'elle est configurée.
export const sqlPrivate = neon(process.env.DATABASE_URL_PRIVATE || process.env.DATABASE_URL!);
