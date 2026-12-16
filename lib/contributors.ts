// The Guide's contributors, for /contributors (Allegra, 2026-12-01: pictures and names
// for now; each will link to a spotlight interview later — ROADMAP step 6). Until then
// a name links wherever the contributor chooses.
//
// `picture` and `pictureHover` are a pair drawn to the same frame: hovering swaps one
// for the other (the blog's About-page headshot joke, components/Headshot.tsx).
//
// ADDING A CONTRIBUTOR (the same treatment for everyone):
//   1. Two drawings: their picture, and the hover joke version, on transparent PNGs.
//   2. Crop BOTH to the same box (the two drawings' combined ink), so they line up when
//      one swaps for the other, and shrink to 600px wide. Allegra's were cropped this
//      way from the blog's headshots.
//   3. Save as public/contributors/<firstname>.png and <firstname>_silly.png. A
//      re-drawn picture gets a NEW filename, or browsers keep showing the cached one.
//   4. Add an entry below: name, their guide handle (so their chips in the reader
//      land on them here), a role line if any, where the name links (their own page for now; their
//      spotlight interview later), and the two pictures. Order here = order on the page.
//   No hover version? Leave out `pictureHover` and the picture just sits still.

export type Contributor = {
  name: string;
  /** Their `users.handle` in the guide — the name on their byline and summary chips
   *  in the reader. Lowercased, it is the anchor here (`/contributors/#allegra`) that
   *  those chips link to (reader/src/components/ContributorChip.tsx). */
  handle: string;
  /** A line under the name, e.g. "Editor". Optional. */
  role?: string;
  /** Where the name links. Optional: a linked name gets the "opens elsewhere" icon,
   *  an unlinked one is plain text. */
  href?: string;
  picture: string;
  pictureHover?: string;
};

export const CONTRIBUTORS: Contributor[] = [
  {
    name: "Allegra A. Beal Cohen",
    handle: "Allegra",
    role: "Editor",
    href: "https://www.seewhatuthink.com/about",
    // Cropped from the blog's headshot.png / headshot_silly.png (to both drawings'
    // combined ink, so they still line up) and shrunk to 600px wide.
    picture: "/contributors/allegra.png",
    pictureHover: "/contributors/allegra_silly.png",
  },
];
