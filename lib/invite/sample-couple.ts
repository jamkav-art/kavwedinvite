import type { InviteContent } from "@/types/invite.types";

/**
 * The sample couple shown on public demo pages.
 * Invented names and details. No real person's data.
 */
export const SAMPLE_COUPLE: InviteContent = {
  mode: "demo",
  coupleName1: "Anjana",
  coupleName2: "Vishnu",
  weddingDate: "2027-01-24",
  place: "Guruvayur",
  message:
    "With the blessings of our parents and elders, we are beginning our life together. Your presence would be the light of our day. Please come, and bless us.",
  photos: [],
  events: [
    {
      name: "Nischayam",
      date: "2027-01-22",
      time: "17:30",
      venueName: "Thekkedath Tharavad",
      venueAddress: "East Nada",
      city: "Guruvayur",
    },
    {
      name: "Wedding",
      date: "2027-01-24",
      time: "10:15",
      venueName: "Sree Padmam Auditorium",
      venueAddress: "Temple Road",
      city: "Guruvayur",
    },
    {
      name: "Reception",
      date: "2027-01-24",
      time: "18:00",
      venueName: "Nandanam Convention Hall",
      venueAddress: "West Nada",
      city: "Guruvayur",
    },
  ],
};

/** Copy the sample couple, replacing only what the visitor typed in. */
export function withVisitorDetails(
  base: InviteContent,
  details: { name1?: string; name2?: string; date?: string },
): InviteContent {
  const name1 = details.name1?.trim();
  const name2 = details.name2?.trim();
  const date = details.date?.trim();
  return {
    ...base,
    coupleName1: name1 || base.coupleName1,
    coupleName2: name2 || base.coupleName2,
    weddingDate: date || base.weddingDate,
  };
}
