/**
 * The public address of the site, for links inside emails.
 * SITE_URL (e.g. https://www.qatmadar.qa) wins when set; otherwise the address
 * the request came in on (www.qatmadar.qa in production).
 */
export function siteOrigin(request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  return new URL(request.url).origin;
}
