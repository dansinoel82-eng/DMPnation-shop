"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { audit, guard } from "@/lib/auth";
import { sql } from "@/lib/db";

export async function createStaff(fd: FormData) {
  const c = await guard("owner");
  const name = String(fd.get("name") || "").trim(), phone = String(fd.get("phone") || "").trim(), pwd = String(fd.get("password") || "");
  if (name.length < 2 || phone.replace(/\D/g, "").length < 8 || pwd.length < 8)
    redirect(`/admin/personnel?erreur=${encodeURIComponent("Nom, téléphone valide et mot de passe de 8 caractères minimum requis.")}`);
  if ((await sql`SELECT 1 FROM users WHERE phone = ${phone}`).length)
    redirect(`/admin/personnel?erreur=${encodeURIComponent("Ce numéro a déjà un compte.")}`);
  const [u] = await sql`INSERT INTO users(role, full_name, phone, password_hash) VALUES ('secretaire', ${name}, ${phone}, ${await bcrypt.hash(pwd, 12)}) RETURNING id`;
  await audit(c.id, "staff_created", "users", u.id);
  redirect("/admin/personnel?ok=1");
}

export async function saveStaff(fd: FormData) {
  const c = await guard("owner");
  const id = String(fd.get("id"));
  const [u] = await sql`SELECT role FROM users WHERE id = ${id}`;
  if (!u || u.role !== "secretaire") redirect("/admin/personnel?erreur=Compte+introuvable");
  const codes = fd.getAll("perm").map(String);
  await sql`DELETE FROM user_permissions WHERE user_id = ${id}`;
  if (codes.length) await sql`INSERT INTO user_permissions(user_id, code) SELECT ${id}, code FROM permissions WHERE code = ANY(${codes}::text[])`;
  await sql`UPDATE users SET is_active = ${fd.get("active") === "on"} WHERE id = ${id}`;
  await audit(c.id, "staff_permissions_saved", "users", id);
  redirect("/admin/personnel?ok=1");
}
