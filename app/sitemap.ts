import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

// The list page only, for now. /about/ and /contributors/ are empty until they have
// content; the viewer's pages (/read/…) join when the viewer moves here in step 2.3.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 }];
}
