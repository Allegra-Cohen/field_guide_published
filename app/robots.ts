import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    // /contribute/ is the contributor UI: unlisted, not for search results. (Not
    // access control — its code screen is the gate.)
    rules: { userAgent: "*", allow: "/", disallow: "/contribute/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
