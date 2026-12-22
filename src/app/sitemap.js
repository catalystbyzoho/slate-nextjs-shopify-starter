import { getSitemapHandles } from "@/lib/shopify";
import { getSiteOrigin } from "@/lib/site-origin";

export default async function sitemap() {
  const siteUrl = getSiteOrigin();
  const staticRoutes = ["", "/products"].map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: "daily",
    priority: route === "" ? 1.0 : 0.8,
  }));

  try {
    const { productHandles } = await getSitemapHandles({ first: 100 });

    const productRoutes = productHandles.map((handle) => ({
      url: `${siteUrl}/products/${encodeURIComponent(handle)}`,
      changeFrequency: "daily",
      priority: 0.7,
    }));

    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
