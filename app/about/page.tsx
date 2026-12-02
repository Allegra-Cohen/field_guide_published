import { Sidebar } from "@/app/components/Sidebar";
import { renderMarkdownFile } from "@/lib/field-guide";
import { EmailSignup } from "@/app/components/EmailSignup";
import { CornerGumdrop } from "@/app/components/Gumdrop";

// The About page: the home page's whole old intro (Allegra, 2026-12-01), from
// app/about/about.md, under "Welcome to the Guide!", with the signup on the right.
export const metadata = { title: "About", alternates: { canonical: "/about/" } };

export default function AboutPage() {
  // First-party Markdown rendered at build time, as on the home page.
  const html = renderMarkdownFile("app/about/about.md");
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[var(--left-col)_minmax(0,1fr)_var(--right-col)] min-h-screen">
      <Sidebar />
      {/* THE BLOG'S MARGINS (Allegra, 2026-12-01): the blog's text starts a quarter of the
          way across the window (its grid's 25% first column, plus px-6) and runs to the
          right column less pr-12. The sidebar here is narrower than 25%, so the left
          padding makes up the difference rather than the sidebar's column changing.
          Then cut by a third, then halved again (Allegra, 2026-12-01): the full blog
          margin looked too wide next to this sidebar. */}
      <main className="py-8 px-6 lg:py-16 lg:pr-12 lg:pl-[calc((25vw-var(--left-col)+1.5rem)*1/3)]">
        <h1 style={{ fontFamily: "var(--font-lato)", marginTop: "clamp(0.5rem, 1.5vw, 2rem)" }}
            className="text-4xl font-bold mb-8">
          Welcome to the Guide!
        </h1>
        <div className="fg-intro" dangerouslySetInnerHTML={{ __html: html }} />
      </main>
      {/* The signup, in the right-hand column like the blog's: same Google Form, one list. */}
      <div className="fg-signup-small self-start lg:mt-40 mt-8 mb-16 mx-auto lg:mx-0 w-1/2 lg:w-auto lg:pr-6">
        <EmailSignup label="Get notified about new entries" />
      </div>
      <CornerGumdrop />
    </div>
  );
}
