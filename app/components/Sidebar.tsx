import Link from "next/link";
import { HoverBlob } from "./HoverBlob";
import { SubscribeCorner } from "./Subscribe";

// The left column, on every page (Allegra's mockup, 2026-12-01): the Guide logo, the
// mouse (→ /about, blue blob), the face (→ /contributors, purple blob). The red
// gumdrop used to be parked at the bottom; it moved to the right (now the mouse, Mischief.tsx;
// 2026-12-02).
//
// PHONES (<1024px; on the guide page <1120px, its `fork` switch in globals.css) take the blog's approach (its LeftMargin.tsx): the drawings go, the
// logo stays, and a text menu stands in for the icons.
//
// The blob colours: the blog's eye blue, and the mask's purple (`--guide-purple`).

const BLUE = "#4287f5";
const PURPLE = "#6e00b2"; // --guide-purple, the mask's own (was the blog's #7346cf)
const GOLD = "#fca20a"; // the logo's own orange-gold (--guide-gold)

// The mouse's blob covers the whole drawing, tail included, rather than sitting
// down-and-right of it (HoverBlob's default offset).
const MOUSE_BLOB = { top: "-10%", left: "-8%", width: "116%", height: "125%" } as const;
// Larger than the face.
const FACE_BLOB = { top: "-15%", left: "-35%", width: "170%", height: "130%" } as const;
// Both labels sit directly UNDER their drawing and are always shown, not just on hover
// (Allegra, 2026-12-02; the mouse's used to sit to its right, both hover-only).
// In the site's heading face (Arvo, through --font-arvo; Allegra, 2026-12-02), not
// HoverBlob's default Garamond.
const LABEL_BELOW = {
  top: "100%", left: "50%", right: "auto", transform: "translateX(-50%)", marginTop: "0.6rem",
  fontFamily: "var(--font-arvo), serif",
} as const;

function Logo() {
  // Always a link, the guide's own page included: the gold blob says it's clickable
  // (Allegra, 2026-12-01). Goes to /guide/, labelled "guide" — NOT to the splash page
  // at /, which nothing in the sidebar links to (Allegra, 2026-12-02).
  return (
    <Link href="/guide/" className="fg-sidebar-item fg-logo-link" aria-label="Field Guide to Thinking for Ourselves: the guide">
      <HoverBlob color={GOLD} blobIndex={2} label="guide" labelStyle={LABEL_BELOW} labelAlways>
        {/* `relative` puts the drawing ABOVE the blob (an absolutely positioned SVG
            otherwise paints over a static image), so the gold sits behind the face. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/drawings/guide_logo.png" alt="" className="relative w-full h-full object-contain" />
      </HoverBlob>
    </Link>
  );
}

// The two switch points, spelled out in full so Tailwind finds the class names.
const SWITCH = {
  lg: { phone: "flex lg:hidden", desktop: "fg-sidebar hidden lg:flex lg:row-span-2", corner: "hidden lg:block top-5 right-6" },
  fork: { phone: "flex fork:hidden", desktop: "fg-sidebar hidden fork:flex fork:row-span-2", corner: "hidden fork:block top-5 right-6" },
} as const;

/** `switchAt`: where the page goes from the phone layout to the desktop one: `lg`
 *  (1024px), or `fork` (1120px) on the guide page, which needs the room for its fork. */
export function Sidebar({ switchAt = "lg" }: { switchAt?: keyof typeof SWITCH }) {
  return (
    <>
      {/* Phone: logo + text menu */}
      <div className={`${SWITCH[switchAt].phone} relative items-center gap-3 px-4 pt-4 pb-2`}>
        <Link href="/guide/" className="block" style={{ width: "2.5rem" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/drawings/guide_logo.png" alt="Field Guide to Thinking for Ourselves" className="w-full h-auto" />
        </Link>
        <nav
          className="ml-auto flex flex-wrap items-center justify-end gap-x-4 gap-y-1"
          style={{ fontFamily: "var(--font-arvo)", fontSize: "0.85rem", fontWeight: 700 }}
        >
          <Link href="/about/" className="hover:text-accent transition-colors">about</Link>
          <Link href="/contributors/" className="hover:text-accent transition-colors">contributors</Link>
          {/* Phones: Subscribe ends the menu, in its flow, so the gap is the menu's own. */}
          <SubscribeCorner className="fg-subscribe-inline ml-2" />
        </nav>
      </div>

      {/* Wide screens: Subscribe at the page's top-right (Subscribe.tsx). */}
      <SubscribeCorner className={SWITCH[switchAt].corner} />

      {/* Desktop: the drawings */}
      <aside className={SWITCH[switchAt].desktop}>
        <Logo />

        <Link href="/about/" className="fg-sidebar-item fg-mouse" aria-label="About">
          <HoverBlob color={BLUE} blobIndex={0} label="about" blobStyle={MOUSE_BLOB} labelStyle={LABEL_BELOW} labelAlways>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/drawings/about_mouse.png" alt="" className="w-full h-full object-contain" />
          </HoverBlob>
        </Link>

        <Link href="/contributors/" className="fg-sidebar-item fg-face" aria-label="Contributors">
          <HoverBlob color={PURPLE} blobIndex={1} label="contributors" blobStyle={FACE_BLOB} labelStyle={LABEL_BELOW} labelAlways>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/drawings/contributors_face.png" alt="" className="w-full h-full object-contain" />
          </HoverBlob>
        </Link>
      </aside>
    </>
  );
}
