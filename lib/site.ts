/** Absolute site origin: the Vercel production domain, localhost in dev. Used for metadata, sitemap and RSS. */
export const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";
