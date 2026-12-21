// The guide's list of remarks (and, on desktop, the tree/timeline "fork" of them)
// lived here from 2026-12-02 until the magazine redesign (Allegra, 2026-12-21), when
// it was retired. Old links land here and are forwarded to the front page.
// GitHub Pages can't send a real 301, so this is an instant <meta refresh> (which
// Google treats as a permanent redirect) plus a canonical link, both in the static
// HTML: the blog's own stubs do the same (blog/app/field-guide/page.tsx).
export const metadata = {
  alternates: { canonical: "/" },
  robots: { index: false, follow: true },
};

export default function Moved() {
  return (
    <main className="page-frame pt-8">
      <meta httpEquiv="refresh" content="0; url=/" />
      {/* A plain <a>, not <Link>: this page exists only for visitors arriving from old
          links, and a full load is what the meta refresh does anyway. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/">Go to the front page</a>
    </main>
  );
}
