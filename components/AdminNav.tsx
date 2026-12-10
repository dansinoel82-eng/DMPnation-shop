"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string };

export default function AdminNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <nav className="adm-nav" aria-label="Administration">
      {items.map(i => {
        const on = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
        return <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined}>{i.label}</Link>;
      })}
    </nav>
  );
}
