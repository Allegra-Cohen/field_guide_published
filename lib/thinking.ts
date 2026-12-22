import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { renderMarkdown } from "./field-guide";
import { CONTRIBUTORS } from "./contributors";

// WHAT WE'RE THINKING: the front page's short, frequent posts, also copied to the
// Guide's Substack by hand (Allegra, 2026-12-22). One Markdown file per post in
// app/thinking/ (any file name; never a route, like app/entries/):
//
//   ---
//   date: 2026-12-22
//   author: Allegra          (a contributor's handle, lib/contributors.ts; optional)
//   ---
//   A few sentences. **Bold**, _italics_ and [links](https://…) work.
//
// The front page shows the newest few. Nothing is ever deleted to make room.
const dir = path.join(process.cwd(), "app/thinking");

export type ThinkingPost = {
  slug: string;
  date: string;             // YYYY-MM-DD
  /** The contributor's handle (the chip's label) and their spot on /contributors/. */
  author: { handle: string; anchor: string } | null;
  html: string;
};

export function getThinkingPosts(): ThinkingPost[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      // gray-matter reads an unquoted date as a Date.
      const date = data.date instanceof Date
        ? data.date.toISOString().slice(0, 10) : String(data.date ?? "");
      const who = typeof data.author === "string"
        ? CONTRIBUTORS.find((c) => c.handle.toLowerCase() === data.author.toLowerCase())
        : undefined;
      return {
        slug: f.replace(/\.md$/, ""),
        date,
        author: who ? { handle: who.handle, anchor: `/contributors/#${who.handle.toLowerCase()}` } : null,
        html: renderMarkdown(content),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));
}
