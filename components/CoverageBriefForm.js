"use client";

import { useRef, useState } from "react";
import { useLang } from "./LanguageProvider";
import FormSuccess from "./FormSuccess";

// Keeps the base64 JSON body under Vercel's 4.5 MB function body limit.
const LOGO_MAX_BYTES = 3 * 1024 * 1024;

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    // Strip the "data:<mime>;base64," prefix
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const pad = (n) => String(n).padStart(2, "0");
// Index of the note about attaching the logo (coverageForm.notes in lib/content.js).
const LOGO_NOTE_INDEX = 6;
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);

/** False for a day that doesn't exist in that month (31 February…). */
function isRealDate(data) {
  const [y, m, d] = ["year", "month", "day"].map((k) => Number(data.get(k)));
  return new Date(Date.UTC(y, m - 1, d)).getUTCMonth() === m - 1;
}

/** "YYYY-MM-DDTHH:mm" (Qatar time, what the API expects) from the date/time dropdowns, or null. */
function composeStartsAt(data) {
  const [y, m, d] = ["year", "month", "day"].map((k) => Number(data.get(k)));
  const hour12 = Number(data.get("hour"));
  const minute = Number(data.get("minute"));
  const period = data.get("period");
  if (!y || !m || !d || !hour12 || Number.isNaN(minute) || !period || !isRealDate(data)) return null;
  const hour = (hour12 % 12) + (period === "pm" ? 12 : 0);
  return y + "-" + pad(m) + "-" + pad(d) + "T" + pad(hour) + ":" + pad(minute);
}

/**
 * نموذج التنسيق للتغطية الإعلامية: the public form (/coverage-form) a client
 * fills in to have Madar cover their event. Posts to /api/coverage-form,
 * which creates a new coverage with these answers.
 */
export default function CoverageBriefForm() {
  const { t } = useLang();
  const [collab, setCollab] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [logoError, setLogoError] = useState("");
  const [dragging, setDragging] = useState(false);
  const logoInput = useRef(null);
  const dateRef = useRef(null);
  const thisYear = new Date().getFullYear();
  const YEARS = [thisYear, thisYear + 1, thisYear + 2];

  function pickLogo(file) {
    if (!file) return;
    if (!/\.(png|jpe?g|svg|webp|pdf)$/i.test(file.name)) {
      setLogoError(t("coverageForm.logoWrongType"));
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      setLogoError(t("coverageForm.logoTooLarge"));
      return;
    }
    setLogoError("");
    setLogoFile(file);
  }

  function removeLogo() {
    setLogoFile(null);
    setLogoError("");
    if (logoInput.current) logoInput.current.value = "";
  }
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(null); // null | "sending" | "success" | "error"

  function handleChange(event) {
    const { name, value } = event.target;
    if (name === "collab") setCollab(value === "yes");
    if (["day", "month", "year"].includes(name) && dateRef.current) dateRef.current.setCustomValidity("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const startsAt = composeStartsAt(data);
    // A complete but impossible date (31 February…) is flagged on the day dropdown.
    if (dateRef.current) {
      const filled = data.get("day") && data.get("month") && data.get("year");
      dateRef.current.setCustomValidity(filled && !isRealDate(data) ? t("coverageForm.invalidDate") : "");
    }
    // From the first attempt on, missing fields are highlighted (see .was-validated in styles.css).
    form.classList.add("was-validated");
    if (!form.reportValidity()) return;

    setSubmitting(true);
    setStatus("sending");

    (logoFile ? readFileAsBase64(logoFile) : Promise.resolve(null))
      .then((logoBase64) =>
        fetch("/api/coverage-form", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            company: data.get("company"), // honeypot
            eventName: data.get("eventName"),
            organization: data.get("organization"),
            startsAt,
            location: data.get("location"),
            mainGoal: data.get("mainGoal"),
            youthMessage: data.get("youthMessage"),
            organizerName: data.get("organizerName"),
            organizerPhone: data.get("organizerPhone"),
            keyFigures: data.get("keyFigures"),
            interviewees: data.get("interviewees"),
            collab: data.get("collab") === "yes",
            instagram: data.get("instagram"),
            includeLogo: data.get("includeLogo") === "yes",
            remarks: data.get("remarks"),
            accepted: data.get("accepted") === "yes",
            logoFilename: logoFile ? logoFile.name : null,
            logoMimeType: logoFile ? logoFile.type : null,
            logoBase64,
          }),
        })
      )
      .then((res) => {
        if (!res.ok) throw new Error("request failed");
        return res.json();
      })
      .then(() => {
        setStatus("success");
        form.reset();
        form.classList.remove("was-validated");
        setCollab(false);
        removeLogo();
      })
      .catch(() => setStatus("error"))
      .finally(() => setSubmitting(false));
  }

  const statusText = {
    sending: t("coverageForm.submitting"),
    success: t("coverageForm.successMessage"),
    error: t("coverageForm.errorMessage"),
  }[status];

  const optional = <span className="form-optional">{t("coverageForm.optional")}</span>;

  const radio = (name, value, extra = {}) => (
    <label className="form-choice" key={value}>
      <input type="radio" name={name} value={value} {...extra} />
      <span>{t("coverageForm." + value)}</span>
    </label>
  );

  const logoDrop = (
    <div className="form-row logo-drop-row">
      <label htmlFor="logo">
        <span>{t("coverageForm.logoLabel")}</span>
        {optional}
      </label>
      <div
        className={"logo-drop" + (dragging ? " logo-drop--active" : "") + (logoFile ? " logo-drop--filled" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pickLogo(e.dataTransfer.files[0]);
        }}
      >
        <input
          ref={logoInput}
          type="file"
          id="logo"
          name="logo"
          className="logo-drop-input"
          accept=".png,.jpg,.jpeg,.svg,.webp,.pdf,image/png,image/jpeg,image/svg+xml,image/webp,application/pdf"
          onChange={(e) => pickLogo(e.target.files[0])}
        />
        {logoFile ? (
          <div className="logo-drop-file">
            <span dir="ltr">{logoFile.name}</span>
            <button type="button" className="logo-drop-remove" onClick={removeLogo}>
              {t("coverageForm.logoRemove")}
            </button>
          </div>
        ) : (
          <p className="logo-drop-text">
            <strong>{t("coverageForm.logoDrop")}</strong>
            <span>{t("coverageForm.logoHint")}</span>
          </p>
        )}
      </div>
      {logoError && <p className="logo-drop-error" role="alert">{logoError}</p>}
    </div>
  );

  if (status === "success") {
    return <FormSuccess message={statusText} onReset={() => setStatus(null)} />;
  }

  return (
    <form className="contact-form" noValidate onSubmit={handleSubmit} onChange={handleChange}>
      <div className="form-honeypot" aria-hidden="true">
        <label htmlFor="company">Company</label>
        <input type="text" id="company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <h2 className="form-section-title">{t("coverageForm.section1")}</h2>

      <div className="form-row">
        <label htmlFor="eventName">{t("coverageForm.eventNameLabel")}</label>
        <input type="text" id="eventName" name="eventName" required />
      </div>

      <div className="form-row">
        <label htmlFor="organization">{t("coverageForm.organizationLabel")}</label>
        <input type="text" id="organization" name="organization" autoComplete="organization" required />
      </div>

      <fieldset className="form-row">
        <legend>{t("coverageForm.dateLabel")}</legend>
        <div className="form-date-group">
          <select name="day" ref={dateRef} aria-label={t("coverageForm.day")} required defaultValue="">
            <option value="" disabled>{t("coverageForm.day")}</option>
            {DAYS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select name="month" aria-label={t("coverageForm.month")} required defaultValue="">
            <option value="" disabled>{t("coverageForm.month")}</option>
            {t("coverageForm.months").map((name, i) => (
              <option key={name} value={i + 1}>{name}</option>
            ))}
          </select>
          <select name="year" aria-label={t("coverageForm.year")} required defaultValue="">
            <option value="" disabled>{t("coverageForm.year")}</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </fieldset>

      <fieldset className="form-row">
        <legend>{t("coverageForm.timeLabel")}</legend>
        <p className="form-hint">{t("coverageForm.startsAtHint")}</p>
        <div className="form-date-group">
          <select name="hour" aria-label={t("coverageForm.hour")} required defaultValue="">
            <option value="" disabled>{t("coverageForm.hour")}</option>
            {HOURS.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
          <select name="minute" aria-label={t("coverageForm.minute")} required defaultValue="">
            <option value="" disabled>{t("coverageForm.minute")}</option>
            {MINUTES.map((m) => (
              <option key={m} value={m}>{pad(m)}</option>
            ))}
          </select>
          <select name="period" aria-label={t("coverageForm.period")} required defaultValue="">
            <option value="" disabled>{t("coverageForm.period")}</option>
            <option value="am">{t("coverageForm.am")}</option>
            <option value="pm">{t("coverageForm.pm")}</option>
          </select>
        </div>
      </fieldset>

      <div className="form-row">
        <label htmlFor="location">{t("coverageForm.locationLabel")}</label>
        <input type="text" id="location" name="location" required />
      </div>

      <div className="form-row">
        <label htmlFor="mainGoal">{t("coverageForm.mainGoalLabel")}</label>
        <textarea id="mainGoal" name="mainGoal" rows={3} required></textarea>
      </div>

      <div className="form-row">
        <label htmlFor="youthMessage">{t("coverageForm.youthMessageLabel")}</label>
        <textarea id="youthMessage" name="youthMessage" rows={3} required></textarea>
      </div>

      <div className="form-row">
        <label htmlFor="organizerName">{t("coverageForm.organizerNameLabel")}</label>
        <input type="text" id="organizerName" name="organizerName" autoComplete="name" required />
      </div>

      <div className="form-row">
        <label htmlFor="organizerPhone">{t("coverageForm.organizerPhoneLabel")}</label>
        <input type="tel" id="organizerPhone" name="organizerPhone" autoComplete="tel" inputMode="tel" dir="ltr" required />
      </div>

      <div className="form-row">
        <label htmlFor="keyFigures">
          <span>{t("coverageForm.keyFiguresLabel")}</span>
          {optional}
        </label>
        <textarea id="keyFigures" name="keyFigures" rows={3}></textarea>
      </div>

      <div className="form-row">
        <label htmlFor="interviewees">
          <span>{t("coverageForm.intervieweesLabel")}</span>
          {optional}
        </label>
        <textarea id="interviewees" name="interviewees" rows={3}></textarea>
      </div>

      <fieldset className="form-row">
        <legend>{t("coverageForm.collabLabel")}</legend>
        <div className="form-choice-group">
          {radio("collab", "yes", { required: true })}
          {radio("collab", "no")}
        </div>
      </fieldset>

      {collab && (
        <div className="form-row">
          <label htmlFor="instagram">{t("coverageForm.instagramLabel")}</label>
          <input type="text" id="instagram" name="instagram" dir="ltr" placeholder="@" required />
        </div>
      )}

      <fieldset className="form-row">
        <legend>{t("coverageForm.includeLogoLabel")}</legend>
        <div className="form-choice-group">
          {radio("includeLogo", "yes", { required: true })}
          {radio("includeLogo", "no")}
        </div>
      </fieldset>

      <h2 className="form-section-title">{t("coverageForm.section2")}</h2>
      <ul className="coverage-brief-notes">
        {t("coverageForm.notes").map((note, i) => (
          <li key={note}>
            {note}
            {/* The logo note: the optional logo upload sits right under it. */}
            {i === LOGO_NOTE_INDEX && logoDrop}
          </li>
        ))}
      </ul>

      <div className="form-row">
        <label htmlFor="remarks">
          <span>{t("coverageForm.remarksLabel")}</span>
          {optional}
        </label>
        <textarea id="remarks" name="remarks" rows={4}></textarea>
      </div>

      <label className="form-choice form-choice--declaration">
        <input type="checkbox" name="accepted" value="yes" required />
        <span>{t("coverageForm.acceptText")}</span>
      </label>

      <p className="coverage-brief-thanks">{t("coverageForm.thanks")}</p>

      <button type="submit" className="btn btn--primary" disabled={submitting}>
        <span>{submitting ? t("coverageForm.submitting") : t("coverageForm.submit")}</span>
      </button>

      <p className="form-status" role="alert" data-state={status === "error" ? "error" : undefined}>
        {status === "error" ? statusText : null}
      </p>
    </form>
  );
}
