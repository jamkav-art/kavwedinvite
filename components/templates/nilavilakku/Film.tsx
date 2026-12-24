"use client";

import type { InviteContent } from "@/types/invite.types";
import s from "./nilavilakku.module.css";

/** Moment 6: the couple's film, framed in brass in the dark. */
export default function Film({ content }: { content: InviteContent }) {
  const showPlaceholder = !content.filmUrl && content.mode !== "live";
  if (!content.filmUrl && !showPlaceholder) return null;

  return (
    <section className={`${s.section} ${s.film}`}>
      <div className={s.wide} style={{ maxWidth: 760 }}>
        <p className={s.eyebrow} data-reveal>
          <span className={s.eyebrowNative} lang="ml">
            ചലച്ചിത്രം
          </span>
          <span className={s.eyebrowDot} aria-hidden="true" />
          <span className={s.eyebrowLatin}>Our film</span>
        </p>
        <div className={s.filmFrame} data-reveal>
          {content.filmUrl ? (
            <video
              className={s.filmVideo}
              src={content.filmUrl}
              controls
              playsInline
              preload="metadata"
            />
          ) : (
            <div className={s.filmPlaceholder}>
              <span className={s.filmPlay} aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 20 20">
                  <path d="M6 3.2v13.6L17 10z" fill="currentColor" />
                </svg>
              </span>
              Your save-the-date film plays here
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
