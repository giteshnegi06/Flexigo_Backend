// Host notifications for new enquiries, "Get in touch" messages and guest reviews waiting to be published.
// Sent through Resend when RESEND_API_KEY, HOST_EMAIL and MAIL_FROM are set; until then they are logged.
type EnquiryNote = {
  id: number;
  home: string;
  name: string;
  phone: string;
  email: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  total: number;
};

type ContactNote = { id: number; name: string; phone: string; message?: string };

async function send(tag: string, subject: string, text: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.HOST_EMAIL;
  const from = process.env.MAIL_FROM;
  if (!key || !to || !from) {
    console.log(`[${tag}] ${subject}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    if (!res.ok) console.error(`[${tag}] email failed with status ${res.status}`);
  } catch (err) {
    // The request is already saved; a failed email must not lose it.
    console.error(`[${tag}] email failed`, err);
  }
}

export function notifyHost(e: EnquiryNote): Promise<void> {
  return send(
    "enquiry",
    `New enquiry #${e.id}: ${e.home}, ${e.checkIn} to ${e.checkOut}`,
    `${e.name} (${e.phone}, ${e.email}) asked for ${e.home} from ${e.checkIn} to ${e.checkOut} for ${e.guests} guests. Quoted total: INR ${e.total.toLocaleString("en-IN")}.`,
  );
}

export function notifyContact(e: ContactNote): Promise<void> {
  return send("contact", `Call back request #${e.id}: ${e.name}`, `${e.name} (${e.phone}) asked to be contacted.${e.message ? `\n\n${e.message}` : ""}`);
}

export function notifyReview(r: { id: number; home: string; name: string; rating: number; body: string }): Promise<void> {
  return send("review", `New review to check: ${r.name}, ${r.rating} stars, ${r.home}`, `${r.name} reviewed ${r.home} (${r.rating} out of 5):\n\n${r.body}\n\nPublish or hide it in the admin panel under Reviews.`);
}
