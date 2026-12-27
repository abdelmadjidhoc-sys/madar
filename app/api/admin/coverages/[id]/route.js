/**
 * PATCH /api/admin/coverages/:id
 *   { action: "update", ...fields }                     مسؤول قسم / مؤسس: edit details and team
 *   { action: "status", status, note?, deliverableUrl? } move to another status (see allowedNextStatuses)
 *   { action: "link", deliverableUrl }                  admins or the assigned editor: set/clear the edit link
 *   { action: "archive" } / { action: "unarchive" }     مسؤول قسم and above: mark as finished (moves it to the
 *                                                       archive, off the coverages page) or bring it back
 * Every rule is enforced here on the server; the buttons in the UI only mirror it.
 * The system admin is emailed about every change (unless they made it).
 */
import { authorize } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { isAdminRole, isMemberOrAbove } from "@/lib/roles";
import { KIND_LABELS, STATUSES, STATUS_LABELS, allowedNextStatuses, canEditLink } from "@/lib/coverageMeta";
import { autoStatus, parseCoverageInput } from "@/lib/coverageInput";
import { cleanUrl, getCoverage, logActivity, setAssignments } from "@/lib/coverages";
import { notifyAdmin, notifyNewAssignments } from "@/lib/notifications";
import { siteOrigin } from "@/lib/siteOrigin";

const fail = (error, status = 400) => Response.json({ ok: false, error }, { status });

export async function PATCH(request, { params }) {
  const { member, denied } = await authorize(request, isMemberOrAbove);
  if (denied) return denied;

  const id = Number((await params).id);
  const body = await request.json().catch(() => ({}));

  let response;
  let teamBefore = null;
  let before = null;
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    // Lock the row so two people can't move the same coverage at once.
    const locked = await client.query("SELECT id FROM coverages WHERE id = $1 FOR UPDATE", [id]);
    if (!locked.rows[0]) {
      await client.query("ROLLBACK");
      return fail("التغطية غير موجودة", 404);
    }
    const coverage = await getCoverage(id, client);

    if (body.action === "update") response = await update(client, member, coverage, body);
    else if (body.action === "status") response = await changeStatus(client, member, coverage, body);
    else if (body.action === "link") response = await changeLink(client, member, coverage, body);
    else if (body.action === "archive" || body.action === "unarchive") {
      response = await setArchived(client, member, coverage, body.action === "archive");
    }
    else response = fail("طلب غير معروف");

    if (response.ok) {
      await client.query("COMMIT");
      before = coverage;
      if (body.action === "update") teamBefore = coverage.team;
    } else {
      await client.query("ROLLBACK");
    }
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("update coverage failed", e);
    return fail("تعذّر حفظ التغيير. حاول مرة أخرى", 500);
  } finally {
    client.release();
  }

  // Email the people newly added to the team, then the system admin (after the
  // connection is released: the pool holds a single connection). A failure here
  // never fails the request.
  if (before) {
    try {
      const updated = await getCoverage(id);
      if (updated) {
        const origin = siteOrigin(request);
        if (teamBefore) {
          await notifyNewAssignments({ coverage: updated, previousTeam: teamBefore, actorId: member.id, origin });
        }
        await notifyAdmin({ ...adminNotice(body, before, updated, member), actorId: member.id, origin });
      }
    } catch (e) {
      console.error("coverage change emails failed", e);
    }
  }
  return response;
}

/** The system admin's email about a coverage change. */
function adminNotice(body, before, after, member) {
  const action = body.action;
  const rows = [["التغطية", after.title]];
  let subject = "تعديل على تغطية: " + after.title;
  let title = "عُدّلت تغطية";
  // An admin newly put on the team just got the assignment email: don't send a second one.
  const skipIds = [];

  if (action === "status") {
    subject = "تغيير حالة تغطية: " + after.title;
    title = "تغيّرت حالة تغطية";
    rows.push(["الحالة", STATUS_LABELS[before.status] + " ← " + STATUS_LABELS[after.status]]);
    if (after.deliverableUrl !== before.deliverableUrl) rows.push(["رابط المونتاج", after.deliverableUrl || "حُذف"]);
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
    if (note) rows.push(["ملاحظة", note]);
  } else if (action === "archive" || action === "unarchive") {
    subject = (action === "archive" ? "أُرشفت تغطية: " : "أُعيدت تغطية من الأرشيف: ") + after.title;
    title = action === "archive" ? "أُنهيت تغطية ونُقلت إلى الأرشيف" : "أُعيدت تغطية من الأرشيف";
    rows.push(["الحالة", STATUS_LABELS[after.status]]);
  } else if (action === "link") {
    subject = "رابط مونتاج لتغطية: " + after.title;
    title = "تغيّر رابط المونتاج لتغطية";
    rows.push(["رابط المونتاج", after.deliverableUrl || "حُذف"]);
  } else {
    const key = (p) => p.kind + ":" + p.memberId;
    const was = new Set(before.team.map(key));
    const now = new Set(after.team.map(key));
    const added = after.team.filter((p) => !was.has(key(p)));
    const removed = before.team.filter((p) => !now.has(key(p)));
    const describe = (people) => people.map((p) => p.name + " (" + KIND_LABELS[p.kind] + ")").join("، ");
    if (added.length) rows.push(["أُضيف للفريق", describe(added)]);
    if (removed.length) rows.push(["أُزيل من الفريق", describe(removed)]);
    if (after.status !== before.status) rows.push(["الحالة", STATUS_LABELS[before.status] + " ← " + STATUS_LABELS[after.status]]);
    skipIds.push(...added.map((p) => p.memberId));
  }
  rows.push(["بواسطة", member.full_name]);
  return { subject, title, rows, skipIds, path: "/adminmadar/coverages/" + after.id };
}

async function update(client, member, coverage, body) {
  if (!isAdminRole(member.role)) return fail("لا تملك صلاحية لهذا الإجراء", 403);

  const { value, error } = parseCoverageInput(body);
  if (error) return fail(error);

  const team = [...value.photographerIds, ...(value.editorId ? [value.editorId] : [])];
  if (team.length) {
    const { rows } = await client.query(
      "SELECT id FROM members WHERE id = ANY($1) AND is_active = true AND role IN ('member', 'manager', 'ceo', 'admin')",
      [team]
    );
    if (rows.length !== new Set(team).size) return fail("أحد الأعضاء المختارين غير متاح للتعيين");
  }

  // Only "new" and "assigned" follow the team automatically; later stages are moved by hand.
  const status = ["new", "assigned"].includes(coverage.status)
    ? autoStatus(value.photographerIds, value.editorId)
    : coverage.status;

  await client.query(
    `UPDATE coverages SET title = $1, organization = $2, location = $3, starts_at = $4, ends_at = $5,
            coverage_type = $6, description = $7, notes = $8, edit_deadline = $9, status = $10, updated_at = now()
     WHERE id = $11`,
    [
      value.title,
      value.organization,
      value.location,
      value.startsAt,
      value.endsAt,
      value.type,
      value.description,
      value.notes,
      value.editDeadline,
      status,
      coverage.id,
    ]
  );

  const before = coverage.team.map((p) => p.kind + p.memberId).sort().join();
  await setAssignments(client, coverage.id, value.photographerIds, value.editorId);
  const after = [...value.photographerIds.map((m) => "photographer" + m), ...(value.editorId ? ["editor" + value.editorId] : [])]
    .sort()
    .join();

  await logActivity(client, coverage.id, member.id, "updated");
  if (before !== after) await logActivity(client, coverage.id, member.id, "team");
  if (status !== coverage.status) {
    await logActivity(client, coverage.id, member.id, "status", { from: coverage.status, to: status });
  }
  return Response.json({ ok: true });
}

async function changeStatus(client, member, coverage, body) {
  const status = body.status;
  if (!STATUSES.includes(status) || !allowedNextStatuses(member, coverage).includes(status)) {
    return fail("لا يمكنك نقل التغطية إلى هذه الحالة", 403);
  }

  let link = coverage.deliverableUrl;
  if (body.deliverableUrl !== undefined) {
    if (!canEditLink(member, coverage)) return fail("لا تملك صلاحية تعديل رابط المونتاج", 403);
    const cleaned = cleanUrl(body.deliverableUrl);
    if (cleaned === null) return fail("رابط المونتاج غير صحيح. يجب أن يبدأ بـ https://");
    link = cleaned;
  }
  if (status === "review" && !link) return fail("أضف رابط المونتاج قبل إرساله للاعتماد");

  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
  await client.query("UPDATE coverages SET status = $1, deliverable_url = $2, updated_at = now() WHERE id = $3", [
    status,
    link || null,
    coverage.id,
  ]);
  await logActivity(client, coverage.id, member.id, "status", {
    from: coverage.status,
    to: status,
    note: note || null,
  });
  if (link !== coverage.deliverableUrl) {
    await logActivity(client, coverage.id, member.id, "link");
  }
  return Response.json({ ok: true, status, label: STATUS_LABELS[status] });
}

async function changeLink(client, member, coverage, body) {
  if (!canEditLink(member, coverage)) return fail("لا تملك صلاحية تعديل رابط المونتاج", 403);
  const cleaned = cleanUrl(body.deliverableUrl);
  if (cleaned === null) return fail("رابط المونتاج غير صحيح. يجب أن يبدأ بـ https://");

  await client.query("UPDATE coverages SET deliverable_url = $1, updated_at = now() WHERE id = $2", [
    cleaned || null,
    coverage.id,
  ]);
  await logActivity(client, coverage.id, member.id, "link");
  return Response.json({ ok: true });
}

/** Marks a coverage as finished (off the coverages page, into the archive) or brings it back. */
async function setArchived(client, member, coverage, archived) {
  if (!isAdminRole(member.role)) return fail("لا تملك صلاحية لهذا الإجراء", 403);
  if (Boolean(coverage.archivedAt) === archived) return Response.json({ ok: true });

  await client.query(
    "UPDATE coverages SET archived_at = " + (archived ? "now()" : "NULL") + ", updated_at = now() WHERE id = $1",
    [coverage.id]
  );
  await logActivity(client, coverage.id, member.id, archived ? "archived" : "unarchived");
  return Response.json({ ok: true });
}
