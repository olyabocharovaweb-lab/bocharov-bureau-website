import type { NextConfig } from "next";

/** Our Blob store's own host when Vercel provides its id, otherwise any public Blob host. */
const blobHost = `${process.env.BLOB_STORE_ID?.replace(/^store_/, "").toLowerCase() || "*"}.public.blob.vercel-storage.com`;

const dev = process.env.NODE_ENV === "development";

/**
 * 'unsafe-inline' for scripts is needed because pages are prerendered: a nonce would make every page dynamic.
 * Article text can't bring scripts in anyway — it is rendered as React elements from a whitelist.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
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
    // Blog images uploaded in /admin (app/api/admin/media).
    remotePatterns: [{ protocol: "https", hostname: blobHost, pathname: "/blog/**" }],
    formats: ["image/avif", "image/webp"],
    qualities: [75],
    deviceSizes: [390, 640, 768, 1024, 1280, 1440, 1920, 2560],
    // Fixed-width images (hero carousel 264, review photos 64/96) at 1x / 2x.
    imageSizes: [64, 96, 128, 192, 264, 384, 528],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
};

export default nextConfig;
