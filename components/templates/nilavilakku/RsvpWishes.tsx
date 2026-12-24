"use client";

import { useState, type FormEvent } from "react";
import type { InviteContent } from "@/types/invite.types";
import s from "./nilavilakku.module.css";

type Status = "idle" | "sending" | "sent" | "error";

/**
 * Moment 8: the guest's reply and their wish for the couple.
 * A live invitation saves the reply the same way the existing invitations do.
 * Demos and previews show the form but never send anything.
 */
export default function RsvpWishes({ content }: { content: InviteContent }) {
  const [attending, setAttending] = useState<boolean | null>(null);
  const [name, setName] = useState("");
  const [guests, setGuests] = useState(1);
  const [wish, setWish] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const isLive = content.mode === "live" && Boolean(content.inviteId);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (attending === null) {
      setError("Please choose one of the two replies above.");
      return;
    }
    if (name.trim().length < 2) {
      setError("Please tell us your name.");
      return;
    }
    if (!isLive) {
      setStatus("sent");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch("/api/rsvp/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invite_id: content.inviteId,
          guest_name: name.trim(),
          attending,
          guest_count: attending ? guests : 0,
          message: wish.trim() || null,
          phone_number: null,
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Your reply could not be saved. Please try again.");
      }
      setStatus("sent");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Your reply could not be saved. Please try again.");
    }
  };

  return (
    <section className={`${s.section} ${s.rsvp}`}>
      <div className={s.inner}>
        {status === "sent" ? (
          <div className={s.thanks} role="status">
            <span className={s.thanksNative} lang="ml">
              നന്ദി
            </span>
            <h2 className={`${s.rsvpTitle} ${s.display}`} style={{ marginTop: 10 }}>
              {attending ? "We will keep a place for you" : "Thank you for your blessings"}
            </h2>
            <p className={s.rsvpLead}>
              {isLive
                ? `Your reply has reached ${content.coupleName1} and ${content.coupleName2}.`
                : "This is a preview, so nothing was sent. In your real invitation, each reply reaches you."}
            </p>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 className={`${s.rsvpTitle} ${s.display}`} data-reveal>
              Will you be with us?
            </h2>
            <p className={s.rsvpLead} data-reveal>
              Your reply helps us prepare a place for you.
            </p>

            <div className={s.choices} role="radiogroup" aria-label="Your reply" data-reveal>
              <button
                type="button"
                role="radio"
                aria-checked={attending === true}
                className={`${s.choice} ${attending === true ? s.choiceOn : ""}`}
                onClick={() => setAttending(true)}
              >
                <span className={`${s.choiceMain} ${s.display}`}>Yes, with joy</span>
                I will be there
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={attending === false}
                className={`${s.choice} ${attending === false ? s.choiceOn : ""}`}
                onClick={() => setAttending(false)}
              >
                <span className={`${s.choiceMain} ${s.display}`}>From afar</span>
                Sending blessings
              </button>
            </div>

            <label className={s.field} data-reveal>
              <span className={s.fieldLabel}>Your name</span>
              <input
                className={s.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                maxLength={80}
              />
            </label>

            {attending ? (
              <div className={s.field}>
                <span className={s.fieldLabel} id="nv-guests">
                  How many of you
                </span>
                <div className={s.guests} role="group" aria-labelledby="nv-guests">
                  <button
                    type="button"
                    className={s.guestButton}
                    onClick={() => setGuests((g) => Math.max(1, g - 1))}
                    aria-label="One fewer"
                  >
                    −
                  </button>
                  <span className={`${s.guestCount} ${s.display}`} aria-live="polite">
                    {guests}
                  </span>
                  <button
                    type="button"
                    className={s.guestButton}
                    onClick={() => setGuests((g) => Math.min(20, g + 1))}
                    aria-label="One more"
                  >
                    +
                  </button>
                </div>
              </div>
            ) : null}

            <label className={s.field} data-reveal>
              <span className={s.fieldLabel}>A wish for the couple</span>
              <textarea
                className={s.textarea}
                value={wish}
                onChange={(e) => setWish(e.target.value)}
                maxLength={500}
              />
            </label>

            <button type="submit" className={s.submit} disabled={status === "sending"}>
              {status === "sending" ? "Sending" : "Send our reply"}
            </button>

            {error ? (
              <p className={`${s.note} ${s.error}`} role="alert">
                {error}
              </p>
            ) : null}
            {!isLive ? (
              <p className={s.note}>Preview only. Nothing is sent from this page.</p>
            ) : null}
          </form>
        )}
      </div>
    </section>
  );
}
