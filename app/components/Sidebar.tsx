import Link from "next/link";
import { HoverBlob } from "./HoverBlob";
import { DrivableDrawing } from "./DrivableDrawing";

// The left column, on every page (Allegra's mockup, 2026-12-01): the Guide logo, the
// mouse (→ /about, blue blob), the face (→ /contributors, purple blob), and the red
// mischief gumdrop parked at the bottom.
//
// PHONES (<1024px) take the blog's approach (its LeftMargin.tsx): the drawings go, the
// logo stays, and a text menu stands in for the icons. No gumdrop — there are no arrow
// keys to drive it with.
//
// The blob colours are the blog's: the home eye's blue and `--accent-secondary`.

const BLUE = "#4287f5";
const PURPLE = "#7346cf";
const RUST = "#a53f2a";
const GOLD = "#fca20a"; // the logo's own orange-gold (--guide-gold)

// The mouse's blob covers the whole drawing, tail included, rather than sitting
// down-and-right of it (HoverBlob's default offset).
const MOUSE_BLOB = { top: "-10%", left: "-8%", width: "116%", height: "125%" } as const;
// Larger than the face, and the label goes UNDER it.
const FACE_BLOB = { top: "-15%", left: "-35%", width: "170%", height: "130%" } as const;
const LABEL_BELOW = {
  top: "100%", left: "50%", right: "auto", transform: "translateX(-50%)", marginTop: "0.6rem",
} as const;

// Every label sits to the RIGHT of its drawing (HoverBlob's default is over it).
const LABEL_RIGHT = { left: "100%", right: "auto", marginLeft: "0.35rem" } as const;

function Logo() {
  // Always a link, home included: the gold blob says it's clickable (Allegra, 2026-12-01).
  return (
    <Link href="/" className="fg-sidebar-item fg-logo-link" aria-label="Field Guide to Thinking for Ourselves: home">
      <HoverBlob color={GOLD} blobIndex={2}>
        {/* `relative` puts the drawing ABOVE the blob (an absolutely positioned SVG
            otherwise paints over a static image), so the gold sits behind the face. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/drawings/guide_logo.png" alt="" className="relative w-full h-full object-contain" />
      </HoverBlob>
    </Link>
  );
}

export function Sidebar() {
  return (
    <>
      {/* Phone: logo + text menu */}
      <div className="flex lg:hidden items-center gap-3 px-4 pt-4 pb-2">
        <Link href="/" className="block" style={{ width: "2.5rem" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/drawings/guide_logo.png" alt="Field Guide to Thinking for Ourselves" className="w-full h-auto" />
        </Link>
        <nav
          className="ml-auto flex flex-wrap justify-end gap-x-4 gap-y-1"
          style={{ fontFamily: "var(--font-lato)", fontSize: "0.85rem", fontWeight: 700 }}
        >
          <Link href="/about/" className="hover:text-accent transition-colors">about</Link>
          <Link href="/contributors/" className="hover:text-accent transition-colors">contributors</Link>
        </nav>
      </div>

      {/* Desktop: the drawings */}
      <aside className="fg-sidebar hidden lg:flex lg:row-span-2">
        <Logo />

        <Link href="/about/" className="fg-sidebar-item fg-mouse" aria-label="About">
          <HoverBlob color={BLUE} blobIndex={0} label="about" blobStyle={MOUSE_BLOB} labelStyle={LABEL_RIGHT}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/drawings/about_mouse.png" alt="" className="w-full h-full object-contain" />
          </HoverBlob>
        </Link>

        <Link href="/contributors/" className="fg-sidebar-item fg-face" aria-label="Contributors">
          <HoverBlob color={PURPLE} blobIndex={1} label="contributors" blobStyle={FACE_BLOB} labelStyle={LABEL_BELOW}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/drawings/contributors_face.png" alt="" className="w-full h-full object-contain" />
          </HoverBlob>
        </Link>

        <DrivableDrawing
          src="/drawings/gumdrop_red.png"
          size="2.5rem"
          initialLeft="calc(50% - 1.25rem)"
          initialBottom="2.5rem"
          label="mischief"
          labelColor={RUST}
        />
      </aside>
    </>
  );
}
