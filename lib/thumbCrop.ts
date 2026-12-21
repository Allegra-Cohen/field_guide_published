import path from "node:path";
import sharp from "sharp";

/* The front page's thumbnail (app/page.tsx) is a post's link-preview card
 * (public/read/<name>/preview-card.png, 2400 x 1260, drawn by export_guide.py) cropped
 * to its diagram, so the drawing fills the space (Allegra, 2026-12-21). Each card's
 * diagram sits at a different size and place on the cream, so the crop is measured
 * from the PNG at build time, not fixed in CSS.
 *
 * Every card prints the post's title under the diagram: the diagram's ink ends by
 * y = 1003 and the title starts at y = 1083 on all of them, so only rows above
 * TITLE_TOP are searched. */
const TITLE_TOP = 1043;
const PAD = 24; // px of cream kept around the ink, in the card's own pixels
const INK = 25; // how far from the background colour counts as ink (0–255 grey)

export type Crop = { w: number; h: number; x: number; y: number; width: number; height: number };

/** The diagram's box on a card, padded. `width`/`height` are the whole card's. */
export async function diagramCrop(publicPath: string): Promise<Crop> {
  const file = path.join(process.cwd(), "public", publicPath);
  const { data, info } = await sharp(file).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const at = (x: number, y: number) => data[y * width + x];
  const bg = at(5, Math.floor(height / 2));
  let top = height, bottom = -1, left = width, right = -1;
  for (let y = 0; y < Math.min(TITLE_TOP, height); y++) {
    for (let x = 0; x < width; x++) {
      if (Math.abs(at(x, y) - bg) > INK) {
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (x < left) left = x;
        if (x > right) right = x;
      }
    }
  }
  if (bottom < 0) return { x: 0, y: 0, w: width, h: Math.min(TITLE_TOP, height), width, height };
  const x = Math.max(0, left - PAD), y = Math.max(0, top - PAD);
  const x2 = Math.min(width, right + 1 + PAD), y2 = Math.min(TITLE_TOP, bottom + 1 + PAD);
  return { x, y, w: x2 - x, h: y2 - y, width, height };
}
