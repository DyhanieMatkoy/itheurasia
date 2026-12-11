import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  basePath: "/itheurasia",
  output: "standalone",
  skipProxyUrlNormalize: true,
  async redirects() {
    return [
      { source: "/app/investor/catalog", destination: "/projects", permanent: false },
      { source: "/:locale(ru|en|kk|zh)/app/investor/catalog", destination: "/:locale/projects", permanent: false },
      { source: "/app/investor/projects/:id", destination: "/projects/:id", permanent: false },
      { source: "/:locale(ru|en|kk|zh)/app/investor/projects/:id", destination: "/:locale/projects/:id", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "api.dicebear.com" },
    ],
  },
};

export default withNextIntl(nextConfig);
