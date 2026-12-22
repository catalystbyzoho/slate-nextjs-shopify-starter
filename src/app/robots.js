import { getSiteOrigin } from "@/lib/site-origin";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
    ],
    sitemap: `${getSiteOrigin()}/sitemap.xml`,
  };
}
