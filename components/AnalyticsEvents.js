"use client";

import { useEffect } from "react";
import { MADAR_LINKS } from "@/lib/content";
import { track } from "@/lib/analytics";

const SOCIAL = ["instagram", "tiktok", "youtube", "threads"];

/**
 * Sends the click events to Google Analytics from one listener for the whole
 * page, so no link needs its own handler:
 *   podcast_link_click  any link or episode button inside the podcast section
 *   social_link_click   any link to one of Madar's social profiles
 * (The two form events are sent by the forms themselves.) Renders nothing.
 */
export default function AnalyticsEvents() {
  useEffect(() => {
    function onClick(event) {
      const target = event.target.closest ? event.target.closest("a[href], button") : null;
      if (!target) return;

      if (target.closest("#podcast")) {
        const label = (target.getAttribute("aria-label") || target.textContent || "").trim().slice(0, 100);
        track("podcast_link_click", { link_url: target.href || "", link_text: label });
        return;
      }

      if (target.tagName !== "A") return;
      const network = SOCIAL.find((key) => target.href.startsWith(MADAR_LINKS[key]));
      if (network) track("social_link_click", { network, link_url: target.href });
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
