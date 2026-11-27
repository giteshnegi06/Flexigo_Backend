/// <reference types="node" />
// FlexiGo Stays API server.
// Locally it starts its own Node server. On Vercel, the default export below is picked up automatically
// (zero-config Hono) and every route runs as a Vercel Function, so no server is started there.
// The Node types are loaded by the reference line above, resolved from this file, not from tsconfig "types":
// Vercel type-checks through a temporary tsconfig in the OS temp folder, where "types": ["node"] cannot be found
// (vercel/vercel#17846).
import "dotenv/config";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { sql } from "drizzle-orm";
import { db, dbProblem, usingNeon } from "./db/client.js";
import { publicRoutes } from "./routes/public.js";
import { adminRoutes } from "./routes/admin.js";
import { swaggerUI } from "@hono/swagger-ui";
import { openApiDocument } from "./openapi.js";

const app = new Hono();
// Browsers may call the API only from the guest website and the admin panel.
const allowed = [process.env.FRONTEND_URL ?? "http://localhost:3000", process.env.ADMIN_URL ?? "http://localhost:5173"]
  .flatMap((s) => s.split(","))
  .map((s) => s.trim())
  .filter(Boolean);

app.use("*", logger());
app.use("*", secureHeaders());
app.use("/api/*", cors({ origin: allowed, allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE"], allowHeaders: ["Content-Type", "Authorization"] }));

app.get("/health", async (c) => {
  if (dbProblem) return c.json({ ok: false, database: "not configured", problem: dbProblem }, 503);
  try {
    await db.execute(sql`select 1`);
    return c.json({ ok: true, database: usingNeon ? "neon" : "local-pglite" });
  } catch {
    return c.json({ ok: false, database: "unreachable" }, 503);
  }
});

app.route("/api", publicRoutes);
app.route("/api/admin", adminRoutes);

// API documentation: OpenAPI JSON and Swagger UI. Set API_DOCS=off to hide them in production.
if (process.env.API_DOCS !== "off") {
  app.get("/openapi.json", (c) => c.json(openApiDocument(new URL(c.req.url).origin)));
  app.get("/docs", swaggerUI({ url: "/openapi.json", persistAuthorization: true }));
}

app.notFound((c) => c.json({ error: "Not found." }, 404));
app.onError((err, c) => {
  console.error(err);
  if (dbProblem) return c.json({ error: "The booking server is not set up yet. Please try again later." }, 503);
  return c.json({ error: "Something went wrong. Please try again." }, 500);
});

export default app;

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT ?? 4000);
  serve({ fetch: app.fetch, port }, () => console.log(`FlexiGo Stays API on http://localhost:${port} (${usingNeon ? "Neon" : "local PGlite"})`));
}
