// Starting content for the site_images table and the homes' map pins.
// After the first load these live only in the database and are changed from the admin panel.
const ROOM = "https://www.flexigoholidays.com/assets/img/room/";
const UNSPLASH = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1400&q=75`;

export const siteImagesData = [
  { key: "hero", section: "hero", label: "Home page: first hero photo", url: ROOM + "card-room-6.avif", alt: "Terrace gazebo looking across the Shimla hills" },
  { key: "day-morning", section: "day", label: "A day here: 7:00 sunrise chai", url: ROOM + "3BHK5.avif", alt: "Balcony swing and chairs" },
  { key: "day-breakfast", section: "day", label: "A day here: 10:30 breakfast", url: ROOM + "card-room-1.avif", alt: "Living and dining area" },
  { key: "day-afternoon", section: "day", label: "A day here: 14:00 work, read or explore", url: ROOM + "card-room-7.webp", alt: "Reading corner with books" },
  { key: "day-evening", section: "day", label: "A day here: 18:30 terrace", url: ROOM + "card-room-6.avif", alt: "Terrace gazebo at dusk" },
  { key: "day-night", section: "day", label: "A day here: 21:30 quiet nights", url: ROOM + "bress-1.jpg", alt: "Bedroom with balcony door" },
  { key: "season-spring", section: "season", label: "When to come: spring", url: UNSPLASH("1597074866923-dc0589150358"), alt: "Shimla town on the hillside under a clear spring sky" },
  { key: "season-monsoon", section: "season", label: "When to come: monsoon", url: UNSPLASH("1657894736581-ccc35d62d9e2"), alt: "Monsoon clouds drifting below the hills around Shimla" },
  { key: "season-autumn", section: "season", label: "When to come: autumn", url: UNSPLASH("1779610908286-7f4e7cfc6dca"), alt: "Shimla in warm autumn evening light" },
  { key: "season-winter", section: "season", label: "When to come: winter", url: UNSPLASH("1775201366623-dcffc780720a"), alt: "Snow on the rooftops of Shimla with the mountains behind" },
  { key: "collection-guide", section: "collection", label: "Collection: Shimla guide panel", url: ROOM + "card-room-6.avif", alt: "Terrace gazebo looking across the Shimla hills" },
  { key: "collection-trips", section: "collection", label: "Collection: trips and cabs panel", url: "https://www.flexigoholidays.com/assets/img/manali-img/2.webp", alt: "Mountain road trip in Himachal" },
].map((img, i) => ({ ...img, sortOrder: i }));

// Approximate pins taken from each home's public Airbnb listing (Airbnb shows the area, not the door).
// mapExact stays false until the host sets the real pin in the admin panel.
export const mapPins: Record<string, { mapLat: number; mapLng: number }> = {
  "white-breeze-2bhk": { mapLat: 31.06762, mapLng: 77.18285 },
  "the-cloud-villa": { mapLat: 31.06598, mapLng: 77.18155 },
  "white-breeze-3bhk": { mapLat: 31.06986, mapLng: 77.17978 },
};

// Shimla's first intro, kept so the content script can update it only if nobody has edited it since.
// Earlier Shimla card photos. The content script swaps in the current one only if the card still has one of these.
export const OLD_SHIMLA_IMAGES = [UNSPLASH("1785651975012-c29d58796f39"), UNSPLASH("1652448983296-6e8376fc77a0")];
export const OLD_SHIMLA_INTRO = "Holiday homes in a quiet gated community above Shimla, with valley views, home-cooked meals on request and Mall Road about 25 minutes away.";

// Locations shown as cards under the hero. More can be added from the admin panel (Locations).
export const locationsData = [
  {
    slug: "shimla",
    name: "Shimla",
    description: "Holiday properties in a quiet gated community above Shimla, with valley views, home-cooked meals on request and Mall Road about 25 minutes away.",
    image: UNSPLASH("1648830802584-ec070946e591"),
    imageAlt: "Christ Church in Shimla, with its red cross against the hills",
    sortOrder: 0,
  },
  // More places in Himachal Pradesh. Until properties are added to them, their cards say "Coming soon".
  {
    slug: "manali",
    name: "Manali",
    description: "Snow peaks, deodar forests and the Beas river, with the cafes of Old Manali and Solang Valley close by.",
    image: UNSPLASH("1773739967497-e09144a822d4"),
    imageAlt: "Deodar trees below the snow-capped mountains around Manali",
    sortOrder: 1,
  },
  {
    slug: "kasauli",
    name: "Kasauli",
    description: "A quiet hill town among pine forests, with sunset views over the plains and easy weekend drives from Chandigarh.",
    image: UNSPLASH("1637204329780-e82358c50ee3"),
    imageAlt: "Green hills and low clouds around Kasauli",
    sortOrder: 2,
  },
  {
    slug: "dharamshala",
    name: "Dharamshala",
    description: "McLeod Ganj, monasteries and mountain cafes below the Dhauladhar range, with one of the world's most scenic cricket grounds.",
    image: UNSPLASH("1625401586082-9a9b17bc4ce5"),
    imageAlt: "The Dharamshala cricket stadium with the snowy Dhauladhar range behind",
    sortOrder: 3,
  },
  {
    slug: "dalhousie",
    name: "Dalhousie",
    description: "An old hill station among pine and oak forests, a short drive from the meadows of Khajjiar.",
    image: UNSPLASH("1647264815094-4b8ca7391247"),
    imageAlt: "Dalhousie town on a forested mountainside",
    sortOrder: 4,
  },
  {
    slug: "kasol",
    name: "Kasol",
    description: "A riverside village in the Parvati Valley, known for its cafes, pine forests and the trek to Kheerganga.",
    image: UNSPLASH("1612638039814-1a67ea727114"),
    imageAlt: "The Parvati river between pine forests near Kasol",
    sortOrder: 5,
  },
  {
    slug: "spiti-valley",
    name: "Spiti Valley",
    description: "A high mountain desert with ancient monasteries such as Key, clear night skies and long road trips.",
    image: UNSPLASH("1653844573020-71f77a0ccb8c"),
    imageAlt: "Key Monastery on a rocky hill with snow-capped mountains behind",
    sortOrder: 6,
  },
];
