import { drizzle } from "drizzle-orm/neon-serverless";
import { Pool, neonConfig } from "@neondatabase/serverless";
import * as schema from "./schema";

neonConfig.fetchConnectionCache = true;

const connectionString =
  process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/cloud_crisis";

// For local/mock development without an active remote database URL
let dbInstance: any = null;

export function getDb() {
  if (!dbInstance) {
    const pool = new Pool({ connectionString });
    dbInstance = drizzle(pool, { schema });
  }
  return dbInstance;
}

export const db = getDb();
