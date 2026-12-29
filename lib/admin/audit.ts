import "server-only";
import { getDb, schema } from "@/lib/db";
import type { Admin } from "./auth";

export const audit = (admin: Admin, action: string, target = "") =>
  getDb().insert(schema.auditLog).values({ actor: admin.email, action, target });
