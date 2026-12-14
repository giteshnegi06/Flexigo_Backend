// Admin sign-in. The owner signs in without an email and can do everything, including managing staff. The owner
// password starts as ADMIN_PASSWORD; once the owner changes it in the admin, a hash of the new one is kept in the
// settings table (owner_password_hash) and ADMIN_PASSWORD stops working. Deleting that row puts ADMIN_PASSWORD back. Staff sign in with their own email and password and can use only the sections the owner ticked
// for them. Tokens are signed with ADMIN_SECRET and last 12 hours; a staff member's sections and active flag are
// read from the database on every request, so changes and removals apply straight away.
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import type { MiddlewareHandler } from "hono";
import { db, schema } from "../db/client.js";

const OWNER_HASH_KEY = "owner_password_hash";

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const SECRET = process.env.ADMIN_SECRET ?? "";
const TOKEN_HOURS = 12;

export const SECTIONS = ["calendar", "enquiries", "reviews", "properties", "website", "settings"] as const;
export type Section = (typeof SECTIONS)[number];
export type AdminUser =
  | { role: "owner"; id: null; name: string; email: null; sections: Section[] }
  | { role: "staff"; id: number; name: string; email: string; sections: Section[] };
export type AdminEnv = { Variables: { user: AdminUser } };

const OWNER: AdminUser = { role: "owner", id: null, name: "Owner", email: null, sections: [...SECTIONS] };

function sign(payload: string): string {
  return createHmac("sha256", SECRET).update(payload).digest("base64url");
}

export function checkPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected || !SECRET) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The owner's password: the one set in the admin if there is one, otherwise ADMIN_PASSWORD. */
export async function checkOwnerPassword(password: string): Promise<boolean> {
  if (!SECRET) return false;
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, OWNER_HASH_KEY));
  return row ? verifyPassword(password, row.value) : checkPassword(password);
}

export async function setOwnerPassword(password: string): Promise<void> {
  const value = await hashPassword(password);
  await db.insert(schema.settings).values({ key: OWNER_HASH_KEY, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } });
}

// Stored as "scrypt$<salt>$<hash>", both base64url.
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return ["scrypt", salt.toString("base64url"), hash.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await scrypt(password, Buffer.from(salt, "base64url"), expected.length);
  return timingSafeEqual(actual, expected);
}

/** Without a staff id the token is the owner's. */
export function issueToken(staffId?: number): string {
  const body = staffId ? { role: "staff", sid: staffId } : { role: "owner" };
  const payload = Buffer.from(JSON.stringify({ ...body, exp: Date.now() + TOKEN_HOURS * 3_600_000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readToken(token: string | undefined): { role: string; sid?: number } | null {
  if (!token || !SECRET) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof data.exp !== "number" || data.exp <= Date.now()) return null;
    // Tokens from before staff accounts say role "admin": they were the owner's.
    return { role: data.role === "admin" ? "owner" : data.role, sid: data.sid };
  } catch {
    return null;
  }
}

async function userFromToken(token: string | undefined): Promise<AdminUser | null> {
  const t = readToken(token);
  if (!t) return null;
  if (t.role === "owner") return OWNER;
  if (t.role !== "staff" || typeof t.sid !== "number") return null;
  const [s] = await db.select().from(schema.staff).where(eq(schema.staff.id, t.sid));
  if (!s || !s.isActive) return null;
  const sections = (s.sections as string[]).filter((x): x is Section => (SECTIONS as readonly string[]).includes(x));
  return { role: "staff", id: s.id, name: s.name, email: s.email, sections };
}

// Which section each admin API path belongs to. Paths not listed here (staff accounts) are for the owner only.
const sectionRules: [RegExp, Section[] | "anyone"][] = [
  [/^\/(summary|me)(\/|$)/, "anyone"],
  [/^\/(stays|blocked-dates|holidays)(\/|$)/, ["calendar"]],
  [/^\/(enquiries|contact-requests)(\/|$)/, ["enquiries"]],
  [/^\/reviews(\/|$)/, ["reviews"]],
  [/^\/(homes|locations|places)(\/|$)/, ["properties"]],
  [/^\/(content|images)(\/|$)/, ["website"]],
  [/^\/media(\/|$)/, ["properties", "website"]],
  [/^\/settings(\/|$)/, ["settings"]],
];

export function canUse(user: AdminUser, path: string, method: string): boolean {
  if (user.role === "owner") return true;
  const rel = path.replace(/^.*\/api\/admin/, "") || "/";
  // Property and location names appear on the calendar, reviews and overview, so anyone signed in may read the lists.
  if (method === "GET" && /^\/(homes|locations)$/.test(rel)) return true;
  const rule = sectionRules.find(([re]) => re.test(rel));
  if (!rule) return false;
  return rule[1] === "anyone" || rule[1].some((s) => user.sections.includes(s));
}

export const requireAdmin: MiddlewareHandler<AdminEnv> = async (c, next) => {
  const header = c.req.header("authorization");
  const user = await userFromToken(header?.startsWith("Bearer ") ? header.slice(7) : undefined);
  if (!user) return c.json({ error: "Please sign in again." }, 401);
  if (!canUse(user, c.req.path, c.req.method)) return c.json({ error: "Your account cannot use this part of the admin. Ask the owner for access." }, 403);
  c.set("user", user);
  await next();
};
