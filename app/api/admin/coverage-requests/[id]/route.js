/**
 * /api/admin/coverage-requests/:id   (مسؤول قسم and above)
 *   GET  ?logo   downloads the logo the client attached to the coordination form
 *   DELETE       removes the request (a coverage created from it stays)
 */
import { authorize } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { isAdminRole } from "@/lib/roles";
import { notifyAdmin } from "@/lib/notifications";
import { siteOrigin } from "@/lib/siteOrigin";

async function requestId(params) {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(request, { params }) {
  const { denied } = await authorize(request, isAdminRole);
  if (denied) return denied;

  const id = await requestId(params);
  if (!id) return new Response("Not found", { status: 404 });

  const { rows } = await getPool().query(
    "SELECT logo_filename, logo_mime_type, logo_data FROM coverage_requests WHERE id = $1 AND logo_data IS NOT NULL",
    [id]
  );
  if (!rows[0]) return new Response("Not found", { status: 404 });

  const { logo_filename: filename, logo_mime_type: mime, logo_data: data } = rows[0];
  return new Response(data, {
    headers: {
      // Always a download, never rendered inline (an SVG could carry scripts).
      "Content-Type": mime || "application/octet-stream",
      "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(filename || "logo"),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}

export async function DELETE(request, { params }) {
  const { member, denied } = await authorize(request, isAdminRole);
  if (denied) return denied;

  const id = await requestId(params);
  if (!id) return Response.json({ ok: false, error: "الطلب غير موجود" }, { status: 404 });

  try {
    const { rows } = await getPool().query(
      "DELETE FROM coverage_requests WHERE id = $1 RETURNING event_name, organization",
      [id]
    );
    if (!rows.length) return Response.json({ ok: false, error: "الطلب غير موجود" }, { status: 404 });
    await notifyAdmin({
      subject: "حُذف طلب تغطية: " + rows[0].event_name,
      title: "حُذف طلب تغطية",
      rows: [["الفعالية", rows[0].event_name], ["الجهة", rows[0].organization], ["بواسطة", member.full_name]],
      path: "/adminmadar/coverage-requests",
      actorId: member.id,
      origin: siteOrigin(request),
    });
    return Response.json({ ok: true });
  } catch (e) {
    console.error("delete coverage request failed", e);
    return Response.json({ ok: false, error: "تعذّر حذف الطلب. حاول مرة أخرى" }, { status: 500 });
  }
}
