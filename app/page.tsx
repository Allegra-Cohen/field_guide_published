import Link from "next/link";
import { VisitCounter } from "@/app/components/VisitCounter";
import { OpenIcon } from "@/app/components/OpenIcon";
import { CornerMischief } from "@/app/components/Mischief";
import { GameButton } from "@/app/components/GameButton";
import { getFieldGuideEntries } from "@/lib/field-guide";
import { getThinkingPosts } from "@/lib/thinking";
import { diagramCrop } from "@/lib/thumbCrop";
import { SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, OG_IMAGE } from "@/lib/site";

/* ── The splash page, as a magazine front (Allegra's mockup, 2026-12-21) ──────────
 * Under the masthead (layout.tsx; the seasonal game button lives in its menu bar):
 * THE LATEST (the newest entry: its drawn preview card on the left, cropped to its
 * diagram (lib/thumbCrop.ts), or the entry's own `thumb:` picture; its title and note on the right), then SPOTLIGHTS and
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

/** How many posts the front page shows (Allegra: "three to four"). */
const THINKING_SHOWN = 4;

function ThinkingFeed() {
  const posts = getThinkingPosts().slice(0, THINKING_SHOWN);
  return (
    <ul className="front-thinking">
      {posts.map((p) => (
        <li key={p.slug} className="front-think">
          {/* The author's chip on the left (the reader's jade contributor chip,
              linking to their spot on /contributors/), the date small on the right
              (Allegra, 2026-12-22). */}
          <div className="front-think-meta">
            {p.author
              ? <Link href={p.author.anchor} className="contributor-chip">{p.author.handle}</Link>
              : <span />}
            <time dateTime={p.date}>{formatDate(p.date)}</time>
          </div>
          <div className="front-think-body" dangerouslySetInnerHTML={{ __html: p.html }} />
        </li>
      ))}
    </ul>
  );
}

/** "2026-12-22" -> "Dec 22, 2026", read as a calendar date (no time zone shift). */
function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US",
    { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

async function Latest() {
  // getFieldGuideEntries is oldest first; the newest that has a way in.
  const latest = getFieldGuideEntries().filter((e) => e.href).at(-1);
  if (!latest?.href) return null;
  // Cropped to the card's diagram (lib/thumbCrop.ts): the box takes the crop's shape,
  // and the whole card is scaled and shifted inside it. Percent margins are of the
  // box's WIDTH, top included, which is why both offsets divide by c.w.
  const card = `${latest.href}preview-card.png`;
  // An entry with its own `thumb:` picture shows that whole instead, uncropped.
  const c = latest.thumb ? null : await diagramCrop(card.replace(/^\//, ""));
  return (
    <section className="front-section front-latest">
      <h2 className="front-heading">The Latest</h2>
      {/* The entry's `thumb:`, or else the post's own drawn link-preview card
          (export_guide.py writes one per post). */}
      <div className={`front-latest-body${latest.thumb ? " front-latest-own" : ""}`}>
        <Link href={latest.href} className="front-thumb" tabIndex={-1} aria-hidden="true"
              style={c ? { aspectRatio: `${c.w} / ${c.h}` } : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={latest.thumb ?? card} alt="" style={c ? {
            width: `${(c.width / c.w) * 100}%`,
            marginLeft: `${(-c.x / c.w) * 100}%`,
            marginTop: `${(-c.y / c.w) * 100}%`,
          } : undefined} />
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
        {/* The seasonal game button, above The Latest (Allegra, 2026-12-22: moved here
            out of the masthead menu). */}
        <div className="front-game"><GameButton /></div>
        <Latest />

        <div className="front-pair">
          <section className="front-section">
            <h2 className="front-heading">Spotlights</h2>
            {/* A mystery contributor until the first real spotlight (Allegra, 2026-12-22). */}
            <div className="front-box front-spotlight">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/drawings/mystery.png" alt="A mystery contributor, face a question mark" />
              <p>
                The Guide has started recruiting contributors! Stay tuned for our first
                guest article in the new year.
              </p>
            </div>
          </section>
          <section className="front-section">
            {/* Short posts, newest first (lib/thinking.ts; Allegra, 2026-12-22: was
                "What We're Reading"). */}
            <h2 className="front-heading">What We&rsquo;re Thinking</h2>
            <ThinkingFeed />
          </section>
        </div>
      </main>
      <CornerMischief />
    </>
  );
}
