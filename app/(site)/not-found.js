import NotFoundView from "@/components/NotFoundView";

export const metadata = {
  title: "الصفحة غير موجودة | مدار",
  robots: { index: false },
};

/** Shown for any address the site doesn't have (see [...missing]/page.js) and for notFound() calls. */
export default function NotFound() {
  return <NotFoundView />;
}
