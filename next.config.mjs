/** @type {import('next').NextConfig} */
const nextConfig = {
  // The site used to be plain .html files — keep any old shared links working.
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/contact.html", destination: "/contact", permanent: true },
      { source: "/join.html", destination: "/join", permanent: true },
      { source: "/links.html", destination: "/links", permanent: true },
      { source: "/adminmadar.html", destination: "/adminmadar", permanent: true },
      // The old Vercel address now sends everyone to the real domain, so analytics,
      // links and logins all live on www.qatmadar.qa.
      {
        source: "/:path*",
        has: [{ type: "host", value: "madar-orcin.vercel.app" }],
        destination: "https://www.qatmadar.qa/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
