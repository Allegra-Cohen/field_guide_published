"use client";

import { useEffect, useRef, useState } from "react";
import type { Category, FieldGuideEntry } from "@/lib/field-guide";
import { handLine } from "@/lib/handLine";
import { OpenIcon } from "./OpenIcon";
import { ART_H, ART_W, BRANCH_ENDS, BRANCH_JOINS, COLUMNS, FORK_W, JOIN_Y, TRUNK } from "@/lib/forkGeometry";

// THE FORK: the remark list as a tree, desktop only (≥1024px; phones keep the list).
// Allegra's mockups, 2026-12-01; plan in field_guide/development/FORK_LIST_PLAN.md.
//
// A TREE: the handle is the TRUNK, running DOWN off the bottom of the page; the three
// tines are BRANCHES running UP off the top. The drawing is splash_fork.png TRANSPOSED
// (so the top tine, information, lands on the LEFT), FLIPPED top-to-bottom, and
// TRIMMED TO THE COLOURED KNOT (the horizontal file's x 925–1249). Every line outside
// the knot is drawn (lib/handLine.ts), so there's no seam on a curve.
// File: public/drawings/splash_fork_knot.png, 1031×325.
//
// THE BRANCHES SPREAD to three even columns across the whole fork box (which spans the
// main and right columns of the page): each drawn line leaves the knot at the drawing's
// own angle, SWERVES out to its column, then runs straight up. The knot sits under the
// MIDDLE column, so that branch goes nearly straight up. Every branch's label and posts
// sit to the RIGHT of its line, in a third of the width. Foundation sits right of the
// trunk, just under the knot.
//
// A POST: bold title with a coloured rule down its left, then the open icon. Clicking
// the TITLE slides its note open underneath (tinted paler than its rule); the posts
// below it move down. One note open at a time. The ICON (and "Read" in the note) is the
// link into the guide — the title can't be both.

// GEOMETRY: lib/forkGeometry.ts (shared with the heading's coloured letters).
const pctFork = (u: number) => `${(u / FORK_W) * 100}%`; // a fork-box x, as %
const ART_LEFT = COLUMNS[1] - BRANCH_ENDS[1].x; // the knot under the middle column
// HOW TALL EACH BRANCH'S CURVE IS: 500 units, all three. A curve that only ever eases
// toward vertical (as the drawing's tines do) needs ~800 to reach the outer columns,
// which was too tall (Allegra, 2026-12-01), so this one swings out a little first.
const SWERVE_OVER = 500;

// handLine draws HORIZONTAL lines; `TRANSPOSE` swaps x and y to stand them up. So
// below, handLine's x is the distance down the page and its y is across.
const TRANSPOSE = "matrix(0 1 1 0 0 0)";
const REACH = 20000; // far enough to leave any page; the page grid clips it
const UP_PATHS = BRANCH_ENDS.map((b, i) => handLine({
  x0: JOIN_Y, y: BRANCH_JOINS[i], thickness: b.t, dir: -1, length: REACH, seed: 21 + 10 * i,
  swerve: { dx: COLUMNS[i] - ART_LEFT - BRANCH_JOINS[i], slope: b.slope, over: SWERVE_OVER },
}));
const DOWN_PATH = handLine({
  x0: ART_H - 3, y: TRUNK.x, thickness: TRUNK.t, dir: 1, length: REACH, seed: 11,
  swerve: { dx: -12, slope: TRUNK.slope, over: 120 },
});

const GAP = "0.9em"; // between a line and the words beside it

// The three branches: in their columns at the top of the fork box (absolute, over the
// room reserved for them). Foundation: IN THE PAGE'S FLOW under the knot, beside the
// trunk, so opening its notes makes the page longer — positioned absolutely it could
// grow past the page's clipped bottom edge, where nobody could scroll to it.
const PLACE: Record<Category, React.CSSProperties> = {
  information: { left: `calc(${pctFork(COLUMNS[0])} + ${GAP})`, top: 0 },
  coordination: { left: `calc(${pctFork(COLUMNS[1])} + ${GAP})`, top: 0 },
  "human-condition": { left: `calc(${pctFork(COLUMNS[2])} + ${GAP})`, top: 0 },
  foundational: { position: "relative", marginLeft: `calc(${pctFork(ART_LEFT + TRUNK.x)} + ${GAP})`,
    marginTop: "0.6em", width: "max-content", maxWidth: "none" },
};
// Each branch's name, and the line that slides open under it when it's clicked — the
// same dropdown as a post's note (Allegra's words, 2026-12-01).
const LABELS: Record<Category, { name: string; about: string }> = {
  information: { name: "Information", about: "How we learn and understand complicated problems." },
  coordination: { name: "Coordination", about: "How we coordinate to solve problems." },
  "human-condition": { name: "Human condition", about: "How we relate to ourselves and others." },
  foundational: { name: "Foundation", about: "Vocabulary, theory and the foundations of cognition." },
};

// THE "MORE BELOW" ARROW (Allegra, 2026-12-01): a hand-drawn purple arrow pointing
// down, on the left at the knot's height, shown only while Foundation runs past the
// bottom of the window — so people know to scroll. Clicking it scrolls Foundation into
// view. Placed in the drawing's box (so `top: 50%` is the knot's height); its `left` is
// a fork-box x (ARROW_X) converted to the drawing's box.
const ARROW_X = 0.08 * FORK_W;
const ARROW_LEFT = `${((ARROW_X - ART_LEFT) / ART_W) * 100}%`;

function DownArrow() {
  // Slightly wavering shaft and an uneven head, so it reads as drawn, not ruled.
  return (
    <svg viewBox="0 0 40 100" className="fg-more-svg" aria-hidden="true" focusable="false">
      <path d="M21 4 C 17 26, 24 48, 19 70 S 20 84, 20 92" />
      <path d="M8 76 C 13 82, 17 88, 20 94 C 24 87, 28 81, 33 74" />
    </svg>
  );
}

// The Guide's palette (app/palette.css), cycled by the post's place in the whole guide
// (oldest first) — the same cycle as the phone list's `.fg-remark:nth-child`, so a post
// has the same colour in both.
const RULES = ["var(--guide-gold)", "var(--guide-crimson)", "var(--guide-green)",
  "var(--guide-purple)", "var(--guide-blue)"];

export function Fork({ entries }: { entries: FieldGuideEntry[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (key: string) => setOpen((o) => (o === key ? null : key));

  // Is Foundation cut off by the bottom of the window? Re-checked on scroll, resize, and
  // whenever Foundation changes size (a note sliding open or shut).
  const foundationRef = useRef<HTMLDivElement>(null);
  const [cutOff, setCutOff] = useState(false);
  useEffect(() => {
    const el = foundationRef.current;
    if (!el) return;
    const check = () => setCutOff(el.getBoundingClientRect().bottom > window.innerHeight + 4);
    const frame = requestAnimationFrame(check);
    const sizes = new ResizeObserver(check);
    sizes.observe(el);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);
  const colour = new Map(entries.map((e, i) => [e.slug, RULES[i % RULES.length]]));
  const byBranch = (c: Category) => entries.filter((e) => e.category === c);
  // Room ABOVE the drawing for the longest of the three branches (label + posts, one
  // line each) plus the swerve. Foundation, below, is in the flow and takes its own room.
  const tineMax = Math.max(...(["information", "coordination", "human-condition"] as Category[])
    .map((c) => byBranch(c).length));

  const branch = (c: Category) => {
    const posts = byBranch(c);
    return (
      <div key={c} className="fg-fork-branch" style={PLACE[c]}
           ref={c === "foundational" ? foundationRef : undefined}>
        {/* The branch name opens its description, the same way a title opens its note.
            Shares the one `open` slot (key "branch:<category>"), so one thing is open at
            a time across the whole fork. */}
        <span role="button" tabIndex={0} className="fg-fork-label"
              aria-expanded={open === `branch:${c}`}
              onClick={() => toggle(`branch:${c}`)}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(`branch:${c}`); }
              }}>
          {LABELS[c].name}
        </span>
        <div className={`fg-fork-note-wrap${open === `branch:${c}` ? " open" : ""}`}
             aria-hidden={open !== `branch:${c}`}>
          <div className="fg-fork-note-clip">
            <div className="fg-fork-note fg-fork-about">{LABELS[c].about}</div>
          </div>
        </div>
        {posts.length > 0 && (
          <ul className="fg-fork-posts">
            {posts.map((e) => {
              const isOpen = open === e.slug;
              return (
                <li key={e.slug} className="fg-fork-item"
                    style={{ "--rule": colour.get(e.slug) } as React.CSSProperties}>
                  <div className="fg-fork-row">
                    {/* A span acting as a button, not a <button>: a button is an inline
                        BLOCK, so a wrapped title filled the width and pushed the icon to
                        the far edge. As inline text, the icon follows the last word. */}
                    <span role="button" tabIndex={0} className="fg-fork-title" aria-expanded={isOpen}
                          title={e.title} onClick={() => setOpen(isOpen ? null : e.slug)}
                          onKeyDown={(ev) => {
                            if (ev.key === "Enter" || ev.key === " ") {
                              ev.preventDefault();
                              setOpen(isOpen ? null : e.slug);
                            }
                          }}>
                      {e.short}
                    </span>
                    {e.href && (
                      <a className="fg-fork-open" href={e.href} aria-label={`Read ${e.title}`}>
                        <OpenIcon />
                      </a>
                    )}
                  </div>
                  {/* Always in the DOM; the grid row animates 0fr → 1fr, which is what
                      makes it SLIDE rather than pop. */}
                  <div className={`fg-fork-note-wrap${isOpen ? " open" : ""}`} aria-hidden={!isOpen}>
                    <div className="fg-fork-note-clip">
                      <div className="fg-fork-note">
                        {/* The reader's byline chip (jade pill, caps), one per author,
                            linking to their spot on /contributors — the same anchor the
                            reader's chips use (2026-12-02). */}
                        {e.authors.length > 0 && (
                          <p className="fg-chips">
                            {e.authors.map((a) => (
                              <a key={a} className="fg-chip" href={`/contributors/#${a.toLowerCase()}`}
                                 tabIndex={isOpen ? 0 : -1}>{a}</a>
                            ))}
                          </p>
                        )}
                        <div dangerouslySetInnerHTML={{ __html: e.html }} />
                        {e.href && (
                          <a className="fg-fork-read" href={e.href} tabIndex={isOpen ? 0 : -1}>
                            Read<OpenIcon />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="fg-fork" style={{
      "--tines-h": `calc(${tineMax + 1} * var(--fork-line) + 1em)`,
      // The swerve's height as a % of the fork box's WIDTH — which is what a CSS margin
      // percentage is measured against, so it scales with the drawing.
      "--swerve": pctFork(SWERVE_OVER - JOIN_Y),
      paddingBottom: "3em",
    } as React.CSSProperties}>
      {branch("information")}
      {branch("coordination")}
      {branch("human-condition")}
      <div className="fg-fork-art" style={{ marginLeft: pctFork(ART_LEFT) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/drawings/splash_fork_knot.png" alt="" className="fg-fork-img" />
        <button type="button" className={`fg-more${cutOff ? " show" : ""}`} style={{ left: ARROW_LEFT }}
                aria-label="More below: scroll down" tabIndex={cutOff ? 0 : -1}
                onClick={() => foundationRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })}>
          <DownArrow />
        </button>
        {/* The extensions: the drawing box's WIDTH sets their scale (`slice`, with a
            viewBox 1031 units wide), so they match the drawing at any size. */}
        <svg className="fg-fork-ext fg-fork-ext-up" viewBox={`0 ${-REACH} ${ART_W} ${REACH}`}
             preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
          {UP_PATHS.map((d, i) => <path key={i} d={d} transform={TRANSPOSE} />)}
        </svg>
        <svg className="fg-fork-ext fg-fork-ext-down" viewBox={`0 ${ART_H} ${ART_W} ${REACH}`}
             preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
          <path d={DOWN_PATH} transform={TRANSPOSE} />
        </svg>
      </div>
      {branch("foundational")}
    </div>
  );
}
