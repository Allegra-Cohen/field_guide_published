import { DrivableDrawing } from "./DrivableDrawing";

// The red "mischief" gumdrop, desktop only (phones have no arrow keys to drive it).
// MOVED OUT OF THE SIDEBAR (Allegra, 2026-12-02): on the home page it sits just left of
// the Subscribe button; on About and Contributors it is pinned to the window's
// bottom-right, as far in from the right edge as it used to sit from the left (centred
// in a --left-col-wide strip), which also leaves room for its "click to drive" hint.
// The Guide post pages (/read/) have their own gumdrop in the reader bundle; untouched.

const RUST = "#a53f2a";
const SIZE = "2.5rem";

/** The gumdrop in a SIZE box; whoever renders it decides where the box goes. */
function Drop() {
  return (
    <DrivableDrawing
      src="/drawings/gumdrop_red.png"
      size={SIZE}
      initialLeft="0"
      initialBottom="0"
      label="mischief"
      labelColor={RUST}
    />
  );
}

/** Inline, for the home page's Subscribe row. */
export function InlineGumdrop() {
  return (
    <span className="fg-gumdrop-inline hidden lg:inline-block">
      <Drop />
    </span>
  );
}

/** Pinned to the window's bottom-right corner (About, Contributors). */
export function CornerGumdrop() {
  return (
    <div className="fg-gumdrop-corner hidden lg:block">
      <Drop />
    </div>
  );
}
