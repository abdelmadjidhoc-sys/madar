/**
 * GET /api/admin/coverages/:id/logo
 * Downloads the logo the organizer attached to the coordination form.
 * عضو and above (the same people who can see the coverage).
 */
import { authorize } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { isMemberOrAbove } from "@/lib/roles";

export async function GET(request, { params }) {
  const { denied } = await authorize(request, isMemberOrAbove);
  if (denied) return denied;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });

  const { rows } = await getPool().query(
    "SELECT logo_filename, logo_mime_type, logo_data FROM coverage_briefs WHERE coverage_id = $1 AND logo_data IS NOT NULL",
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
