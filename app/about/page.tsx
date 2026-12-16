import { Sidebar } from "@/app/components/Sidebar";
import { renderMarkdownFile } from "@/lib/field-guide";
import { CornerGumdrop } from "@/app/components/Gumdrop";

// The About page: the home page's whole old intro (Allegra, 2026-12-01), from
// app/about/about.md, under "Welcome to the Guide!", with the signup on the right.
export const metadata = { title: "About", alternates: { canonical: "/about/" } };

export default function AboutPage() {
  // First-party Markdown rendered at build time, as on the home page.
  const html = renderMarkdownFile("app/about/about.md");
  return (
    <div className="grid grid-cols-1 max-lg:content-start lg:grid-cols-[var(--left-col)_minmax(0,1fr)_var(--right-col)] min-h-screen">
      <Sidebar />
      {/* THE BLOG'S MARGINS (Allegra, 2026-12-01): the blog's text starts a quarter of the
          way across the window (its grid's 25% first column, plus px-6) and runs to the
          right column less pr-12. The sidebar here is narrower than 25%, so the left
          padding makes up the difference rather than the sidebar's column changing.
          Then cut by a third, then halved again (Allegra, 2026-12-01): the full blog
          margin looked too wide next to this sidebar. */}
      <main className="pt-2 pb-8 px-6 lg:py-12 lg:pr-12 lg:pl-[calc((25vw-var(--left-col)+1.5rem)*1/3)]">
        <h1 style={{ fontFamily: "var(--font-arvo)", marginTop: "clamp(0.5rem, 1.5vw, 2rem)" }}
            className="text-4xl font-bold mb-8">
          Welcome to the Guide!
        </h1>
        <div className="fg-intro" dangerouslySetInnerHTML={{ __html: html }} />
      </main>
      <CornerGumdrop />
    </div>
  );
}
