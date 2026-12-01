import Link from "next/link";
import CopyLinkButton from "@/components/admin/CopyLinkButton";
import { listRequests } from "@/lib/coverageRequests";
import { formatShortDateTime } from "@/lib/coverageMeta";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "طلبات التغطية | مدار" };

/** Coordination forms sent by clients through /coverage-form (مسؤول قسم and above). */
export default async function CoverageRequestsPage() {
  await requireAdmin();
  const requests = await listRequests();

  return (
    <main className="admin-main team-main">
      <div className="team-section-head">
        <h1 className="team-title">طلبات التغطية</h1>
        <CopyLinkButton path="/coverage-form" label="نسخ رابط نموذج طلب التغطية" />
      </div>
      <p className="team-text request-intro">
        النماذج التي ترسلها الجهات عبر رابط نموذج التنسيق. الطلب ليس تغطية بعد: افتحه وأنشئ منه تغطية إذا تقرر تغطيته.
      </p>

      {requests.length === 0 ? (
        <p className="team-empty">لا توجد طلبات تغطية بعد.</p>
      ) : (
        <div className="coverage-list">
          {requests.map((req) => (
            <Link className="coverage-row" key={req.id} href={"/adminmadar/coverage-requests/" + req.id}>
              <div className="coverage-row-main">
                <h3>{req.eventName}</h3>
                <p className="coverage-row-meta">
                  {req.organization} · {formatShortDateTime(req.startsAt)} · {req.location}
                </p>
                <p className="coverage-row-meta">
                  أُرسل في {formatShortDateTime(req.createdAt)} · {req.organizerName}
                </p>
              </div>
              <div className="coverage-row-side">
                {req.coverageId ? (
                  <span className="status-badge status-badge--assigned">تم إنشاء تغطية</span>
                ) : (
                  <span className="status-badge status-badge--request">طلب جديد</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
