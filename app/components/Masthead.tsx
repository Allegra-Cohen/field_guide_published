import Link from "next/link";
import { SubscribeCorner } from "./Subscribe";
import { MenuLinks } from "./MenuLinks";
import { MastheadMenu } from "./MastheadMenu";

// THE MAGAZINE MASTHEAD (Allegra's mockup, 2026-12-21), on every page via layout.tsx;
// it replaces Sidebar.tsx. The logo, the title in two lines, the tagline at the right,
// then the gold menu bar between a blue rule and a purple one. Subscribe sits at the
// end of the menu, next to Map (Allegra, 2026-12-21). (The seasonal game button was
// in the menu too; since 2026-12-22 it's on the front page, app/page.tsx.) The reader (/read/) is a
// separate build and keeps its own chrome.
// Phones: a bigger title on two lines; the gold bar holds the tagline and a hamburger
// button, which opens the menu as a list in the bar (MastheadMenu.tsx; Allegra,
// 2026-12-22).

export const TAGLINE =
  "Human-written guide to the knowns and the unknowns of human cognition and AI.";

export function Masthead() {
  return (
    <MastheadMenu tagline={TAGLINE} top={<>
      <Link href="/" className="masthead-logo" aria-label="The Field Guide to Thinking: home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/drawings/guide_logo.png" alt="" />
      </Link>
      <Link href="/" className="masthead-title">
        <span className="masthead-title-main">The Field Guide to Thinking</span>
        <span className="masthead-title-sub">for Ourselves in the Age of AI</span>
      </Link>
      <p className="masthead-tagline">{TAGLINE}</p>
    </>}>
      <MenuLinks />
      <SubscribeCorner className="fg-subscribe-inline masthead-subscribe" />
    </MastheadMenu>
  );
}
