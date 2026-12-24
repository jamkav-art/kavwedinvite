import type { InviteEvent } from "@/types/invite.types";

/** Read an ISO date (2027-01-24) as a local calendar day, never shifted by time zone. */
export function parseDay(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isFinite(date.getTime()) ? date : null;
}

/** "Sunday, 24 January 2027" */
export function formatLongDate(iso: string): string {
  const date = parseDay(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function dayParts(iso: string): {
  day: string;
  month: string;
  year: string;
  weekday: string;
} | null {
  const date = parseDay(iso);
  if (!date) return null;
  return {
    day: String(date.getDate()),
    month: new Intl.DateTimeFormat("en-IN", { month: "long" }).format(date),
    year: String(date.getFullYear()),
    weekday: new Intl.DateTimeFormat("en-IN", { weekday: "long" }).format(date),
  };
}

/** "10:15" becomes "10:15 am" */
export function formatTime(time?: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(time ?? "");
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 ? "pm" : "am";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${minutes} ${suffix}`;
}

/** Whole days from today until the given day. Negative once it has passed. */
export function daysUntil(iso: string, now: Date = new Date()): number | null {
  const date = parseDay(iso);
  if (!date) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((date.getTime() - today.getTime()) / 86_400_000);
}

export function mapsLink(event: InviteEvent): string {
  if (event.mapLink && /^https?:\/\//i.test(event.mapLink)) return event.mapLink;
  const query = [event.venueName, event.venueAddress, event.city]
    .filter(Boolean)
    .join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");
}

/** A calendar file for one event, made in the guest's own browser. */
export function buildCalendarFile(event: InviteEvent, coupleLine: string): string | null {
  const date = parseDay(event.date);
  if (!date) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  const ymd = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const time = /^(\d{1,2}):(\d{2})/.exec(event.time ?? "");

  let when: string;
  if (time) {
    const startHour = Number(time[1]);
    const start = `${ymd}T${pad(startHour)}${time[2]}00`;
    const end = `${ymd}T${pad(Math.min(startHour + 2, 23))}${time[2]}00`;
    when = `DTSTART:${start}\r\nDTEND:${end}`;
  } else {
    when = `DTSTART;VALUE=DATE:${ymd}`;
  }

  const location = [event.venueName, event.venueAddress, event.city]
    .filter(Boolean)
    .join(", ");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//WedInviter//Invitation//EN",
    "BEGIN:VEVENT",
    `UID:${ymd}-${encodeURIComponent(event.name)}@wedinviter`,
    when,
    `SUMMARY:${icsEscape(`${event.name}: ${coupleLine}`)}`,
    `LOCATION:${icsEscape(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
