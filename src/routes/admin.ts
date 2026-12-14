// Admin API (Phase 4 version). Used by the admin panel built in Phase 7.
import { Hono } from "hono";
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, lte } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { checkOwnerPassword, hashPassword, issueToken, requireAdmin, setOwnerPassword, verifyPassword, type AdminEnv } from "../lib/auth.js";
import { nightsBetween, addDays, todayIst } from "../lib/dates.js";
import { rateLimit } from "../lib/rateLimit.js";
import {
  blockBody,
  blockedQuery,
  enquiryStatusBody,
  holidayBody,
  homeCreateBody,
  homeEditBody,
  homePhotosBody,
  IMAGE_HOSTS,
  imageKeyParam,
  locationBody,
  PLACE_CATEGORIES,
  placeBody,
  settingsBody,
  loginBody,
  passwordChangeBody,
  staffBody,
  reviewStatusBody,
  siteImageBody,
  slugify,
  staysQuery,
} from "../lib/validation.js";
import { defaultAmenities } from "../db/defaults.js";
import { refreshWebsite } from "../lib/refresh-website.js";
import { getSettings } from "../lib/pricing.js";
import { contentDefaults, contentKeys, loadContent, resetContent, saveContent, type ContentKey } from "../lib/content.js";

export const adminRoutes = new Hono<AdminEnv>();

// The owner signs in with the admin password and no email; staff with their email and own password.
adminRoutes.post("/login", rateLimit(10, 15 * 60_000), async (c) => {
  const body = loginBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: "Wrong email or password." }, 401);
  const { email, password } = body.data;
  if (!email) {
    if (!(await checkOwnerPassword(password))) return c.json({ error: "Wrong password. Staff: enter your email too." }, 401);
    return c.json({ token: issueToken() });
  }
  const [s] = await db.select().from(schema.staff).where(eq(schema.staff.email, email));
  if (!s || !(await verifyPassword(password, s.passwordHash))) return c.json({ error: "Wrong email or password." }, 401);
  if (!s.isActive) return c.json({ error: "This account is switched off. Ask the owner to turn it back on." }, 403);
  await db.update(schema.staff).set({ lastLoginAt: new Date() }).where(eq(schema.staff.id, s.id));
  return c.json({ token: issueToken(s.id) });
});

adminRoutes.use("/*", async (c, next) => (c.req.path.endsWith("/login") ? next() : requireAdmin(c, next)));

// After a successful save that changes what guests see, ask the website to refresh its copy straight away.
// Enquiry and message statuses, photo uploads (not yet used anywhere) and sign-in do not change the website.
const adminOnly = /\/(login|media|enquiries(\/\d+)?|contact-requests(\/\d+)?|staff(\/\d+)?|me\/password)$/;
adminRoutes.use("/*", async (c, next) => {
  await next();
  if (c.req.method !== "GET" && c.res.status < 400 && !adminOnly.test(c.req.path)) await refreshWebsite();
});

// Who is signed in and which sections they can use; the admin hides the rest.
adminRoutes.get("/me", (c) => {
  const u = c.get("user");
  return c.json({ role: u.role, name: u.name, email: u.email, sections: u.sections });
});

adminRoutes.put("/me/password", rateLimit(10, 15 * 60_000), async (c) => {
  const u = c.get("user");
  const body = passwordChangeBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Check the passwords." }, 400);
  if (u.role === "owner") {
    if (!(await checkOwnerPassword(body.data.current))) return c.json({ error: "Your current password is wrong." }, 400);
    await setOwnerPassword(body.data.next);
    return c.json({ ok: true });
  }
  const [s] = await db.select().from(schema.staff).where(eq(schema.staff.id, u.id));
  if (!s || !(await verifyPassword(body.data.current, s.passwordHash))) return c.json({ error: "Your current password is wrong." }, 400);
  await db.update(schema.staff).set({ passwordHash: await hashPassword(body.data.next) }).where(eq(schema.staff.id, u.id));
  return c.json({ ok: true });
});

// Staff accounts: the owner only (requireAdmin refuses these paths for staff).
const staffView = { id: schema.staff.id, name: schema.staff.name, email: schema.staff.email, sections: schema.staff.sections, isActive: schema.staff.isActive, createdAt: schema.staff.createdAt, lastLoginAt: schema.staff.lastLoginAt };

adminRoutes.get("/staff", async (c) => c.json(await db.select(staffView).from(schema.staff).orderBy(asc(schema.staff.name))));

adminRoutes.post("/staff", async (c) => {
  const body = staffBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Check the form." }, 400);
  const { password, ...rest } = body.data;
  if (!password) return c.json({ error: "Set a starting password (at least 8 characters)." }, 400);
  const [taken] = await db.select({ id: schema.staff.id }).from(schema.staff).where(eq(schema.staff.email, rest.email));
  if (taken) return c.json({ error: "Someone already uses that email." }, 409);
  const [row] = await db.insert(schema.staff).values({ ...rest, passwordHash: await hashPassword(password) }).returning(staffView);
  return c.json(row, 201);
});

adminRoutes.put("/staff/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = staffBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Check the form." }, 400);
  const { password, ...rest } = body.data;
  const [taken] = await db.select({ id: schema.staff.id }).from(schema.staff).where(eq(schema.staff.email, rest.email));
  if (taken && taken.id !== id) return c.json({ error: "Someone already uses that email." }, 409);
  const [row] = await db
    .update(schema.staff)
    .set({ ...rest, ...(password ? { passwordHash: await hashPassword(password) } : {}) })
    .where(eq(schema.staff.id, id))
    .returning(staffView);
  if (!row) return c.json({ error: "Staff member not found." }, 404);
  return c.json(row);
});

adminRoutes.delete("/staff/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const gone = await db.delete(schema.staff).where(eq(schema.staff.id, id)).returning({ id: schema.staff.id });
  if (!gone.length) return c.json({ error: "Staff member not found." }, 404);
  return c.json({ ok: true });
});

adminRoutes.get("/summary", async (c) => {
  const today = todayIst();
  const [newEnquiries, newMessages, newReviews, upcoming, homes] = await Promise.all([
    db.$count(schema.enquiries, eq(schema.enquiries.status, "new")),
    db.$count(schema.contactRequests, eq(schema.contactRequests.status, "new")),
    db.$count(schema.reviews, eq(schema.reviews.status, "pending")),
    db.$count(schema.enquiries, and(eq(schema.enquiries.status, "booked"), gte(schema.enquiries.checkIn, today))),
    db.$count(schema.homes, eq(schema.homes.isActive, true)),
  ]);
  const monthStart = today.slice(0, 8) + "01";
  const monthEnd = addDays(addDays(monthStart, 32).slice(0, 8) + "01", -1);
  const bookedNights = await db.$count(schema.blockedDates, and(gte(schema.blockedDates.night, monthStart), lte(schema.blockedDates.night, monthEnd)));
  return c.json({ newEnquiries, newMessages, newReviews, upcomingStays: upcoming, activeHomes: homes, blockedNightsThisMonth: bookedNights, today });
});

// Every property with everything its page shows, so the admin form can edit it all in one place.
// Reviews not tied to one property (homeId empty) are shown on every page; only their count is sent here.
adminRoutes.get("/homes", async (c) => {
  const [rows, photos, rooms, amenities, reviews, sharedReviews] = await Promise.all([
    db.select().from(schema.homes).orderBy(asc(schema.homes.sortOrder), asc(schema.homes.id)),
    db.select().from(schema.photos).orderBy(asc(schema.photos.sortOrder)),
    db.select().from(schema.rooms).orderBy(asc(schema.rooms.sortOrder), asc(schema.rooms.id)),
    db.select().from(schema.amenities).orderBy(asc(schema.amenities.id)),
    db.select().from(schema.reviews).where(eq(schema.reviews.status, "published")).orderBy(asc(schema.reviews.sortOrder), asc(schema.reviews.id)),
    db.$count(schema.reviews, and(isNull(schema.reviews.homeId), eq(schema.reviews.status, "published"))),
  ]);
  return c.json(
    rows.map((h) => ({
      ...h,
      photos: photos.filter((p) => p.homeId === h.id).map(({ url, alt }) => ({ url, alt })),
      rooms: rooms.filter((r) => r.homeId === h.id).map(({ name, description }) => ({ name, description })),
      amenities: amenities.filter((a) => a.homeId === h.id).map(({ group, label }) => ({ group, label })),
      reviews: reviews.filter((r) => r.homeId === h.id).map(({ guestName, guestType, rating, body, source, stayMonth }) => ({ guestName, guestType, rating, body, source, stayMonth })),
      sharedReviews,
    })),
  );
});

type PageLists = {
  rooms?: { name: string; description: string }[];
  amenities?: { group: (typeof schema.amenityGroupEnum.enumValues)[number]; label: string }[];
  reviews?: { guestName: string; guestType: (typeof schema.guestTypeEnum.enumValues)[number]; rating: number; body: string; source: string; stayMonth: string }[];
};

// Replaces a property's rooms, amenities and its own reviews with the lists sent (a list left out is kept as it is).
async function saveLists(homeId: number, { rooms, amenities, reviews }: PageLists) {
  if (rooms) {
    await db.delete(schema.rooms).where(eq(schema.rooms.homeId, homeId));
    if (rooms.length) await db.insert(schema.rooms).values(rooms.map((r, i) => ({ homeId, name: r.name, description: r.description, sortOrder: i })));
  }
  if (amenities) {
    await db.delete(schema.amenities).where(eq(schema.amenities.homeId, homeId));
    const unique = amenities.filter((a, i) => amenities.findIndex((b) => b.label.toLowerCase() === a.label.toLowerCase()) === i);
    if (unique.length) await db.insert(schema.amenities).values(unique.map((a) => ({ homeId, group: a.group, label: a.label })));
  }
  if (reviews) {
    // Only published reviews are in the form; ones waiting on the Reviews page, or hidden there, are left alone.
    await db.delete(schema.reviews).where(and(eq(schema.reviews.homeId, homeId), eq(schema.reviews.status, "published")));
    if (reviews.length) await db.insert(schema.reviews).values(reviews.map((r, i) => ({ ...r, homeId, sortOrder: 100 + i })));
  }
}

// A free slug: "pine-cottage", then "pine-cottage-2" and so on.
async function freeSlug(base: string) {
  const root = slugify(base) || "home";
  for (let n = 1; n < 100; n++) {
    const slug = n === 1 ? root : `${root}-${n}`;
    const [taken] = await db.select({ id: schema.homes.id }).from(schema.homes).where(eq(schema.homes.slug, slug));
    if (!taken) return slug;
  }
  return `${root}-${Date.now()}`;
}

// New property, with everything its page shows. Without an amenity list it starts with the standard one.
adminRoutes.post("/homes", async (c) => {
  const body = homeCreateBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const { photos, slug, highlights, compareAtPrice, area, rooms, amenities, reviews, story, goodFor, ...d } = body.data;
  const [place] = await db.select({ id: schema.locations.id }).from(schema.locations).where(eq(schema.locations.id, d.locationId));
  if (!place) return c.json({ error: "Choose a location." }, 400);
  if (slug) {
    const [taken] = await db.select({ id: schema.homes.id }).from(schema.homes).where(eq(schema.homes.slug, slug));
    if (taken) return c.json({ error: "Another property already uses that web address." }, 409);
  }
  const [{ last }] = await db.select({ last: count() }).from(schema.homes);
  const [home] = await db
    .insert(schema.homes)
    .values({
      ...d,
      slug: slug ?? (await freeSlug(d.name)),
      area: area || null,
      compareAtPrice: compareAtPrice ?? null,
      story: story || d.summary,
      beds: d.bedrooms,
      highlights,
      goodFor: goodFor ?? [],
      sortOrder: last + 1,
    })
    .returning();
  // Keep the gallery in the order it was arranged; the cover leads only when it is not already in the gallery.
  const all = photos.some((p) => p.url === d.coverPhoto) ? photos : [{ url: d.coverPhoto, alt: d.name }, ...photos];
  await db.insert(schema.photos).values(all.map((p, i) => ({ homeId: home.id, url: p.url, alt: p.alt || `${d.name}, photo ${i + 1}`, category: "living", sortOrder: i })));
  await saveLists(home.id, { rooms, reviews, amenities: amenities ?? defaultAmenities.map(([group, label]) => ({ group, label })) });
  return c.json(home, 201);
});

// Replace a home's photo list (the first photo is shown first in the photo tour).
adminRoutes.put("/homes/:id/photos", async (c) => {
  const id = Number(c.req.param("id"));
  const body = homePhotosBody.safeParse(await c.req.json().catch(() => ({})));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Property not found." }, 404);
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const [home] = await db.select({ id: schema.homes.id, name: schema.homes.name }).from(schema.homes).where(eq(schema.homes.id, id));
  if (!home) return c.json({ error: "Property not found." }, 404);
  await db.delete(schema.photos).where(eq(schema.photos.homeId, id));
  if (body.data.photos.length) {
    await db.insert(schema.photos).values(body.data.photos.map((p, i) => ({ homeId: id, url: p.url, alt: p.alt || `${home.name}, photo ${i + 1}`, category: "living", sortOrder: i })));
  }
  return c.json({ ok: true, photos: body.data.photos.length });
});

// Photo upload. The admin panel shrinks photos to WebP before sending, so they are well under the limit.
// The body is the image itself; its type is read from the first bytes, not trusted from the browser.
const MAX_UPLOAD = 4 * 1024 * 1024; // Vercel accepts request bodies up to 4.5 MB
function imageType(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("ascii", 4, 8) === "ftyp" && /avi[fs]/.test(b.toString("ascii", 8, 12))) return "image/avif";
  return null;
}

adminRoutes.post("/media", async (c) => {
  const bytes = Buffer.from(await c.req.arrayBuffer());
  if (!bytes.length) return c.json({ error: "Choose a photo to upload." }, 400);
  if (bytes.length > MAX_UPLOAD) return c.json({ error: "That photo is too large. Use one under 4 MB." }, 413);
  const mime = imageType(bytes);
  if (!mime) return c.json({ error: "Upload a JPG, PNG, WebP or AVIF photo." }, 415);
  const dim = (v: string | undefined) => (v && /^\d{1,5}$/.test(v) ? Number(v) : null);
  const [row] = await db
    .insert(schema.media)
    .values({ mime, bytes, size: bytes.length, width: dim(c.req.query("w")), height: dim(c.req.query("h")) })
    .returning({ id: schema.media.id });
  return c.json({ id: row.id, url: `/api/media/${row.id}` }, 201);
});

// Locations shown as cards under the home page hero.
adminRoutes.get("/locations", async (c) => {
  const [rows, counts] = await Promise.all([
    db.select().from(schema.locations).orderBy(asc(schema.locations.sortOrder), asc(schema.locations.name)),
    db.select({ locationId: schema.homes.locationId, n: count() }).from(schema.homes).groupBy(schema.homes.locationId),
  ]);
  return c.json(rows.map((l) => ({ ...l, homes: counts.find((x) => x.locationId === l.id)?.n ?? 0 })));
});

adminRoutes.post("/locations", async (c) => {
  const body = locationBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const slug = body.data.slug ?? slugify(body.data.name);
  const [taken] = await db.select({ id: schema.locations.id }).from(schema.locations).where(eq(schema.locations.slug, slug));
  if (taken) return c.json({ error: "A location with that name already exists." }, 409);
  const [row] = await db.insert(schema.locations).values({ ...body.data, slug }).returning();
  return c.json(row, 201);
});

adminRoutes.put("/locations/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = locationBody.safeParse(await c.req.json().catch(() => ({})));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Location not found." }, 404);
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const { slug, ...rest } = body.data; // the web address stays the same, so shared links keep working
  const [row] = await db.update(schema.locations).set(rest).where(eq(schema.locations.id, id)).returning();
  return row ? c.json(row) : c.json({ error: "Location not found." }, 404);
});

adminRoutes.delete("/locations/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Location not found." }, 404);
  const [inUse] = await db.select({ n: count() }).from(schema.homes).where(eq(schema.homes.locationId, id));
  if (inUse.n) return c.json({ error: `Move its ${inUse.n} ${inUse.n === 1 ? "property" : "properties"} to another location first.` }, 409);
  const gone = await db.delete(schema.locations).where(eq(schema.locations.id, id)).returning({ id: schema.locations.id });
  return gone.length ? c.json({ ok: true }) : c.json({ error: "Location not found." }, 404);
});

// Everything the stay timeline needs for a date range: each active property, the enquiries that touch the
// range (booked ones are stays; new and contacted ones are tentative) and blocked nights grouped into runs.
adminRoutes.get("/stays", async (c) => {
  const q = staysQuery.safeParse(c.req.query());
  if (!q.success || q.data.to < q.data.from) return c.json({ error: "Send from and to dates." }, 400);
  const { from, to } = q.data;
  if (nightsBetween(from, to).length > 93) return c.json({ error: "Ask for up to three months at a time." }, 400);
  const [homes, stays, nights] = await Promise.all([
    db.select({ id: schema.homes.id, name: schema.homes.name, coverPhoto: schema.homes.coverPhoto }).from(schema.homes).where(eq(schema.homes.isActive, true)).orderBy(asc(schema.homes.sortOrder), asc(schema.homes.id)),
    db
      .select({
        id: schema.enquiries.id,
        homeId: schema.enquiries.homeId,
        name: schema.enquiries.name,
        phone: schema.enquiries.phone,
        checkIn: schema.enquiries.checkIn,
        checkOut: schema.enquiries.checkOut,
        adults: schema.enquiries.adults,
        children: schema.enquiries.children,
        quotedTotal: schema.enquiries.quotedTotal,
        status: schema.enquiries.status,
      })
      .from(schema.enquiries)
      .where(and(inArray(schema.enquiries.status, ["new", "contacted", "booked"]), lt(schema.enquiries.checkIn, addDays(to, 1)), gte(schema.enquiries.checkOut, from)))
      .orderBy(asc(schema.enquiries.checkIn)),
    db
      .select({ homeId: schema.blockedDates.homeId, night: schema.blockedDates.night, source: schema.blockedDates.source, note: schema.blockedDates.note })
      .from(schema.blockedDates)
      .where(and(gte(schema.blockedDates.night, from), lte(schema.blockedDates.night, to)))
      .orderBy(asc(schema.blockedDates.homeId), asc(schema.blockedDates.source), asc(schema.blockedDates.night)),
  ]);
  // Back-to-back nights with the same property, source and note become one block from its first night to the
  // morning after its last.
  const blocks: { homeId: number; source: string; note: string | null; from: string; to: string }[] = [];
  for (const n of nights) {
    const last = blocks.at(-1);
    if (last && last.homeId === n.homeId && last.source === n.source && last.note === n.note && last.to === n.night) last.to = addDays(n.night, 1);
    else blocks.push({ homeId: n.homeId, source: n.source, note: n.note, from: n.night, to: addDays(n.night, 1) });
  }
  return c.json({ today: todayIst(), homes, stays, blocks });
});

adminRoutes.get("/blocked-dates", async (c) => {
  const q = blockedQuery.safeParse(c.req.query());
  if (!q.success) return c.json({ error: "Send homeId, from and to." }, 400);
  const rows = await db
    .select({ night: schema.blockedDates.night, source: schema.blockedDates.source, note: schema.blockedDates.note })
    .from(schema.blockedDates)
    .where(and(eq(schema.blockedDates.homeId, q.data.homeId), gte(schema.blockedDates.night, q.data.from), lte(schema.blockedDates.night, q.data.to)))
    .orderBy(asc(schema.blockedDates.night));
  return c.json(rows);
});

adminRoutes.get("/enquiries", async (c) => {
  const status = c.req.query("status");
  const valid = ["new", "contacted", "booked", "closed"] as const;
  const filter = valid.find((s) => s === status);
  const rows = await db
    .select({
      id: schema.enquiries.id,
      home: schema.homes.name,
      checkIn: schema.enquiries.checkIn,
      checkOut: schema.enquiries.checkOut,
      adults: schema.enquiries.adults,
      children: schema.enquiries.children,
      name: schema.enquiries.name,
      email: schema.enquiries.email,
      phone: schema.enquiries.phone,
      message: schema.enquiries.message,
      quotedTotal: schema.enquiries.quotedTotal,
      status: schema.enquiries.status,
      sourcePage: schema.enquiries.sourcePage,
      createdAt: schema.enquiries.createdAt,
    })
    .from(schema.enquiries)
    .innerJoin(schema.homes, eq(schema.homes.id, schema.enquiries.homeId))
    .where(filter ? eq(schema.enquiries.status, filter) : undefined)
    .orderBy(desc(schema.enquiries.createdAt));
  return c.json(rows);
});

adminRoutes.patch("/enquiries/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = enquiryStatusBody.safeParse(await c.req.json().catch(() => ({})));
  if (!Number.isInteger(id) || !body.success) return c.json({ error: "Invalid request." }, 400);
  const [row] = await db.update(schema.enquiries).set({ status: body.data.status }).where(eq(schema.enquiries.id, id)).returning({ id: schema.enquiries.id, status: schema.enquiries.status });
  if (!row) return c.json({ error: "Enquiry not found." }, 404);
  return c.json(row);
});

adminRoutes.put("/homes/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = homeEditBody.safeParse(await c.req.json().catch(() => ({})));
  if (!Number.isInteger(id) || !body.success) return c.json({ error: body.success ? "Invalid property." : body.error.issues[0]?.message }, 400);
  const { rooms, amenities, reviews, ...fields } = body.data;
  const [row] = await db.update(schema.homes).set({ ...fields, updatedAt: new Date() }).where(eq(schema.homes.id, id)).returning();
  if (!row) return c.json({ error: "Property not found." }, 404);
  await saveLists(id, { rooms, amenities, reviews });
  return c.json(row);
});

adminRoutes.post("/blocked-dates", async (c) => {
  const body = blockBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const { homeId, from, to, action, note } = body.data;
  if (to < from) return c.json({ error: "End date must be on or after start date." }, 400);
  const nights = nightsBetween(from, addDays(to, 1));
  if (nights.length > 366) return c.json({ error: "Block up to one year at a time." }, 400);
  if (action === "block") {
    await db
      .insert(schema.blockedDates)
      .values(nights.map((night) => ({ homeId, night, source: "manual" as const, note })))
      .onConflictDoNothing();
  } else {
    await db
      .delete(schema.blockedDates)
      .where(and(eq(schema.blockedDates.homeId, homeId), eq(schema.blockedDates.source, "manual"), gte(schema.blockedDates.night, from), lte(schema.blockedDates.night, to)));
  }
  return c.json({ ok: true, nights: nights.length, action });
});

// Website images (hero, "a day here", seasons, collection panels). Only the address and description change.
adminRoutes.get("/images", async (c) => {
  const rows = await db.select().from(schema.siteImages).orderBy(asc(schema.siteImages.sortOrder));
  return c.json({ images: rows, allowedHosts: IMAGE_HOSTS });
});

adminRoutes.patch("/images/:key", async (c) => {
  const key = imageKeyParam.safeParse(c.req.param());
  const body = siteImageBody.safeParse(await c.req.json().catch(() => ({})));
  if (!key.success) return c.json({ error: "Image not found." }, 404);
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  if (!Object.keys(body.data).length) return c.json({ error: "Nothing to change." }, 400);
  const [row] = await db
    .update(schema.siteImages)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(schema.siteImages.key, key.data.key))
    .returning();
  return row ? c.json(row) : c.json({ error: "Image not found." }, 404);
});

// Messages from the website's "Get in touch" popup.
adminRoutes.get("/contact-requests", async (c) => {
  const rows = await db.select().from(schema.contactRequests).orderBy(desc(schema.contactRequests.createdAt)).limit(300);
  return c.json(rows);
});

adminRoutes.patch("/contact-requests/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = enquiryStatusBody.safeParse(await c.req.json().catch(() => ({})));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Message not found." }, 404);
  if (!body.success) return c.json({ error: "Unknown status." }, 400);
  const [row] = await db.update(schema.contactRequests).set({ status: body.data.status }).where(eq(schema.contactRequests.id, id)).returning();
  return row ? c.json(row) : c.json({ error: "Message not found." }, 404);
});

// Reviews written by guests on the website, newest first, with the property name. Waiting ones are not on the website.
adminRoutes.get("/reviews", async (c) => {
  const rows = await db
    .select({
      id: schema.reviews.id,
      home: schema.homes.name,
      homeSlug: schema.homes.slug,
      guestName: schema.reviews.guestName,
      guestType: schema.reviews.guestType,
      rating: schema.reviews.rating,
      body: schema.reviews.body,
      stayMonth: schema.reviews.stayMonth,
      phone: schema.reviews.phone,
      status: schema.reviews.status,
      createdAt: schema.reviews.createdAt,
    })
    .from(schema.reviews)
    .leftJoin(schema.homes, eq(schema.homes.id, schema.reviews.homeId))
    .where(eq(schema.reviews.source, "Website"))
    .orderBy(desc(schema.reviews.createdAt))
    .limit(300);
  return c.json(rows);
});

adminRoutes.patch("/reviews/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = reviewStatusBody.safeParse(await c.req.json().catch(() => ({})));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Review not found." }, 404);
  if (!body.success) return c.json({ error: "Unknown status." }, 400);
  const [row] = await db.update(schema.reviews).set({ status: body.data.status }).where(eq(schema.reviews.id, id)).returning({ id: schema.reviews.id, status: schema.reviews.status });
  return row ? c.json(row) : c.json({ error: "Review not found." }, 404);
});

adminRoutes.delete("/reviews/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Review not found." }, 404);
  const [row] = await db.delete(schema.reviews).where(eq(schema.reviews.id, id)).returning({ id: schema.reviews.id });
  return row ? c.json({ ok: true }) : c.json({ error: "Review not found." }, 404);
});

// Holidays shown in the website date picker.
adminRoutes.get("/holidays", async (c) => {
  const rows = await db.select().from(schema.holidays).orderBy(asc(schema.holidays.day));
  return c.json(rows);
});

adminRoutes.post("/holidays", async (c) => {
  const body = holidayBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const [row] = await db
    .insert(schema.holidays)
    .values(body.data)
    .onConflictDoUpdate({ target: schema.holidays.day, set: { name: body.data.name } })
    .returning();
  return c.json(row, 201);
});

adminRoutes.delete("/holidays/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Holiday not found." }, 404);
  const gone = await db.delete(schema.holidays).where(eq(schema.holidays.id, id)).returning({ id: schema.holidays.id });
  return gone.length ? c.json({ ok: true }) : c.json({ error: "Holiday not found." }, 404);
});

// Settings: contact details shown across the website, and the tax and advance used in every quote.
const SETTING_KEYS = { hostName: "host_name", phone: "phone", email: "email", whatsappNumber: "whatsapp_number", taxPercent: "tax_percent", advancePercent: "advance_percent" } as const;

adminRoutes.get("/settings", async (c) => {
  const s = await getSettings();
  return c.json({
    hostName: s.host_name ?? "",
    phone: s.phone ?? "",
    email: s.email ?? "",
    whatsappNumber: s.whatsapp_number ?? "",
    taxPercent: Number(s.tax_percent ?? 0),
    advancePercent: Number(s.advance_percent ?? 30),
  });
});

adminRoutes.put("/settings", async (c) => {
  const body = settingsBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const rows = Object.entries(SETTING_KEYS).map(([field, key]) => ({ key, value: String(body.data[field as keyof typeof SETTING_KEYS]) }));
  for (const row of rows) {
    await db.insert(schema.settings).values(row).onConflictDoUpdate({ target: schema.settings.key, set: { value: row.value } });
  }
  return c.json(body.data);
});

// Places in the Shimla guide and the home page's "Around you" list.
adminRoutes.get("/places", async (c) => {
  const rows = await db.select().from(schema.places).orderBy(asc(schema.places.sortOrder), asc(schema.places.id));
  return c.json({ places: rows, categories: PLACE_CATEGORIES });
});

adminRoutes.post("/places", async (c) => {
  const body = placeBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const [row] = await db.insert(schema.places).values(body.data).returning();
  return c.json(row, 201);
});

adminRoutes.put("/places/:id", async (c) => {
  const id = Number(c.req.param("id"));
  const body = placeBody.safeParse(await c.req.json().catch(() => ({})));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Place not found." }, 404);
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const [row] = await db.update(schema.places).set(body.data).where(eq(schema.places.id, id)).returning();
  return row ? c.json(row) : c.json({ error: "Place not found." }, 404);
});

adminRoutes.delete("/places/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Place not found." }, 404);
  const gone = await db.delete(schema.places).where(eq(schema.places.id, id)).returning({ id: schema.places.id });
  return gone.length ? c.json({ ok: true }) : c.json({ error: "Place not found." }, 404);
});

// Website text: every part as the website shows it now, plus the starting text so a part can be put back.
adminRoutes.get("/content", async (c) => {
  const saved = await db.select({ key: schema.siteContent.key, updatedAt: schema.siteContent.updatedAt }).from(schema.siteContent);
  return c.json({ content: await loadContent(), defaults: contentDefaults, saved: Object.fromEntries(saved.map((r) => [r.key, r.updatedAt])) });
});

adminRoutes.put("/content/:key", async (c) => {
  const key = c.req.param("key") as ContentKey;
  if (!contentKeys.includes(key)) return c.json({ error: "Unknown part of the website." }, 404);
  const result = await saveContent(key, await c.req.json().catch(() => null));
  return result.ok ? c.json({ key, value: result.value }) : c.json({ error: result.error }, 400);
});

adminRoutes.delete("/content/:key", async (c) => {
  const key = c.req.param("key") as ContentKey;
  if (!contentKeys.includes(key)) return c.json({ error: "Unknown part of the website." }, 404);
  return c.json({ key, value: await resetContent(key) });
});
