// Database connection.
// Production and shared development use Neon (DATABASE_URL = the Neon pooled connection string).
// If DATABASE_URL is not set, a local PGlite database in ./.local-db is used so the API can run offline.
import "dotenv/config";
import net from "node:net";
import { neon } from "@neondatabase/serverless";

// Node tries each of Neon's addresses for only 250 ms by default. On slower connections every attempt runs out,
// so queries sent together fail with UND_ERR_CONNECT_TIMEOUT (a property page sends several at once). Allow 2 s.
net.setDefaultAutoSelectFamilyAttemptTimeout(2000);
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import * as schema from "./schema.js";

type Db = ReturnType<typeof drizzleNeon<typeof schema>>;

// Accept the common ways the Neon string gets pasted: wrapped in quotes, or copied from the "psql ..." snippet.
const url = process.env.DATABASE_URL?.trim()
  .replace(/^psql\s+/, "")
  .replace(/^["']|["']$/g, "")
  .trim();

export const usingNeon = Boolean(url && /^postgres(ql)?:\/\//.test(url));

/** Why the database is not available, if it is not. Shown by GET /health so a hosting mistake is easy to spot. */
export let dbProblem: string | null = null;

// A stand-in database that explains the problem when used, instead of crashing the whole API at startup.
function unavailable(reason: string): Db {
  dbProblem = reason;
  return new Proxy({} as Db, {
    get(_target, prop) {
      if (prop === "then") return undefined; // so awaiting it does not throw
      throw new Error(reason);
    },
  });
}

async function createDb(): Promise<Db> {
  if (usingNeon) {
    return drizzleNeon(neon(url!), { schema });
  }
  if (process.env.VERCEL || process.env.NODE_ENV === "production") {
    return unavailable(
      url
        ? "DATABASE_URL is set but is not a postgres:// connection string. Paste only the Neon pooled connection string (Neon console: Connect > Pooled connection), then redeploy."
        : "DATABASE_URL is not set. Add the Neon pooled connection string in the hosting settings (Vercel: Project Settings > Environment Variables), then redeploy.",
    );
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
