/**
 * The canonical public address of the site, for search engines (sitemap.xml,
 * robots.txt). Fixed so a local build never lists localhost URLs.
 */
export const PUBLIC_ORIGIN = "https://www.qatmadar.qa";

/**
 * The public address of the site, for links inside emails.
 * SITE_URL (e.g. https://www.qatmadar.qa) wins when set; otherwise the address
 * the request came in on (www.qatmadar.qa in production).
 */
export function siteOrigin(request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  return new URL(request.url).origin;
}
