"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { InviteContent } from "@/types/invite.types";
import s from "./nilavilakku.module.css";

const PLACEHOLDER_COUNT = 4;

/**
 * Moment 5: photographs in arched niches, like the alcoves that hold lamps
 * in an old house. Each one is dim until it comes into view, then lights.
 */
export default function Photos({ content }: { content: InviteContent }) {
  const [open, setOpen] = useState<number | null>(null);
  const photos = content.photos;
  const showPlaceholders = photos.length === 0 && content.mode !== "live";

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % photos.length));
      if (e.key === "ArrowLeft")
        setOpen((i) => (i === null ? i : (i - 1 + photos.length) % photos.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  if (photos.length === 0 && !showPlaceholders) return null;

  return (
    <section className={`${s.section} ${s.teak}`}>
      <div className={s.wide}>
        <p className={s.eyebrow} data-reveal>
          <span className={s.eyebrowNative} lang="ml">
            നിമിഷങ്ങൾ
          </span>
          <span className={s.eyebrowDot} aria-hidden="true" />
          <span className={s.eyebrowLatin}>Our moments</span>
        </p>

        <div className={s.niches}>
          {showPlaceholders
            ? Array.from({ length: PLACEHOLDER_COUNT }, (_, i) => (
                <div key={i} className={s.niche} data-niche style={{ cursor: "default" }}>
                  <span className={s.nicheFlame} data-niche-flame aria-hidden="true" />
                  <span className={s.nicheFrame}>
                    <span className={s.nichePlaceholder}>Your photo</span>
                  </span>
                </div>
              ))
            : photos.map((photo, i) => (
                <button
                  key={photo.url}
                  type="button"
                  className={s.niche}
                  data-niche
                  onClick={() => setOpen(i)}
                  aria-label={`Open photo ${i + 1} of ${photos.length}`}
                >
                  <span className={s.nicheFlame} data-niche-flame aria-hidden="true" />
                  <span className={s.nicheFrame}>
                    {/* Guest uploads come from storage at any size; plain img keeps them as they are */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      className={s.nicheImage}
                      src={photo.url}
                      alt={photo.alt ?? `${content.coupleName1} and ${content.coupleName2}`}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                </button>
              ))}
        </div>
      </div>

      <AnimatePresence>
        {open !== null && photos[open] ? (
          <motion.div
            className={s.lightbox}
            role="dialog"
            aria-modal="true"
            aria-label="Photo"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setOpen(null)}
          >
            <motion.img
              key={photos[open].url}
              className={s.lightboxImage}
              src={photos[open].url}
              alt={photos[open].alt ?? ""}
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
            <button
              type="button"
              className={s.lightboxClose}
              aria-label="Close photo"
              onClick={() => setOpen(null)}
            >
              ×
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
