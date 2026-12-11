import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { listCategories, listProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Boutique – DMPnation Shop" };

export default async function Boutique({ searchParams: searchParamsP }: { searchParams: Promise<{ q?: string; cat?: string }> }) {
  const searchParams = await searchParamsP;
  const [cats, products] = await Promise.all([listCategories(), listProducts({ q: searchParams.q, cat: searchParams.cat })]);
  return (
    <main className="wrap">
      <h1>Boutique</h1>
      <form className="searchbar" action="/boutique">
        <input type="search" name="q" defaultValue={searchParams.q ?? ""} placeholder="Rechercher un produit" aria-label="Rechercher" />
        {searchParams.cat && <input type="hidden" name="cat" value={searchParams.cat} />}
        <button className="btn">Rechercher</button>
      </form>
      {cats.length > 0 && (
        <div className="chips">
          <Link className="chip" aria-pressed={!searchParams.cat} href="/boutique">Tout</Link>
          {cats.map(c => <Link key={c.slug} className="chip" aria-pressed={searchParams.cat === c.slug} href={`/boutique?cat=${c.slug}`}>{c.name}</Link>)}
        </div>
      )}
      {products.length ? (
        <div className="pgrid">{products.map(p => <ProductCard key={p.id} p={p} />)}</div>
      ) : (
        <div className="empty">
          <p>{searchParams.q || searchParams.cat ? "Aucun produit ne correspond." : "Le catalogue est en préparation. Reviens très bientôt."}</p>
          {(searchParams.q || searchParams.cat) && <Link className="btn" href="/boutique">Voir tous les produits</Link>}
        </div>
      )}
    </main>
  );
}
