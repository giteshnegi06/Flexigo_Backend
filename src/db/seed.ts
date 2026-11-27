// Seeds the database with the three FlexiGo Stays homes.
// Content comes from the current flexigoholidays.com Stays pages and the guest reviews shown there.
// Items marked CONFIRM must be checked with the client before launch.
import { db, schema, usingNeon } from "./client.js";
import { holidaysData } from "./holidays.js";
import { mapPins, siteImagesData } from "./site-images.js";

const IMG = "https://www.flexigoholidays.com/assets/img/room/";

const homesData = [
  {
    slug: "white-breeze-2bhk",
    name: "White Breeze 2BHK",
    tagline: "A bright, calm two-bedroom home with valley views",
    summary:
      "An airy 2BHK with wooden floors, warm lighting and a private balcony, in a quiet gated community above Shimla.",
    story:
      "Mornings begin with soft light through the curtains and chai on the balcony. Days are for Shimla or for doing nothing at all, and evenings slow down with a home-cooked dinner and the valley lights.",
    maxGuests: 6,
    bedrooms: 2,
    beds: 2,
    bathrooms: 2,
    nightlyPrice: 5000, // CONFIRM: current site shows INR 5,000 (labelled per adult)
    weekendPrice: 5000, // CONFIRM weekend rate
    compareAtPrice: 6999,
    minNights: 1,
    wifiMbps: null, // CONFIRM with a speed test
    view: "Valley view from the balcony",
    highlights: ["Private balcony with valley views", "Two bathrooms with geysers", "Smart TV with OTT apps", "Fully equipped kitchen", "Power backup and lift"],
    goodFor: ["family", "couple", "workation", "friends"],
    airbnbUrl: "https://www.airbnb.co.in/rooms/1260772318880663655",
    coverPhoto: IMG + "2bhk-1.avif",
    sortOrder: 1,
    rooms: [
      { name: "Living room", description: "A bright lounge with an L-shaped sofa, smart TV and direct balcony access. Made for movie nights and slow chai." },
      { name: "Bedroom one", description: "A calm room with a padded headboard, soft bedding, storage and warm lights." },
      { name: "Bedroom two", description: "A statement blue headboard, a wall TV and a glass door to the balcony." },
      { name: "Kitchen and dining", description: "Refrigerator, induction hob, kettle, cookware and crockery for home-style meals." },
      { name: "Bathrooms", description: "Two modern bathrooms with geysers, towels and toiletries." },
    ],
    photos: [
      ["2bhk-1.avif", "Living room with sofa, chandelier and wooden floor", "living", 960, 593],
      ["bress-1.jpg", "Bedroom with balcony door and hill view", "bedroom", 1200, 762],
      ["2bhk-2.avif", "Bedroom one with padded headboard", "bedroom", 1200, 762],
      ["2bhk-3.avif", "Bedroom one, bed and curtains", "bedroom", 1200, 747],
      ["2bhk-4.jpg", "Bedroom two with blue headboard", "bedroom", 1200, 783],
      ["2bhk-5.avif", "Bedroom two with balcony door and TV", "bedroom", 1200, 783],
      ["2bhk-6.avif", "Bedroom two, wardrobe mirror and bed", "bedroom", 1200, 788],
      ["bress.avif", "Welcome tray on the bed", "bedroom", 1200, 742],
      ["2bhk-9.jpg", "Bathroom with glass shower and geyser", "bathroom", 1200, 800],
    ],
  },
  {
    slug: "the-cloud-villa",
    name: "The Cloud Villa",
    tagline: "Warm wood, a reading corner and wide mountain views",
    summary:
      "A luxury 2BHK with rich wooden finishes, a chandelier-lit living room, a reading nook and a balcony with sweeping mountain views.",
    story:
      "The Cloud Villa is made for unhurried days: a book from the mini library, coffee on the balcony at sunrise, and stargazing when the skies clear at night.",
    maxGuests: 5,
    bedrooms: 2,
    beds: 2,
    bathrooms: 2,
    nightlyPrice: 5000, // CONFIRM
    weekendPrice: 5000, // CONFIRM
    compareAtPrice: 6999,
    minNights: 1,
    wifiMbps: null,
    view: "Wide mountain view from the balcony",
    highlights: ["Balcony with wide mountain views", "Reading corner with a mini library", "Chandelier-lit living room", "Dining area with a bar rack", "Shared terrace garden with gazebo"],
    goodFor: ["couple", "family", "workation"],
    airbnbUrl: "https://www.airbnb.co.in/rooms/1035928519034536293",
    coverPhoto: IMG + "card-room-1.avif",
    sortOrder: 2,
    rooms: [
      { name: "Living room", description: "Sunlit lounge with plush seating, a chandelier and a premium entertainment set-up." },
      { name: "Bedroom one", description: "Queen bed, wooden accents and a balcony with mountain views." },
      { name: "Bedroom two", description: "Soft colours, classy lighting and a cosy reading corner with a mini library." },
      { name: "Kitchen and dining", description: "Modern appliances, essential groceries and a stylish dining area with a bar rack." },
      { name: "Bathrooms", description: "Two modern bathrooms with geysers, fresh towels and toiletries." },
    ],
    photos: [
      ["card-room-1.avif", "Living room with chandelier, sofa and dining area", "living", 960, 640],
      ["card-room-3.avif", "Bedroom with balcony and mountain view", "bedroom", 1200, 800],
      ["card-room-2.avif", "Bedroom with wooden shelves and reading corner", "bedroom", 1200, 900],
      ["card-room-7.webp", "Reading corner with books and cushions", "bedroom", 720, 960],
      ["card-room-4.avif", "Second bedroom with warm wooden panels", "bedroom", 1200, 900],
      ["card-room-5.avif", "Bathroom with vessel basin and shower", "bathroom", 1200, 1800],
      ["card-room-6.avif", "Shared terrace with gazebo and valley view", "outside", 1200, 800],
    ],
  },
  {
    slug: "white-breeze-3bhk",
    name: "White Breeze 3BHK",
    tagline: "Room for everyone, with three bedrooms and three bathrooms",
    summary:
      "A spacious 3BHK for families and groups, with three en-suite bedrooms, a large living room, a dining area for long meals and a balcony swing.",
    story:
      "Everyone gets their own room and bathroom, then gathers for long dinners and late conversations. The balcony swing is the most wanted seat in the house.",
    maxGuests: 8,
    bedrooms: 3,
    beds: 3,
    bathrooms: 3,
    nightlyPrice: 7000, // CONFIRM
    weekendPrice: 7000, // CONFIRM
    compareAtPrice: 7999,
    minNights: 1,
    wifiMbps: null,
    view: "Mountain and greenery view from the balcony",
    highlights: ["Three bedrooms, each with its own bathroom", "Balcony with a hanging swing", "Large living room", "Dining area for group meals", "Fully equipped kitchen for long stays"],
    goodFor: ["family", "friends", "workation"],
    airbnbUrl: "https://www.airbnb.co.in/rooms/1260780599445806551",
    coverPhoto: IMG + "3BHK7.avif",
    sortOrder: 3,
    rooms: [
      { name: "Living room", description: "An oversized lounge with plush sofas, a smart TV and large windows to the hills." },
      { name: "Three bedrooms", description: "Queen beds, warm lighting and storage in every room, each with its own bathroom." },
      { name: "Kitchen and dining", description: "Induction stove, kettle, cookware and an elegant dining area for celebrations." },
      { name: "Balcony", description: "A quiet balcony with a hanging swing, chairs and mountain views." },
    ],
    photos: [
      ["3BHK7.avif", "Living room with sofas and balcony door", "living", 1200, 900],
      ["3BHK6.avif", "Living room with TV and bookshelf", "living", 1200, 741],
      ["3BHK1.jpg", "Bedroom with tan headboard and valley window", "bedroom", 1200, 771],
      ["3BHK2.jpg", "Tea tray on the bed by the window", "bedroom", 1200, 800],
      ["3BHK3.avif", "Bedroom with red headboard and wardrobe", "bedroom", 1200, 728],
      ["3BHK5.avif", "Balcony with hanging swing and chairs", "balcony", 1200, 900],
      ["3BHK4.avif", "Bathroom with shower", "bathroom", 1200, 1600],
    ],
  },
] as const;

const commonAmenities: Array<[typeof schema.amenityGroupEnum.enumValues[number], string]> = [
  ["comfort", "Room heaters"],
  ["comfort", "Smart TV"],
  ["comfort", "Fresh linen and towels"],
  ["kitchen", "Refrigerator, induction hob and kettle"],
  ["kitchen", "Cookware, plates, cutlery and glasses"],
  ["work", "High-speed Wi-Fi"],
  ["work", "Dedicated workspace"],
  ["safety", "Gas leakage alarm"],
  ["safety", "First aid kit"],
  ["safety", "Power backup"],
  ["safety", "Gated community with reception"],
  ["outside", "Shared terrace garden with gazebo"],
  ["outside", "Free parking"],
  ["outside", "Lift access"],
  ["outside", "Children's play area in the society"],
];

// Reviews as shown on the current site (source: Airbnb). They are not tied to one home there, so homeId is left empty.
const reviewsData: Array<[string, typeof schema.guestTypeEnum.enumValues[number], string, string]> = [
  ["Manish", "family", "June 2025", "I stayed there for 12 days with my family. Beautiful valley view from the rooms, I felt totally at home. Home-cooked food from the cook, scenic morning tea. In totality the stay was perfect."],
  ["Kuldeep Singh", "general", "June 2025", "The place was exactly as shown in the pictures: clean, cozy and well maintained. The host was quick to respond and made sure we had everything we needed."],
  ["Jyoti", "general", "April 2025", "The apartment was super clean and modern. The view from the balconies is nothing short of stunning. Host Pawan ji has been very helpful and courteous."],
  ["Kavya", "general", "April 2025", "The location is pristine, quiet and calm. The host and the caretakers were sweet and proactive, and the property was maintained with ultimate cleanliness. A complete value for money!"],
  ["Shobhit", "friends", "April 2025", "A great place to stay with family and friends. Very clean and well maintained. Pawan is an exceptional host who is always available for help."],
  ["Vageesh", "general", "August 2025", "We were very tired when we reached, and the view from our balcony took all of our exhaustion away. The apartment had all the amenities and utensils we needed."],
  ["Vatsal", "general", "July 2025", "Everything felt warm, welcoming and thoughtfully arranged: cozy blankets, soft lighting, a well-equipped kitchen and a comfy bed. Extra points for the view!"],
  ["Siddharth", "general", "June 2025", "A great stay away from the hustle of the main city. Super neat and clean, with breathtaking valley views from the balcony."],
  ["Shubham", "friends", "March 2025", "Amazing view from the balcony and the terrace. The kitchen is the best part, very well equipped. A perfect place to enjoy the mountain vibe without Shimla's traffic."],
  ["Rachana", "general", "March 2025", "The location was immaculate and the apartment tastefully decorated. Pawan was really helpful and ensured a very pleasant experience."],
  ["Danecca", "general", "March 2025", "Very spacious, clean and tidy, and the rooms were very comfortable. It is quite far from Mall Road, but very quiet if that is what you are looking for."],
  ["Gagan", "family", "February 2025", "My family and I had the best stay. It was exactly like the pictures, and the host arranged whatever I asked for."],
  ["Arun", "family", "August 2025", "A peaceful and serene stay about a 30-minute drive from Mall Road. The society is well maintained and includes a small play area for children."],
];

const placesData = [
  { name: "The Ridge and Mall Road", category: "sight", description: "Shimla's open promenade and shopping street, with Christ Church and colonial buildings. Guests report a 25 to 30 minute drive from the homes.", minutesByCar: 30 },
  { name: "Jakhoo Temple", category: "sight", description: "Hilltop Hanuman temple with a giant statue and wide views over Shimla.", minutesByCar: null },
  { name: "Kufri", category: "day-trip", description: "Snow point in winter with pony rides, viewpoints and adventure activities.", minutesByCar: null },
  { name: "Mashobra and Naldehra", category: "day-trip", description: "Pine forests, apple orchards and one of India's oldest golf courses.", minutesByCar: null },
  { name: "Kalka to Shimla toy train", category: "sight", description: "UNESCO World Heritage mountain railway through tunnels and bridges.", minutesByCar: null },
  { name: "Tara Devi Temple", category: "sight", description: "Temple on a forested hilltop with views across the valleys.", minutesByCar: null },
  { name: "Glen and Annandale walks", category: "walk", description: "Shaded forest walks below the town, best in spring and autumn.", minutesByCar: null },
] as const;

async function seed() {
  console.log(`Seeding ${usingNeon ? "Neon" : "local PGlite"} database...`);
  // Clear in dependency order so the seed can be run again safely.
  await db.delete(schema.blockedDates);
  await db.delete(schema.bookings);
  await db.delete(schema.enquiries);
  await db.delete(schema.reviews);
  await db.delete(schema.amenities);
  await db.delete(schema.photos);
  await db.delete(schema.rooms);
  await db.delete(schema.seasonalRates);
  await db.delete(schema.homes);
  await db.delete(schema.places);
  await db.delete(schema.settings);
  await db.delete(schema.holidays);
  await db.delete(schema.siteImages);
  await db.delete(schema.contactRequests);

  for (const h of homesData) {
    const { rooms, photos, ...home } = h;
    const [row] = await db
      .insert(schema.homes)
      .values({ ...home, ...mapPins[home.slug], highlights: [...home.highlights], goodFor: [...home.goodFor] })
      .returning({ id: schema.homes.id });
    await db.insert(schema.rooms).values(rooms.map((r, i) => ({ ...r, homeId: row.id, sortOrder: i })));
    await db.insert(schema.photos).values(
      photos.map(([file, alt, category, width, height], i) => ({ homeId: row.id, url: IMG + file, alt, category, width, height, sortOrder: i })),
    );
    await db.insert(schema.amenities).values(commonAmenities.map(([group, label]) => ({ homeId: row.id, group, label })));
  }

  await db.insert(schema.reviews).values(
    reviewsData.map(([guestName, guestType, stayMonth, body], i) => ({ guestName, guestType, stayMonth, body, rating: 5, source: "Airbnb", sortOrder: i })),
  );
  await db.insert(schema.places).values(placesData.map((p, i) => ({ ...p, sortOrder: i })));
  await db.insert(schema.settings).values([
    { key: "tax_percent", value: "5" }, // CONFIRM the GST rate for these stays with the client's accountant
    { key: "advance_percent", value: "30" },
    { key: "whatsapp_number", value: "918219602512" },
    { key: "host_name", value: "Pawan" },
    { key: "phone", value: "+91 82196 02512" },
    { key: "email", value: "Info@flexigoholidays.com" },
  ]);
  await db.insert(schema.holidays).values(holidaysData);
  await db.insert(schema.siteImages).values(siteImagesData);
  console.log("Seed complete: 3 homes, rooms, photos, amenities, reviews, places, settings, holidays and site images.");
}

await seed();
process.exit(0);
