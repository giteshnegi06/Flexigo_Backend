// Neon (Postgres) tables for FlexiGo Stays.
// Change the database only through migrations: edit this file, then run `npm run db:generate`.
import {
  boolean,
  customType,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export const guestTypeEnum = pgEnum("guest_type", ["family", "couple", "workation", "friends", "general"]);
export const blockSourceEnum = pgEnum("block_source", ["airbnb", "booking", "manual"]);
export const enquiryStatusEnum = pgEnum("enquiry_status", ["new", "contacted", "booked", "closed"]);
export const bookingStatusEnum = pgEnum("booking_status", ["pending", "confirmed", "cancelled"]);
export const amenityGroupEnum = pgEnum("amenity_group", ["comfort", "kitchen", "work", "safety", "outside"]);
export const propertyTypeEnum = pgEnum("property_type", ["apartment", "villa"]);
// Reviews written by guests on the website wait as "pending" until the host publishes them in the admin panel.
export const reviewStatusEnum = pgEnum("review_status", ["pending", "published", "hidden"]);

// Places the homes are in (Shimla, and any added later). Shown as cards under the home page hero;
// each card opens a page listing the homes there.
export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  description: text("description").notNull().default(""),
  image: text("image").notNull(),
  imageAlt: varchar("image_alt", { length: 200 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const homes = pgTable("homes", {
  id: serial("id").primaryKey(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  tagline: varchar("tagline", { length: 200 }).notNull(),
  summary: text("summary").notNull(),
  story: text("story").notNull(),
  maxGuests: integer("max_guests").notNull(),
  bedrooms: integer("bedrooms").notNull(),
  beds: integer("beds").notNull(),
  bathrooms: integer("bathrooms").notNull(),
  nightlyPrice: integer("nightly_price").notNull(), // INR per night, whole home
  weekendPrice: integer("weekend_price").notNull(), // INR per Friday or Saturday night
  compareAtPrice: integer("compare_at_price"), // optional "was" price shown struck through
  minNights: integer("min_nights").notNull().default(1),
  checkInTime: varchar("check_in_time", { length: 10 }).notNull().default("13:00"),
  checkOutTime: varchar("check_out_time", { length: 10 }).notNull().default("11:00"),
  wifiMbps: integer("wifi_mbps"),
  view: varchar("view", { length: 120 }),
  highlights: text("highlights").array().notNull().default([]),
  goodFor: text("good_for").array().notNull().default([]),
  houseRules: text("house_rules").array().notNull().default([]), // shown under "House rules and times"
  airbnbUrl: text("airbnb_url"),
  icalUrl: text("ical_url"),
  coverPhoto: text("cover_photo").notNull(),
  locationId: integer("location_id").references(() => locations.id, { onDelete: "set null" }),
  propertyType: propertyTypeEnum("property_type").notNull().default("apartment"),
  area: varchar("area", { length: 80 }), // neighbourhood shown on cards, for example "Panthaghati"
  // Map pin for the Location section. mapExact = false shows it as an approximate area until the host sets the real pin.
  mapLat: doublePrecision("map_lat"),
  mapLng: doublePrecision("map_lng"),
  mapExact: boolean("map_exact").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rooms = pgTable("rooms", {
  id: serial("id").primaryKey(),
  homeId: integer("home_id").notNull().references(() => homes.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const photos = pgTable("photos", {
  id: serial("id").primaryKey(),
  homeId: integer("home_id").references(() => homes.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  alt: varchar("alt", { length: 200 }).notNull(),
  category: varchar("category", { length: 40 }).notNull(), // living, bedroom, kitchen, bathroom, balcony, view, outside
  width: integer("width"),
  height: integer("height"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const amenities = pgTable("amenities", {
  id: serial("id").primaryKey(),
  homeId: integer("home_id").notNull().references(() => homes.id, { onDelete: "cascade" }),
  group: amenityGroupEnum("group").notNull(),
  label: varchar("label", { length: 120 }).notNull(),
});

export const seasonalRates = pgTable("seasonal_rates", {
  id: serial("id").primaryKey(),
  homeId: integer("home_id").notNull().references(() => homes.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(), // inclusive
  nightlyPrice: integer("nightly_price").notNull(),
  weekendPrice: integer("weekend_price").notNull(),
});

export const blockedDates = pgTable(
  "blocked_dates",
  {
    id: serial("id").primaryKey(),
    homeId: integer("home_id").notNull().references(() => homes.id, { onDelete: "cascade" }),
    night: date("night").notNull(), // the night that cannot be sold
    source: blockSourceEnum("source").notNull(),
    note: varchar("note", { length: 200 }),
  },
  (t) => [uniqueIndex("blocked_home_night_source").on(t.homeId, t.night, t.source), index("blocked_home_night").on(t.homeId, t.night)],
);

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  homeId: integer("home_id").references(() => homes.id, { onDelete: "set null" }), // null = review of the host / all homes
  guestName: varchar("guest_name", { length: 80 }).notNull(),
  guestType: guestTypeEnum("guest_type").notNull().default("general"),
  rating: integer("rating").notNull(),
  body: text("body").notNull(),
  source: varchar("source", { length: 40 }).notNull().default("Airbnb"),
  stayMonth: varchar("stay_month", { length: 20 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  status: reviewStatusEnum("status").notNull().default("published"),
  phone: varchar("phone", { length: 30 }), // optional, from the website form; only the host sees it
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const enquiries = pgTable(
  "enquiries",
  {
    id: serial("id").primaryKey(),
    homeId: integer("home_id").notNull().references(() => homes.id),
    checkIn: date("check_in").notNull(),
    checkOut: date("check_out").notNull(),
    adults: integer("adults").notNull(),
    children: integer("children").notNull().default(0),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    message: text("message"),
    quotedTotal: integer("quoted_total").notNull(),
    quote: text("quote").notNull(), // JSON of the nightly breakdown at the time of the enquiry
    status: enquiryStatusEnum("status").notNull().default("new"),
    sourcePage: varchar("source_page", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("enquiries_status").on(t.status)],
);

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  homeId: integer("home_id").notNull().references(() => homes.id),
  enquiryId: integer("enquiry_id").references(() => enquiries.id),
  checkIn: date("check_in").notNull(),
  checkOut: date("check_out").notNull(),
  guests: integer("guests").notNull(),
  total: integer("total").notNull(),
  advancePaid: integer("advance_paid").notNull().default(0),
  paymentRef: varchar("payment_ref", { length: 120 }),
  status: bookingStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const places = pgTable("places", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  category: varchar("category", { length: 40 }).notNull(), // sight, walk, cafe, day-trip, essentials
  description: text("description").notNull(),
  minutesByCar: integer("minutes_by_car"),
  sortOrder: integer("sort_order").notNull().default(0),
  // Which location's guide the place belongs to. Removing a location keeps its places, without a location.
  locationId: integer("location_id").references(() => locations.id, { onDelete: "set null" }),
});

// People who help run the admin. The owner signs in with the shared admin password and is not listed here.
// sections: which parts of the admin they can use (calendar, enquiries, reviews, properties, website, settings).
export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  email: varchar("email", { length: 200 }).notNull().unique(), // stored in lower case
  passwordHash: text("password_hash").notNull(),
  sections: jsonb("sections").notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
});

export const settings = pgTable("settings", {
  key: varchar("key", { length: 60 }).primaryKey(),
  value: text("value").notNull(),
});

// Public holidays and festivals, highlighted in the date picker so guests can plan long weekends.
// Lunar festival dates move each year; the host checks and adds them from the admin panel.
export const holidays = pgTable("holidays", {
  id: serial("id").primaryKey(),
  day: date("day").notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
});

// Every website image that is not a home photo (hero, "a day here", seasons, collection panels).
// The website reads these by key, so photos are changed from the admin panel, never in code.
export const siteImages = pgTable("site_images", {
  key: varchar("key", { length: 60 }).primaryKey(),
  section: varchar("section", { length: 40 }).notNull(), // hero, day, season, collection
  label: varchar("label", { length: 120 }).notNull(), // where it appears, shown in the admin panel
  url: text("url").notNull(),
  alt: varchar("alt", { length: 200 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Messages from the "Get in touch" popup on the website.
export const contactRequests = pgTable(
  "contact_requests",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    message: text("message"),
    status: enquiryStatusEnum("status").notNull().default("new"),
    sourcePage: varchar("source_page", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("contact_requests_status").on(t.status)],
);

// Postgres bytea, read and written as a Node Buffer. Both drivers take the bytes as they are (Neon turns them
// into hex itself); reading back accepts either raw bytes or the hex text ("\x...") some drivers return.
const bytea = customType<{ data: Buffer; driverData: string | Uint8Array }>({
  dataType: () => "bytea",
  toDriver: (value) => value,
  fromDriver: (value) => (typeof value === "string" ? Buffer.from(value.replace(/^\\x/, ""), "hex") : Buffer.from(value)),
});

// Photos uploaded from the admin panel, stored in the database itself and served by GET /api/media/:id.
// Each upload gets a new id, so a photo at a given address never changes and can be cached for a year.
export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  mime: varchar("mime", { length: 40 }).notNull(),
  bytes: bytea("bytes").notNull(),
  size: integer("size").notNull(),
  width: integer("width"),
  height: integer("height"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Website text edited in the admin panel: one JSON document per part of the site (home page, FAQs, policies...).
// A part that was never saved uses the built-in text in content.ts, so the website always has something to show.
export const siteContent = pgTable("site_content", {
  key: varchar("key", { length: 40 }).primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
