// Public contact details and social links shown in the header and footer.
// TODO(client): confirm the real phone, email and social URLs before launch.
// A social icon with an empty URL is shown but not clickable.

export const site = {
  /** Platform commission per ticket, in percent (section 4 and 13: free creation, 3% per ticket). Mirrors EVENTIC_COMMISSION_RATE. */
  commissionRate: 3,
  /** Minutes tickets are held during checkout. Mirrors EVENTIC_RESERVATION_MINUTES. */
  reservationMinutes: 10,
  phone: "+227 90 12 34 56",
  email: "support@eventic.com",
  social: {
    facebook: "",
    instagram: "",
    linkedin: "",
    youtube: "",
  },
} as const;

export type SocialNetwork = keyof typeof site.social;
