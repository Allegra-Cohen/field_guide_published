import Link from "next/link";
import { SubscribeCorner } from "./Subscribe";
import { GameButton } from "./GameButton";
import { MenuLinks } from "./MenuLinks";

// THE MAGAZINE MASTHEAD (Allegra's mockup, 2026-12-21), on every page via layout.tsx;
// it replaces Sidebar.tsx. The logo, the title in two lines, the tagline at the right,
// then the gold menu bar between a blue rule and a purple one. Subscribe sits at the
// end of the menu, next to Map (Allegra, 2026-12-21), and the seasonal game button
// (GameButton.tsx, only while a game runs) just before it. The reader (/read/) is a
// separate build and keeps its own chrome.
// Phones: the tagline drops under the title; the menu stays one row.

export const TAGLINE =
  "Human-written guide to the knowns and the unknowns of human cognition and AI.";

export function Masthead() {
  return (
    <header className="masthead">
      <div className="masthead-top">
        <Link href="/" className="masthead-logo" aria-label="The Field Guide to Thinking: home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/drawings/guide_logo.png" alt="" />
        </Link>
        <Link href="/" className="masthead-title">
          <span className="masthead-title-main">The Field Guide to Thinking</span>
          <span className="masthead-title-sub">for Ourselves in the Age of AI</span>
        </Link>
        <p className="masthead-tagline">{TAGLINE}</p>
      </div>
      <nav className="masthead-menu" aria-label="Sections">
        <MenuLinks />
        {/* Phones: its own row under the menu (globals.css). */}
        <div className="masthead-game"><GameButton /></div>
        <SubscribeCorner className="fg-subscribe-inline masthead-subscribe" />
      </nav>
    </header>
  );
}
