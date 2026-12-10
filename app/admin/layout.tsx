import AdminNav, { type NavItem } from "@/components/AdminNav";
import { can, staffCtx } from "@/lib/auth";
import { logout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Administration – DMPnation Shop" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const c = await staffCtx();
  const all: (NavItem & { perm: string })[] = [
    { href: "/admin", label: "Tableau de bord", perm: "" },
    { href: "/admin/produits", label: "Produits et packs", perm: "products.manage" },
    { href: "/admin/commandes", label: "Commandes", perm: "orders.manage" },
    { href: "/admin/clients", label: "Clients", perm: "orders.manage" },
    { href: "/admin/visions", label: "Visions et agenda", perm: "appointments.manage" },
    { href: "/admin/fiches", label: "Fiches de vision", perm: "owner" },
    { href: "/admin/messagerie", label: "Messagerie", perm: "messages.reply" },
    { href: "/admin/avis", label: "Avis", perm: "reviews.moderate" },
    { href: "/admin/personnel", label: "Personnel", perm: "owner" },
    { href: "/admin/parametres", label: "Paramètres", perm: "owner" },
  ];
  const items = all.filter(i => !i.perm || (i.perm === "owner" ? c.role === "proprietaire" : can(c, i.perm)));
  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand">DMPnation<span>Administration</span></div>
        <AdminNav items={items} />
        <div className="adm-user">
          <b>{c.name}</b>
          <span className="muted">{c.role === "proprietaire" ? "Propriétaire" : "Secrétaire"}</span>
          <a href="/" className="muted">Voir la boutique</a>
          <form action={logout}><button className="linkbtn">Se déconnecter</button></form>
        </div>
      </aside>
      <section className="adm-main">{children}</section>
    </div>
  );
}
