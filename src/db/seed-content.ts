// Adds the website images and the homes' approximate map pins without touching any other data.
// Safe to run again: images already in the database and pins already set are kept as they are.
import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "./client.js";
import { mapPins, siteImagesData } from "./site-images.js";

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
process.exit(0);
