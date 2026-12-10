import Link from "next/link";
import { getSettings } from "@/lib/settings";

export default async function Ok({ searchParams }: { searchParams: { n?: string } }) {
  const st = await getSettings(), n = (searchParams.n ?? "").replace(/[^A-Z0-9-]/gi, "");
  return (
    <main className="wrap" style={{ maxWidth: 560 }}>
      <h1>Commande {n} reçue</h1>
      <div className="panel" style={{ margin: "14px 0" }}>
        <p>Garde ce numéro : il te permet de suivre ta commande avec ton téléphone.</p>
        <p className="muted">Prochaine étape : la boutique te contacte pour confirmer la commande et le paiement.</p>
      </div>
      {st.whatsapp && <a className="btn" href={`https://wa.me/${st.whatsapp}?text=${encodeURIComponent(`Bonjour, je viens de passer la commande ${n}.`)}`}>Écrire sur WhatsApp</a>}{" "}
      <Link className="btn alt" href="/suivi">Suivre ma commande</Link>
    </main>
  );
}
