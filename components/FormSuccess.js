"use client";

import { useEffect, useRef } from "react";
import { useLang } from "./LanguageProvider";
import { CheckIcon } from "./icons";

/**
 * Shown in place of a form once it has been sent: the forms are long, so a
 * line of text under the button was easy to miss. Takes focus and scrolls
 * into view so the visitor (and a screen reader) lands on the confirmation.
 * `onReset` brings the empty form back.
 */
export default function FormSuccess({ message, onReset }) {
  const { t } = useLang();
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    el.focus({ preventScroll: true });
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, []);

  return (
    <div className="contact-form form-success" role="status" tabIndex={-1} ref={ref}>
      <span className="form-success-mark" aria-hidden="true">
        <CheckIcon />
      </span>
      <p>{message}</p>
      <button type="button" className="btn btn--outline" onClick={onReset}>
        {t("common.sendAnother")}
      </button>
    </div>
  );
}
