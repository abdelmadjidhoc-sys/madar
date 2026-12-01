import { notFound } from "next/navigation";

/**
 * Catches every address no other page matches and hands it to
 * app/(site)/not-found.js, so a mistyped or outdated link gets the Madar
 * "page not found" screen instead of the framework's default one. (The app
 * has two root layouts, so there is no single top-level not-found file.)
 */
export default function MissingPage() {
  notFound();
}
