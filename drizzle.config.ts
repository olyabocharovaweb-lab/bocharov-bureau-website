import { defineConfig } from "drizzle-kit";

/** Only used to generate SQL into ./drizzle (npm run db:generate). Applying it: npm run db:migrate. */
export default defineConfig({ dialect: "postgresql", schema: "./lib/db/schema.ts", out: "./drizzle" });
