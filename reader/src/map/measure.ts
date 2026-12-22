// Label heights for layout.ts, measured in the real font: the reader's diagram label
// font (viewer.css .tp-box-label: --reader-font-sans, bold, 13px, line-height 1.15 ≈
// 15px). Was Arvo until 2026-12-22, when Allegra chose the articles' diagram font.
// Greedy word wrap, the way the browser wraps; a word
// wider than the line is broken, as the reader's labels are.
const FONT = "700 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" // = --reader-font-sans
export const LABEL_LINE = 15
const ctx = document.createElement('canvas').getContext('2d')!

export function labelHeight(label: string, widthPx: number): number {
  ctx.font = FONT
  const space = ctx.measureText(' ').width
  let lines = 1, line = 0
  for (const word of label.split(/\s+/)) {
    const w = ctx.measureText(word).width
    if (line === 0) line = w
    else if (line + space + w <= widthPx) line += space + w
    else { lines++; line = w }
    while (line > widthPx) { lines++; line -= widthPx }
  }
  return lines * LABEL_LINE
}
