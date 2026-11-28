// Tells the website to drop its cached copy of our data, so admin changes show on the next visit.
// Needs REVALIDATE_SECRET (the same value on the website) and FRONTEND_URL. Without them the website still
// picks changes up within about a minute; with them it is immediate.
export async function refreshWebsite(): Promise<"refreshed" | "not set up" | "failed"> {
  const secret = process.env.REVALIDATE_SECRET;
  const site = process.env.FRONTEND_URL?.split(",")[0]?.trim();
  if (!secret || !site) return "not set up";
  try {
    const res = await fetch(new URL("/api/revalidate", site), {
      method: "POST",
      headers: { "x-revalidate-secret": secret },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) console.error(`[refresh] website answered ${res.status}`);
    return res.ok ? "refreshed" : "failed";
  } catch (err) {
    // A failed refresh must never fail the save itself.
    console.error("[refresh] could not reach the website", err);
    return "failed";
  }
}
