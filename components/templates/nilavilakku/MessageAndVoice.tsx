"use client";

import { useMemo, useRef, useState } from "react";
import type { InviteContent } from "@/types/invite.types";
import { daysUntil } from "@/lib/invite/format";
import s from "./nilavilakku.module.css";

/**
 * Moments 3 and 4: the couple's own words on kasavu cloth, their voice,
 * and the days left.
 */
export default function MessageAndVoice({ content }: { content: InviteContent }) {
  // This part only appears after the guest has lit the lamp, so the days are
  // always counted in the guest's own browser and time zone.
  const days = useMemo(
    () => daysUntil(content.weddingDate),
    [content.weddingDate],
  );

  const hasMessage = Boolean(content.message?.trim());
  const showVoice = Boolean(content.voiceUrl) || content.mode !== "live";

  if (!hasMessage && !showVoice && (days === null || days < 0)) return null;

  return (
    <>
      <span className={s.kasavu} aria-hidden="true" />
      <section className={`${s.section} ${s.cream}`}>
        <div className={s.inner}>
          <p className={s.eyebrow} data-reveal>
            <span className={s.eyebrowNative} lang="ml">
              ക്ഷണം
            </span>
            <span className={s.eyebrowDot} aria-hidden="true" />
            <span className={s.eyebrowLatin}>The invitation</span>
          </p>

          {hasMessage ? (
            <>
              <p className={`${s.message} ${s.display}`} data-reveal>
                {content.message}
              </p>
              <p className={s.signature} data-reveal>
                {content.coupleName1} and {content.coupleName2}
              </p>
            </>
          ) : null}

          {showVoice ? (
            <div data-reveal>
              <VoiceNote url={content.voiceUrl} />
            </div>
          ) : null}

          {days !== null && days >= 0 ? (
            <p className={s.countdown} data-reveal>
              <span className={`${s.countNumber} ${s.display}`}>
                {days === 0 ? "Today" : days}
              </span>
              <span className={s.countLabel}>
                {days === 0
                  ? "The lamp is lit"
                  : days === 1
                    ? "Day until the lamp is lit"
                    : "Days until the lamp is lit"}
              </span>
            </p>
          ) : null}
        </div>
      </section>
      <span className={`${s.kasavu} ${s.kasavuFlip}`} aria-hidden="true" />
    </>
  );
}

function formatSeconds(total: number): string {
  if (!Number.isFinite(total) || total <= 0) return "";
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function VoiceNote({ url }: { url?: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  };

  const circumference = 2 * Math.PI * 34;

  return (
    <div className={s.voice}>
      <button
        type="button"
        className={s.voiceButton}
        onClick={toggle}
        disabled={!url}
        aria-label={playing ? "Pause the voice note" : "Play the voice note"}
      >
        <svg className={s.voiceRing} viewBox="0 0 72 72" aria-hidden="true">
          <circle cx="36" cy="36" r="34" fill="none" stroke="rgb(138 35 24 / 0.18)" strokeWidth="2" />
          <circle
            cx="36"
            cy="36"
            r="34"
            fill="none"
            stroke="#8a2318"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
          />
        </svg>
        <svg className={s.voiceIcon} viewBox="0 0 20 20" aria-hidden="true">
          {playing ? (
            <path d="M5 3h3.5v14H5zM11.5 3H15v14h-3.5z" fill="currentColor" />
          ) : (
            <path d="M6 3.2v13.6L17 10z" fill="currentColor" />
          )}
        </svg>
      </button>
      <div className={s.voiceText}>
        <p className={`${s.voiceTitle} ${s.display}`}>Hear it from us</p>
        <p className={s.voiceSub}>
          {url
            ? duration
              ? `A voice note · ${formatSeconds(duration)}`
              : "A voice note from the couple"
            : "Your voice note plays here"}
        </p>
      </div>
      {url ? (
        <audio
          ref={audioRef}
          src={url}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setProgress(0);
          }}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => {
            const audio = e.currentTarget;
            if (audio.duration) setProgress(audio.currentTime / audio.duration);
          }}
        />
      ) : null}
    </div>
  );
}
