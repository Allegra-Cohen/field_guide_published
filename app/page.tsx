import Link from "next/link";
import { HoverBlob } from "@/app/components/HoverBlob";
import { VisitCounter } from "@/app/components/VisitCounter";
import { GameButton } from "@/app/components/GameButton";
import { SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, OG_IMAGE } from "@/lib/site";

/* ── The splash page (Allegra, 2026-12-02) ─────────────────────────────────────
 * The title, and the three ways into the site — copied from the blog's landing page
 * (blog/app/page.tsx), with this site's drawings: the guide's head at the apex, the
 * mouse (about) and the face (contributors) under it. Nothing else: no sidebar, no
 * subscribe button, no gumdrop. Nothing in the sidebar links back here; the logo
 * there goes to /guide/.
 *
 * The labels are always shown, because this page's job is to name the destinations.
 * The blob colours are the sidebar's. Sizes live in globals.css under `.landing-*`.
 */

export const metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [OG_IMAGE],
  },
};

/** One drawing, its blob, and its name underneath. */
function Destination({ href, src, label, color, blobIndex, ratio, artClass }: {
  href: string;
  src: string;
  label: string;
  color: string;
  blobIndex: number;
  /** The file's own width/height, so the box matches the drawing and the blob
   *  stretched over it isn't distorted. */
  ratio: string;
  artClass: string;
}) {
  return (
    <Link href={href} className="landing-item">
      <span className={`landing-art ${artClass}`} style={{ aspectRatio: ratio }}>
        <HoverBlob color={color} blobIndex={blobIndex}>
          {/* `relative` puts the drawing above the blob (Sidebar.tsx's note). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="relative w-full h-full object-contain" />
        </HoverBlob>
      </span>
      <span className="landing-label" style={{ color }}>{label}</span>
    </Link>
  );
}

export default function SplashPage() {
  return (
    <main className="landing">
      <VisitCounter />
      {/* Two lines, broken after "Ourselves". */}
      <h1 className="landing-title">
        The Field Guide to Thinking for Ourselves<br />in the Age of AI
      </h1>

      {/* The current seasonal game, if one is running (lib/seasonal.ts). */}
      <GameButton />

      {/* The triangle: the guide at the apex, the other two below it. A <nav> because
          on this page these three links are the entire navigation. */}
      <nav className="landing-triangle" aria-label="Sections">
        <Destination href="/guide/" src="/drawings/guide_logo.png" label="guide"
                     color="#fca20a" blobIndex={2} ratio="392 / 640" artClass="landing-apex" />
        <div className="landing-base">
          <Destination href="/about/" src="/drawings/about_mouse.png" label="about"
                       color="#4287f5" blobIndex={0} ratio="1064 / 866" artClass="landing-foot" />
          <Destination href="/contributors/" src="/drawings/contributors_face.png" label="contributors"
                       color="#6e00b2" blobIndex={1} ratio="328 / 479" artClass="landing-foot" />
        </div>
      </nav>
    </main>
  );
}
