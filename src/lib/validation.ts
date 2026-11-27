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

export const loginBody = z.object({ password: z.string().min(1).max(200) });

export const enquiryStatusBody = z.object({ status: z.enum(["new", "contacted", "booked", "closed"]) });

export const blockBody = z.object({
  homeId: z.number().int().positive(),
  from: isoDate,
  to: isoDate, // inclusive
  action: z.enum(["block", "unblock"]),
  note: z.string().max(200).optional(),
});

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
  })
  .partial();

export const holidaysQuery = z.object({ from: isoDate.optional(), to: isoDate.optional() });

export const holidayBody = z.object({ day: isoDate, name: z.string().trim().min(2, "Give the holiday a name.").max(120) });
