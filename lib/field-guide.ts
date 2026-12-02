import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeExternalLinks from "rehype-external-links";
import rehypeStringify from "rehype-stringify";

// Field guide entries are a RUNNING LIST, not posts: no per-entry route, no page of
// their own. Each is a short note about one remark in the guide. They are data read at
// build time, not pages.
//
// The list they render into is THE GUIDE'S OWN LIST, reproduced: the home page shows the
// same remarks in the same order as the viewer's front door (`RemarkList.tsx`), oldest
// at the top. What this site adds is the note under each title -- prose that exists only
// here, because it is about the remark rather than part of it.
//
// MOVED FROM THE BLOG (seewhatuthink.com/field-guide) in step 2.2 of the site split.
//
// They sit beside the page that renders them. That is colocation, which the App
// Router supports on purpose: only page.*, layout.* and route.* are special, so a
// file named the-cognitives.md is never a route.
const entriesDirectory = path.join(process.cwd(), "app/entries");

const introFile = path.join(process.cwd(), "app/intro.md");

// The viewer, and the names its `?open=` understands.
//
// `remarkSlugs.json` is written by hand in the FIELD GUIDE repo (`ui/src/`) and copied
// in here by export_guide.py, beside the payload. It maps name -> remark id, and the
// same file is compiled into the viewer's bundle — so a link built here and the lookup
// done there come from one source and cannot drift apart.
//
// WHY NAMES AT ALL: `?open=513523bd-2f86-4b73-90f2-5b72542e8cc7` is what a phishing link
// looks like. `?open=the-neurorights` says what it opens. The uuid form still works, so
// nothing already published goes dead.
//
// THE TRAILING SLASH IS LOAD-BEARING — see the note in page.tsx. It is part of VIEWER
// and the query goes after it.
// The reader lives on this site at /read/ (step 2.3 of the site split, 2026-12-01;
// before that, on the blog at /field-guide/read/). Published here by export_guide.py.
const VIEWER = "/read/";

const slugsFile = path.join(
  process.cwd(), "public", "read", "remarkSlugs.json");

/** Remark id -> name: `remarkSlugs.json` read backwards, since entries hold the id. */
function readRemarkNames(): Record<string, string> {
  if (!fs.existsSync(slugsFile)) return {};
  const byName: Record<string, string> = JSON.parse(fs.readFileSync(slugsFile, "utf8"));
  // Last one wins if a remark has two names. Keeping an old name alive beside a new one
  // is deliberate on the guide's side — both still resolve — but only one can be the
  // name NEW links use, and that is the later entry.
  return Object.fromEntries(Object.entries(byName).map(([name, id]) => [id, name]));
}

// THE AUTHORS come from the guide's PUBLISHED DATA, not from these entry files
// (Allegra, 2026-12-01): `read-graph.json`, which export_guide.py writes beside the
// viewer — here, from step 2.3 on, at public/read/. One `author` per remark today (the
// author's users.handle); a list is accepted too, for when there are several.
//
// MISSING FILE = NO CHIPS, not a failed build.
const graphFile = path.join(process.cwd(), "public", "read", "read-graph.json");

// The curator's handle BEFORE it was renamed to Allegra (2026-11-30). The payload
// published today predates the rename, so every remark says "curator"; shown as a chip
// that would read CURATOR. Hidden until the step 3 republish carries the real name, after
// which this matches nothing and can go.
const STALE_HANDLE = "curator";

function readAuthors(): Record<string, string[]> {
  if (!fs.existsSync(graphFile)) return {};
  const graph = JSON.parse(fs.readFileSync(graphFile, "utf8")) as {
    artifacts?: { id: string; author?: string | string[] | null }[];
  };
  return Object.fromEntries((graph.artifacts ?? []).map((a) => [
    a.id,
    (a.author == null ? [] : Array.isArray(a.author) ? a.author : [a.author])
      .filter((name) => name !== STALE_HANDLE),
  ]));
}

/** The fork's four branches (FORK_LIST_PLAN.md): the handle, then the three tines,
 *  top to bottom. Set per entry by `category:` in its frontmatter. */
export const CATEGORIES = ["foundational", "information", "coordination", "human-condition"] as const;
export type Category = (typeof CATEGORIES)[number];

export type FieldGuideEntry = {
  slug: string;
  title: string;
  /** The name on the fork, where space is tight: `short:` in the frontmatter, or the
   *  title when there isn't one. The list (phones) always shows the full title. */
  short: string;
  category: Category;
  /** Who wrote the remark, from the published data (see readAuthors). Empty when
   *  there's no payload yet or no `remark:`. */
  authors: string[];
  date: string;
  /** The id of the remark this note is about, from `remark:` in the frontmatter.
   *
   *  This is what makes the TITLE the way into the guide (`?open=<id>`), which is how
   *  the viewer's own list behaves. It replaced a link written by hand inside each
   *  note; those are gone, so a missing id means a title with no way in rather than a
   *  broken one -- hence null, and hence the page checking it. Ids come from the
   *  published payload, `read-graph.json`. */
  remark: string | null;
  /** Where the title links, or null when there is no `remark:` to link to.
   *
   *  Built here rather than in the page so the name lookup happens once, in the one
   *  place that already knows about `remarkSlugs.json`. */
  href: string | null;
  /** The entry body, already Markdown-rendered to HTML. */
  html: string;
};

// Same link behaviour as an MDX post: external links open in a new tab, internal
// ones (notably /field-guide/read/?open=<id> into the guide) are left alone,
// because rehype-external-links only matches hrefs that have a host.
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeExternalLinks, { target: "_blank", rel: ["noopener", "noreferrer"] })
  .use(rehypeStringify);

function renderMarkdown(body: string): string {
  return String(processor.processSync(body));
}

export function getFieldGuideEntries(): FieldGuideEntry[] {
  // The directory is allowed not to exist — there is no requirement that the guide
  // ever have entries, and readdirSync throws ENOENT rather than returning []. The
  // page has to render at zero either way, so this is the normal case, not a guard
  // against a mistake.
  if (!fs.existsSync(entriesDirectory)) return [];

  const remarkNames = readRemarkNames();
  const authorsById = readAuthors();

  const entries = fs
    .readdirSync(entriesDirectory)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const fileContents = fs.readFileSync(path.join(entriesDirectory, name), "utf8");
      const { data, content } = matter(fileContents);
      const slug = name.replace(/\.md$/, "");
      const remark = data.remark ? String(data.remark) : null;

      // THROWING HERE IS THE POINT. An unnamed remark doesn't break anything visibly —
      // the link would just carry a uuid, which works. So a forgotten name is invisible
      // at exactly the moment it could be fixed, and permanent once the post is out.
      // `next build` failing is the only thing that makes it a decision.
      //
      // The fix is one line in the field guide's ui/src/remarkSlugs.json, followed by a
      // rebuild and re-export — the name has to be in the bundle too, or the viewer
      // can't resolve it.
      if (remark && !remarkNames[remark]) {
        throw new Error(
          `field guide entry "${slug}" points at remark ${remark}, which has no name in `
          + `public/read/remarkSlugs.json.\n`
          + `Add one in the field guide repo (ui/src/remarkSlugs.json), then rebuild the `
          + `viewer and re-run export_guide.py.`
        );
      }

      // Throws for the same reason as above: an entry with no branch would simply be
      // missing from the fork, which nobody notices until a reader does.
      const category = String(data.category ?? "") as Category;
      if (!CATEGORIES.includes(category)) {
        throw new Error(
          `field guide entry "${slug}" has category "${data.category ?? ""}". `
          + `Set \`category:\` in its frontmatter to one of: ${CATEGORIES.join(", ")}.`
        );
      }

      return {
        slug,
        title: data.title ?? slug,
        short: data.short ? String(data.short) : (data.title ?? slug),
        category,
        authors: remark ? authorsById[remark] ?? [] : [],
        // Dates are read straight back out as written. gray-matter's YAML parser
        // turns an unquoted 2026-08-07 into a JS Date, which toString()s to a local
        // -- and therefore timezone-shifted -- value; formatDate() wants the plain
        // ISO string that app/posts frontmatter also uses.
        date: data.date instanceof Date
          ? data.date.toISOString().slice(0, 10)
          : String(data.date ?? ""),
        remark,
        // THE FOLDER FORM, not `?open=`. Each named remark has its own directory in the
        // published viewer, written by export_guide.py, carrying that remark's own `og:`
        // tags — and a link preview can only vary per FILE, since a crawler never runs
        // the JavaScript that would resolve a query string. `?open=` still works and the
        // viewer rewrites it to this form on arrival, but what this page hands out should
        // already be the address that previews.
        href: remark ? `${VIEWER}${remarkNames[remark]}/` : null,
        html: renderMarkdown(content),
      };
    });

  // OLDEST FIRST -- the opposite of getAllPosts(), and deliberately not matching it.
  // The guide is a thing you read from the beginning, so its list is ordered the way
  // `RemarkList.tsx` orders it, not the way a feed of posts is.
  //
  // Sorted on the FILE's date, not the remark's `updated_at`, even though the viewer
  // uses the latter. They disagree: editing a remark bumps `updated_at`, which silently
  // reorders the guide's own list, and two remarks edited the same day cannot be
  // separated by it at all. The file date is when the note was written and never moves.
  return entries.sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** The prose between the page heading and the list, as HTML.
 *
 *  Its own file rather than a paragraph in `page.tsx` so that changing the words is
 *  editing Markdown, not JSX. Empty string when the file is missing or blank, which the
 *  page renders as nothing at all -- there is no requirement that an intro exist. */
export function getFieldGuideIntro(): string {
  if (!fs.existsSync(introFile)) return "";
  const { content } = matter(fs.readFileSync(introFile, "utf8"));
  return content.trim() ? renderMarkdown(content) : "";
}

/** A page's prose from a Markdown file (path relative to the repo), as HTML — the same
 *  renderer as the intro and the notes. Used by /about (app/about/about.md). */
export function renderMarkdownFile(relPath: string): string {
  const file = path.join(process.cwd(), relPath);
  if (!fs.existsSync(file)) return "";
  const { content } = matter(fs.readFileSync(file, "utf8"));
  return renderMarkdown(content);
}
