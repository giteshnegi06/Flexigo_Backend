// Adds the website images, the first location and the homes' approximate map pins without touching any other data.
// Safe to run again: images already in the database and pins already set are kept as they are.
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db, schema } from "./client.js";
import { locationsData, mapPins, OLD_SHIMLA_IMAGES, OLD_SHIMLA_INTRO, siteImagesData } from "./site-images.js";

const added = await db.insert(schema.siteImages).values(siteImagesData).onConflictDoNothing().returning({ key: schema.siteImages.key });
console.log(`Site images: ${added.length} added, ${siteImagesData.length - added.length} already there.`);

let pins = 0;
for (const [slug, pin] of Object.entries(mapPins)) {
  const set = await db
    .update(schema.homes)
    .set(pin)
    .where(and(eq(schema.homes.slug, slug), isNull(schema.homes.mapLat)))
    .returning({ id: schema.homes.id });
  pins += set.length;
}
console.log(`Map pins: ${pins} set, ${Object.keys(mapPins).length - pins} already there.`);
const newPlaces = await db.insert(schema.locations).values(locationsData).onConflictDoNothing().returning({ name: schema.locations.name });
console.log(`Locations added: ${newPlaces.map((l) => l.name).join(", ") || "none"}`);
const shimla0 = locationsData.find((l) => l.slug === "shimla")!;
const shimlaIntro = shimla0.description;
const photo = await db
  .update(schema.locations)
  .set({ image: shimla0.image, imageAlt: shimla0.imageAlt })
  .where(and(eq(schema.locations.slug, "shimla"), inArray(schema.locations.image, OLD_SHIMLA_IMAGES)))
  .returning({ id: schema.locations.id });
console.log(`Shimla card photo: ${photo.length ? "updated" : "unchanged (already set)"}`);
await db.update(schema.locations).set({ description: shimlaIntro }).where(and(eq(schema.locations.slug, "shimla"), eq(schema.locations.description, OLD_SHIMLA_INTRO)));
const [shimla] = await db.select({ id: schema.locations.id }).from(schema.locations).where(eq(schema.locations.slug, "shimla"));
const placed = await db.update(schema.homes).set({ locationId: shimla.id }).where(isNull(schema.homes.locationId)).returning({ id: schema.homes.id });
console.log(`Locations: Shimla ready, ${placed.length} homes placed in it.`);
process.exit(0);
