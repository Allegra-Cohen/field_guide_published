import type { Category } from "./field-guide";

// What the guide's sections are called, and the colours its posts take: shared by the
// fork (components/Fork.tsx, wide screens) and the phone list (guide/page.tsx), so the
// two views name and colour everything the same. A plain module with no Node imports,
// so the fork (a client component) can import it.

/** Each section's name and its one-line description (Allegra's words, 2026-12-01). */
export const CATEGORY_LABELS: Record<Category, { name: string; about: string }> = {
  information: { name: "Information", about: "How we learn and understand." },
  coordination: { name: "Coordination", about: "How we coordinate to solve problems." },
  "human-condition": { name: "Human condition", about: "How we relate to ourselves and others." },
  foundational: { name: "Foundation", about: "Vocabulary, theory and the foundations of cognition." },
};

/** The order the phone list shows the sections in: Foundation first, then the
 *  fork's three tines top to bottom. */
export const LIST_ORDER: Category[] = ["foundational", "information", "coordination", "human-condition"];

/** The Guide's palette (app/palette.css), cycled by a post's place in the WHOLE guide
 *  (oldest first), so a post has the same colour in both views. */
const RULES = ["var(--guide-gold)", "var(--guide-crimson)", "var(--guide-green)",
  "var(--guide-purple)", "var(--guide-blue)"];
export const ruleColour = (index: number) => RULES[index % RULES.length];
