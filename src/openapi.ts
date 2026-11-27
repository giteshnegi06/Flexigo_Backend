// OpenAPI 3.1 description of the API, shown with Swagger UI at /docs.
// Request bodies are generated from the same Zod schemas the routes use, so the docs cannot drift from validation.
import { z } from "zod";
import { blockBody, contactBody, enquiryBody, enquiryStatusBody, holidayBody, homeCreateBody, homeEditBody, homePhotosBody, locationBody, loginBody, quoteBody, siteImageBody } from "./lib/validation.js";

const json = (schema: z.ZodType) => ({ "application/json": { schema: z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) } });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const ok = (description: string, schema?: object) => ({ description, ...(schema ? { content: { "application/json": { schema } } } : {}) });
const err = (description: string) => ({ description, content: { "application/json": { schema: ref("Error") } } });
const date = { type: "string", format: "date", example: "2026-12-18" };
const admin = [{ bearerAuth: [] }];

export function openApiDocument(serverUrl: string) {
  return {
    openapi: "3.1.0",
    info: {
      title: "FlexiGo Stays API",
      version: "0.1.0",
      description:
        "Backend for the FlexiGo Stays website and admin panel. Data is stored in Neon Postgres. Admin routes need a Bearer token from POST /api/admin/login.",
    },
    servers: [{ url: serverUrl }],
    tags: [{ name: "System" }, { name: "Homes" }, { name: "Booking" }, { name: "Content" }, { name: "Admin" }],
    components: {
      securitySchemes: { bearerAuth: { type: "http", scheme: "bearer" } },
      schemas: {
        Error: { type: "object", properties: { error: { type: "string" }, code: { type: "string" } }, required: ["error"] },
        HomeCard: {
          type: "object",
          properties: {
            id: { type: "integer" }, slug: { type: "string" }, name: { type: "string" }, tagline: { type: "string" }, summary: { type: "string" },
            maxGuests: { type: "integer" }, bedrooms: { type: "integer" }, beds: { type: "integer" }, bathrooms: { type: "integer" },
            nightlyPrice: { type: "integer", description: "INR per night, whole home" }, weekendPrice: { type: "integer" }, compareAtPrice: { type: ["integer", "null"] },
            minNights: { type: "integer" }, view: { type: ["string", "null"] }, wifiMbps: { type: ["integer", "null"] },
            highlights: { type: "array", items: { type: "string" } }, goodFor: { type: "array", items: { type: "string" } }, coverPhoto: { type: "string" },
          },
        },
        Quote: {
          type: "object",
          properties: {
            home: { type: "object", properties: { slug: { type: "string" }, name: { type: "string" } } },
            checkIn: date, checkOut: date, nights: { type: "integer" }, guests: { type: "integer" },
            breakdown: { type: "array", items: { type: "object", properties: { night: date, price: { type: "integer" }, label: { type: "string" } } } },
            subtotal: { type: "integer" }, taxPercent: { type: "number" }, taxes: { type: "integer" }, total: { type: "integer" },
            advancePercent: { type: "number" }, advance: { type: "integer" },
          },
        },
      },
    },
    paths: {
      "/health": { get: { tags: ["System"], summary: "Server and database check", responses: { 200: ok("Healthy"), 503: ok("Database unreachable") } } },
      "/api/site": { get: { tags: ["Content"], summary: "Contact details and booking settings", responses: { 200: ok("Site settings") } } },
      "/api/homes": { get: { tags: ["Homes"], summary: "All active homes", responses: { 200: ok("Home cards", { type: "array", items: ref("HomeCard") }) } } },
      "/api/homes/{slug}": {
        get: {
          tags: ["Homes"], summary: "One home with rooms, photos, amenities and reviews",
          parameters: [{ name: "slug", in: "path", required: true, schema: { type: "string", example: "the-cloud-villa" } }],
          responses: { 200: ok("Home detail"), 404: err("Home not found") },
        },
      },
      "/api/homes/{slug}/availability": {
        get: {
          tags: ["Booking"], summary: "Booked nights in a date range",
          parameters: [
            { name: "slug", in: "path", required: true, schema: { type: "string", example: "white-breeze-2bhk" } },
            { name: "from", in: "query", required: true, schema: date },
            { name: "to", in: "query", required: true, schema: date },
          ],
          responses: { 200: ok("Booked nights"), 400: err("Bad dates"), 404: err("Home not found") },
        },
      },
      "/api/quote": {
        post: {
          tags: ["Booking"], summary: "Price a stay", requestBody: { required: true, content: json(quoteBody) },
          responses: { 200: ok("Quote", ref("Quote")), 400: err("Invalid input"), 409: err("Dates unavailable, too short, too long or too many guests") },
        },
      },
      "/api/enquiries": {
        post: {
          tags: ["Booking"], summary: "Send a booking request", description: "Limited to 5 requests per 10 minutes per visitor.",
          requestBody: { required: true, content: json(enquiryBody) },
          responses: { 201: ok("Saved, with the quote"), 400: err("Invalid input"), 409: err("Dates unavailable"), 429: err("Too many requests") },
        },
      },
      "/api/reviews": {
        get: {
          tags: ["Content"], summary: "Guest reviews",
          parameters: [
            { name: "home", in: "query", schema: { type: "string" } },
            { name: "type", in: "query", schema: { type: "string", enum: ["family", "couple", "workation", "friends", "general"] } },
          ],
          responses: { 200: ok("Reviews") },
        },
      },
      "/api/places": { get: { tags: ["Content"], summary: "Shimla guide places", responses: { 200: ok("Places") } } },
      "/api/free-weekends": { get: { tags: ["Booking"], summary: "Free weekends in the next 60 days per home", responses: { 200: ok("Free weekends") } } },
      "/api/admin/login": {
        post: { tags: ["Admin"], summary: "Sign in", requestBody: { required: true, content: json(loginBody) }, responses: { 200: ok("Token", { type: "object", properties: { token: { type: "string" } } }), 401: err("Wrong password") } },
      },
      "/api/admin/summary": { get: { tags: ["Admin"], security: admin, summary: "Dashboard numbers", responses: { 200: ok("Summary"), 401: err("Not signed in") } } },
      "/api/admin/homes": {
        get: { tags: ["Admin"], security: admin, summary: "All homes with every field and their photos", responses: { 200: ok("Homes"), 401: err("Not signed in") } },
        post: { tags: ["Admin"], security: admin, summary: "Add a home", requestBody: { required: true, content: json(homeCreateBody) }, responses: { 201: ok("Created home"), 400: err("Invalid input"), 409: err("Web address already used") } },
      },
      "/api/admin/homes/{id}": {
        put: {
          tags: ["Admin"], security: admin, summary: "Edit a home's details and prices",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          requestBody: { required: true, content: json(homeEditBody) },
          responses: { 200: ok("Updated home"), 400: err("Invalid input"), 401: err("Not signed in"), 404: err("Home not found") },
        },
      },
      "/api/admin/enquiries": {
        get: {
          tags: ["Admin"], security: admin, summary: "Enquiry list",
          parameters: [{ name: "status", in: "query", schema: { type: "string", enum: ["new", "contacted", "booked", "closed"] } }],
          responses: { 200: ok("Enquiries"), 401: err("Not signed in") },
        },
      },
      "/api/admin/enquiries/{id}": {
        patch: {
          tags: ["Admin"], security: admin, summary: "Change an enquiry's status",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          requestBody: { required: true, content: json(enquiryStatusBody) },
          responses: { 200: ok("Updated"), 400: err("Invalid input"), 401: err("Not signed in"), 404: err("Not found") },
        },
      },
      "/api/holidays": {
        get: {
          tags: ["Content"], summary: "Holidays and festivals for the date picker",
          description: "Defaults to today through the next 400 days.",
          parameters: [{ name: "from", in: "query", required: false, schema: date }, { name: "to", in: "query", required: false, schema: date }],
          responses: { 200: ok("Holidays", { type: "array", items: { type: "object", properties: { day: date, name: { type: "string", example: "Christmas" } } } }), 400: err("Bad dates") },
        },
      },
      "/api/media/{id}": {
        get: {
          tags: ["Content"], summary: "An uploaded photo (cached for a year)",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { 200: { description: "The image", content: { "image/webp": {}, "image/jpeg": {}, "image/png": {}, "image/avif": {} } }, 404: err("Photo not found") },
        },
      },
      "/api/admin/media": {
        post: {
          tags: ["Admin"], security: admin, summary: "Upload a photo; returns the path to use in image fields",
          description: "Send the image itself as the body (JPG, PNG, WebP or AVIF, up to 4 MB). Optional w and h query values record its size.",
          requestBody: { required: true, content: { "image/webp": { schema: { type: "string", format: "binary" } } } },
          responses: { 201: ok("Saved", { type: "object", properties: { id: { type: "integer" }, url: { type: "string", example: "/api/media/12" } } }), 400: err("No photo"), 413: err("Too large"), 415: err("Not an image") },
        },
      },
      "/api/locations": {
        get: { tags: ["Content"], summary: "Locations for the cards under the hero, with how many homes each has", responses: { 200: ok("Locations") } },
      },
      "/api/locations/{slug}": {
        get: {
          tags: ["Content"], summary: "One location and its homes (with photos and amenities for the listing page)",
          parameters: [{ name: "slug", in: "path", required: true, schema: { type: "string" } }],
          responses: { 200: ok("Location and homes"), 404: err("Location not found") },
        },
      },
      "/api/admin/locations": {
        get: { tags: ["Admin"], summary: "All locations with home counts", security: admin, responses: { 200: ok("Locations"), 401: err("Not signed in") } },
        post: { tags: ["Admin"], summary: "Add a location", security: admin, requestBody: { required: true, content: json(locationBody) }, responses: { 201: ok("Saved"), 400: err("Invalid input"), 409: err("Name already used") } },
      },
      "/api/admin/locations/{id}": {
        put: { tags: ["Admin"], summary: "Change a location (its web address stays the same)", security: admin, parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }], requestBody: { required: true, content: json(locationBody) }, responses: { 200: ok("Saved"), 400: err("Invalid input"), 404: err("Not found") } },
        delete: { tags: ["Admin"], summary: "Remove a location that has no homes", security: admin, parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }], responses: { 200: ok("Removed"), 404: err("Not found"), 409: err("Still has homes") } },
      },
      "/api/admin/homes/{id}/photos": {
        put: { tags: ["Admin"], summary: "Replace a home's photos", security: admin, parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }], requestBody: { required: true, content: json(homePhotosBody) }, responses: { 200: ok("Saved"), 400: err("Invalid input"), 404: err("Not found") } },
      },
      "/api/images": {
        get: {
          tags: ["Content"], summary: "Website images other than home photos",
          description: "Hero, \"a day here\", season and collection photos, by key. Changed from the admin panel.",
          responses: { 200: ok("Images", { type: "array", items: { type: "object", properties: { key: { type: "string", example: "season-winter" }, url: { type: "string" }, alt: { type: "string" } } } }) },
        },
      },
      "/api/contact": {
        post: {
          tags: ["Booking"], summary: "Send a \"Get in touch\" message (name and phone for a call back)",
          requestBody: { required: true, content: json(contactBody) },
          responses: { 201: ok("Saved"), 400: err("Invalid input"), 429: err("Too many requests") },
        },
      },
      "/api/admin/images": {
        get: { tags: ["Admin"], summary: "Website images and the hosts they may come from", security: admin, responses: { 200: ok("Images"), 401: err("Not signed in") } },
      },
      "/api/admin/images/{key}": {
        patch: {
          tags: ["Admin"], summary: "Change a website image's address or description", security: admin,
          parameters: [{ name: "key", in: "path", required: true, schema: { type: "string" } }],
          requestBody: { required: true, content: json(siteImageBody) },
          responses: { 200: ok("Saved image"), 400: err("Invalid input"), 401: err("Not signed in"), 404: err("Image not found") },
        },
      },
      "/api/admin/contact-requests": {
        get: { tags: ["Admin"], summary: "\"Get in touch\" messages, newest first", security: admin, responses: { 200: ok("Messages"), 401: err("Not signed in") } },
      },
      "/api/admin/contact-requests/{id}": {
        patch: {
          tags: ["Admin"], summary: "Change a message's status", security: admin,
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          requestBody: { required: true, content: json(enquiryStatusBody) },
          responses: { 200: ok("Updated"), 400: err("Invalid input"), 401: err("Not signed in"), 404: err("Not found") },
        },
      },
      "/api/admin/holidays": {
        get: { tags: ["Admin"], summary: "All holidays", security: admin, responses: { 200: ok("Holidays"), 401: err("Not signed in") } },
        post: {
          tags: ["Admin"], summary: "Add a holiday, or rename the one on that date", security: admin, requestBody: { required: true, content: json(holidayBody) },
          responses: { 201: ok("Saved holiday"), 400: err("Invalid input"), 401: err("Not signed in") },
        },
      },
      "/api/admin/holidays/{id}": {
        delete: {
          tags: ["Admin"], summary: "Remove a holiday", security: admin,
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: { 200: ok("Removed"), 401: err("Not signed in"), 404: err("Holiday not found") },
        },
      },
      "/api/admin/blocked-dates": {
        get: {
          tags: ["Admin"], security: admin, summary: "Blocked nights for one home",
          parameters: [
            { name: "homeId", in: "query", required: true, schema: { type: "integer" } },
            { name: "from", in: "query", required: true, schema: date },
            { name: "to", in: "query", required: true, schema: date },
          ],
          responses: { 200: ok("Blocked nights"), 400: err("Invalid input"), 401: err("Not signed in") },
        },
        post: {
          tags: ["Admin"], security: admin, summary: "Block or free nights by hand",
          requestBody: { required: true, content: json(blockBody) },
          responses: { 200: ok("Done"), 400: err("Invalid input"), 401: err("Not signed in") },
        },
      },
    },
  };
}
