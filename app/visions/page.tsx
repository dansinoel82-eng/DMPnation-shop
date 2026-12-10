import Link from "next/link";

export const metadata = { title: "Visions en ligne – DMPnation Shop" };

export default function Visions() {
  return (
    <main className="wrap" style={{ maxWidth: 640 }}>
      <h1>Visions en ligne</h1>
      <p className="muted" style={{ margin: "8px 0 16px" }}>Un échange privé en audio ou vidéo, sur rendez-vous.</p>
      <div className="panel">
        <b>Ouverture prochaine</b>
        <p className="muted">La prise de rendez-vous, le paiement et la salle de consultation seront disponibles très bientôt. En attendant, tu peux découvrir la boutique.</p>
      </div>
      <Link className="btn" href="/boutique" style={{ marginTop: 14 }}>Voir la boutique</Link>
    </main>
  );
}
