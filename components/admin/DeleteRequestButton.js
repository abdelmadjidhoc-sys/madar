"use client";

import { useState } from "react";

/** Two-step delete for a coverage request: first click asks, second click deletes. */
export default function DeleteRequestButton({ requestId }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/coverage-requests/" + requestId, { method: "DELETE" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "حدث خطأ. حاول مرة أخرى");
      window.location.href = "/adminmadar/coverage-requests";
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="team-btn team-btn--danger" onClick={() => setConfirming(true)}>
        حذف الطلب
      </button>
    );
  }

  return (
    <span className="request-delete-confirm">
      <span>حذف هذا الطلب نهائيًا؟</span>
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
