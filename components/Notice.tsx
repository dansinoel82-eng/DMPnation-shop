export default function Notice({ sp }: { sp: { ok?: string; erreur?: string; refus?: string } }) {
  if (sp.erreur) return <p className="notice bad" role="alert">{sp.erreur}</p>;
  if (sp.refus) return <p className="notice bad" role="alert">Tu n’as pas la permission d’accéder à cette page.</p>;
  if (sp.ok) return <p className="notice good" role="status">Enregistré.</p>;
  return null;
}
