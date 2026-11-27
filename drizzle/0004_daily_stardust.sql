CREATE TABLE "media" (
	"id" serial PRIMARY KEY NOT NULL,
	"mime" varchar(40) NOT NULL,
	"bytes" "bytea" NOT NULL,
	"size" integer NOT NULL,
	"width" integer,
	"height" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
