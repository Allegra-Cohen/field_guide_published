import type { MetadataRoute } from "next";
import fs from "fs";
import path from "path";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

// The home page, Articles, About, and every remark's own page in the reader (/read/<name>/, the
// folders export_guide.py writes — one per name in remarkSlugs.json). /contributors/ is
// left out until it has more than a picture.
export default function sitemap(): MetadataRoute.Sitemap {
  const slugsFile = path.join(process.cwd(), "public", "read", "remarkSlugs.json");
  const names: string[] = fs.existsSync(slugsFile)
    ? Object.keys(JSON.parse(fs.readFileSync(slugsFile, "utf8")))
    : [];
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/articles/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/map/`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/about/`, changeFrequency: "monthly", priority: 0.5 },
    ...names.map((n) => ({ url: `${SITE_URL}/read/${n}/`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
