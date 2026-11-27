CREATE TYPE "public"."property_type" AS ENUM('apartment', 'villa');--> statement-breakpoint
CREATE TABLE "locations" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(80) NOT NULL,
	"name" varchar(80) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"image" text NOT NULL,
	"image_alt" varchar(200) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "locations_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "homes" ADD COLUMN "location_id" integer;--> statement-breakpoint
ALTER TABLE "homes" ADD COLUMN "property_type" "property_type" DEFAULT 'apartment' NOT NULL;--> statement-breakpoint
ALTER TABLE "homes" ADD COLUMN "area" varchar(80);--> statement-breakpoint
ALTER TABLE "homes" ADD CONSTRAINT "homes_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;