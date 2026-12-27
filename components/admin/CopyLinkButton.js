"use client";

import { useState } from "react";

/** Copies `path` (made absolute with the current site address) to the clipboard. */
export default function CopyLinkButton({ path, label = "نسخ الرابط", ghost = false }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    const url = window.location.origin + path;
    navigator.clipboard
      .writeText(url)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => window.prompt("انسخ الرابط:", url));
  }

  return (
    <button type="button" className={"team-btn" + (ghost ? " team-btn--ghost" : "")} onClick={copy}>
      {copied ? "تم النسخ ✓" : label}
    </button>
  );
}
