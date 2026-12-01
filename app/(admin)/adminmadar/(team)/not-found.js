import Link from "next/link";

export const metadata = { title: "الصفحة غير موجودة | مدار" };

/** A coverage or request that no longer exists (deleted, or a mistyped link). */
export default function TeamNotFound() {
  return (
    <main className="admin-main team-main team-main--narrow">
      <h1 className="team-title">الصفحة غير موجودة</h1>
      <p className="team-hint">ربما حُذف هذا العنصر أو أن الرابط غير صحيح.</p>
      <div className="team-actions">
        <Link className="team-btn" href="/adminmadar">
          العودة إلى الرئيسية
        </Link>
        <Link className="team-btn team-btn--ghost" href="/adminmadar/coverages">
          كل التغطيات
        </Link>
      </div>
    </main>
  );
}
