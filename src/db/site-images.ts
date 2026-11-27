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

// The first location. More are added from the admin panel (Locations).
export const locationsData = [
  {
    slug: "shimla",
    name: "Shimla",
    description: "Holiday homes in a quiet gated community above Shimla, with valley views, home-cooked meals on request and Mall Road about 25 minutes away.",
    image: UNSPLASH("1785651975012-c29d58796f39"),
    imageAlt: "Shimla's hillside town among misty mountains",
    sortOrder: 0,
  },
];
