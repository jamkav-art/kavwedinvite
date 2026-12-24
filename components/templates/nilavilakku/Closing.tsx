"use client";

import { useState } from "react";
import type { InviteContent } from "@/types/invite.types";
import { formatLongDate } from "@/lib/invite/format";
import s from "./nilavilakku.module.css";

/** Moment 9: one small flame left burning, and a way to pass the invitation on. */
export default function Closing({ content }: { content: InviteContent }) {
  const [copied, setCopied] = useState(false);
  const isLive = content.mode === "live" && Boolean(content.inviteId);
  const coupleLine = `${content.coupleName1} and ${content.coupleName2}`;

  const shareText = `You are invited to the wedding of ${coupleLine} on ${formatLongDate(content.weddingDate)}.`;

  const pageUrl = () => window.location.href.split("#")[0];

  const shareOnWhatsApp = () => {
    const text = `${shareText}\n${pageUrl()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className={`${s.section} ${s.closing}`}>
      <div className={s.inner}>
        <svg className={s.diya} viewBox="0 0 74 74" aria-hidden="true" data-reveal>
          <defs>
            <radialGradient id="nvDiyaFlame" cx="0.5" cy="0.75" r="0.7">
              <stop offset="0" stopColor="#fff3d0" />
              <stop offset="0.45" stopColor="#ffb347" />
              <stop offset="1" stopColor="#d8621a" />
            </radialGradient>
            <linearGradient id="nvDiyaBrass" x1="0" x2="1">
              <stop offset="0" stopColor="#7a5718" />
              <stop offset="0.4" stopColor="#ecd08a" />
              <stop offset="1" stopColor="#6e4d14" />
            </linearGradient>
          </defs>
          <path
            className={s.diyaFlame}
            d="M37 6c9 12 11 21 11 26a11 11 0 0 1-22 0c0-5 2-14 11-26z"
            fill="url(#nvDiyaFlame)"
          />
          <path d="M8 46h58c0 12-12 20-29 20S8 58 8 46z" fill="url(#nvDiyaBrass)" />
          <rect x="24" y="66" width="26" height="4" rx="2" fill="url(#nvDiyaBrass)" />
        </svg>

        <p className={s.closingLine} data-reveal>
          With the blessings of our elders
        </p>
        <p className={`${s.closingNames} ${s.display}`} data-reveal>
          <span className={s.closingName}>
            {content.coupleName1}
            <span aria-hidden="true">{"\u00a0·"}</span>
          </span>{" "}
          <span className={s.srOnly}>and </span>
          <span className={s.closingName}>{content.coupleName2}</span>
        </p>
        <p className={s.closingDate} data-reveal>
          {formatLongDate(content.weddingDate)}
          {content.place ? ` · ${content.place}` : ""}
        </p>

        {isLive ? (
          <div className={s.share} data-reveal>
            <button type="button" className={s.shareButton} onClick={shareOnWhatsApp}>
              Share on WhatsApp
            </button>
            <button type="button" className={s.shareButton} onClick={copyLink}>
              {copied ? "Link copied" : "Copy the link"}
            </button>
          </div>
        ) : null}

        <p className={s.credit}>Nilavilakku · a WedInviter design</p>
      </div>
    </section>
  );
}
