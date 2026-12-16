import { DrivableDrawing } from "./DrivableDrawing";

// The red "mischief" gumdrop, desktop only (phones have no arrow keys to drive it).
// MOVED OUT OF THE SIDEBAR (Allegra, 2026-12-02), and pinned to the window's
// bottom-right on every page (on the Guide page since 2026-12-07, when Subscribe moved
// to the top-right corner; it used to sit beside that button there), as far in from the right edge as it used to sit from the left (centred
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

/** Pinned to the window's bottom-right corner, on every page. `switchAt`: the page's
 *  phone/desktop switch (Sidebar.tsx); the guide page's is `fork`. */
export function CornerGumdrop({ switchAt = "lg" }: { switchAt?: "lg" | "fork" }) {
  return (
    <div className={`fg-gumdrop-corner hidden ${switchAt === "fork" ? "fork:block" : "lg:block"}`}>
      <Drop />
    </div>
  );
}
