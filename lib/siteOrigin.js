/**
 * The public address of the site, for links inside emails.
 * SITE_URL (e.g. https://madar.qa) wins when set; otherwise the address the
 * request came in on (https://madar-orcin.vercel.app in production).
 */
export function siteOrigin(request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  return new URL(request.url).origin;
}
