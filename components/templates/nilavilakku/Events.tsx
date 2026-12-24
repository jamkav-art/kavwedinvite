"use client";

import type { InviteContent, InviteEvent } from "@/types/invite.types";
import {
  buildCalendarFile,
  dayParts,
  formatTime,
  mapsLink,
} from "@/lib/invite/format";
import s from "./nilavilakku.module.css";

/**
 * Moment 7: the ceremonies, strung on one cotton thread like wicks,
 * with a flame for each.
 */
export default function Events({ content }: { content: InviteContent }) {
  if (content.events.length === 0) return null;
  const coupleLine = `${content.coupleName1} and ${content.coupleName2}`;

  const saveToCalendar = (event: InviteEvent) => {
    const file = buildCalendarFile(event, coupleLine);
    if (!file) return;
    const url = URL.createObjectURL(new Blob([file], { type: "text/calendar" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${event.name.replace(/[^\w-]+/g, "-") || "event"}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <>
      <span className={s.kasavu} aria-hidden="true" />
      <section className={`${s.section} ${s.cream}`}>
        <div className={s.inner}>
          <p className={s.eyebrow} data-reveal>
            <span className={s.eyebrowNative} lang="ml">
              ചടങ്ങുകൾ
            </span>
            <span className={s.eyebrowDot} aria-hidden="true" />
            <span className={s.eyebrowLatin}>The ceremonies</span>
          </p>

          <ol className={s.thread}>
            {content.events.map((event, i) => {
              const parts = dayParts(event.date);
              const time = formatTime(event.time);
              const place = [event.venueAddress, event.city].filter(Boolean).join(", ");
              return (
                <li key={`${event.name}-${i}`} className={s.event} data-reveal>
                  {parts ? (
                    <div className={s.eventTop}>
                      <span className={`${s.eventDay} ${s.display}`}>{parts.day}</span>
                      <span className={s.eventWhen}>
                        {parts.weekday}
                        <br />
                        {parts.month} {parts.year}
                      </span>
                    </div>
                  ) : null}
                  <h3 className={`${s.eventName} ${s.display}`}>{event.name}</h3>
                  <p className={s.eventVenue}>
                    {time ? <span className={s.eventTime}>{time} · </span> : null}
                    {event.venueName}
                    {place ? (
                      <>
                        <br />
                        {place}
                      </>
                    ) : null}
                  </p>
                  <div className={s.eventActions}>
                    <a
                      className={s.textButton}
                      href={mapsLink(event)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Directions
                    </a>
                    {parts ? (
                      <button
                        type="button"
                        className={s.textButton}
                        onClick={() => saveToCalendar(event)}
                      >
                        Add to calendar
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      <span className={`${s.kasavu} ${s.kasavuFlip}`} aria-hidden="true" />
    </>
  );
}
