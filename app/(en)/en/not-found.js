import NotFoundView from "@/components/NotFoundView";

export const metadata = {
  title: "Page not found | Madar",
  robots: { index: false },
};

/** Shown for any /en address the site doesn't have (see [...missing]/page.js) and for notFound() calls. */
export default function NotFound() {
  return <NotFoundView />;
}
