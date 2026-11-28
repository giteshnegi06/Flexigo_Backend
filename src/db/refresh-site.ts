// Asks the website to refresh its cached data now (for changes made outside the admin, like db:content).
import "dotenv/config";
import { refreshWebsite } from "../lib/refresh-website.js";

console.log(`Website: ${await refreshWebsite()}`);
process.exit(0);
