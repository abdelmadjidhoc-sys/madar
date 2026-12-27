"use client";

import { useState } from "react";
import PasswordField from "./PasswordField";

const ERRORS = {
  password: "كلمة المرور يجب ألا تقل عن 8 أحرف",
  tooMany: "محاولات كثيرة. حاول مرة أخرى بعد قليل",
  server: "حدث خطأ. حاول مرة أخرى",
};

/**
 * Sets a new password from a "forgot my password" link. `token` is empty when
 * the link is no longer valid (expired, already used, or mistyped).
 */
export default function ResetPasswordForm({ token }) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [expired, setExpired] = useState(!token);

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (data.get("password") !== data.get("confirm")) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/admin/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: data.get("password") }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        if (body.error === "expired") {
          setExpired(true);
          return;
        }
        throw new Error(ERRORS[body.error] ? body.error : "server");
      }
      // The member is logged in now. Full navigation so the page is rendered with the new cookie.
      window.location.href = "/adminmadar";
    } catch (err) {
      setError(ERRORS[err.message] || ERRORS.server);
      setSubmitting(false);
    }
  }

  if (expired) {
    return (
      <div className="admin-picker">
        <img className="admin-picker-logo" src="/assets/images/logo-on-dark.svg" alt="مدار" />
        <div className="admin-login">
          <h1 className="admin-login-title">الرابط لم يعد صالحًا</h1>
          <p className="admin-auth-switch">
            انتهت صلاحية هذا الرابط أو سبق استخدامه. اطلب رابطًا جديدًا وسيصلك على بريدك.
          </p>
          <a className="admin-picker-btn" href="/adminmadar/forgot">
            طلب رابط جديد
          </a>
          <p className="admin-auth-switch">
            <a href="/adminmadar/login">العودة إلى تسجيل الدخول</a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-picker">
      <img className="admin-picker-logo" src="/assets/images/logo-on-dark.svg" alt="مدار" />
      <form className="admin-login" onSubmit={handleSubmit}>
        <h1 className="admin-login-title">كلمة مرور جديدة</h1>

        <PasswordField label="كلمة المرور الجديدة (8 أحرف على الأقل)" name="password" autoComplete="new-password" minLength={8} autoFocus />

        <PasswordField label="تأكيد كلمة المرور" name="confirm" autoComplete="new-password" minLength={8} />

        <p className="admin-login-error" role="alert">
          {error}
        </p>

        <button className="admin-picker-btn" type="submit" disabled={submitting}>
          {submitting ? "جارٍ الحفظ…" : "حفظ والدخول"}
        </button>
      </form>
    </div>
  );
}
