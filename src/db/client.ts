// Database connection.
// Production and shared development use Neon (DATABASE_URL = the Neon pooled connection string).
// If DATABASE_URL is not set, a local PGlite database in ./.local-db is used so the API can run offline.
import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import * as schema from "./schema.js";

type Db = ReturnType<typeof drizzleNeon<typeof schema>>;

const url = process.env.DATABASE_URL?.trim();

export const usingNeon = Boolean(url && url.startsWith("postgres"));

async function createDb(): Promise<Db> {
  if (usingNeon) {
    return drizzleNeon(neon(url!), { schema });
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL must be set to the Neon connection string in production.");
  }
  // Module names held in variables so hosting bundlers (Vercel) do not try to pack PGlite, a development-only package.
  const pgliteModule = "@electric-sql/pglite";
  const drizzlePgliteModule = "drizzle-orm/pglite";
  const { PGlite } = (await import(pgliteModule)) as typeof import("@electric-sql/pglite");
  const { drizzle } = (await import(drizzlePgliteModule)) as typeof import("drizzle-orm/pglite");
  const client = new PGlite(process.env.LOCAL_DB_DIR ?? "./.local-db");
  // PGlite and Neon share the same Drizzle query API, so the rest of the code does not need to know which one is used.
  return drizzle(client, { schema }) as unknown as Db;
}

export const db: Db = await createDb();
export { schema };
