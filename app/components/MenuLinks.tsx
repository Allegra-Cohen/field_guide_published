"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The masthead's four section links (Masthead.tsx). A client component only so it
// can read the URL: the page you're on is shown in the hover purple, which is how you
// know where you are (Allegra, 2026-12-21; the Contributors page dropped its title
// for this).

const MENU = [
  { href: "/about/", label: "About" },
  { href: "/contributors/", label: "Contributors" },
  { href: "/articles/", label: "Articles" },
  { href: "/map/", label: "Map" },
] as const;

/** "/about" and "/about/" are the same page. */
const norm = (p: string) => (p.endsWith("/") ? p : `${p}/`);

export function MenuLinks() {
  const here = norm(usePathname() ?? "/");
  return MENU.map((m) => {
    const current = here.startsWith(m.href);
    return (
      <Link key={m.href} href={m.href}
            className={`masthead-menu-item${current ? " is-current" : ""}`}
            aria-current={current ? "page" : undefined}>
        {m.label}
      </Link>
    );
  });
}
