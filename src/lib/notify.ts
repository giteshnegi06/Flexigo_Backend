// Host notification for new enquiries.
// Phase 8 sends this through Resend when RESEND_API_KEY and HOST_EMAIL are set; until then it is logged.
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

export async function notifyHost(e: EnquiryNote): Promise<void> {
  const subject = `New enquiry #${e.id}: ${e.home}, ${e.checkIn} to ${e.checkOut}`;
  const text = `${e.name} (${e.phone}, ${e.email}) asked for ${e.home} from ${e.checkIn} to ${e.checkOut} for ${e.guests} guests. Quoted total: INR ${e.total.toLocaleString("en-IN")}.`;
  const key = process.env.RESEND_API_KEY;
  const to = process.env.HOST_EMAIL;
  const from = process.env.MAIL_FROM;
  if (!key || !to || !from) {
    console.log(`[enquiry] ${subject}`);
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    if (!res.ok) console.error(`[enquiry] email failed with status ${res.status}`);
  } catch (err) {
    // The enquiry is already saved; a failed email must not lose it.
    console.error("[enquiry] email failed", err);
  }
}
