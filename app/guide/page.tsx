import { getFieldGuideEntries } from "@/lib/field-guide";
import { Sidebar } from "@/app/components/Sidebar";
import { VisitCounter } from "@/app/components/VisitCounter";
import { OpenIcon } from "@/app/components/OpenIcon";
import { Fork } from "@/app/components/Fork";
import { CATEGORY_LABELS, LIST_ORDER, ruleColour } from "@/lib/categories";
import { CornerMischief } from "@/app/components/Mischief";
import { SITE_NAME, SITE_TITLE, SITE_DESCRIPTION, OG_IMAGE } from "@/lib/site";

// The guide: the remark list. MOVED FROM THE BLOG's /field-guide (step 2.2 of the site
// split), then from this site's `/` to `/guide/` when the splash page took `/`
// (Allegra, 2026-12-02); the list itself is unchanged, the chrome around it is this
// site's own (Sidebar.tsx). Visits here and to the splash are counted
// (VisitCounter.tsx); no other page here is.

export const metadata = {
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/guide/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/guide/",
    images: [OG_IMAGE],
  },
};

export default function GuidePage() {
  const entries = getFieldGuideEntries();

  // `overflow-clip` on the grid: the fork's drawn lines run off the page's left and
  // right edges; this cuts them there instead of widening the page. `clip`, not
  // `hidden`, so the sidebar's position: sticky still works.
  return (
    <div className="grid grid-cols-1 max-fork:content-start fork:grid-cols-[var(--left-col)_minmax(0,1fr)] min-h-screen relative overflow-clip">
      <Sidebar switchAt="fork" />
      <VisitCounter />
      {/* Left padding: the SAME as /about and /contributors (Allegra, 2026-12-02), so
          the title starts the same distance from the sidebar on all three pages. */}
      <main className="pt-2 pb-8 px-6 fork:py-12 fork:pr-8 fork:pl-[calc((25vw-var(--left-col)+1.5rem)*1/3)]">
        {/* Plain ink on cream. The black header with the glowing laptop (2026-12-02) is
            shelved in development/laptop_glow/; the tree is horizontal now, so no line
            crosses the title. */}
        <h1
          style={{ fontFamily: "var(--font-arvo)", marginTop: "clamp(0.5rem, 1.5vw, 2rem)" }}
          className="text-4xl font-bold mb-8"
        >
          The Field Guide to Thinking for Ourselves in the Age of AI
        </h1>

        {/* No intro for now (Allegra, 2026-12-01): app/intro.md and getFieldGuideIntro()
            are kept, just not rendered. Every note below is Markdown the curator wrote,
            rendered at build time — no user input anywhere near it. */}

        {/* THE GUIDE'S OWN LIST, reproduced: same remarks, same order (oldest first,
            like RemarkList.tsx), title-as-link. PLAIN ANCHORS, not next/link: the viewer
            is a separate static build (see VIEWER in lib/field-guide.ts). */}
        {entries.length === 0 ? (
          <p style={{ color: "var(--accent-secondary)" }}>Nothing logged yet.</p>
        ) : (
          <>
          {/* Wide screens: the fork. */}
          <div className="hidden fork:block"><Fork entries={entries} /></div>
          {/* Phones and narrow windows: the list, in the fork's sections (Allegra,
              2026-12-07): each section's name and description, then its posts.
              Names, descriptions and colours come from lib/categories.ts, shared with
              the fork. */}
          <div className="fg-remark-sections">
            {LIST_ORDER.map((c) => {
              const posts = entries.map((e, i) => ({ e, i })).filter(({ e }) => e.category === c);
              return (
                <section key={c} className="fg-remark-section">
                  <h2 className="fg-section-label">{CATEGORY_LABELS[c].name}</h2>
                  <p className="fg-section-about">{CATEGORY_LABELS[c].about}</p>
                  {/* An empty section says so (Allegra, 2026-12-07); goes by itself once
                      a post is filed under it. */}
                  {posts.length === 0 && <p className="fg-coming-soon">Coming soon!</p>}
                  {posts.length > 0 && (
                    <ul className="fg-remark-list">
                      {posts.map(({ e: entry, i }) => (
                        <li key={entry.slug} className="fg-remark" style={{ borderLeftColor: ruleColour(i) }}>
                          <h3 className="fg-remark-title">
                            {entry.href ? (
                              <a className="fg-remark-link" href={entry.href}>{entry.title}<OpenIcon /></a>
                            ) : (
                              entry.title
                            )}
                          </h3>
                          <div className="fg-remark-note" dangerouslySetInnerHTML={{ __html: entry.html }} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
          </>
        )}
      </main>
      {/* Subscribe is top-right now (Sidebar.tsx); the gumdrop has the corner. */}
      <CornerMischief switchAt="fork" />
    </div>
  );
}
