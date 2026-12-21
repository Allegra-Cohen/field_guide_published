import { DrivableDrawing } from "./DrivableDrawing";

// MISCHIEF: the drivable drawing pinned to the window's bottom-right, desktop only
// (phones have no arrow keys to drive it). The mouse from the About drawing, labelled
// "mischief" in the Guide's blue (Allegra, 2026-12-21; it was the red gumdrop,
// Gumdrop.tsx, since 2026-12-02). Click it, then steer with the arrow keys.
// The reader (/read/) is a separate build and keeps its own red gumdrop.

const BLUE = "#268eff"; // --guide-blue
const SIZE = "4rem"; // a square box; the wide mouse sits in it with object-fit: contain

/** Pinned to the window's bottom-right corner, on every page. `switchAt`: where the
 *  page's desktop layout starts; the old guide page's is `fork`. */
export function CornerMischief({ switchAt = "lg" }: { switchAt?: "lg" | "fork" }) {
  return (
    <div className={`fg-mischief-corner hidden ${switchAt === "fork" ? "fork:block" : "lg:block"}`}>
      <DrivableDrawing
        src="/drawings/about_mouse.png"
        size={SIZE}
        initialLeft="0"
        initialBottom="0"
        label="mischief"
        labelColor={BLUE}
      />
    </div>
  );
}
