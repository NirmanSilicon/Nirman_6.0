import type { NextConfig } from "next";

const backend = process.env.AGENT_X_BACKEND_URL || "http://127.0.0.1:8010";
const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  output: "standalone",
  async rewrites() {
    const map = (sources: string[]) => sources.map(source => ({ source, destination: backend + source }));
    return {
      beforeFiles: [{ source: "/web-scraper", destination: backend + "/" }, ...map(["/dashboard", "/sandbox", "/sandbox-sites/:path*", "/fake-vendor-site", "/fake-blog-scrape", "/trap/vendor-portal"])],
      afterFiles: [],
      fallback: map(["/v1/:path*", "/sandbox/api/:path*", "/api/:path*", "/playground/api/:path*"]),
    };
  },
};
export default config;
