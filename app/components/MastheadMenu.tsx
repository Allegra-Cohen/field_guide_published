"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

// THE MASTHEAD'S FRAME, client side only for the phone menu (Allegra, 2026-12-22).
// Wider screens: the top row (tagline at its right), then the gold menu bar, exactly
// as before; the phone-only pieces are hidden. Phones (globals.css, ≤56rem): the
// tagline moves INTO the gold bar, with a small hamburger at its left. The button
// slides the menu out from the left as an OVERLAY over the page (Allegra: not a drop
// down), with a dimmed backdrop; the backdrop, the panel's ✕, Escape or choosing a
// page closes it. The tagline is written twice (once per layout, the other hidden,
// so it's read once). The pieces are passed in from Masthead.tsx (a server component).
export function MastheadMenu({ top, tagline, children }: {
  top: ReactNode; tagline: string; children: ReactNode
}) {
  // Open FOR A PAGE: choosing another page closes it (the site changes page without
  // reloading, so nothing else would), with no effect needed to notice the change.
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const close = () => setOpenOn(null);

  // While open: Escape closes, and the page behind is locked so it can't scroll under
  // the panel (Allegra, 2026-12-22). The panel only exists on phones, so the lock is
  // too (a desktop-wide window with the state left open must still scroll).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenOn(null); };
    window.addEventListener("keydown", onKey);
    const root = document.documentElement;
    const locked = window.matchMedia("(max-width: 56rem)").matches;
    const was = root.style.overflow;
    if (locked) root.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      if (locked) root.style.overflow = was;
    };
  }, [open]);

  return (
    <header className={`masthead${open ? " is-open" : ""}`}>
      <div className="masthead-top">{top}</div>
      <div className="masthead-bar">
        <div className="masthead-bar-row">
          <p className="masthead-bar-tagline">{tagline}</p>
          <button type="button" className="masthead-menu-toggle" aria-expanded={open}
                  aria-controls="masthead-menu" aria-label="Menu"
                  onClick={() => setOpenOn(path)}>
            <svg viewBox="0 0 20 16" aria-hidden="true">
              <path d="M1 2 H19 M1 8 H19 M1 14 H19" />
            </svg>
          </button>
        </div>
        {/* Phones: the dimmed page behind the open panel; a tap on it closes. */}
        <div className="masthead-backdrop" onClick={close} aria-hidden="true" />
        <nav id="masthead-menu" className="masthead-menu" aria-label="Sections">
          <button type="button" className="masthead-menu-close" aria-label="Close menu" onClick={close}>
            <svg viewBox="0 0 20 16" aria-hidden="true"><path d="M5 3 L15 13 M15 3 L5 13" /></svg>
          </button>
          {children}
          {/* The mouse in the panel's empty corner, just a picture (the real,
              smackable mouse is Mischief.tsx). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="masthead-bar-mouse" src="/drawings/about_mouse.png" alt="" />
        </nav>
      </div>
    </header>
  );
}
