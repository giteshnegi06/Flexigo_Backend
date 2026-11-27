// Small in-memory rate limiter for public form endpoints (one server instance).
import type { MiddlewareHandler } from "hono";

export function rateLimit(max: number, windowMs: number): MiddlewareHandler {
  const hits = new Map<string, number[]>();
  return async (c, next) => {
    const ip = c.req.header("x-forwarded-for")?.split(",")[0].trim() || c.req.header("x-real-ip") || "local";
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return c.json({ error: "Too many requests. Please try again in a few minutes." }, 429);
    recent.push(now);
    hits.set(ip, recent);
    await next();
  };
}
