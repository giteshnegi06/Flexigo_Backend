// Price and availability rules. The frontend never calculates prices; it always asks the backend.
import { and, eq, gte, lte } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { isWeekendNight, nightsBetween, todayIst } from "./dates.js";

export const MAX_ONLINE_NIGHTS = 30;

export type Home = typeof schema.homes.$inferSelect;

export type QuoteNight = { night: string; price: number; label: "weekday" | "weekend" | string };
export type Quote = {
  home: { slug: string; name: string };
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  breakdown: QuoteNight[];
  subtotal: number;
  taxPercent: number;
  taxes: number;
  total: number;
  advancePercent: number;
  advance: number;
};

export class QuoteError extends Error {
  constructor(
    message: string,
    public code: "past_dates" | "too_short" | "too_long" | "too_many_guests" | "unavailable" | "bad_dates",
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(schema.settings);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

/** Nights in a range that cannot be sold, from any source. */
export async function blockedNights(homeId: number, from: string, to: string): Promise<string[]> {
  const rows = await db
    .select({ night: schema.blockedDates.night })
    .from(schema.blockedDates)
    .where(and(eq(schema.blockedDates.homeId, homeId), gte(schema.blockedDates.night, from), lte(schema.blockedDates.night, to)));
  return [...new Set(rows.map((r) => r.night))].sort();
}

export async function priceNights(home: Home, nights: string[]): Promise<QuoteNight[]> {
  const rates = await db.select().from(schema.seasonalRates).where(eq(schema.seasonalRates.homeId, home.id));
  return nights.map((night) => {
    const weekend = isWeekendNight(night);
    const season = rates.find((r) => r.startDate <= night && night <= r.endDate);
    if (season) return { night, price: weekend ? season.weekendPrice : season.nightlyPrice, label: season.name };
    return { night, price: weekend ? home.weekendPrice : home.nightlyPrice, label: weekend ? "weekend" : "weekday" };
  });
}

export async function buildQuote(home: Home, checkIn: string, checkOut: string, guests: number): Promise<Quote> {
  if (checkOut <= checkIn) throw new QuoteError("Check-out must be after check-in.", "bad_dates");
  if (checkIn < todayIst()) throw new QuoteError("Check-in cannot be in the past.", "past_dates");
  const nights = nightsBetween(checkIn, checkOut);
  if (nights.length < home.minNights)
    throw new QuoteError(`This home needs at least ${home.minNights} nights.`, "too_short", { minNights: home.minNights });
  if (nights.length > MAX_ONLINE_NIGHTS)
    throw new QuoteError(`Stays longer than ${MAX_ONLINE_NIGHTS} nights are arranged with the host directly.`, "too_long");
  if (guests > home.maxGuests)
    throw new QuoteError(`This home sleeps up to ${home.maxGuests} guests.`, "too_many_guests", { maxGuests: home.maxGuests });

  const taken = await blockedNights(home.id, nights[0], nights[nights.length - 1]);
  if (taken.length) throw new QuoteError("Some of these nights are already booked.", "unavailable", { taken });

  const settings = await getSettings();
  const taxPercent = Number(settings.tax_percent ?? 0);
  const advancePercent = Number(settings.advance_percent ?? 30);
  const breakdown = await priceNights(home, nights);
  const subtotal = breakdown.reduce((s, n) => s + n.price, 0);
  const taxes = Math.round((subtotal * taxPercent) / 100);
  const total = subtotal + taxes;
  return {
    home: { slug: home.slug, name: home.name },
    checkIn,
    checkOut,
    nights: nights.length,
    guests,
    breakdown,
    subtotal,
    taxPercent,
    taxes,
    total,
    advancePercent,
    advance: Math.round((total * advancePercent) / 100),
  };
}
