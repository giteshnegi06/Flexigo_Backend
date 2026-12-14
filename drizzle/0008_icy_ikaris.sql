ALTER TABLE "places" ADD COLUMN "location_id" integer;--> statement-breakpoint
ALTER TABLE "places" ADD CONSTRAINT "places_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Every place so far is in the Shimla guide.
UPDATE "places" SET "location_id" = (SELECT "id" FROM "locations" WHERE "slug" = 'shimla') WHERE "location_id" IS NULL;
