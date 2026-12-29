import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const createDb = () => {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set: connect the Neon database to this environment (docs/blog-admin.md).");
  return drizzle(neon(url), { schema });
};

let db: ReturnType<typeof createDb> | undefined;

/** Created on first use, so importing this module never needs the database. */
export const getDb = () => (db ??= createDb());

export { schema };
