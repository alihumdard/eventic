// Public contact details and social links shown in the header and footer.
// TODO(client): confirm the real phone, email and social URLs before launch.
// A social icon with an empty URL is shown but not clickable.

export const site = {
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
