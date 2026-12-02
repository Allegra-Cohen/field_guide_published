import { getFieldGuideEntries } from "@/lib/field-guide";
import { Sidebar } from "@/app/components/Sidebar";
import { VisitCounter } from "@/app/components/VisitCounter";
import { OpenIcon } from "@/app/components/OpenIcon";
import { Fork } from "@/app/components/Fork";
import { ActionButtons } from "@/app/components/ActionButtons";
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
    <div className="grid grid-cols-1 lg:grid-cols-[var(--left-col)_minmax(0,1fr)] min-h-screen relative overflow-clip">
      <Sidebar />
      <VisitCounter />
      {/* Left padding: the SAME as /about and /contributors (Allegra, 2026-12-02), so
          the title starts the same distance from the sidebar on all three pages. */}
      <main className="py-8 px-6 lg:py-12 lg:pr-8 lg:pl-[calc((25vw-var(--left-col)+1.5rem)*1/3)]">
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
          {/* Wide screens: the fork. Phones and narrow windows: the list below. */}
          <div className="hidden lg:block"><Fork entries={entries} /></div>
          <ul className="fg-remark-list">
            {entries.map((entry) => (
              <li key={entry.slug} className="fg-remark">
                <h2 className="fg-remark-title">
                  {entry.href ? (
                    <a className="fg-remark-link" href={entry.href}>{entry.title}<OpenIcon /></a>
                  ) : (
                    entry.title
                  )}
                </h2>
                <div className="fg-remark-note" dangerouslySetInnerHTML={{ __html: entry.html }} />
              </li>
            ))}
          </ul>
          </>
        )}
      </main>
      {/* The Subscribe button (which slides the signup form open). On wide screens PINNED to the window's bottom-right corner, so the
          fork can't push them off the screen (Allegra, 2026-12-01); they sit over the
          trunk, which runs behind them. On phones, at the end of the page. */}
      <div className="fg-actions-dock px-6 pt-8 pb-9 lg:p-0">
        <ActionButtons />
      </div>
    </div>
  );
}
