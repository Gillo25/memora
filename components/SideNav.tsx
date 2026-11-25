"use client";

import Link from "next/link";
import { useState } from "react";
import { logout } from "@/app/actions";

type Item = { href: string; label: string };

/** Menu latéral sur ordinateur, menu repliable en haut sur téléphone. */
export default function SideNav({ items, active, name, role }: { items: Item[]; active: string; name: string; role: string }) {
  const [open, setOpen] = useState(false);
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
            </Link>
          ))}
        </nav>
        <div className="who">
          <span className="who-name">
            <strong style={{ color: "var(--ink)" }}>{name}</strong>
            <br />
            {role}
          </span>
          <form action={logout}>
            <button className="btn ghost sm" type="submit">Se déconnecter</button>
          </form>
        </div>
      </div>
    </aside>
  );
}
