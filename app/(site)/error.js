"use client";

import NotFoundView from "@/components/NotFoundView";

/** Shown when a public page fails to render; "try again" re-fetches and re-renders it. */
export default function SiteError({ retry }) {
  return <NotFoundView code="" titleKey="common.errorTitle" textKey="common.errorText" onRetry={() => retry()} />;
}
