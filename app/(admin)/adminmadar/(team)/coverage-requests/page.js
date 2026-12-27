import { redirect } from "next/navigation";

/** The list of coverage requests is gone: every form is a coverage now, opened from the coverages page. */
export default function CoverageRequestsPage() {
  redirect("/adminmadar/coverages");
}
