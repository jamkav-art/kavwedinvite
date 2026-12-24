"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Manjari, Marcellus } from "next/font/google";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { CSSProperties } from "react";
import type { InviteTemplateProps } from "@/types/invite.types";
import LampOpening from "./LampOpening";
import MessageAndVoice from "./MessageAndVoice";
import Photos from "./Photos";
import Film from "./Film";
import Events from "./Events";
import RsvpWishes from "./RsvpWishes";
import Closing from "./Closing";
import s from "./nilavilakku.module.css";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const display = Marcellus({
  weight: "400",
  subsets: ["latin"],
  variable: "--nv-font-display",
  display: "swap",
});

const body = Manjari({
  weight: ["400", "700"],
  subsets: ["malayalam", "latin"],
  variable: "--nv-font-body",
  display: "swap",
});

const WICK_COUNT = 5;
const UNLIT = Array<boolean>(WICK_COUNT).fill(false);

/**
 * Nilavilakku. The invitation is a dark room with one brass lamp.
 * The guest lights its five wicks; each flame brings a line of the
 * invitation out of the dark, and the rest of the page opens once
 * the lamp is fully lit.
 */
export default function Nilavilakku({ content }: InviteTemplateProps) {
  const scope = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [lit, setLit] = useState<boolean[]>(UNLIT);
  const [musicOn, setMusicOn] = useState(false);

  const litCount = lit.filter(Boolean).length;
  const opened = litCount === WICK_COUNT;

  const startMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.paused) return;
    audio.volume = 0.6;
    void audio
      .play()
      .then(() => setMusicOn(true))
      .catch(() => setMusicOn(false));
  }, []);

  const lightWick = useCallback(
    (index: number) => {
      setLit((current) => {
        if (current[index]) return current;
        const next = [...current];
        next[index] = true;
        return next;
      });
      // The first touch is the guest's own gesture, so music may begin here.
      startMusic();
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate?.(12);
      }
    },
    [startMusic],
  );

  const lightAll = useCallback(() => {
    setLit(Array<boolean>(WICK_COUNT).fill(true));
    startMusic();
  }, [startMusic]);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      startMusic();
    } else {
      audio.pause();
      setMusicOn(false);
    }
  };

  // Once the lamp is lit, each part of the page rises into the light as it is reached.
  useGSAP(
    () => {
      if (!opened) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) return;

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 30,
          duration: 1.1,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-niche]").forEach((niche) => {
        const frame = niche.querySelector<HTMLElement>("span:last-child");
        const flame = niche.querySelector<HTMLElement>("[data-niche-flame]");
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: niche, start: "top 80%", once: true },
        });
        if (flame) {
          timeline.from(flame, {
            opacity: 0,
            scale: 0.2,
            transformOrigin: "50% 100%",
            duration: 0.5,
            ease: "back.out(2.4)",
          });
        }
        if (frame) {
          timeline.from(
            frame,
            {
              filter: "brightness(0.22) saturate(0.4)",
              y: 26,
              duration: 1.5,
              ease: "power2.out",
            },
            "<0.1",
          );
        }
      });

      const refresh = () => ScrollTrigger.refresh();
      const timer = window.setTimeout(refresh, 400);
      return () => window.clearTimeout(timer);
    },
    { scope, dependencies: [opened] },
  );

  // Let the page settle once late images have their size.
  useEffect(() => {
    if (!opened) return;
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad);
    return () => window.removeEventListener("load", onLoad);
  }, [opened]);

  const style = { "--nv-glow": litCount / WICK_COUNT } as CSSProperties;

  return (
    <div
      ref={scope}
      className={`${s.root} ${display.variable} ${body.variable}`}
      style={style}
    >
      <LampOpening
        content={content}
        lit={lit}
        onLight={lightWick}
        onLightAll={lightAll}
      />

      {opened ? (
        <>
          <MessageAndVoice content={content} />
          <Photos content={content} />
          <Film content={content} />
          <Events content={content} />
          <RsvpWishes content={content} />
          <Closing content={content} />
        </>
      ) : null}

      {content.songUrl ? (
        <>
          <audio ref={audioRef} src={content.songUrl} loop preload="none" />
          <button
            type="button"
            className={s.music}
            onClick={toggleMusic}
            aria-label={musicOn ? "Turn the music off" : "Turn the music on"}
            aria-pressed={musicOn}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="M7 14.5V4l9-2v10.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="5" cy="14.5" r="2.2" fill="currentColor" />
              <circle cx="14" cy="12.5" r="2.2" fill="currentColor" />
              {musicOn ? null : (
                <path d="M3 3l14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </>
      ) : null}
    </div>
  );
}
