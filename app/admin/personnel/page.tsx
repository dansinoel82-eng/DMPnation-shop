import Notice from "@/components/Notice";
import { guard } from "@/lib/auth";
import { sql } from "@/lib/db";
import { createStaff, saveStaff } from "./actions";

export const dynamic = "force-dynamic";
const SENSITIVE = new Set(["prices.manage", "payments.validate", "notes.private"]);

export default async function Personnel({ searchParams: searchParamsP }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const searchParams = await searchParamsP;
  await guard("owner");
  const [staff, perms, granted] = await Promise.all([
    sql`SELECT id, full_name, phone, is_active FROM users WHERE role = 'secretaire' ORDER BY created_at`,
    sql`SELECT code, label FROM permissions ORDER BY code`,
    sql`SELECT user_id, code FROM user_permissions`,
  ]);
  return (
    <>
      <h1>Personnel</h1>
      <Notice sp={searchParams} />
      <form action={createStaff} className="panel formcol"><b>Ajouter une secrétaire</b>
        <p className="muted">Un nouveau compte n’a aucune permission. Tu les accordes une à une ci-dessous.</p>
        <label>Nom complet<input name="name" required minLength={2} /></label>
        <label>Téléphone (identifiant de connexion)<input name="phone" type="tel" required /></label>
        <label>Mot de passe provisoire<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
        <button className="btn">Créer le compte</button></form>
      {staff.length === 0 ? <p className="empty" style={{ marginTop: 14 }}>Aucun membre du personnel.</p> : staff.map(s => (
        <form action={saveStaff} className="panel formcol" key={s.id} style={{ marginTop: 14 }}>
          <input type="hidden" name="id" value={s.id} />
          <div className="head"><div><b>{s.full_name}</b><span className="muted" style={{ display: "block" }}>{s.phone}</span></div>
            <label className="check"><input type="checkbox" name="active" defaultChecked={s.is_active} /> Compte actif</label></div>
          <div className="permgrid">{perms.map(p => (
            <label className="check" key={p.code}><input type="checkbox" name="perm" value={p.code} defaultChecked={granted.some(g => g.user_id === s.id && g.code === p.code)} />
              {p.label}{SENSITIVE.has(p.code) && <span className="badge warn">Sensible</span>}</label>))}</div>
          <button className="btn sm">Enregistrer</button></form>))}
    </>
  );
}
