"use client";

import { useState } from "react";
import { toQatarInput } from "@/lib/coverageMeta";
import { ROLE_LABELS } from "@/lib/roles";

// Groups of the invitee list, in order; each has a tick box for the whole group.
const GROUPS = [
  { role: "ceo", label: "المؤسسون" },
  { role: "admin", label: ROLE_LABELS.admin },
  { role: "manager", label: "مسؤولو الأقسام" },
  { role: "member", label: "الأعضاء" },
];

/**
 * Create / edit a meeting (مؤسس and مدير النظام). `people` = everyone who can be
 * invited (عضو and above); the ones ticked are emailed.
 */
export default function MeetingForm({ people, meeting }) {
  // Someone deactivated since the meeting was created is no longer in `people`: leave them out.
  const [inviteeIds, setInviteeIds] = useState(() =>
    people.filter((p) => meeting?.invitees.some((i) => i.memberId === p.id)).map((p) => p.id)
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function toggle(ids, checked) {
    setInviteeIds((current) => {
      const others = current.filter((id) => !ids.includes(id));
      return checked ? [...others, ...ids] : others;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = { ...Object.fromEntries(new FormData(event.currentTarget)), inviteeIds };
    if (inviteeIds.length === 0) {
      setError("اختر المدعوين إلى الاجتماع");
      return;
    }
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

      <fieldset className="team-fieldset">
        <legend>المدعوون * ({inviteeIds.length})</legend>
        <p className="meeting-invite-hint">
          {meeting
            ? "من تضيفه تصله الدعوة بالبريد، ومن تزيله يصله إشعار بذلك."
            : "عند الحفظ تصل الدعوة بالبريد إلى من تختارهم فقط."}
        </p>
        {GROUPS.map(({ role, label }) => {
          const group = people.filter((person) => person.role === role);
          if (group.length === 0) return null;
          const ids = group.map((person) => person.id);
          return (
            <div className="meeting-invite-group" key={role} role="group" aria-label={label}>
              <label className="team-check meeting-invite-all">
                <input
                  type="checkbox"
                  checked={ids.every((id) => inviteeIds.includes(id))}
                  onChange={(event) => toggle(ids, event.target.checked)}
                />
                {label} (الكل)
              </label>
              <div className="team-checks">
                {group.map((person) => (
                  <label className="team-check" key={person.id}>
                    <input
                      type="checkbox"
                      checked={inviteeIds.includes(person.id)}
                      onChange={(event) => toggle([person.id], event.target.checked)}
                    />
                    {person.name}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </fieldset>

      <p className="team-error" role="alert">
        {error}
      </p>

      <div className="team-actions">
        <button className="team-btn" type="submit" disabled={submitting}>
          {submitting ? "جارٍ الحفظ…" : meeting ? "حفظ التعديلات" : "إنشاء الاجتماع وإرسال الدعوات"}
        </button>
        <a className="team-btn team-btn--ghost" href={"/adminmadar/meetings" + (meeting ? "/" + meeting.id : "")}>
          إلغاء
        </a>
      </div>
    </form>
  );
}
