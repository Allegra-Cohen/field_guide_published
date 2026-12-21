import Link from "next/link";
import { VisitCounter } from "@/app/components/VisitCounter";
import { OpenIcon } from "@/app/components/OpenIcon";
import { CornerMischief } from "@/app/components/Mischief";
import { getFieldGuideEntries } from "@/lib/field-guide";
import { diagramCrop } from "@/lib/thumbCrop";
import { SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, OG_IMAGE } from "@/lib/site";

/* ── The splash page, as a magazine front (Allegra's mockup, 2026-12-21) ──────────
 * Under the masthead (layout.tsx; the seasonal game button lives in its menu bar):
 * THE LATEST (the newest entry: its drawn preview card on the left, cropped to its
 * diagram (lib/thumbCrop.ts); its title and note on the right), then SPOTLIGHTS and
 * WHAT WE'RE READING side by side. Those two are empty frames for now: there is no
 * spotlight yet, and the reading feed is still being designed (MAGAZINE_PLAN.md).
 * Replaces the 2026-12-02 splash (title + triangle of drawings). Sizes: `.front-*`
 * in globals.css.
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

async function Latest() {
  // getFieldGuideEntries is oldest first; the newest that has a way in.
  const latest = getFieldGuideEntries().filter((e) => e.href).at(-1);
  if (!latest?.href) return null;
  // Cropped to the card's diagram (lib/thumbCrop.ts): the box takes the crop's shape,
  // and the whole card is scaled and shifted inside it. Percent margins are of the
  // box's WIDTH, top included, which is why both offsets divide by c.w.
  const card = `${latest.href}preview-card.png`;
  const c = await diagramCrop(card.replace(/^\//, ""));
  return (
    <section className="front-section front-latest">
      <h2 className="front-heading">The Latest</h2>
      {/* The post's own drawn link-preview card (export_guide.py writes one per post). */}
      <div className="front-latest-body">
        <Link href={latest.href} className="front-thumb" tabIndex={-1} aria-hidden="true"
              style={{ aspectRatio: `${c.w} / ${c.h}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card} alt="" style={{
            width: `${(c.width / c.w) * 100}%`,
            marginLeft: `${(-c.x / c.w) * 100}%`,
            marginTop: `${(-c.y / c.w) * 100}%`,
          }} />
        </Link>
        <div>
          {/* The site's "open this" icon, as on the old guide list (OpenIcon.tsx). */}
          <Link href={latest.href} className="front-latest-title">
            {latest.title}<OpenIcon />
          </Link>
          <div className="front-latest-intro" dangerouslySetInnerHTML={{ __html: latest.html }} />
        </div>
      </div>
    </section>
  );
}

export default function FrontPage() {
  return (
    <>
      <VisitCounter />
      <main className="page-frame front">
        <Latest />

        <div className="front-pair">
          <section className="front-section">
            <h2 className="front-heading">Spotlights</h2>
            {/* Empty until the first spotlight exists. */}
            <div className="front-box front-spotlight" />
          </section>
          <section className="front-section">
            <h2 className="front-heading">What We&rsquo;re Reading</h2>
            {/* Empty until the feed is designed. */}
            <div className="front-box front-reading" />
          </section>
        </div>
      </main>
      <CornerMischief />
    </>
  );
}
