/**
 * /manifest.webmanifest: the site's name, colors and icons for browsers and
 * for "add to home screen". Icon files are in /public.
 *
 * @returns {import("next").MetadataRoute.Manifest}
 */
export default function manifest() {
  return {
    name: "مدار | Madar",
    short_name: "Madar",
    start_url: "/",
    display: "standalone",
    lang: "ar",
    dir: "rtl",
    theme_color: "#0E5C68",
    background_color: "#0E5C68",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
