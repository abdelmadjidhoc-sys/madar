/**
 * POST /api/coverage-form
 * Public coordination form (نموذج التنسيق للتغطية الإعلامية, page /coverage-form)
 * filled in by a client who wants Madar to cover their event. Each submission
 * becomes a coverage straight away (status "new", no team yet), with no approval
 * step in between. What the client wrote is kept in coverage_requests, linked to
 * that coverage; managers open it from the coverage's page.
 * The optional logo arrives base64-encoded in the JSON body and is stored as BYTEA.
 */
import { getPool } from "@/lib/db";
import { fromQatarInput } from "@/lib/coverageMeta";
import { logActivity } from "@/lib/coverages";
import { notifyCoverageRequest } from "@/lib/notifications";
import { siteOrigin } from "@/lib/siteOrigin";
import { clientIp, tooManyAttempts } from "@/lib/rateLimit";

const LOGO_MIME_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp", "application/pdf"];
const LOGO_EXTENSIONS = /\.(png|jpe?g|svg|webp|pdf)$/i;
// Keeps the base64 JSON body under Vercel's 4.5 MB function body limit.
const LOGO_MAX_BYTES = 3 * 1024 * 1024;

function clean(value, maxLength) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

const fail = (error, status = 400) => Response.json({ ok: false, error }, { status });

export async function POST(request) {
  // A public form that creates coverages: keep a brake on floods.
  if (tooManyAttempts("coverage-form:" + clientIp(request), 10, 60 * 60 * 1000)) {
    return fail("Too many attempts", 429);
  }

  const body = await request.json().catch(() => ({}));

  // Honeypot: a hidden field real visitors never fill in.
  if (clean(body.company, 200)) return Response.json({ ok: true });

  const eventName = clean(body.eventName, 150);
  const organization = clean(body.organization, 150);
  const startsAt = fromQatarInput(body.startsAt);
  const location = clean(body.location, 200);
  const mainGoal = clean(body.mainGoal, 3000);
  const youthMessage = clean(body.youthMessage, 3000);
  const organizerName = clean(body.organizerName, 200);
  const organizerPhone = clean(body.organizerPhone, 50);
  const keyFigures = clean(body.keyFigures, 3000);
  const interviewees = clean(body.interviewees, 3000);
  const collab = body.collab === true || body.collab === false ? body.collab : null;
  const instagram = collab ? clean(body.instagram, 100) : null;
  const includeLogo = body.includeLogo === true || body.includeLogo === false ? body.includeLogo : null;
  const remarks = clean(body.remarks, 3000);
  // The client must confirm they read and accept the coverage notes.
  const accepted = body.accepted === true;

  let logoFilename = null;
  let logoMimeType = null;
  let logoData = null;
  // The logo is optional (without it the video is made without the logo); validated when sent.
  if (typeof body.logoBase64 === "string" && body.logoBase64) {
    logoFilename = clean(body.logoFilename, 200);
    logoMimeType = typeof body.logoMimeType === "string" ? body.logoMimeType : "";
    logoData = typeof body.logoBase64 === "string" ? Buffer.from(body.logoBase64, "base64") : null;
    const logoValid =
      logoFilename &&
      LOGO_EXTENSIONS.test(logoFilename) &&
      (!logoMimeType || LOGO_MIME_TYPES.includes(logoMimeType)) &&
      logoData &&
      logoData.length > 0 &&
      logoData.length <= LOGO_MAX_BYTES;
    if (!logoValid) return fail("Invalid logo");
  }

  if (
    !eventName ||
    !organization ||
    !startsAt ||
    !location ||
    !mainGoal ||
    !youthMessage ||
    !organizerName ||
    !organizerPhone ||
    collab === null ||
    (collab && !instagram) ||
    includeLogo === null ||
    !accepted
  ) {
    return fail("Missing or invalid fields");
  }

  let coverageId;
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    // The coverage itself: status "new", no team yet. A manager assigns the team next.
    const coverage = await client.query(
      `INSERT INTO coverages (title, organization, location, starts_at, status)
       VALUES ($1, $2, $3, $4, 'new') RETURNING id`,
      [eventName, organization, location, startsAt]
    );
    coverageId = coverage.rows[0].id;
    await logActivity(client, coverageId, null, "created", { note: "من نموذج التنسيق · " + organizerName });

    // Everything the client wrote, linked to that coverage.
    await client.query(
      `INSERT INTO coverage_requests
         (event_name, organization, starts_at, location, main_goal, youth_message, organizer_name,
          organizer_phone, key_figures, interviewees, collab, instagram, include_logo,
          logo_filename, logo_mime_type, logo_data, remarks, accepted_at, coverage_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,now(),$18)`,
      [
        eventName,
        organization,
        startsAt,
        location,
        mainGoal,
        youthMessage,
        organizerName,
        organizerPhone,
        keyFigures,
        interviewees,
        collab,
        instagram ? (instagram.startsWith("@") ? instagram : "@" + instagram) : null,
        includeLogo,
        logoFilename,
        logoData ? logoMimeType || "application/octet-stream" : null,
        logoData,
        remarks,
        coverageId,
      ]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("coverage request insert failed", err);
    return fail("Server error", 500);
  } finally {
    client.release();
  }

  // Emails مسؤول قسم, مؤسس and مدير النظام, after the connection is released (the pool
  // holds a single connection). Never throws: the coverage is already saved.
  await notifyCoverageRequest({
    request: { coverageId, eventName, organization, startsAt, location, organizerName, organizerPhone },
    origin: siteOrigin(request),
  });
  return Response.json({ ok: true });
}
