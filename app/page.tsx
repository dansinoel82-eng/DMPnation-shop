import Link from "next/link";
import InstallApp from "@/components/InstallApp";
import ProductCard from "@/components/ProductCard";
import { listProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [featured, st] = await Promise.all([listProducts({ featured: true, limit: 4 }), getSettings()]);
  return (
    <main className="wrap">
      <div className="wax" aria-hidden="true" />
      <section className="hero">
        <h1>Trouve ce qu’il te faut, ou parle à quelqu’un.</h1>
        <p>Produits, packs et visions en ligne sur rendez-vous.</p>
        <Link className="btn" href="/boutique">Voir la boutique</Link>{" "}
        <Link className="btn alt" href="/visions">Visions en ligne</Link>
      </section>
      <InstallApp />
      <h2 className="sec">Produits phares</h2>
      {featured.length ? (
        <div className="pgrid">{featured.map(p => <ProductCard key={p.id} p={p} />)}</div>
      ) : (
        <p className="empty">Le catalogue est en préparation. Reviens très bientôt.</p>
      )}
      <div className="panel">
        <b>Livraison et paiement</b>
        <p className="muted">Les frais de livraison sont affichés avant la validation. Nous ne demandons jamais ton code PIN Mobile Money ni de code OTP.</p>
        <p className="muted"><Link href="/suivi">Suivre ma commande</Link>{st.whatsapp && <> · <a href={`https://wa.me/${st.whatsapp}`}>WhatsApp</a></>}</p>
      </div>
    </main>
  );
}
