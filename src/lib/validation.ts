// Zod schemas for every request body and query. Nothing reaches the database without passing these.
import { z } from "zod";
import { ISO_DATE } from "./dates.js";

const isoDate = z.string().regex(ISO_DATE, "Use the date format YYYY-MM-DD.");

export const slugParam = z.object({ slug: z.string().min(1).max(80).regex(/^[a-z0-9-]+$/) });

export const availabilityQuery = z.object({ from: isoDate, to: isoDate });

export const quoteBody = z.object({
  slug: z.string().min(1).max(80),
  checkIn: isoDate,
  checkOut: isoDate,
  guests: z.coerce.number().int().min(1).max(20),
});

export const enquiryBody = quoteBody.extend({
  adults: z.coerce.number().int().min(1).max(20),
  children: z.coerce.number().int().min(0).max(10).default(0),
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email."),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{6,20}$/, "Please enter a valid phone number."),
  message: z.string().trim().max(2000).optional(),
  sourcePage: z.string().max(200).optional(),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export const reviewsQuery = z.object({
  home: z.string().max(80).optional(),
  type: z.enum(["family", "couple", "workation", "friends", "general"]).optional(),
});

// A review written by a guest on a property's page. It is saved as pending until the host publishes it.
export const reviewSubmitBody = z.object({
  slug: z.string().min(1).max(80),
  guestName: z.string().trim().min(2, "Please enter your name.").max(80),
  guestType: z.enum(["family", "couple", "workation", "friends", "general"]).default("general"),
  rating: z.number().int().min(1, "Please choose a star rating.").max(5),
  body: z.string().trim().min(20, "Please write a little more about your stay (at least 20 characters).").max(2000),
  stayMonth: z.string().trim().min(3, "Please choose when you stayed.").max(20),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{6,20}$/, "Please enter a valid phone number, or leave it empty.")
    .optional()
    .or(z.literal("")),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export const reviewStatusBody = z.object({ status: z.enum(["pending", "published", "hidden"]) });

// Staff give their email; the owner leaves it empty and uses the admin password.
export const loginBody = z.object({ email: z.string().trim().toLowerCase().max(200).optional().default(""), password: z.string().min(1).max(200) });

const STAFF_SECTIONS = ["calendar", "enquiries", "reviews", "properties", "website", "settings"] as const;
const staffPassword = z.string().min(8, "Use at least 8 characters for the password.").max(200);
export const staffBody = z.object({
  name: z.string().trim().min(2, "Enter their name.").max(80),
  email: z.email("Enter a valid email address.").trim().toLowerCase().max(200),
  sections: z.array(z.enum(STAFF_SECTIONS)).min(1, "Tick at least one section they can use."),
  isActive: z.boolean().default(true),
  // Required when adding someone; leave empty when editing to keep their password.
  password: z.union([z.literal(""), staffPassword]).optional(),
});
export const passwordChangeBody = z.object({ current: z.string().min(1).max(200), next: staffPassword });

export const enquiryStatusBody = z.object({ status: z.enum(["new", "contacted", "booked", "closed"]) });

export const blockBody = z.object({
  homeId: z.number().int().positive(),
  from: isoDate,
  to: isoDate, // inclusive
  action: z.enum(["block", "unblock"]),
  note: z.string().max(200).optional(),
});

export const staysQuery = z.object({ from: isoDate, to: isoDate });
export const blockedQuery = z.object({ homeId: z.coerce.number().int().positive(), from: isoDate, to: isoDate });

export const homeUpdateBody = z
  .object({
    tagline: z.string().max(200),
    summary: z.string().max(2000),
    nightlyPrice: z.number().int().min(0),
    weekendPrice: z.number().int().min(0),
    compareAtPrice: z.number().int().min(0).nullable(),
    minNights: z.number().int().min(1).max(30),
    maxGuests: z.number().int().min(1).max(20),
    wifiMbps: z.number().int().min(0).nullable(),
    icalUrl: z.string().url().nullable(),
    isActive: z.boolean(),
    mapLat: z.number().min(-90).max(90).nullable(),
    mapLng: z.number().min(-180).max(180).nullable(),
    mapExact: z.boolean(),
  })
  .partial();

export const holidaysQuery = z.object({ from: isoDate.optional(), to: isoDate.optional() });

export const holidayBody = z.object({ day: isoDate, name: z.string().trim().min(2, "Give the holiday a name.").max(120) });

// Website images must come from a host the website is set up to load (next.config.ts remotePatterns).
export const IMAGE_HOSTS = ["www.flexigoholidays.com", "images.unsplash.com"];
// Uploaded photos are stored as "/api/media/<id>"; the website and admin add the API address in front.
export const MEDIA_PATH = /^\/api\/media\/\d+$/;
const imageUrl = z
  .string()
  .trim()
  .refine((u) => {
    if (MEDIA_PATH.test(u)) return true;
    try {
      const url = new URL(u);
      return url.protocol === "https:" && IMAGE_HOSTS.includes(url.hostname);
    } catch {
      return false;
    }
  }, `Upload the photo, or use an image address on ${IMAGE_HOSTS.join(" or ")}.`);

export const imageKeyParam = z.object({ key: z.string().min(1).max(60).regex(/^[a-z0-9-]+$/) });
export const siteImageBody = z.object({ url: imageUrl, alt: z.string().trim().min(3, "Describe the photo in a few words.").max(200) }).partial();

export const contactBody = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s-]{6,20}$/, "Please enter a valid phone number."),
  message: z.string().trim().max(1000).optional(),
  sourcePage: z.string().max(200).optional(),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const slugText = z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/, "Use small letters, numbers and dashes only.");

export const locationBody = z.object({
  name: z.string().trim().min(2, "Give the location a name.").max(80),
  slug: slugText.optional(),
  description: z.string().trim().max(600).default(""),
  image: imageUrl,
  imageAlt: z.string().trim().min(3, "Describe the photo in a few words.").max(200),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

// The rest of a property's page: "A day here", rooms, amenities, house rules and times, reviews and links.
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 14:00.");
const roomList = z
  .array(z.object({ name: z.string().trim().min(1, "Give every room a name.").max(80), description: z.string().trim().max(600).default("") }))
  .max(20);
const amenityList = z
  .array(z.object({ group: z.enum(["comfort", "kitchen", "work", "safety", "outside"]), label: z.string().trim().min(2).max(120) }))
  .max(80);
const reviewList = z
  .array(
    z.object({
      guestName: z.string().trim().min(1, "Add the guest's name to every review.").max(80),
      guestType: z.enum(["family", "couple", "workation", "friends", "general"]).default("general"),
      rating: z.number().int().min(1).max(5),
      body: z.string().trim().min(5, "Add the words of every review.").max(2000),
      source: z.string().trim().min(2).max(40).default("Airbnb"),
      stayMonth: z.string().trim().min(3, "Add when each guest stayed, like October 2026.").max(20),
    }),
  )
  .max(40);
const homePageFields = {
  story: z.string().trim().max(3000),
  checkInTime: time,
  checkOutTime: time,
  houseRules: z.array(z.string().trim().min(2).max(160)).max(15),
  goodFor: z.array(z.enum(["family", "couple", "workation", "friends"])).max(4),
  airbnbUrl: z.string().trim().url("The Airbnb listing link should start with https://").nullable(),
  rooms: roomList,
  amenities: amenityList,
  reviews: reviewList,
};

const photoList = z.array(z.object({ url: imageUrl, alt: z.string().trim().max(200).optional() })).max(40);

export const homeCreateBody = z.object({
  name: z.string().trim().min(2, "Give the property a name.").max(120),
  slug: slugText.optional(),
  locationId: z.number().int().positive("Choose a location."),
  propertyType: z.enum(["apartment", "villa"]),
  area: z.string().trim().max(80).optional(),
  tagline: z.string().trim().min(3, "Add a short tagline.").max(200),
  summary: z.string().trim().min(10, "Add a summary of a sentence or two.").max(2000),
  maxGuests: z.number().int().min(1).max(20),
  bedrooms: z.number().int().min(0).max(20),
  bathrooms: z.number().int().min(0).max(20),
  nightlyPrice: z.number().int().min(0),
  weekendPrice: z.number().int().min(0),
  compareAtPrice: z.number().int().min(0).nullable().optional(),
  minNights: z.number().int().min(1).max(30).default(1),
  coverPhoto: imageUrl,
  photos: photoList.default([]),
  highlights: z.array(z.string().trim().min(2).max(120)).max(8).default([]),
  isActive: z.boolean().default(true),
  // The same optional details the Homes page can edit later, so a new home can be complete from the start.
  wifiMbps: z.number().int().min(0).nullable().optional(),
  icalUrl: z.string().url().nullable().optional(),
  mapLat: z.number().min(-90).max(90).nullable().optional(),
  mapLng: z.number().min(-180).max(180).nullable().optional(),
  mapExact: z.boolean().default(false),
  ...z.object(homePageFields).partial().shape,
});

export const homeDetailsBody = z
  .object({
    name: z.string().trim().min(2).max(120),
    locationId: z.number().int().positive().nullable(),
    propertyType: z.enum(["apartment", "villa"]),
    area: z.string().trim().max(80).nullable(),
    bedrooms: z.number().int().min(0).max(20),
    bathrooms: z.number().int().min(0).max(20),
    coverPhoto: imageUrl,
    highlights: z.array(z.string().trim().min(2).max(120)).max(8),
    ...homePageFields,
  })
  .partial();

export const homePhotosBody = z.object({ photos: photoList });

// Everything the Homes page in the admin panel can change in one save.
export const homeEditBody = homeUpdateBody.extend(homeDetailsBody.shape);

// Settings edited in the admin panel. Tax and advance change every new quote straight away.
export const settingsBody = z.object({
  hostName: z.string().trim().max(60),
  phone: z.string().trim().min(6, "Enter the phone number guests should call.").max(30),
  email: z.email("Enter a valid email address.").max(120),
  whatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s+()-]/g, ""))
    .pipe(z.string().regex(/^\d{10,15}$/, "Enter the WhatsApp number with the country code, digits only (for example 919876543210).")),
  taxPercent: z.coerce.number().min(0, "Tax cannot be below 0%.").max(40, "Tax looks too high. Enter it as a percentage, for example 5."),
  advancePercent: z.coerce.number().int("Use a whole number.").min(0).max(100, "The advance cannot be more than 100%."),
});

export const PLACE_CATEGORIES = ["sight", "walk", "day-trip", "cafe", "essentials"] as const;
export const placeBody = z.object({
  name: z.string().trim().min(2, "Give the place a name.").max(120),
  category: z.enum(PLACE_CATEGORIES, "Choose a type."),
  description: z.string().trim().min(5, "Add a short description.").max(600),
  minutesByCar: z.coerce.number().int().min(1).max(600).nullable(),
  sortOrder: z.coerce.number().int().min(0).max(10_000),
  locationId: z.coerce.number().int().positive("Choose a location.").nullable(),
});
