import { redirect } from "next/navigation";
import MemberShell from "@/components/admin/MemberShell";
import TeamHeader from "@/components/admin/TeamHeader";
import { countOpenRequests } from "@/lib/coverageRequests";
import { currentMember } from "@/lib/session";
import { getPool } from "@/lib/db";
import { ROLE_LABELS, canSeeMeetings, canSeeRequests, isAdminRole, isMemberOrAbove } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function TeamLayout({ children }) {
  // The member is loaded from the database on every request, so a role
  // change or deactivation takes effect on the next page load.
  const member = await currentMember();
  if (!member) redirect("/adminmadar/login");

  // A زائر sees only the waiting page, never the pages below (each page also checks the role itself).
  if (!isMemberOrAbove(member.role)) {
    return (
      <MemberShell name={member.full_name} roleLabel={ROLE_LABELS[member.role]} title="حسابك قيد المراجعة">
        <p>تم إنشاء حسابك بنجاح. ستتمكن من الدخول إلى لوحة الفريق بعد أن تحدّد الإدارة صلاحياتك.</p>
      </MemberShell>
    );
  }

  // New coverage requests (not yet turned into a coverage), shown on the nav link.
  const openCoverageRequests = isAdminRole(member.role) ? await countOpenRequests() : 0;
  // New accounts waiting for a role (زائر), shown on the members link.
  const pendingMembers = isAdminRole(member.role) ? await countPendingMembers() : 0;

  return (
    <>
      <TeamHeader
        name={member.full_name}
        roleLabel={ROLE_LABELS[member.role]}
        isAdmin={isAdminRole(member.role)}
        showMeetings={canSeeMeetings(member.role)}
        showRequests={canSeeRequests(member.role)}
        openCoverageRequests={openCoverageRequests}
        pendingMembers={pendingMembers}
      />
      {children}
    </>
  );
}

async function countPendingMembers() {
  const { rows } = await getPool().query(
    "SELECT count(*)::int AS n FROM members WHERE role = 'visitor' AND is_active = true"
  );
  return rows[0].n;
}
