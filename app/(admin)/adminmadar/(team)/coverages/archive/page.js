import Link from "next/link";
import CoverageRow from "@/components/admin/CoverageRow";
import { listArchivedCoverages } from "@/lib/coverages";
import { requireMember } from "@/lib/session";

export const metadata = { title: "أرشيف التغطيات | مدار" };

/** Coverages a manager marked as finished: off the coverages page, kept here. */
export default async function CoverageArchivePage() {
  await requireMember();
  const coverages = await listArchivedCoverages();

  return (
    <main className="admin-main team-main">
      <p>
        <Link className="team-link" href="/adminmadar/coverages">
          → كل التغطيات
        </Link>
      </p>
      <h1 className="team-title">أرشيف التغطيات</h1>
      <p className="team-text request-intro">
        التغطيات المنتهية التي نُقلت من صفحة التغطيات. افتح أي تغطية لعرض تفاصيلها أو لإعادتها إلى التغطيات.
      </p>

      {coverages.length === 0 ? (
        <p className="team-empty">لا توجد تغطيات في الأرشيف بعد.</p>
      ) : (
        <div className="coverage-list">
          {coverages.map((coverage) => (
            <CoverageRow key={coverage.id} coverage={coverage} />
          ))}
        </div>
      )}
    </main>
  );
}
