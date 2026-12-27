import Link from "next/link";
import CopyLinkButton from "@/components/admin/CopyLinkButton";
import CoverageBrowser from "@/components/admin/CoverageBrowser";
import { listCoverages } from "@/lib/coverages";
import { requireMember } from "@/lib/session";
import { isAdminRole } from "@/lib/roles";

export const metadata = { title: "التغطيات | مدار" };

export default async function CoveragesPage() {
  const member = await requireMember();
  const coverages = await listCoverages();

  return (
    <main className="admin-main team-main">
      <div className="team-section-head">
        <h1 className="team-title">التغطيات</h1>
        <div className="team-actions">
          <Link className="team-btn team-btn--ghost" href="/adminmadar/coverages/archive">
            الأرشيف
          </Link>
          {isAdminRole(member.role) && (
            <>
              <CopyLinkButton path="/coverage-form" label="نسخ رابط نموذج التنسيق" ghost />
              <Link className="team-btn" href="/adminmadar/coverages/new">
                + تغطية جديدة
              </Link>
            </>
          )}
        </div>
      </div>
      <CoverageBrowser coverages={coverages} memberId={member.id} />
    </main>
  );
}
