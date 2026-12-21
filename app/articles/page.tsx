import { getFieldGuideEntries } from "@/lib/field-guide";
import { OpenIcon } from "@/app/components/OpenIcon";
import { CornerMischief } from "@/app/components/Mischief";
import { CATEGORY_LABELS, LIST_ORDER, ruleColour } from "@/lib/categories";

// ARTICLES (Allegra, 2026-12-21): every post, in the guide's sections. This is the old
// /guide/ page's phone list (each section's name and description, then its posts),
// now shown at every width; the desktop tree/timeline it used to swap to is retired.
// At the top, a nav of the four sections, each its name + ">" and its description
// (Allegra's mockup, 2026-12-21); each jumps to its section below, which now shows
// only its name, then its posts (the description lives in the nav).
// No visible title: the purple "Articles" in the menu says where you are (as on
// /contributors/). Names, descriptions and colours: lib/categories.ts.
export const metadata = { title: "Articles", alternates: { canonical: "/articles/" } };

export default function ArticlesPage() {
  const entries = getFieldGuideEntries();
  return (
    <>
      <main className="page-frame pb-12">
        <h1 className="sr-only">Articles</h1>
        <nav className="articles-nav" aria-label="Sections">
          {LIST_ORDER.map((c) => (
            <a key={c} href={`#${c}`} className="articles-nav-item">
              <span className="articles-nav-name">
                {/* A name may wrap, but its last word and the chevron never part. A
                    small chevron in place of the mockup's ">" placeholder. */}
                {CATEGORY_LABELS[c].name.split(" ").slice(0, -1).join(" ")}{" "}
                <span className="articles-nav-tail">
                  {CATEGORY_LABELS[c].name.split(" ").at(-1)}
                  <svg className="articles-nav-chevron" viewBox="0 0 10 16" aria-hidden="true" focusable="false">
                    <path d="M2 2l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </span>
              <span className="articles-nav-about">{CATEGORY_LABELS[c].about}</span>
            </a>
          ))}
        </nav>
        {/* Every note is Markdown the curator wrote, rendered at build time. Titles are
            PLAIN ANCHORS, not next/link: the reader is a separate static build. */}
        <div className="fg-remark-sections">
          {LIST_ORDER.map((c) => {
            // `i` is the post's place in the WHOLE guide (oldest first), which picks
            // its colour, so a post keeps its colour wherever it's listed.
            const posts = entries.map((e, i) => ({ e, i })).filter(({ e }) => e.category === c);
            return (
              <section key={c} id={c} className="fg-remark-section">
                <h2 className="fg-section-label">{CATEGORY_LABELS[c].name}</h2>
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
      </main>
      <CornerMischief />
    </>
  );
}
