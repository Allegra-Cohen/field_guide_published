import { Sidebar } from "@/app/components/Sidebar";
import { Headshot } from "@/app/components/Headshot";
import { CONTRIBUTORS } from "@/lib/contributors";
import { CornerGumdrop } from "@/app/components/Gumdrop";

// Contributors: pictures and names for now (Allegra, 2026-12-01). The full page, with
// spotlight interviews, is ROADMAP step 6. The list lives in lib/contributors.ts.
export const metadata = { title: "Contributors", alternates: { canonical: "/contributors/" } };

export default function ContributorsPage() {
  return (
    <div className="grid grid-cols-1 max-lg:content-start lg:grid-cols-[var(--left-col)_minmax(0,1fr)] min-h-screen">
      <Sidebar />
      {/* The SAME frame as /about: its top and left padding, so the heading sits in the
          same place on both pages. The pictures are indented further (globals.css). */}
      <main className="pt-2 pb-8 px-6 lg:py-12 lg:pr-12 lg:pl-[calc((25vw-var(--left-col)+1.5rem)*1/3)]">
        <h1 style={{ fontFamily: "var(--font-arvo)", marginTop: "clamp(0.5rem, 1.5vw, 2rem)" }}
            className="text-4xl font-bold mb-8">
          Contributors
        </h1>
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
      <CornerGumdrop />
    </div>
  );
}
