// Website text that the host edits in the admin panel ("Website text"). Each part of the site is one JSON
// document in site_content. A part that was never saved, or no longer matches its shape, uses the starting
// text below, so the website always has something sensible to show.
//
// Text can contain {host}, {phone}, {email}, {advance_percent} and {tax_percent}; the website fills them in
// from Settings. Long text (About, policies) is Markdown: blank line for a new paragraph, "- " for a list,
// **bold**, [link text](https://...) and | tables |.
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "../db/client.js";
import { policySections } from "./policy-text.js";

const line = (max = 160) => z.string().trim().min(1, "Fill in every field.").max(max);
const para = (max = 600) => z.string().trim().min(1, "Fill in every field.").max(max);
const markdown = z.string().trim().min(1, "Fill in every field.").max(20_000);
const heading = z.object({ eyebrow: line(60), title: line(), intro: para() });

const homeSchema = z.object({
  heroNote: line(200),
  highlights: z.array(z.object({ title: line(60), text: line(100) })).length(4),
  locationsTitle: line(80),
  collection: heading,
  guideCard: z.object({ title: line(60), badge: line(60) }),
  tripsCard: z.object({ title: line(60), badge: line(60), points: z.array(line(80)).min(1).max(6), link: z.url().max(300) }),
  homes: heading,
  day: z.object({ eyebrow: line(60), title: line() }),
  goodFor: z.object({ eyebrow: line(60), title: line() }),
  reviews: z.object({ eyebrow: line(60), title: line(), description: line(200) }),
  around: heading,
  seasons: heading,
  faq: z.object({ eyebrow: line(60), title: line() }),
  contact: z.object({ title: line(), text: para(300) }),
});

// These three lists have one entry per photo slot (day story, seasons) or per stay-type page, so their length,
// photos and page addresses are fixed; only the words change.
const dayStorySchema = z.array(z.object({ time: line(12), title: line(80), text: para(300), image: z.string() })).length(5);
const seasonsSchema = z.array(z.object({ name: line(40), months: line(60), temp: line(40), text: para(300), image: z.string() })).length(4);
const stayTypesSchema = z.array(z.object({ type: z.string(), slug: z.string(), title: line(40), text: para(300) })).length(4);
const faqsSchema = z.array(z.object({ q: line(200), a: para(1000) })).min(1).max(30);
const aboutSchema = z.object({ eyebrow: line(60), title: line(), body: markdown });
const guideSchema = z.object({
  eyebrow: line(60),
  title: line(),
  intro: para(),
  gettingHereTitle: line(80),
  gettingHere: z.array(z.object({ title: line(60), text: para(400) })).min(1).max(6),
  seasonsTitle: line(80),
});
const policy = z.object({
  title: line(80),
  summary: line(200),
  intro: para(),
  updated: line(40),
  note: z.string().trim().max(400),
  sections: z.array(z.object({ title: line(120), body: markdown })).min(1).max(30),
});
const policiesSchema = z.object({ title: line(80), intro: para(), privacy: policy, cancellation: policy, terms: policy });

export const contentSchemas = {
  home: homeSchema,
  dayStory: dayStorySchema,
  seasons: seasonsSchema,
  stayTypes: stayTypesSchema,
  faqs: faqsSchema,
  about: aboutSchema,
  guide: guideSchema,
  policies: policiesSchema,
} as const;
export type ContentKey = keyof typeof contentSchemas;
export type Content = { [K in ContentKey]: z.infer<(typeof contentSchemas)[K]> };
export const contentKeys = Object.keys(contentSchemas) as ContentKey[];

const CHANGING = "These terms are being finalised with the host. The terms that apply to your stay are stated again when your booking is confirmed.";

export const contentDefaults: Content = {
  home: {
    heroNote: "Holiday weekends in Shimla book out first. Tell us your dates early.",
    highlights: [
      { title: "Gated community", text: "Reception, lift and parking" },
      { title: "Power backup", text: "Heaters and Wi-Fi stay on" },
      { title: "Workation ready", text: "Desks and fast Wi-Fi" },
      { title: "Host {host}", text: "Quick replies on WhatsApp" },
    ],
    locationsTitle: "Explore your escape?",
    collection: { eyebrow: "The FlexiGo collection", title: "Three properties, one host, all of Shimla", intro: "Browse each home, then plan your days with our Shimla guide and the Flexigo Holidays team." },
    guideCard: { title: "Shimla guide", badge: "Plan your days" },
    tripsCard: {
      title: "Trips and cabs",
      badge: "By Flexigo Holidays",
      points: ["Day trips to Kufri and Mashobra", "Station and airport pickups", "Himachal, Kashmir and Ladakh tours", "Planned by a local team"],
      link: "https://www.flexigoholidays.com/",
    },
    homes: { eyebrow: "Properties", title: "Choose your property and see prices", intro: "Each home is fully equipped and looked after by a team that stays close by." },
    day: { eyebrow: "A day here", title: "From sunrise chai to quiet, warm nights" },
    goodFor: { eyebrow: "Good for", title: "A property that fits how you travel" },
    reviews: { eyebrow: "Guest reviews", title: "What guests say about their stay", description: "{count} five-star reviews, shared by guests on Airbnb." },
    around: { eyebrow: "Around you", title: "Quiet hills, Shimla within reach", intro: "Guests reach Mall Road and the Ridge in about 25 to 30 minutes by car, then come home to silence." },
    seasons: { eyebrow: "Seasons", title: "Shimla in every season", intro: "Typical temperatures, so you know what to pack." },
    faq: { eyebrow: "Good to know", title: "Questions guests ask" },
    contact: { title: "Questions before you book?", text: "Message {host} on WhatsApp or call. Guests often mention how quickly the host replies." },
  },
  dayStory: [
    { time: "7:00", title: "Sunrise chai on the balcony", text: "Mist lifts off the valley while the kettle sings. No alarms, no checkout rush.", image: "day-morning" },
    { time: "10:30", title: "A slow breakfast at home", text: "A fully equipped kitchen, or a home-cooked meal arranged by the host.", image: "day-breakfast" },
    { time: "14:00", title: "Work, read or explore", text: "Fast Wi-Fi and a quiet desk, the mini library, or a drive to Kufri and Mashobra.", image: "day-afternoon" },
    { time: "18:30", title: "Evening on the terrace", text: "The shared terrace garden and gazebo, with lights coming on across the hills.", image: "day-evening" },
    { time: "21:30", title: "Warm and quiet nights", text: "Heaters, soft lighting and fresh linen. The only sound is the wind in the pines.", image: "day-night" },
  ],
  seasons: [
    { name: "Spring", months: "March to May", temp: "8°C to 22°C", text: "Blossom, clear skies and the best walking weather.", image: "season-spring" },
    { name: "Monsoon", months: "July to September", temp: "15°C to 24°C", text: "Green hills, clouds drifting below the balcony and quiet roads.", image: "season-monsoon" },
    { name: "Autumn", months: "October to November", temp: "6°C to 20°C", text: "Crisp air and the longest views of the year.", image: "season-autumn" },
    { name: "Winter", months: "December to February", temp: "-2°C to 12°C", text: "Chances of snow, heaters on and hot chocolate by the window.", image: "season-winter" },
  ],
  stayTypes: [
    { type: "family", slug: "families", title: "Families", text: "Space to spread out, a full kitchen, a lift and a play area in the society." },
    { type: "couple", slug: "couples", title: "Couples", text: "Private balconies, warm interiors and quiet nights away from the crowds." },
    { type: "workation", slug: "workation", title: "Workation", text: "High-speed Wi-Fi, a desk with a view and power backup for long stays." },
    { type: "friends", slug: "groups", title: "Friends and groups", text: "Up to eight guests in the 3BHK, with a big table for long dinners." },
  ],
  faqs: [
    { q: "How far are the properties from Mall Road?", a: "Guests usually reach Mall Road and the Ridge in about 25 to 30 minutes by car. The properties are in a quiet gated community away from the crowds." },
    { q: "What are the check-in and check-out times?", a: "Check-in is from 1 pm and check-out is by 11 am. Early check-in or late check-out can be arranged when the property is free." },
    { q: "Is food available?", a: "Each property has a fully equipped kitchen. The host can also arrange home-cooked meals or help you order in." },
    { q: "Are the properties warm in winter?", a: "Yes. Every property has room heaters, geysers and warm bedding, and power backup keeps them running." },
    { q: "Can I book directly instead of on Airbnb?", a: "Yes. Choose your dates on this website to see the total price, then send a request or pay an advance. The properties are also listed on Airbnb." },
  ],
  about: {
    eyebrow: "About",
    title: "Hosted by people who live in these hills",
    body:
      "FlexiGo Stays is run by the Flexigo Holidays team, who have planned trips across Himachal for more than ten years. {host} and the team look after the three properties and stay close by, so help is never far away.\n\n" +
      "Need a cab, a day trip or a home-cooked meal? Ask, and we will arrange it with trusted local partners.",
  },
  guide: {
    eyebrow: "Shimla guide",
    title: "Plan your days, then come home to quiet",
    intro: "Our favourite places around Shimla. The host and the Flexigo Holidays team can arrange cabs and day trips.",
    gettingHereTitle: "Getting here",
    gettingHere: [
      { title: "By road.", text: "Shimla is on the Chandigarh to Shimla highway. Exact directions are shared after booking." },
      { title: "By rail.", text: "Take the Kalka to Shimla toy train for the scenic route. A pickup can be arranged on request." },
    ],
    seasonsTitle: "When to come",
  },
  policies: {
    title: "Policies",
    intro: "Everything about booking, cancelling and how we look after your details, in plain words.",
    privacy: {
      title: "Privacy policy",
      summary: "What we collect when you contact us, why, and your rights.",
      intro: "We ask only for what we need to answer you and host your stay, and we never sell it. Here is exactly what we collect and why.",
      updated: "27 November 2026",
      note: "",
      sections: policySections.privacy,
    },
    cancellation: {
      title: "Cancellation and refunds",
      summary: "Changing or cancelling a stay, and how refunds work.",
      intro: "Plans change. Here is how to cancel or move a stay, and how much of your advance comes back.",
      updated: "27 November 2026",
      note: CHANGING,
      sections: policySections.cancellation,
    },
    terms: {
      title: "Terms of stay",
      summary: "Booking, payment, check-in and the house rules.",
      intro: "The simple rules for booking and staying at our properties, so every guest and every neighbour has a good time.",
      updated: "27 November 2026",
      note: CHANGING,
      sections: policySections.terms,
    },
  },
};

/** Keeps the parts of a fixed list that are not the host's to change (photo slots, page addresses). */
function lockFixed<K extends ContentKey>(key: K, value: Content[K]): Content[K] {
  if (key === "dayStory" || key === "seasons") {
    const base = contentDefaults[key] as { image: string }[];
    return (value as { image: string }[]).map((v, i) => ({ ...v, image: base[i].image })) as Content[K];
  }
  if (key === "stayTypes") {
    return (value as Content["stayTypes"]).map((v, i) => ({ ...v, type: contentDefaults.stayTypes[i].type, slug: contentDefaults.stayTypes[i].slug })) as Content[K];
  }
  return value;
}

/** Every part of the website text: the saved copy where there is a valid one, otherwise the starting text. */
export async function loadContent(): Promise<Content> {
  const rows = await db.select().from(schema.siteContent);
  const out = { ...contentDefaults } as Record<ContentKey, unknown>;
  for (const row of rows) {
    const key = row.key as ContentKey;
    const parsed = contentSchemas[key]?.safeParse(row.value);
    if (parsed?.success) out[key] = lockFixed(key, parsed.data as Content[typeof key]);
  }
  return out as Content;
}

/** Validates and saves one part. Returns the saved value, or the first problem in words the host understands. */
export async function saveContent(key: ContentKey, value: unknown): Promise<{ ok: true; value: unknown } | { ok: false; error: string }> {
  const parsed = contentSchemas[key].safeParse(value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.length ? ` (${issue.path.join(" > ")})` : "";
    return { ok: false, error: `${issue?.message ?? "Invalid text."}${where}` };
  }
  const clean = lockFixed(key, parsed.data as Content[typeof key]);
  await db
    .insert(schema.siteContent)
    .values({ key, value: clean })
    .onConflictDoUpdate({ target: schema.siteContent.key, set: { value: clean, updatedAt: new Date() } });
  return { ok: true, value: clean };
}

/** Puts one part back to its starting text. */
export async function resetContent(key: ContentKey) {
  await db.delete(schema.siteContent).where(eq(schema.siteContent.key, key));
  return contentDefaults[key];
}
