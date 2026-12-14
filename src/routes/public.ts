// Public API used by the guest website.
import { Hono } from "hono";
import { and, asc, count, eq, gte, inArray, isNull, lte, or, type SQL } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { addDays, nightsBetween, todayIst } from "../lib/dates.js";
import { blockedNights, buildQuote, getSettings, QuoteError } from "../lib/pricing.js";
import { availabilityQuery, contactBody, enquiryBody, holidaysQuery, quoteBody, reviewsQuery, reviewSubmitBody, slugParam } from "../lib/validation.js";
import { rateLimit } from "../lib/rateLimit.js";
import { loadContent } from "../lib/content.js";
import { notifyContact, notifyHost, notifyReview } from "../lib/notify.js";

export const publicRoutes = new Hono();

const cardFields = {
  id: schema.homes.id,
  slug: schema.homes.slug,
  name: schema.homes.name,
  tagline: schema.homes.tagline,
  summary: schema.homes.summary,
  maxGuests: schema.homes.maxGuests,
  bedrooms: schema.homes.bedrooms,
  beds: schema.homes.beds,
  bathrooms: schema.homes.bathrooms,
  nightlyPrice: schema.homes.nightlyPrice,
  weekendPrice: schema.homes.weekendPrice,
  compareAtPrice: schema.homes.compareAtPrice,
  minNights: schema.homes.minNights,
  view: schema.homes.view,
  wifiMbps: schema.homes.wifiMbps,
  highlights: schema.homes.highlights,
  goodFor: schema.homes.goodFor,
  coverPhoto: schema.homes.coverPhoto,
  propertyType: schema.homes.propertyType,
  area: schema.homes.area,
  locationSlug: schema.locations.slug,
  locationName: schema.locations.name,
};

// Home cards always come with their location (for "Panthaghati, Shimla" and the location pages).
const cards = () => db.select(cardFields).from(schema.homes).leftJoin(schema.locations, eq(schema.homes.locationId, schema.locations.id));

async function findHome(slug: string) {
  const [home] = await db
    .select()
    .from(schema.homes)
    .where(and(eq(schema.homes.slug, slug), eq(schema.homes.isActive, true)));
  return home;
}

publicRoutes.get("/site", async (c) => {
  const s = await getSettings();
  const count = await db.$count(schema.reviews, eq(schema.reviews.status, "published"));
  return c.json({
    hostName: s.host_name ?? "",
    phone: s.phone ?? "",
    email: s.email ?? "",
    whatsappNumber: s.whatsapp_number ?? "",
    taxPercent: Number(s.tax_percent ?? 0),
    advancePercent: Number(s.advance_percent ?? 30),
    reviewCount: count,
  });
});

publicRoutes.get("/homes", async (c) => {
  const rows = await cards().where(eq(schema.homes.isActive, true)).orderBy(asc(schema.homes.sortOrder));
  return c.json(rows);
});

// Location cards under the home page hero, with how many homes each has.
publicRoutes.get("/locations", async (c) => {
  const [rows, counts] = await Promise.all([
    db.select().from(schema.locations).where(eq(schema.locations.isActive, true)).orderBy(asc(schema.locations.sortOrder), asc(schema.locations.name)),
    db.select({ locationId: schema.homes.locationId, n: count() }).from(schema.homes).where(eq(schema.homes.isActive, true)).groupBy(schema.homes.locationId),
  ]);
  return c.json(rows.map(({ id, slug, name, description, image, imageAlt }) => ({ slug, name, description, image, imageAlt, homeCount: counts.find((x) => x.locationId === id)?.n ?? 0 })));
});

// One location's page: the location and its homes, each with a few photos for the card slider and its amenities for filters.
publicRoutes.get("/locations/:slug", async (c) => {
  const parsed = slugParam.safeParse(c.req.param());
  if (!parsed.success) return c.json({ error: "Location not found." }, 404);
  const [place] = await db.select().from(schema.locations).where(and(eq(schema.locations.slug, parsed.data.slug), eq(schema.locations.isActive, true)));
  if (!place) return c.json({ error: "Location not found." }, 404);
  const homes = await cards()
    .where(and(eq(schema.homes.isActive, true), eq(schema.homes.locationId, place.id)))
    .orderBy(asc(schema.homes.sortOrder));
  const ids = homes.map((h) => h.id);
  const [photos, amenities] = ids.length
    ? await Promise.all([
        db.select({ homeId: schema.photos.homeId, url: schema.photos.url, alt: schema.photos.alt }).from(schema.photos).where(inArray(schema.photos.homeId, ids)).orderBy(asc(schema.photos.sortOrder)),
        db.select({ homeId: schema.amenities.homeId, label: schema.amenities.label }).from(schema.amenities).where(inArray(schema.amenities.homeId, ids)),
      ])
    : [[], []];
  const { id: _id, isActive: _a, sortOrder: _s, ...location } = place;
  return c.json({
    location,
    homes: homes.map((h) => ({
      ...h,
      photos: photos.filter((p) => p.homeId === h.id).slice(0, 6).map(({ url, alt }) => ({ url, alt })),
      amenities: amenities.filter((a) => a.homeId === h.id).map((a) => a.label),
    })),
  });
});

publicRoutes.get("/homes/:slug", async (c) => {
  const parsed = slugParam.safeParse(c.req.param());
  if (!parsed.success) return c.json({ error: "Property not found." }, 404);
  const home = await findHome(parsed.data.slug);
  if (!home) return c.json({ error: "Property not found." }, 404);
  const [rooms, photos, amenities, reviews] = await Promise.all([
    db.select().from(schema.rooms).where(eq(schema.rooms.homeId, home.id)).orderBy(asc(schema.rooms.sortOrder)),
    db.select().from(schema.photos).where(eq(schema.photos.homeId, home.id)).orderBy(asc(schema.photos.sortOrder)),
    db.select().from(schema.amenities).where(eq(schema.amenities.homeId, home.id)),
    db
      .select()
      .from(schema.reviews)
      .where(and(eq(schema.reviews.status, "published"), or(eq(schema.reviews.homeId, home.id), isNull(schema.reviews.homeId))))
      .orderBy(asc(schema.reviews.sortOrder), asc(schema.reviews.id)),
  ]);
  const { icalUrl: _ical, ...publicHome } = home; // never expose the private calendar link
  const [location] = home.locationId ? await db.select({ slug: schema.locations.slug, name: schema.locations.name }).from(schema.locations).where(eq(schema.locations.id, home.locationId)) : [];
  return c.json({ ...publicHome, location: location ?? null, rooms, photos, amenities, reviews: reviews.map(({ phone: _p, status: _s, ...r }) => r) });
});

publicRoutes.get("/homes/:slug/availability", async (c) => {
  const slug = slugParam.safeParse(c.req.param());
  const q = availabilityQuery.safeParse(c.req.query());
  if (!slug.success) return c.json({ error: "Property not found." }, 404);
  if (!q.success) return c.json({ error: "Send from and to dates as YYYY-MM-DD." }, 400);
  const { from, to } = q.data;
  if (to < from || nightsBetween(from, to).length > 400) return c.json({ error: "Choose a range of up to 400 days." }, 400);
  const home = await findHome(slug.data.slug);
  if (!home) return c.json({ error: "Property not found." }, 404);
  const booked = await blockedNights(home.id, from, to);
  return c.json({ slug: home.slug, from, to, booked, minNights: home.minNights, today: todayIst() });
});

publicRoutes.post("/quote", rateLimit(60, 60_000), async (c) => {
  const body = quoteBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  const home = await findHome(body.data.slug);
  if (!home) return c.json({ error: "Property not found." }, 404);
  try {
    return c.json(await buildQuote(home, body.data.checkIn, body.data.checkOut, body.data.guests));
  } catch (e) {
    if (e instanceof QuoteError) return c.json({ error: e.message, code: e.code, ...e.extra }, 409);
    throw e;
  }
});

publicRoutes.post("/enquiries", rateLimit(5, 10 * 60_000), async (c) => {
  const body = enquiryBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  if (body.data.website) return c.json({ ok: true }); // bot filled the hidden field
  const d = body.data;
  if (d.adults + d.children !== d.guests) return c.json({ error: "Adults and children must add up to the number of guests." }, 400);
  const home = await findHome(d.slug);
  if (!home) return c.json({ error: "Property not found." }, 404);
  let quote;
  try {
    quote = await buildQuote(home, d.checkIn, d.checkOut, d.guests);
  } catch (e) {
    if (e instanceof QuoteError) return c.json({ error: e.message, code: e.code, ...e.extra }, 409);
    throw e;
  }
  const [row] = await db
    .insert(schema.enquiries)
    .values({
      homeId: home.id,
      checkIn: d.checkIn,
      checkOut: d.checkOut,
      adults: d.adults,
      children: d.children,
      name: d.name,
      email: d.email,
      phone: d.phone,
      message: d.message,
      quotedTotal: quote.total,
      quote: JSON.stringify(quote),
      sourcePage: d.sourcePage,
    })
    .returning({ id: schema.enquiries.id });
  await notifyHost({ id: row.id, home: home.name, name: d.name, phone: d.phone, email: d.email, checkIn: d.checkIn, checkOut: d.checkOut, guests: d.guests, total: quote.total });
  return c.json({ ok: true, enquiryId: row.id, quote }, 201);
});

publicRoutes.get("/reviews", async (c) => {
  const q = reviewsQuery.safeParse(c.req.query());
  if (!q.success) return c.json({ error: "Invalid filter." }, 400);
  const conditions: (SQL | undefined)[] = [eq(schema.reviews.status, "published")];
  if (q.data.type) conditions.push(eq(schema.reviews.guestType, q.data.type));
  if (q.data.home) {
    const home = await findHome(q.data.home);
    if (home) conditions.push(or(eq(schema.reviews.homeId, home.id), isNull(schema.reviews.homeId)));
  }
  const rows = await db
    .select()
    .from(schema.reviews)
    .where(and(...conditions))
    .orderBy(asc(schema.reviews.sortOrder), asc(schema.reviews.id));
  return c.json(rows.map(({ phone: _p, status: _s, ...r }) => r));
});

// A guest writes a review on a property's page. It waits for the host to publish it (admin panel > Reviews).
publicRoutes.post("/reviews", rateLimit(5, 10 * 60_000), async (c) => {
  const body = reviewSubmitBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  if (body.data.website) return c.json({ ok: true }); // bot filled the hidden field
  const { slug, phone, website: _w, ...r } = body.data;
  const home = await findHome(slug);
  if (!home) return c.json({ error: "Property not found." }, 404);
  const [row] = await db
    .insert(schema.reviews)
    .values({ ...r, homeId: home.id, source: "Website", status: "pending", phone: phone || null, sortOrder: 1000 })
    .returning({ id: schema.reviews.id });
  await notifyReview({ id: row.id, home: home.name, name: r.guestName, rating: r.rating, body: r.body });
  return c.json({ ok: true, id: row.id }, 201);
});

// Holidays for the date picker. Defaults to the next 13 months from today.
publicRoutes.get("/holidays", async (c) => {
  const q = holidaysQuery.safeParse(c.req.query());
  if (!q.success) return c.json({ error: "Send from and to dates as YYYY-MM-DD." }, 400);
  const from = q.data.from ?? todayIst();
  const to = q.data.to ?? addDays(from, 400);
  const rows = await db
    .select({ day: schema.holidays.day, name: schema.holidays.name })
    .from(schema.holidays)
    .where(and(gte(schema.holidays.day, from), lte(schema.holidays.day, to)))
    .orderBy(asc(schema.holidays.day));
  return c.json(rows);
});

// An uploaded photo. The id never points to a different photo, so browsers and the website may cache it for a year.
publicRoutes.get("/media/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id < 1) return c.json({ error: "Photo not found." }, 404);
  const [row] = await db.select({ mime: schema.media.mime, bytes: schema.media.bytes }).from(schema.media).where(eq(schema.media.id, id));
  if (!row) return c.json({ error: "Photo not found." }, 404);
  return c.body(new Uint8Array(row.bytes), 200, {
    "Content-Type": row.mime,
    "Content-Length": String(row.bytes.length),
    "Cache-Control": "public, max-age=31536000, immutable",
  });
});

// Website images other than home photos (hero, "a day here", seasons, collection panels), keyed for the website.
publicRoutes.get("/images", async (c) => {
  const rows = await db
    .select({ key: schema.siteImages.key, url: schema.siteImages.url, alt: schema.siteImages.alt })
    .from(schema.siteImages)
    .orderBy(asc(schema.siteImages.sortOrder));
  return c.json(rows);
});

// "Get in touch" popup: a name, a phone number and an optional message for the host to call back.
publicRoutes.post("/contact", rateLimit(5, 10 * 60_000), async (c) => {
  const body = contactBody.safeParse(await c.req.json().catch(() => ({})));
  if (!body.success) return c.json({ error: body.error.issues[0]?.message ?? "Invalid request." }, 400);
  if (body.data.website) return c.json({ ok: true }); // bot filled the hidden field
  const { name, phone, message, sourcePage } = body.data;
  const [row] = await db.insert(schema.contactRequests).values({ name, phone, message: message || null, sourcePage }).returning({ id: schema.contactRequests.id });
  await notifyContact({ id: row.id, name, phone, message });
  return c.json({ ok: true, id: row.id }, 201);
});

// All website text (home page, FAQs, guide, about, policies), edited in the admin panel.
publicRoutes.get("/content", async (c) => c.json(await loadContent()));

// Places for one location's guide (?location=shimla), or every place when no location is given.
publicRoutes.get("/places", async (c) => {
  const slug = c.req.query("location");
  const rows = await db
    .select({ place: schema.places })
    .from(schema.places)
    .leftJoin(schema.locations, eq(schema.locations.id, schema.places.locationId))
    .where(slug ? eq(schema.locations.slug, slug) : undefined)
    .orderBy(asc(schema.places.sortOrder), asc(schema.places.id));
  return c.json(rows.map((r) => r.place));
});

// Upcoming free weekends (Friday and Saturday nights) for each home, used on the home page.
publicRoutes.get("/free-weekends", async (c) => {
  const today = todayIst();
  const end = addDays(today, 60);
  const homes = await db.select({ id: schema.homes.id, slug: schema.homes.slug, name: schema.homes.name }).from(schema.homes).where(eq(schema.homes.isActive, true)).orderBy(asc(schema.homes.sortOrder));
  const fridays = nightsBetween(today, end).filter((n) => new Date(n + "T00:00:00Z").getUTCDay() === 5);
  const result = await Promise.all(
    homes.map(async (h) => {
      const booked = new Set(await blockedNights(h.id, today, end));
      return { slug: h.slug, name: h.name, freeWeekends: fridays.filter((f) => !booked.has(f) && !booked.has(addDays(f, 1))).slice(0, 4) };
    }),
  );
  return c.json(result);
});
