import { notFound } from "next/navigation";

/**
 * Catches every /en address no other page matches and hands it to
 * app/(en)/en/not-found.js (same idea as app/(site)/[...missing]/page.js).
 */
export default function MissingPage() {
  notFound();
}
