import Link from "next/link";
import { formatDateTime } from "@/lib/coverageMeta";

/** One managers' meeting as a clickable row. */
export default function MeetingRow({ meeting }) {
  const place = meeting.location || (meeting.meetingUrl ? "عبر الإنترنت" : "");
  return (
    <Link className="coverage-row" href={"/adminmadar/meetings/" + meeting.id}>
      <div className="coverage-row-main">
        <h3>{meeting.title}</h3>
        <p className="coverage-row-meta">
          {formatDateTime(meeting.startsAt)}
          {place ? " · " + place : ""}
        </p>
      </div>
    </Link>
  );
}
