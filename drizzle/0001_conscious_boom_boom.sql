CREATE TABLE "holidays" (
	"id" serial PRIMARY KEY NOT NULL,
	"day" date NOT NULL,
	"name" varchar(120) NOT NULL,
	CONSTRAINT "holidays_day_unique" UNIQUE("day")
);
