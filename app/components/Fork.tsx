"use client";

import { useState } from "react";
import type { Category, FieldGuideEntry } from "@/lib/field-guide";
import { handLine } from "@/lib/handLine";
import { OpenIcon } from "./OpenIcon";
import { ART_H, ART_W, BRANCH_ENDS, BRANCH_JOINS, FORK_ACROSS, JOIN_Y, LANES, TRUNK } from "@/lib/forkGeometry";

// THE FORK: the remark list as a tree, desktop only (≥1024px; phones keep the list).
// Allegra's mockups, 2026-12-01; plan in field_guide/development/FORK_LIST_PLAN.md.
//
// ON ITS SIDE, LIKE A TIMELINE (Allegra, 2026-12-02): the same tree as before (the
// wide-spread tines, the coloured knot) turned a quarter clockwise. The handle runs LEFT
// off the page, behind the sidebar's drawings; the three tines run RIGHT off the page.
// The knot drawing is splash_fork_knot.png turned (splash_fork_knot_h.png, 325×1031);
// every line outside the knot is drawn (lib/handLine.ts), so there's no seam on a curve.
// All the geometry is still measured on the UPRIGHT drawing (lib/forkGeometry.ts); one
// SVG transform (ROTATE below) lays the drawn lines on their side to match.
//
// THE TINES SPREAD to three lanes down the fork box: each drawn line leaves the knot at
// the drawing's own angle, SWERVES out to its lane, then runs straight right. The knot
// sits on the MIDDLE lane, so that tine goes nearly straight. Every branch's label and
// posts sit UNDER its tine (upright, they were to its right: a quarter turn clockwise
// takes "right of" to "below"), starting where the swerve ends. Foundation sits under
// the handle, left of the knot.
//
// WHY NOT just rotate the old layout with CSS: the words would turn too. Only the
// drawing turns; the text is placed from the turned geometry and stays level.
//
// A POST: bold title with a coloured rule down its left, then the open icon. Clicking
// the TITLE slides its note open underneath (tinted paler than its rule); the posts
// below it move down. One note open at a time. The ICON (and "Read" in the note) is the
// link into the guide — the title can't be both.

// GEOMETRY: lib/forkGeometry.ts. On the page, one unit is `--fu` px (the fork box's
// height over FORK_ACROSS, set in globals.css), and the knot's left edge is `--knot-x`.
const u = (n: number) => `calc(${n.toFixed(1)} * var(--fu))`;
const ART_TOP = LANES[1] - BRANCH_ENDS[1].x; // the knot on the middle lane
// HOW LONG EACH TINE'S CURVE IS: 500 units, all three. A curve that only ever eases
// toward straight (as the drawing's tines do) needs ~800 to reach the outer lanes,
// which was too long (Allegra, 2026-12-01), so this one swings out a little first.
const SWERVE_OVER = 500;

// handLine draws a line along x, wobbling in y. Upright, a TRANSPOSE stood the lines up;
// on its side, `ROTATE` maps handLine's (along, across) to the turned drawing's
// (ART_H − along, across): "up" off the upright drawing becomes "right", "down" becomes
// "left", and across stays across (now down the page).
const ROTATE = `matrix(-1 0 0 1 ${ART_H} 0)`;
const REACH = 20000; // far enough to leave any page; the page grid clips it
const TINE_PATHS = BRANCH_ENDS.map((b, i) => handLine({
  x0: JOIN_Y, y: BRANCH_JOINS[i], thickness: b.t, dir: -1, length: REACH, seed: 21 + 10 * i,
  swerve: { dx: LANES[i] - ART_TOP - BRANCH_JOINS[i], slope: b.slope, over: SWERVE_OVER },
}));
const HANDLE_PATH = handLine({
  x0: ART_H - 3, y: TRUNK.x, thickness: TRUNK.t, dir: 1, length: REACH, seed: 11,
  swerve: { dx: -12, slope: TRUNK.slope, over: 120 },
});

const GAP = "0.5em"; // between a line and the words under it

// The three branches: under their tines, from where the swerve ends to the box's right
// edge (absolute, in their lanes). Foundation: IN THE PAGE'S FLOW under the handle, so
// opening its notes makes the page longer — positioned absolutely it could grow past
// the page's clipped bottom edge, where nobody could scroll to it.
const BRANCH_LEFT = `calc(var(--knot-x) + ${u(ART_H + SWERVE_OVER - JOIN_Y)} + 1em)`;
const under = (lane: number, t: number) => `calc(${u(lane + t * 0.75)} + ${GAP})`;
const PLACE: Record<Category, React.CSSProperties> = {
  information: { left: BRANCH_LEFT, top: under(LANES[0], BRANCH_ENDS[0].t) },
  coordination: { left: BRANCH_LEFT, top: under(LANES[1], BRANCH_ENDS[1].t) },
  "human-condition": { left: BRANCH_LEFT, top: under(LANES[2], BRANCH_ENDS[2].t) },
  foundational: { position: "relative", marginTop: under(ART_TOP + TRUNK.x, TRUNK.t),
    maxWidth: "calc(var(--knot-x) - 1.5em)" },
};
// Each branch's name, and the line that slides open under it when it's clicked — the
// same dropdown as a post's note (Allegra's words, 2026-12-01).
const LABELS: Record<Category, { name: string; about: string }> = {
  information: { name: "Information", about: "How we learn and understand complicated problems." },
  coordination: { name: "Coordination", about: "How we coordinate to solve problems." },
  "human-condition": { name: "Human condition", about: "How we relate to ourselves and others." },
  foundational: { name: "Foundation", about: "Vocabulary, theory and the foundations of cognition." },
};

// The Guide's palette (app/palette.css), cycled by the post's place in the whole guide
// (oldest first) — the same cycle as the phone list's `.fg-remark:nth-child`, so a post
// has the same colour in both.
const RULES = ["var(--guide-gold)", "var(--guide-crimson)", "var(--guide-green)",
  "var(--guide-purple)", "var(--guide-blue)"];

export function Fork({ entries }: { entries: FieldGuideEntry[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (key: string) => setOpen((o) => (o === key ? null : key));

  const colour = new Map(entries.map((e, i) => [e.slug, RULES[i % RULES.length]]));
  const byBranch = (c: Category) => entries.filter((e) => e.category === c);
  // Room under the BOTTOM tine for its label and posts (one line each), so they never
  // hang past the box. Foundation is in the flow and takes its own room.
  const lastLane = byBranch("human-condition").length;

  const branch = (c: Category) => {
    const posts = byBranch(c);
    return (
      <div key={c} className="fg-fork-branch" data-branch={c} style={PLACE[c]}>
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
                        the far edge. As inline text, the icon follows the last word.
                        THE LAST WORD AND THE ICON NEVER PART (2026-12-02): a wrapping
                        title used to leave the icon alone on its own line. The last word
                        is a second, hidden copy of the button inside a no-wrap span with
                        the icon; the first span carries the whole title for screen
                        readers (aria-label) and the keyboard. */}
                    {(() => {
                      const cut = e.short.lastIndexOf(" ");
                      const head = cut < 0 ? "" : e.short.slice(0, cut + 1);
                      const last = cut < 0 ? e.short : e.short.slice(cut + 1);
                      const press = () => setOpen(isOpen ? null : e.slug);
                      return (<>
                        <span role="button" tabIndex={0} className="fg-fork-title" aria-expanded={isOpen}
                              aria-label={e.short} title={e.title} onClick={press}
                              onKeyDown={(ev) => {
                                if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); press(); }
                              }}>
                          {head}
                        </span>
                        <span className="fg-fork-tail">
                          <span className="fg-fork-title" aria-hidden="true" aria-expanded={isOpen}
                                title={e.title} onClick={press}>{last}</span>
                          {e.href && (
                            <a className="fg-fork-open" href={e.href} aria-label={`Read ${e.title}`}>
                              <OpenIcon />
                            </a>
                          )}
                        </span>
                      </>);
                    })()}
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
      "--fork-across": FORK_ACROSS,
      // At least the box's own height; more if the bottom tine has many posts.
      minHeight: `max(var(--fork-h), calc(${u(LANES[2] + BRANCH_ENDS[2].t)} + ${lastLane + 1} * var(--fork-line) + 2em))`,
    } as React.CSSProperties}>
      <div className="fg-fork-art" style={{
        top: u(ART_TOP), width: u(ART_H), height: u(ART_W),
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/drawings/splash_fork_knot_h.png" alt="" className="fg-fork-img" />
        {/* The drawn lines, in the turned drawing's own units (viewBox = its size), so
            they match it at any size. They run far outside the box (overflow visible);
            the page grid clips them at the window's edges. */}
        <svg className="fg-fork-ext" viewBox={`0 0 ${ART_H} ${ART_W}`}
             preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {TINE_PATHS.map((d, i) => <path key={i} d={d} transform={ROTATE} />)}
          <path d={HANDLE_PATH} transform={ROTATE} />
        </svg>
      </div>
      {branch("information")}
      {branch("coordination")}
      {branch("human-condition")}
      {branch("foundational")}
    </div>
  );
}
