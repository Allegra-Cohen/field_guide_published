import { renderMarkdownFile } from "@/lib/field-guide";
import { CornerMischief } from "@/app/components/Mischief";

// The About page: the home page's whole old intro (Allegra, 2026-12-01), from
// app/about/about.md, under "Welcome to the Guide!", in the page frame under the masthead (2026-12-21;
// the sidebar and the empty signup column are gone).
export const metadata = { title: "About", alternates: { canonical: "/about/" } };

export default function AboutPage() {
  // First-party Markdown rendered at build time, as on the home page.
  const html = renderMarkdownFile("app/about/about.md");
  return (
    <>
      <main className="page-frame pt-4 pb-8 lg:pt-8 lg:pb-12">
        <h1 style={{ fontFamily: "var(--font-arvo)", marginTop: "clamp(0.5rem, 1.5vw, 2rem)" }}
            className="text-4xl font-bold mb-8">
          Welcome to the Guide!
        </h1>
        <div className="fg-intro" dangerouslySetInnerHTML={{ __html: html }} />
      </main>
      <CornerMischief />
    </>
  );
}
