"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cartCount, readCart } from "@/lib/cart";

const items = [
  { href: "/", label: "Accueil" }, { href: "/boutique", label: "Boutique" },
  { href: "/panier", label: "Panier" }, { href: "/visions", label: "Visions" }, { href: "/compte", label: "Compte" },
];

export default function BottomNav() {
  const path = usePathname();
  const [n, setN] = useState(0);
  useEffect(() => {
    const u = () => setN(cartCount(readCart()));
    u(); window.addEventListener("cart", u); window.addEventListener("storage", u);
    return () => { window.removeEventListener("cart", u); window.removeEventListener("storage", u); };
  }, []);
  if (path.startsWith("/admin") || path.startsWith("/facture")) return null;
  return (
    <nav className="nav" aria-label="Navigation principale">
      {items.map(i => (
        <Link key={i.href} href={i.href} aria-current={path === i.href ? "page" : undefined}>
          {i.label}{i.href === "/panier" && n > 0 ? ` (${n})` : ""}
        </Link>
      ))}
    </nav>
  );
}
