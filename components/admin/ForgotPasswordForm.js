"use client";

import { useState } from "react";
import { stripInvisibleFromEmail } from "@/lib/cleanEmail";

const ERRORS = {
  invalid: "البريد الإلكتروني غير صحيح",
  tooMany: "محاولات كثيرة. حاول مرة أخرى بعد قليل",
  server: "حدث خطأ. حاول مرة أخرى",
};

/** Asks for the member's email and sends them a link to set a new password. */
export default function ForgotPasswordForm() {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email");
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/admin/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(ERRORS[body.error] ? body.error : "server");
      }
      setSentTo(String(email).trim());
    } catch (err) {
      setError(ERRORS[err.message] || ERRORS.server);
    }
    setSubmitting(false);
  }

  if (sentTo) {
    return (
      <div className="admin-picker">
        <img className="admin-picker-logo" src="/assets/images/logo-on-dark.svg" alt="مدار" />
        <div className="admin-login" role="status">
          <h1 className="admin-login-title">تحقّق من بريدك</h1>
          <p className="admin-auth-switch">
            إذا كان <bdi dir="ltr">{sentTo}</bdi> مسجّلًا في لوحة الفريق، ستصلك خلال دقائق رسالة فيها رابط لتعيين كلمة
            مرور جديدة. الرابط صالح لمدة ساعة.
          </p>
          <p className="admin-auth-switch">لم تصلك؟ تحقّق من مجلد الرسائل غير المرغوب فيها.</p>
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
        <h1 className="admin-login-title">نسيت كلمة المرور؟</h1>
        <p className="admin-auth-switch">اكتب بريدك الإلكتروني وسنرسل لك رابطًا لتعيين كلمة مرور جديدة.</p>

        <label className="admin-login-field">
          <span>البريد الإلكتروني</span>
          <input type="email" name="email" dir="ltr" autoComplete="email" required autoFocus maxLength={200} onChange={stripInvisibleFromEmail} />
        </label>

        <p className="admin-login-error" role="alert">
          {error}
        </p>

        <button className="admin-picker-btn" type="submit" disabled={submitting}>
          {submitting ? "جارٍ الإرسال…" : "إرسال الرابط"}
        </button>

        <p className="admin-auth-switch">
          تذكّرتها؟ <a href="/adminmadar/login">تسجيل الدخول</a>
        </p>
      </form>
    </div>
  );
}
