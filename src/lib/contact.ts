// Subjects of the contact form. Shared by the server page (to read ?subject=) and the client form.
export const CONTACT_SUBJECTS = ["general", "support", "organizer", "partnership", "payment", "other"] as const;
export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];
