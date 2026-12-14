// The policy pages' sections as first written, in Markdown. They are the starting text: once a policy is saved in
// the admin panel, the saved copy is used. {email}, {host}, {advance_percent} and {tax_percent} are filled in from settings.
export const policySections: Record<"privacy" | "cancellation" | "terms", { title: string; body: string }[]> = {
  "privacy": [
    {
      "title": "Who we are",
      "body": "FlexiGo Stays runs three holiday properties in Shimla, Himachal Pradesh, and is part of Flexigo Holidays. In this policy, “we” means FlexiGo Stays. This policy explains how we handle personal data you share through this website, on WhatsApp, by phone or email, and when you stay with us."
    },
    {
      "title": "What we collect",
      "body": "We only collect what we need to answer you and look after your stay:\n\n- **When you request dates:** your name, email, phone number, the property, your dates, the number of adults and children, and any message you add.\n- **When you message or call us:** your number and what you tell us.\n- **When you check in:** a government photo ID for each adult guest, as the law requires for guest registers. Guests from outside India also share passport and visa details.\n- **When you use the website:** our server sees your IP address and browser type, briefly, to protect the booking form from spam and abuse.\n\nWe do not use advertising or tracking cookies, and we do not build profiles of visitors."
    },
    {
      "title": "How we use it",
      "body": "- To check availability, send you a price and confirm your booking.\n- To contact you about your stay: directions, check-in, and anything you ask for.\n- To keep the guest records the law requires, and to report foreign guests to the authorities (Form C) where needed.\n- To keep the website and our guests safe from fraud and misuse."
    },
    {
      "title": "Who sees your data",
      "body": "We never sell your personal data or share it for marketing. It is seen only by:\n\n- The host and the FlexiGo team who manage your booking.\n- Service providers that run the website for us: the cloud database that stores requests, and the email service that tells the host about a new request. They may only use it to provide that service.\n- WhatsApp (Meta), only if you choose to message us there.\n- Police or other authorities, only when the law requires it."
    },
    {
      "title": "How long we keep it",
      "body": "- Requests that do not turn into a stay are deleted within 12 months.\n- Booking and guest-register records are kept for as long as the law requires, then deleted.\n- Security logs are kept for a few weeks at most."
    },
    {
      "title": "Keeping it safe",
      "body": "The website uses an encrypted connection (HTTPS). Requests are stored in a password-protected database that only the host and the FlexiGo team can open, and the admin area needs a password. No system is perfectly secure, but if we ever learn of a breach that affects you, we will tell you and the authorities as the law requires."
    },
    {
      "title": "Your rights",
      "body": "Under India’s Digital Personal Data Protection Act, 2023, you can ask us to:\n\n- Tell you what personal data we hold about you and how we use it.\n- Correct or update it.\n- Delete it, unless the law requires us to keep it.\n- Stop using it, where you gave consent. This does not affect anything we already did.\n- Name someone to act for you if you are unable to.\n\nWrite to [{email}](mailto:{email}) from the email or phone you used with us. We reply within 7 days."
    },
    {
      "title": "Complaints",
      "body": "If you are unhappy with how we handled your data, write to our grievance contact, {host}, at [{email}](mailto:{email}). If we cannot resolve it, you can complain to the Data Protection Board of India."
    },
    {
      "title": "Children",
      "body": "Bookings must be made by an adult. We only hold details of children as part of a booking made by their parent or guardian."
    },
    {
      "title": "Changes to this policy",
      "body": "We will update this page if the way we handle data changes, and change the date at the top. For booking rules, see our [terms of stay](/terms)."
    }
  ],
  "cancellation": [
    {
      "title": "When a booking is confirmed",
      "body": "Sending a request on this website does not book the property. The host first confirms your dates, then your booking is confirmed once you pay the advance of {advance_percent}% of the total. The rest is paid at or before check-in. Until the advance is paid, the dates are not held for you."
    },
    {
      "title": "How to cancel",
      "body": "Message us on WhatsApp or email [{email}](mailto:{email}) with your name and dates. The time your message reaches us is the time we use to work out your refund, and we will reply to confirm the cancellation."
    },
    {
      "title": "Refunds when you cancel",
      "body": "| When you cancel | What you get back |\n| --- | --- |\n| 15 days or more before check-in | Full advance refunded |\n| 7 to 14 days before check-in | 50% of the advance refunded |\n| Less than 7 days before check-in, or no-show | Advance not refunded |\n\nIf any payment-gateway or bank charges apply to the refund, they are deducted from it. Any balance you paid in advance of the stay is always refunded in full."
    },
    {
      "title": "Changing your dates instead",
      "body": "If you tell us at least 7 days before check-in, you can move your stay once, at no charge, to other dates within 6 months, as long as the property is free. If the new dates cost more, for example over a holiday weekend, you pay the difference."
    },
    {
      "title": "Leaving early",
      "body": "Nights you do not use after check-in are not refunded."
    },
    {
      "title": "If we have to cancel",
      "body": "If we ever cannot host you, for example because of a serious problem at the property, we will offer you another FlexiGo property for the same dates if one is free, or refund everything you paid.\n\nShimla’s roads sometimes close for snow or landslides. If an official road closure or travel ban stops you reaching the property, tell us as soon as you can and we will move your dates at no charge."
    },
    {
      "title": "How long refunds take",
      "body": "We send refunds within 7 working days of confirming the cancellation, to the account you paid from. Your bank may take a few more days to show it."
    },
    {
      "title": "Bookings made on Airbnb",
      "body": "If you booked through Airbnb, Airbnb’s cancellation policy for that listing applies instead, and refunds are handled by Airbnb. For everything else about your stay, see our [terms of stay](/terms)."
    }
  ],
  "terms": [
    {
      "title": "About these terms",
      "body": "These terms apply to stays at FlexiGo Stays properties in Shimla booked through this website, on WhatsApp, by phone or by email. By confirming a booking, the guest who books agrees to them for everyone in their group. Stays booked on Airbnb follow Airbnb’s terms as well as the house rules below."
    },
    {
      "title": "Booking and payment",
      "body": "- Prices are for the whole property, per night, in Indian rupees. Weekend and holiday nights can cost more.\n- Taxes ({tax_percent}% at present) are shown separately before you send a request.\n- A request is not a booking. The host confirms the dates, and the booking is confirmed when the advance of {advance_percent}% is paid.\n- The rest of the total is paid at or before check-in.\n- Cancelling or changing dates is covered by our [cancellation and refund policy](/cancellation-policy)."
    },
    {
      "title": "Check-in and check-out",
      "body": "- Check-in and check-out times are shown on each property’s page. Early check-in or late check-out is possible when the property is free; just ask.\n- Every adult guest shows a valid government photo ID at check-in. Guests from outside India show a passport and visa.\n- The host may refuse entry if ID is not shown, or if more guests arrive than were booked."
    },
    {
      "title": "Guests and visitors",
      "body": "- Each property has a maximum number of guests, shown on its page. Only booked guests may stay overnight.\n- Day visitors are welcome with the host’s permission, within the community’s visitor rules.\n- Children must be supervised by an adult at all times, especially on balconies, the terrace and stairs."
    },
    {
      "title": "House rules",
      "body": "The properties are in a quiet gated community, and neighbours live next door. Please:\n\n- Keep noise down between 10 pm and 7 am.\n- Do not smoke indoors. Balconies and the terrace are fine.\n- Ask before bringing pets or planning a party or event.\n- Follow the community’s rules for parking, the lift and shared spaces.\n- Switch off heaters, lights and taps when you go out."
    },
    {
      "title": "Damage and deposit",
      "body": "Please treat the property as you would your own. Guests pay for damage or missing items beyond normal wear and tear. For some stays the host may ask for a refundable security deposit; if so, the amount is told to you before you pay the advance, and it is returned after check-out once the property has been checked."
    },
    {
      "title": "Amenities and services",
      "body": "We keep Wi-Fi, hot water and power backup running, but we are not responsible for outages caused by the electricity board, the internet provider or the weather. Meals by the cook, airport or station pickups and sightseeing are arranged on request and charged separately."
    },
    {
      "title": "Your belongings and safety",
      "body": "Please keep valuables with you or locked away; we cannot be responsible for loss or damage to guests’ belongings. Use the balconies, terrace and stairs with care, and follow any safety notices in the property."
    },
    {
      "title": "Your personal data",
      "body": "How we handle your details is explained in our [privacy policy](/privacy-policy)."
    },
    {
      "title": "Changes and governing law",
      "body": "We may update these terms; the version on this page when you confirm your booking applies to your stay. These terms are governed by the laws of India, and the courts at Shimla, Himachal Pradesh have jurisdiction."
    }
  ]
};
