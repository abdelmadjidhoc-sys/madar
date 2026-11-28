import CoverageForm from "@/components/admin/CoverageForm";
import { listAssignableMembers } from "@/lib/coverages";
import { getRequest } from "@/lib/coverageRequests";
import { requireAdmin } from "@/lib/session";

export const metadata = { title: "تغطية جديدة | مدار" };

// ?request=<id> pre-fills the form from a coverage request (/adminmadar/coverage-requests).
export default async function NewCoveragePage({ searchParams }) {
  await requireAdmin();
  const people = await listAssignableMembers();
  const fromRequest = await getRequest(Number((await searchParams).request));
  const prefill = fromRequest && {
    requestId: fromRequest.id,
    title: fromRequest.eventName,
    organization: fromRequest.organization,
    location: fromRequest.location,
    startsAt: fromRequest.startsAt,
  };

  return (
    <main className="admin-main team-main team-main--narrow">
      <h1 className="team-title">تغطية جديدة</h1>
      {prefill && (
        <p className="team-text request-prefill-note">
          البيانات مأخوذة من طلب التغطية «{fromRequest.eventName}». راجعها وعيّن الفريق ثم احفظ.
        </p>
      )}
      <CoverageForm people={people} prefill={prefill || undefined} />
    </main>
  );
}
