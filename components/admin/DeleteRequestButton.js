"use client";

import { useState } from "react";

/**
 * Two-step delete: first click asks, second click deletes. For a coverage request
 * by default; other pages pass their own endpoint, texts and page to go back to.
 */
export default function DeleteRequestButton({
  requestId,
  endpoint = "/api/admin/coverage-requests/" + requestId,
  backTo = "/adminmadar/coverage-requests",
  label = "حذف الطلب",
  question = "حذف هذا الطلب نهائيًا؟",
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(endpoint, { method: "DELETE" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "حدث خطأ. حاول مرة أخرى");
      window.location.href = backTo;
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="team-btn team-btn--danger" onClick={() => setConfirming(true)}>
        {label}
      </button>
    );
  }

  return (
    <span className="request-delete-confirm">
      <span>{question}</span>
      <button type="button" className="team-btn team-btn--danger" onClick={remove} disabled={busy}>
        {busy ? "جارٍ الحذف…" : "نعم، احذف"}
      </button>
      <button type="button" className="team-btn team-btn--ghost" onClick={() => setConfirming(false)} disabled={busy}>
        إلغاء
      </button>
      {error && (
        <span className="team-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
