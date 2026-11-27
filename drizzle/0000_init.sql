CREATE TYPE "public"."amenity_group" AS ENUM('comfort', 'kitchen', 'work', 'safety', 'outside');--> statement-breakpoint
CREATE TYPE "public"."block_source" AS ENUM('airbnb', 'booking', 'manual');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('pending', 'confirmed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."enquiry_status" AS ENUM('new', 'contacted', 'booked', 'closed');--> statement-breakpoint
CREATE TYPE "public"."guest_type" AS ENUM('family', 'couple', 'workation', 'friends', 'general');--> statement-breakpoint
CREATE TABLE "amenities" (
	"id" serial PRIMARY KEY NOT NULL,
	"home_id" integer NOT NULL,
	"group" "amenity_group" NOT NULL,
	"label" varchar(120) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blocked_dates" (
	"id" serial PRIMARY KEY NOT NULL,
	"home_id" integer NOT NULL,
	"night" date NOT NULL,
	"source" "block_source" NOT NULL,
	"note" varchar(200)
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" serial PRIMARY KEY NOT NULL,
	"home_id" integer NOT NULL,
	"enquiry_id" integer,
	"check_in" date NOT NULL,
	"check_out" date NOT NULL,
	"guests" integer NOT NULL,
	"total" integer NOT NULL,
	"advance_paid" integer DEFAULT 0 NOT NULL,
	"payment_ref" varchar(120),
	"status" "booking_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enquiries" (
	"id" serial PRIMARY KEY NOT NULL,
	"home_id" integer NOT NULL,
	"check_in" date NOT NULL,
	"check_out" date NOT NULL,
	"adults" integer NOT NULL,
	"children" integer DEFAULT 0 NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(160) NOT NULL,
	"phone" varchar(30) NOT NULL,
	"message" text,
	"quoted_total" integer NOT NULL,
	"quote" text NOT NULL,
	"status" "enquiry_status" DEFAULT 'new' NOT NULL,
	"source_page" varchar(200),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "homes" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(80) NOT NULL,
	"name" varchar(120) NOT NULL,
	"tagline" varchar(200) NOT NULL,
	"summary" text NOT NULL,
	"story" text NOT NULL,
	"max_guests" integer NOT NULL,
	"bedrooms" integer NOT NULL,
	"beds" integer NOT NULL,
	"bathrooms" integer NOT NULL,
	"nightly_price" integer NOT NULL,
	"weekend_price" integer NOT NULL,
	"compare_at_price" integer,
	"min_nights" integer DEFAULT 1 NOT NULL,
	"check_in_time" varchar(10) DEFAULT '13:00' NOT NULL,
	"check_out_time" varchar(10) DEFAULT '11:00' NOT NULL,
	"wifi_mbps" integer,
	"view" varchar(120),
	"highlights" text[] DEFAULT '{}' NOT NULL,
	"good_for" text[] DEFAULT '{}' NOT NULL,
	"airbnb_url" text,
	"ical_url" text,
	"cover_photo" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "homes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"home_id" integer,
	"url" text NOT NULL,
	"alt" varchar(200) NOT NULL,
	"category" varchar(40) NOT NULL,
	"width" integer,
	"height" integer,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "places" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"category" varchar(40) NOT NULL,
	"description" text NOT NULL,
	"minutes_by_car" integer,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"home_id" integer,
	"guest_name" varchar(80) NOT NULL,
	"guest_type" "guest_type" DEFAULT 'general' NOT NULL,
	"rating" integer NOT NULL,
	"body" text NOT NULL,
	"source" varchar(40) DEFAULT 'Airbnb' NOT NULL,
	"stay_month" varchar(20) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" serial PRIMARY KEY NOT NULL,
	"home_id" integer NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seasonal_rates" (
	"id" serial PRIMARY KEY NOT NULL,
	"home_id" integer NOT NULL,
	"name" varchar(80) NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"nightly_price" integer NOT NULL,
	"weekend_price" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"key" varchar(60) PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "amenities" ADD CONSTRAINT "amenities_home_id_homes_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."homes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blocked_dates" ADD CONSTRAINT "blocked_dates_home_id_homes_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."homes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_home_id_homes_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."homes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_enquiry_id_enquiries_id_fk" FOREIGN KEY ("enquiry_id") REFERENCES "public"."enquiries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_home_id_homes_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."homes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_home_id_homes_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."homes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_home_id_homes_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."homes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_home_id_homes_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."homes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seasonal_rates" ADD CONSTRAINT "seasonal_rates_home_id_homes_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."homes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "blocked_home_night_source" ON "blocked_dates" USING btree ("home_id","night","source");--> statement-breakpoint
CREATE INDEX "blocked_home_night" ON "blocked_dates" USING btree ("home_id","night");--> statement-breakpoint
CREATE INDEX "enquiries_status" ON "enquiries" USING btree ("status");