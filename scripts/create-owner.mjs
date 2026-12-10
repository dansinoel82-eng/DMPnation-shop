import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
const [name, phone, pwd] = process.argv.slice(2);
if (!name || !phone || !pwd || pwd.length < 8) throw new Error('Usage: npm run db:owner -- "Nom" 229XXXXXXXX motdepasse(8+)');
const sql = neon(process.env.DATABASE_URL);
await sql`INSERT INTO users(role, full_name, phone, password_hash)
          VALUES ('proprietaire', ${name}, ${phone}, ${bcrypt.hashSync(pwd, 12)})`;
console.log("Propriétaire créé.");
