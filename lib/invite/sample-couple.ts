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
  voiceUrl: "/templates/nilavilakku/voice.mp3",
  songUrl: "/templates/nilavilakku/music.mp3",
  filmUrl: "/templates/nilavilakku/film.mp4",
  photos: [
    { url: "/templates/nilavilakku/photo-lamp.webp", alt: "The lamp in the front room" },
    { url: "/templates/nilavilakku/photo-window.webp", alt: "Evening, from the upstairs window" },
    { url: "/templates/nilavilakku/photo-wall.webp", alt: "Karthika night at the temple" },
    { url: "/templates/nilavilakku/photo-yard.webp", alt: "The tulasi thara, early morning" },
    { url: "/templates/nilavilakku/photo-hang.webp", alt: "The hanging lamp in the hall" },
  ],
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
  wishes: [
    { name: "Radha ammayi, Thrissur", message: "May the lamp in your house never go out." },
    {
      name: "Sajan and family, Dubai",
      message: "We land the day before. Keep the palada payasam safe from Unni.",
    },
    { name: "മുത്തശ്ശി", message: "രണ്ടുപേരും എന്നും നന്നായിരിക്കട്ടെ." },
    {
      name: "Fathima, Kozhikode",
      message: "Eleven years of listening to you two. Finally a sadya for it.",
    },
    {
      name: "Rejin and Tessy",
      message: "Be patient with each other on ordinary days. The big days are easy.",
    },
    { name: "Unni, Class 4", message: "I will eat three ela adas." },
    {
      name: "Prof. Leelamma",
      message: "My two best students, and still late for everything. Bless you both.",
    },
    {
      name: "Kiran, Bengaluru",
      message: "I have booked the night bus. I am dancing whether there is music or not.",
    },
    { name: "Office friends, Kochi", message: "Leave approved. Go be happy." },
    { name: "Ammu", message: "Chechi, I am borrowing your jhumkas for the reception." },
  ],
};

/** Move an event by as many days as the wedding itself moved, so the ceremonies stay together. */
function moveDay(iso: string, from: string, to: string): string {
  const [day, start, end] = [iso, from, to].map((d) => Date.parse(`${d}T00:00:00Z`));
  const moved = new Date(day + end - start);
  return Number.isNaN(moved.getTime()) ? iso : moved.toISOString().slice(0, 10);
}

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
    events: date
      ? base.events.map((event) => ({
          ...event,
          date: moveDay(event.date, base.weddingDate, date),
        }))
      : base.events,
  };
}
