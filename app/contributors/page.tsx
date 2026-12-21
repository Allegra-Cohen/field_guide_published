import { Headshot } from "@/app/components/Headshot";
import { CONTRIBUTORS } from "@/lib/contributors";
import { CornerMischief } from "@/app/components/Mischief";

// Contributors: pictures and names for now (Allegra, 2026-12-01). The full page, with
// spotlight interviews, is ROADMAP step 6. The list lives in lib/contributors.ts.
export const metadata = { title: "Contributors", alternates: { canonical: "/contributors/" } };

export default function ContributorsPage() {
  return (
    <>
      {/* The same frame as /about (.page-frame, globals.css). */}
      <main className="page-frame pt-4 pb-8 lg:pt-8 lg:pb-12">
        {/* No visible title (Allegra, 2026-12-21): the purple "Contributors" in the
            menu says where you are. Kept for screen readers and search engines. */}
        <h1 className="sr-only">Contributors</h1>
        <ul className="fg-contributors">
          {CONTRIBUTORS.map((c) => (
            <li key={c.name} id={c.handle.toLowerCase()} className="fg-contributor">
              <Headshot src={c.picture} hoverSrc={c.pictureHover} alt={c.name} />
              {/* A name that links somewhere has a gold stroke under it (globals.css); one that doesn't
                  is plain text (Allegra, 2026-12-07). */}
              <div className="fg-contributor-text">
                {c.href
                  ? <a className="fg-contributor-name" href={c.href}>{c.name}</a>
                  : <span className="fg-contributor-name">{c.name}</span>}
                {c.role && <span className="fg-contributor-role">{c.role}</span>}
              </div>
            </li>
          ))}
        </ul>
      </main>
      <CornerMischief />
    </>
  );
}
