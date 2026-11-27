// Adds the holiday list without touching any other data. Safe to run again: existing dates are kept.
import { db, schema } from "./client.js";
import { holidaysData } from "./holidays.js";

const added = await db.insert(schema.holidays).values(holidaysData).onConflictDoNothing().returning({ id: schema.holidays.id });
console.log(`Holidays: ${added.length} added, ${holidaysData.length - added.length} already there.`);
process.exit(0);
