"use client";

import { useState } from "react";
import { toQatarInput } from "@/lib/coverageMeta";

/** Create / edit a managers' meeting (مؤسس and مدير النظام). */
export default function MeetingForm({ meeting }) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/meetings" + (meeting ? "/" + meeting.id : ""), {
        method: meeting ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "حدث خطأ. حاول مرة أخرى");
      window.location.href = "/adminmadar/meetings/" + body.id;
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <form className="team-form" onSubmit={handleSubmit}>
      <label className="team-field">
        <span>عنوان الاجتماع *</span>
        <input className="team-input" name="title" required maxLength={150} defaultValue={meeting?.title} autoFocus />
      </label>

      <div className="team-grid-2">
        <label className="team-field">
          <span>بداية الاجتماع * (بتوقيت قطر)</span>
          <input className="team-input" type="datetime-local" name="startsAt" dir="ltr" required defaultValue={toQatarInput(meeting?.startsAt)} />
        </label>
        <label className="team-field">
          <span>نهاية الاجتماع (اختياري)</span>
          <input className="team-input" type="datetime-local" name="endsAt" dir="ltr" defaultValue={toQatarInput(meeting?.endsAt)} />
        </label>
      </div>

      <div className="team-grid-2">
        <label className="team-field">
          <span>المكان (اختياري)</span>
          <input className="team-input" name="location" maxLength={200} defaultValue={meeting?.location} />
        </label>
        <label className="team-field">
          <span>رابط الاجتماع (اختياري)</span>
          <input className="team-input" type="url" name="meetingUrl" dir="ltr" maxLength={500} placeholder="https://" defaultValue={meeting?.meetingUrl} />
        </label>
      </div>

      <label className="team-field">
        <span>جدول الأعمال (اختياري)</span>
        <textarea className="team-input" name="agenda" rows={5} maxLength={3000} defaultValue={meeting?.agenda} />
      </label>

      <p className="team-error" role="alert">
        {error}
      </p>

      <div className="team-actions">
        <button className="team-btn" type="submit" disabled={submitting}>
          {submitting ? "جارٍ الحفظ…" : meeting ? "حفظ التعديلات" : "إنشاء الاجتماع"}
        </button>
        <a className="team-btn team-btn--ghost" href={"/adminmadar/meetings" + (meeting ? "/" + meeting.id : "")}>
          إلغاء
        </a>
      </div>
    </form>
  );
}
