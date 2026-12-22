export function getSiteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const isProduction = process.env.NODE_ENV === "production";

  if (!configured && !isProduction) return "http://localhost:3000";

  const origin = URL.canParse(configured ?? "") ? new URL(configured) : null;
  if (
    !origin ||
    !/^https?:\/\//i.test(configured) ||
    (isProduction && (
      origin.protocol !== "https:" ||
      ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)
    )) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    configured.includes("?") ||
    configured.includes("#")
  ) {
    throw new Error(
      `NEXT_PUBLIC_SITE_URL must be an ${isProduction ? "HTTPS public" : "HTTP or HTTPS"} origin without a path, query, fragment, or credentials.`
    );
  }

  return origin.origin;
}
