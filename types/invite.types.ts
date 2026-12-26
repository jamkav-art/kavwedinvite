/**
 * The one shape of invitation content that every new design reads.
 *
 * A design never talks to the database or the order form directly. It receives
 * an InviteContent and draws it. The same design therefore works for a real
 * invitation ("live"), a public demo with a sample couple ("demo"), and the
 * customer's own preview before payment ("preview").
 */

export type InviteMode = "live" | "demo" | "preview";

export interface InvitePhoto {
  url: string;
  alt?: string;
}

export interface InviteEvent {
  name: string;
  /** ISO date, e.g. 2027-01-24 */
  date: string;
  /** 24h time, e.g. 10:30 */
  time?: string;
  venueName: string;
  venueAddress?: string;
  city?: string;
  mapLink?: string;
}

/** A blessing a guest left with their reply, shown to other guests */
export interface InviteWish {
  name: string;
  message: string;
}

export interface InviteContent {
  mode: InviteMode;
  /** Present only for live invitations. Needed for RSVP and sharing. */
  inviteId?: string;
  coupleName1: string;
  coupleName2: string;
  /** ISO date, e.g. 2027-01-24 */
  weddingDate: string;
  /** Short place line shown with the date, e.g. "Guruvayur" */
  place?: string;
  message?: string;
  voiceUrl?: string;
  songUrl?: string;
  photos: InvitePhoto[];
  filmUrl?: string;
  events: InviteEvent[];
  wishes?: InviteWish[];
}

export interface InviteTemplateProps {
  content: InviteContent;
}

export type InviteCategorySlug =
  | "kerala-hindu"
  | "kerala-muslim"
  | "kerala-christian"
  | "kerala-places"
  | "tamil-nadu"
  | "royal-india"
  | "modern"
  | "story";

export interface InviteTemplateMeta {
  slug: string;
  name: string;
  /** The name in its own script, when it has one */
  nativeName?: string;
  category: InviteCategorySlug;
  categoryLabel: string;
  /** One line that says what the design is, shown in previews and the hub */
  tagline: string;
}
