import Link from "next/link";
import { notFound } from "next/navigation";
import DeleteRequestButton from "@/components/admin/DeleteRequestButton";
import { getRequest } from "@/lib/coverageRequests";
import { formatDateTime, formatShortDateTime } from "@/lib/coverageMeta";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "طلب تغطية | مدار" };

/** One coordination form sent by a client, with the button to turn it into a coverage. */
export default async function CoverageRequestPage({ params }) {
  await requireAdmin();
  const req = await getRequest(Number((await params).id));
  if (!req) notFound();

  return (
    <main className="admin-main team-main team-main--narrow">
      <p>
        <Link className="team-link" href="/adminmadar/coverage-requests">
          → كل طلبات التغطية
        </Link>
      </p>

      <div className="team-section-head">
        <h1 className="team-title">{req.eventName}</h1>
      </div>

      <p className="coverage-badges">
        {req.coverageId ? (
          <span className="status-badge status-badge--assigned">تم إنشاء تغطية</span>
        ) : (
          <span className="status-badge status-badge--request">طلب جديد</span>
        )}
      </p>

      <section className="team-panel">
        {req.coverageId ? (
          <p className="team-text request-next">
            أُنشئت من هذا الطلب التغطية:{" "}
            <Link className="team-link" href={"/adminmadar/coverages/" + req.coverageId}>
              {req.coverageTitle || "عرض التغطية"}
            </Link>
          </p>
        ) : (
          <div className="request-next">
            <p className="team-text">إذا تقرر تغطية هذه الفعالية، أنشئ منها تغطية (تُعبّأ بياناتها تلقائيًا) ثم عيّن الفريق.</p>
            <Link className="team-btn" href={"/adminmadar/coverages/new?request=" + req.id}>
              إنشاء تغطية من هذا الطلب
            </Link>
          </div>
        )}
      </section>

      <section className="team-panel">
        <h2>البيانات الأساسية للفعالية</h2>
        <dl className="team-facts">
          <div>
            <dt>اسم الفعالية</dt>
            <dd>{req.eventName}</dd>
          </div>
          <div>
            <dt>الجهة المنظمة</dt>
            <dd>{req.organization}</dd>
          </div>
          <div>
            <dt>الموعد</dt>
            <dd>{formatDateTime(req.startsAt)}</dd>
          </div>
          <div>
            <dt>المكان</dt>
            <dd>{req.location}</dd>
          </div>
          <div>
            <dt>الهدف الرئيسي</dt>
            <dd className="brief-multiline">{req.mainGoal}</dd>
          </div>
          <div>
            <dt>الرسالة للشباب</dt>
            <dd className="brief-multiline">{req.youthMessage}</dd>
          </div>
          <div>
            <dt>المنظم / المسؤول عن التنسيق</dt>
            <dd>
              {req.organizerName} ·{" "}
              <a className="team-link" href={"tel:" + req.organizerPhone.replace(/\s+/g, "")} dir="ltr">
                {req.organizerPhone}
              </a>
            </dd>
          </div>
          {req.keyFigures && (
            <div>
              <dt>الشخصيات البارزة</dt>
              <dd className="brief-multiline">{req.keyFigures}</dd>
            </div>
          )}
          {req.interviewees && (
            <div>
              <dt>المرشحون للمقابلات</dt>
              <dd className="brief-multiline">{req.interviewees}</dd>
            </div>
          )}
          <div>
            <dt>النشر المشترك (Collaboration)</dt>
            <dd>
              {req.collab ? "نعم" : "لا"}
              {req.collab && req.instagram && (
                <>
                  {" · "}
                  <a
                    className="team-link"
                    href={"https://www.instagram.com/" + req.instagram.replace(/^@/, "")}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                  >
                    {req.instagram}
                  </a>
                </>
              )}
            </dd>
          </div>
          <div>
            <dt>إدراج الشعار في الفيديو</dt>
            <dd>
              {req.includeLogo ? "نعم" : "لا"}
              {req.hasLogo ? (
                <>
                  {" · "}
                  <a className="team-link" href={"/api/admin/coverage-requests/" + req.id + "?logo"}>
                    تحميل الشعار (<span dir="ltr">{req.logoFilename}</span>)
                  </a>
                </>
              ) : (
                req.includeLogo && " · لم يُرفق ملف الشعار"
              )}
            </dd>
          </div>
          {req.remarks && (
            <div>
              <dt>ملاحظات</dt>
              <dd className="brief-multiline">{req.remarks}</dd>
            </div>
          )}
          <div>
            <dt>الإقرار بالملاحظات</dt>
            <dd>{req.acceptedAt ? "تم الاطلاع والموافقة" : "—"}</dd>
          </div>
          <div>
            <dt>تاريخ الإرسال</dt>
            <dd>{formatShortDateTime(req.createdAt)}</dd>
          </div>
        </dl>
      </section>

      <div className="team-actions">
        <DeleteRequestButton requestId={req.id} />
      </div>
    </main>
  );
}
