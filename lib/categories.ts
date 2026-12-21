import type { Category } from "./field-guide";

// What the guide's sections are called, and the colours its posts take, for the
// Articles page (app/articles/page.tsx). Once shared with the desktop tree/timeline
// "fork", retired 2026-12-21. A plain module with no Node imports.

/** Each section's name and its one-line description (Allegra's words; descriptions
 *  rewritten 2026-12-21 for the Articles page's section nav). */
export const CATEGORY_LABELS: Record<Category, { name: string; about: string }> = {
  foundational: { name: "Foundation", about: "If you’re new to thinking about AI and human agency, start here." },
  information: { name: "Information", about: "How we learn, think about problems, and make decisions with machines." },
  coordination: { name: "Coordination", about: "How we work together with each other and machines to solve problems." },
  "human-condition": { name: "Human condition", about: "What it says on the tin\u00a0:)" },
};

/** The order the sections are listed in: Foundation first, then the old fork's three
 *  tines top to bottom. */
export const LIST_ORDER: Category[] = ["foundational", "information", "coordination", "human-condition"];

/** The Guide's palette (app/palette.css), cycled by a post's place in the WHOLE guide
 *  (oldest first), so a post keeps its colour as others are added. */
const RULES = ["var(--guide-gold)", "var(--guide-crimson)", "var(--guide-green)",
  "var(--guide-purple)", "var(--guide-blue)"];
export const ruleColour = (index: number) => RULES[index % RULES.length];
