/**
 * Sends a Google Analytics 4 event. Does nothing when the GA tag isn't loaded
 * (local development, or a visitor blocking it).
 *
 * Events sent by the site, to mark as key events in GA4:
 *   contact_form_submit, join_form_submit, podcast_link_click, social_link_click
 */
export function track(name, params) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, params || {});
}
