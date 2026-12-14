// Moves every property photo that is still linked from flexigoholidays.com into our own media table, so the
// website serves its own copies at /api/media/<id> and no longer depends on another site.
// Each file is kept in assets/photos/ (downloaded once if missing), so a fresh database can be filled again offline.
// Safe to run again: only addresses that still point at the old site are changed.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { eq, like } from "drizzle-orm";
import { db, schema } from "./client.js";

const OLD_HOST = "https://www.flexigoholidays.com/";
const DIR = join(dirname(fileURLToPath(import.meta.url)), "../../assets/photos");
mkdirSync(DIR, { recursive: true });

const MIME: Record<string, string> = { avif: "image/avif", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };

const [homes, photos, siteImages, locations] = await Promise.all([
  db.select({ id: schema.homes.id, url: schema.homes.coverPhoto }).from(schema.homes).where(like(schema.homes.coverPhoto, `${OLD_HOST}%`)),
  db.select({ id: schema.photos.id, url: schema.photos.url, width: schema.photos.width, height: schema.photos.height }).from(schema.photos).where(like(schema.photos.url, `${OLD_HOST}%`)),
  db.select({ key: schema.siteImages.key, url: schema.siteImages.url }).from(schema.siteImages).where(like(schema.siteImages.url, `${OLD_HOST}%`)),
  db.select({ id: schema.locations.id, url: schema.locations.image }).from(schema.locations).where(like(schema.locations.image, `${OLD_HOST}%`)),
]);

const sizes = new Map(photos.map((p) => [p.url, { width: p.width, height: p.height }]));
const urls = [...new Set([...homes, ...photos, ...siteImages, ...locations].map((r) => r.url))];
console.log(`${urls.length} photos still linked from ${OLD_HOST}`);

// Local copies are named <folder>_<name>.<type>, e.g. room/2bhk-1.avif -> room_2bhk-1.avif. The type may differ
// from the old address (the copies saved in December 2026 are all AVIF), so match on the name without its type.
const local = (url: string) => {
  const [folder, name] = new URL(url).pathname.split("/").slice(-2);
  const stem = `${folder}_${name.replace(/\.[^.]+$/, "")}.`;
  const found = readdirSync(DIR).find((f) => f.startsWith(stem));
  return found ? join(DIR, found) : join(DIR, `${folder}_${name}`);
};

// Same old address -> same new media row, so a photo used in several places is stored once.
const moved = new Map<string, string>();
const missing: string[] = [];
for (const url of urls) {
  const file = local(url);
  if (!existsSync(file)) {
    const res = await fetch(url).catch(() => null);
    if (!res?.ok) {
      missing.push(url);
      continue;
    }
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const bytes = readFileSync(file);
  const mime = MIME[file.split(".").pop()!.toLowerCase()];
  if (!mime) throw new Error(`Unknown photo type: ${file}`);
  const size = sizes.get(url);
  const [row] = await db
    .insert(schema.media)
    .values({ mime, bytes, size: bytes.length, width: size?.width ?? null, height: size?.height ?? null })
    .returning({ id: schema.media.id });
  moved.set(url, `/api/media/${row.id}`);
  console.log(`  ${basename(file)} -> /api/media/${row.id}`);
}

const has = (r: { url: string }) => moved.has(r.url);
for (const h of homes.filter(has)) await db.update(schema.homes).set({ coverPhoto: moved.get(h.url)! }).where(eq(schema.homes.id, h.id));
for (const p of photos.filter(has)) await db.update(schema.photos).set({ url: moved.get(p.url)! }).where(eq(schema.photos.id, p.id));
for (const s of siteImages.filter(has)) await db.update(schema.siteImages).set({ url: moved.get(s.url)! }).where(eq(schema.siteImages.key, s.key));
for (const l of locations.filter(has)) await db.update(schema.locations).set({ image: moved.get(l.url)! }).where(eq(schema.locations.id, l.id));

console.log(
  `Updated ${homes.filter(has).length} cover photos, ${photos.filter(has).length} gallery photos, ${siteImages.filter(has).length} site images, ${locations.filter(has).length} location cards.`,
);
if (missing.length) console.log(`No copy found, still linked (upload these again in the admin panel):\n  ${missing.join("\n  ")}`);
process.exit(0);
