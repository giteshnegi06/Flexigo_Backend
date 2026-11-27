# Flexigo_Backend: FlexiGo Stays API

The backend for **FlexiGo Stays**, three holiday homes in Shimla run by Flexigo Holidays. It serves the guest website ([Flexigo_Web](https://github.com/giteshnegi06/Flexigo_Web)) and the admin panel: homes, prices and live quotes, availability, holidays for the date picker, reviews, and booking requests.

## Built with

- [Hono](https://hono.dev) on Node.js, written in TypeScript
- [Neon](https://neon.tech) serverless Postgres through [Drizzle ORM](https://orm.drizzle.team). With no database address set, it falls back to a local [PGlite](https://pglite.dev) database for offline work.
- [Zod](https://zod.dev) checks every request; the same schemas generate the OpenAPI document
- Swagger UI for the API docs, at `/docs`
- [Resend](https://resend.com) (optional) to email the host about new booking requests

## Getting started

You need Node.js 20 or newer.

```bash
npm install
cp .env.example .env      # then fill in the values below
npm run db:setup          # create the tables and load the three homes
npm run dev               # http://localhost:4000, check http://localhost:4000/health
```

API docs: http://localhost:4000/docs (the raw OpenAPI file is at `/openapi.json`).

### Settings (`.env`)

| Name | What it is |
| --- | --- |
| `DATABASE_URL` | Neon pooled connection string. Leave empty to use the local PGlite database |
| `FRONTEND_URL`, `ADMIN_URL` | Addresses of the website and admin panel, allowed by CORS (comma-separate several) |
| `PORT` | Port to listen on (default 4000) |
| `ADMIN_PASSWORD` | Password for the admin panel |
| `ADMIN_SECRET` | Long random string used to sign admin sessions |
| `RESEND_API_KEY`, `HOST_EMAIL`, `MAIL_FROM` | Optional: email the host about new requests. Without them, requests are only logged |
| `API_DOCS` | `on` to serve Swagger at `/docs`, `off` to hide it in production |

**Never commit `.env`.** It holds the database and admin passwords, and it is ignored by git.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the API and restart on changes |
| `npm run build` / `npm run start` | Compile to `dist/` and run the compiled API |
| `npm run typecheck` | Check the TypeScript |
| `npm run db:generate` | Create a new migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to the database |
| `npm run db:seed` | **Wipes all data**, then loads the three homes, reviews, places, settings and holidays. Use on a new database only |
| `npm run db:holidays` | Adds the holiday list to an existing database without touching anything else |
| `npm run db:setup` | `db:migrate` then `db:seed` |

## API

Public (used by the website):

| Method and path | What it does |
| --- | --- |
| `GET /api/site` | Contact details, tax and advance settings |
| `GET /api/homes`, `GET /api/homes/{slug}` | Homes, and one home with rooms, photos, amenities and reviews |
| `GET /api/homes/{slug}/availability` | Booked nights in a date range |
| `POST /api/quote` | Price a stay (nightly breakdown, taxes, total, advance) |
| `POST /api/enquiries` | Send a booking request (rate limited) |
| `GET /api/reviews`, `GET /api/places` | Guest reviews and places around Shimla |
| `GET /api/holidays` | Holidays for the date picker |
| `GET /api/free-weekends` | Upcoming free weekends for each home |

Admin (needs a Bearer token from `POST /api/admin/login`): summary, enquiries and their status, home prices and details, blocked dates, and holidays. Every route is described in Swagger at `/docs`.

## Folder layout

```
src/
  index.ts          server, CORS and Swagger
  openapi.ts        OpenAPI document (built from the Zod schemas)
  routes/           public.ts and admin.ts
  db/               schema, database client, migrate and seed scripts, holiday list
  lib/              pricing, dates, validation, admin auth, rate limiting, email
drizzle/            SQL migrations
```

## Before launch

- Set a long `ADMIN_PASSWORD` and `ADMIN_SECRET`, set `API_DOCS=off`, and set `FRONTEND_URL` and `ADMIN_URL` to the live addresses.
- Confirm the tax rate (`tax_percent` in settings) with the client's accountant.
- Holiday dates for festivals that follow the moon can move by a day. Check them each year in the admin panel.
