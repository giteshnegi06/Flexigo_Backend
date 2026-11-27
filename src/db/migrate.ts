// Applies the SQL migrations in ./drizzle to the database (Neon, or local PGlite when DATABASE_URL is empty).
import { db, usingNeon } from "./client.js";

const folder = "./drizzle";

if (usingNeon) {
  const { migrate } = await import("drizzle-orm/neon-http/migrator");
  await migrate(db, { migrationsFolder: folder });
} else {
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await migrate(db as any, { migrationsFolder: folder });
}

console.log(`Migrations applied to ${usingNeon ? "Neon" : "local PGlite"} database.`);
process.exit(0);
