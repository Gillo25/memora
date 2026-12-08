"use client";

import Link from "next/link";
import { useState } from "react";
import { logout } from "@/app/actions";

type Item = { href: string; label: string; badge?: number };

/** Menu latéral sur ordinateur, menu repliable en haut sur téléphone. */
export default function SideNav({ items, active, name, role }: { items: Item[]; active: string; name: string; role: string }) {
  const [open, setOpen] = useState(false);
  const total = items.reduce((n, i) => n + (i.badge ?? 0), 0);
  return (
    <aside className={open ? "side open" : "side"}>
      <Link href="/" className="brand">
        <img src="/logo-m.webp" alt="" />
        <span>Memora</span>
      </Link>
      <button type="button" className="menu-toggle btn ghost sm" aria-expanded={open} aria-controls="menu-principal" onClick={() => setOpen(!open)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        {open ? "Fermer" : "Menu"}
        {!open && total > 0 && <span className="nav-badge" aria-label={`${total} nouveauté(s)`}>{total}</span>}
      </button>
      <div className="collapsible" id="menu-principal">
        <nav aria-label="Navigation principale">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={active === item.href ? "active" : undefined}
              aria-current={active === item.href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
              {item.badge ? <span className="nav-badge" aria-label={`${item.badge} nouveauté(s)`}>{item.badge}</span> : null}
            </Link>
          ))}
        </nav>
        {/* Profil en bas du menu, avec un bouton icône pour se déconnecter */}
        <div className={active === "/profil" ? "who active" : "who"}>
          <Link href="/profil" className="who-link" onClick={() => setOpen(false)} aria-current={active === "/profil" ? "page" : undefined}>
            <span className="avatar" aria-hidden="true">{name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
            <span className="who-name">
              <strong>{name}</strong>
              <span>{role}</span>
            </span>
          </Link>
          <form action={logout}>
            <button className="who-logout" type="submit" title="Se déconnecter" aria-label="Se déconnecter">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3v9" />
                <path d="M6.3 6.3a8 8 0 1 0 11.4 0" />
              </svg>
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
