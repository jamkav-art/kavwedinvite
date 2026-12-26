"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Inknut_Antiqua, Manjari, Noto_Serif_Malayalam } from "next/font/google";
import type { InviteTemplateProps } from "@/types/invite.types";
import { asset, clamp, type Faces, type Quiet } from "./light";
import LampOpening from "./LampOpening";
import MessageAndVoice from "./MessageAndVoice";
import Photos from "./Photos";
import Film from "./Film";
import Events from "./Events";
import RsvpWishes from "./RsvpWishes";
import Closing from "./Closing";
import s from "./nilavilakku.module.css";

/** The names and headings: sturdy letters that look cut by hand */
const display = Inknut_Antiqua({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--nv-display",
  display: "swap",
});

/** Names written in Malayalam */
const malayalam = Noto_Serif_Malayalam({
  weight: "700",
  subsets: ["malayalam"],
  variable: "--nv-malayalam",
  display: "swap",
  preload: false,
});

/** Everything that is read, in both scripts */
const body = Manjari({
  weight: ["400", "700"],
  subsets: ["malayalam", "latin"],
  variable: "--nv-body",
  display: "swap",
  preload: false,
});

/**
 * Only the typeface itself, without the stand-in Next.js adds after it. The
 * stand-in is missing on Android, and waiting for it would fail the real one too.
 */
const own = (font: { style: { fontFamily: string } }) => font.style.fontFamily.split(",")[0];

const FACES: Faces = {
  display: own(display),
  malayalam: own(malayalam),
  body: own(body),
};

const LOUD = 0.7;

/**
 * The music. It begins with the guest's first touch, and steps back while a
 * voice note or the film is playing.
 */
function useMusic(url: string | undefined) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const wanted = useRef(true);
  const begun = useRef(false);
  const speaking = useRef(new Set<HTMLMediaElement>());
  const fading = useRef(0);
  const [on, setOn] = useState(true);
  const [ringing, setRinging] = useState(false);

  const fade = useCallback((to: number, then?: () => void) => {
    const audio = audioRef.current;
    window.clearInterval(fading.current);
    if (!audio) return;
    let ticks = 0;
    fading.current = window.setInterval(() => {
      audio.volume = clamp(audio.volume + Math.sign(to - audio.volume) * 0.05, 0, 1);
      // iPhones ignore the volume, so the count ends the fade there.
      if (Math.abs(audio.volume - to) < 0.06 || ++ticks > 18) {
        window.clearInterval(fading.current);
        then?.();
      }
    }, 40);
  }, []);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !wanted.current || speaking.current.size) return;
    audio.volume = Math.min(audio.volume, 0.3);
    audio.play().then(
      () => {
        begun.current = true;
        // The guest may have asked for quiet while the song was still loading.
        if (wanted.current && !speaking.current.size) fade(LOUD);
        else audio.pause();
      },
      () => setRinging(false),
    );
  }, [fade]);

  const rest = useCallback(() => fade(0, () => audioRef.current?.pause()), [fade]);

  /** The guest touched the lamp */
  const begin = useCallback(() => {
    if (audioRef.current?.paused) play();
  }, [play]);

  const toggle = useCallback(() => {
    wanted.current = !wanted.current;
    setOn(wanted.current);
    if (wanted.current) play();
    else rest();
  }, [play, rest]);

  const quiet = useMemo<Quiet>(
    () => ({
      hold(media) {
        speaking.current.forEach((other) => {
          if (other !== media) other.pause();
        });
        speaking.current.add(media);
        rest();
      },
      release(media) {
        speaking.current.delete(media);
        if (begun.current) play();
      },
    }),
    [play, rest],
  );

  useEffect(() => {
    const audio = audioRef.current;
    const hide = () => {
      if (document.hidden) audio?.pause();
      else if (begun.current) play();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.clearInterval(fading.current);
      audio?.pause();
    };
  }, [play]);

  const player = url ? (
    <audio
      ref={audioRef}
      src={url}
      loop
      preload="none"
      onPlay={() => setRinging(true)}
      onPause={() => setRinging(false)}
    />
  ) : null;

  return { player, begin, toggle, quiet, on, ringing };
}

/**
 * Nilavilakku. The invitation is an old Kerala house, from dusk to morning.
 * The guest lights the brass lamp in the front room and its light shows the
 * couple's names cut in the wall; then the page walks through the house, one
 * light for each part, until the front door opens on the day.
 */
export default function Nilavilakku({ content }: InviteTemplateProps) {
  const { player, begin, toggle, quiet, on, ringing } = useMusic(content.songUrl);
  const [started, setStarted] = useState(false);

  const touch = useCallback(() => {
    setStarted(true);
    begin();
  }, [begin]);

  return (
    <div className={`${s.root} ${display.variable} ${malayalam.variable} ${body.variable}`}>
      <div className={s.house} style={{ "--beam": `url(${asset("leaf-5.webp")})` } as CSSProperties}>
        {player}
        {player && started ? (
          <button
            type="button"
            className={`${s.bell} ${ringing ? s.ringing : ""}`}
            onClick={toggle}
            aria-label={on ? "Turn the music off" : "Turn the music on"}
          >
            <svg viewBox="0 0 40 52" aria-hidden="true">
              <path className={s.hook} d="M20 2v7" strokeWidth="2.4" />
              <g className={s.swing}>
                <path
                  className={s.brass}
                  d="M20 8c-2 0-3.4 1.2-3.4 2.8C11 13 9.4 18 9 24c-.3 5-1.2 8.500-4 11.500v2.300h30v-2.300c-2.800-3-3.700-6.500-4-11.500-.4-6-2-11-7.600-13.200C23.400 9.200 22 8 20 8z"
                />
                <path d="M9.300 27.500h21.400M7.500 32h25" strokeWidth="1.300" />
                <path className={s.brass} d="M17.200 38.500h5.600l.8 5a3.700 3.700 0 0 1-7.200 0z" />
              </g>
              <path className={s.mute} d="M5 47 35 6" strokeWidth="2.600" />
            </svg>
          </button>
        ) : null}

        <LampOpening content={content} faces={FACES} onTouch={touch} />
        <MessageAndVoice content={content} faces={FACES} quiet={quiet} />
        <Photos content={content} />
        <Film content={content} quiet={quiet} />
        <Events content={content} />
        <RsvpWishes content={content} />
        <Closing content={content} />
      </div>
    </div>
  );
}
