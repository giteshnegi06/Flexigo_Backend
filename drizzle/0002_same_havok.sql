CREATE TABLE "contact_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"phone" varchar(30) NOT NULL,
	"message" text,
	"status" "enquiry_status" DEFAULT 'new' NOT NULL,
	"source_page" varchar(200),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_images" (
	"key" varchar(60) PRIMARY KEY NOT NULL,
	"section" varchar(40) NOT NULL,
	"label" varchar(120) NOT NULL,
	"url" text NOT NULL,
	"alt" varchar(200) NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "homes" ADD COLUMN "map_lat" double precision;--> statement-breakpoint
ALTER TABLE "homes" ADD COLUMN "map_lng" double precision;--> statement-breakpoint
ALTER TABLE "homes" ADD COLUMN "map_exact" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "contact_requests_status" ON "contact_requests" USING btree ("status");