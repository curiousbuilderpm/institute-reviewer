import type { MetadataRoute } from "next";
import { SITE } from "@/lib/constants";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/me", "/login", "/reviews/new", "/api/", "/compare"] }],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
