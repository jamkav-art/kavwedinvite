"use client";

import { useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { InviteContent } from "@/types/invite.types";
import { formatLongDate } from "@/lib/invite/format";
import s from "./nilavilakku.module.css";

const LampScene = dynamic(() => import("./LampScene"), { ssr: false });

const WICKS = [0, 1, 2, 3, 4];

interface LampOpeningProps {
  content: InviteContent;
  lit: boolean[];
  onLight: (index: number) => void;
  onLightAll: () => void;
}

/**
 * Moments 1 and 2: the dark room, the lamp, and the names.
 * Each wick the guest lights brings one more line out of the dark.
 */
export default function LampOpening({
  content,
  lit,
  onLight,
  onLightAll,
}: LampOpeningProps) {
  const scope = useRef<HTMLElement>(null);
  const shown = useRef(0);
  const [flat, setFlat] = useState(false);

  const litCount = lit.filter(Boolean).length;
  const allLit = litCount === WICKS.length;

  useGSAP(
    () => {
      const steps = gsap.utils.toArray<HTMLElement>("[data-step]");
      steps.forEach((el) => {
        const step = Number(el.dataset.step);
        if (step > shown.current && step <= litCount) {
          gsap.fromTo(
            el,
            { opacity: 0, y: 22, scale: 0.97 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 1.6,
              ease: "power3.out",
              delay: 0.25,
            },
          );
        }
      });
      shown.current = Math.max(shown.current, litCount);
    },
    { scope, dependencies: [litCount] },
  );

  const nextUnlit = lit.findIndex((on) => !on);

  // Long names shrink to stay on one line instead of breaking mid-word.
  const length1 = Array.from(content.coupleName1).length;
  const length2 = Array.from(content.coupleName2).length;
  const nameSizing = {
    "--nv-chars": Math.max(6, length1, length2),
    "--nv-chars-total": Math.max(14, length1 + length2 + 7),
  } as CSSProperties;

  return (
    <section
      ref={scope}
      className={s.opening}
      aria-label="Light the lamp to open the invitation"
    >
      <p
        className={`${s.invite} ${s.display} ${litCount > 0 ? s.inviteGone : ""}`}
        aria-hidden={litCount > 0}
      >
        Touch a wick
        <br />
        to light the lamp
      </p>

      <div className={s.openingText}>
        <p className={`${s.blessing} ${s.step}`} data-step="1" lang="ml">
          ശുഭ വിവാഹം
        </p>
        <h1
          className={`${s.names} ${s.display}`}
          style={nameSizing}
          aria-label={`${content.coupleName1} and ${content.coupleName2}`}
        >
          <span className={`${s.name} ${s.step}`} data-step="2">
            {content.coupleName1}
          </span>
          <span className={`${s.and} ${s.step}`} data-step="3" aria-hidden="true">
            and
          </span>
          <span className={`${s.name} ${s.step}`} data-step="3">
            {content.coupleName2}
          </span>
        </h1>
        <p className={`${s.date} ${s.step}`} data-step="4">
          {formatLongDate(content.weddingDate)}
        </p>
        {content.place ? (
          <p className={`${s.place} ${s.step}`} data-step="5">
            {content.place}
          </p>
        ) : null}
      </div>

      {flat ? (
        <FlatLamp lit={lit} onLight={onLight} />
      ) : (
        <LampScene
          className={s.lampCanvas}
          lit={lit}
          onLight={onLight}
          onUnavailable={() => setFlat(true)}
        />
      )}

      <div className={s.openingFoot}>
        {allLit ? (
          <span className={s.scrollCue}>Scroll</span>
        ) : (
          <>
            <div className={s.wickDots} aria-hidden="true">
              {WICKS.map((i) => (
                <span
                  key={i}
                  className={`${s.wickDot} ${i < litCount ? s.wickDotLit : ""}`}
                />
              ))}
            </div>
            {/* One real button for keyboards and screen readers */}
            <button
              type="button"
              className={s.srOnly}
              onClick={() => nextUnlit >= 0 && onLight(nextUnlit)}
            >
              Light the next wick ({litCount} of {WICKS.length} lit)
            </button>
            <button type="button" className={s.skip} onClick={onLightAll}>
              Open without lighting
            </button>
          </>
        )}
      </div>
    </section>
  );
}

/* A drawn lamp for phones that cannot show 3D. Same five wicks, same ritual. */
function FlatLamp({
  lit,
  onLight,
}: {
  lit: boolean[];
  onLight: (index: number) => void;
}) {
  const wickX = [60, 115, 170, 225, 280];
  return (
    <svg
      className={s.flatLamp}
      viewBox="0 0 340 430"
      role="group"
      aria-label="Brass lamp with five wicks"
    >
      <defs>
        <linearGradient id="nvBrass" x1="0" x2="1">
          <stop offset="0" stopColor="#7a5718" />
          <stop offset="0.35" stopColor="#ecd08a" />
          <stop offset="0.6" stopColor="#c99a3f" />
          <stop offset="1" stopColor="#6e4d14" />
        </linearGradient>
        <radialGradient id="nvFlame" cx="0.5" cy="0.75" r="0.7">
          <stop offset="0" stopColor="#fff3d0" />
          <stop offset="0.45" stopColor="#ffb347" />
          <stop offset="1" stopColor="#d8621a" />
        </radialGradient>
      </defs>
      <g fill="url(#nvBrass)">
        <path d="M170 60c8 0 12 10 9 20-2 8 6 12 6 22s-8 12-8 20h-14c0-8-8-10-8-20s8-14 6-22c-3-10 1-20 9-20z" />
        <path d="M40 150h260c0 26-40 44-100 48h-60C80 194 40 176 40 150z" />
        <rect x="158" y="196" width="24" height="60" rx="6" />
        <ellipse cx="170" cy="262" rx="34" ry="14" />
        <rect x="160" y="270" width="20" height="56" rx="6" />
        <ellipse cx="170" cy="332" rx="30" ry="12" />
        <path d="M150 340h40l34 50H116z" />
        <rect x="70" y="388" width="200" height="22" rx="10" />
      </g>
      {wickX.map((x, i) => (
        <g
          key={x}
          className={s.flatWick}
          role="button"
          tabIndex={0}
          aria-label={`Wick ${i + 1}${lit[i] ? ", lit" : ", tap to light"}`}
          onClick={() => onLight(i)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") onLight(i);
          }}
        >
          <rect x={x - 26} y="80" width="52" height="80" fill="transparent" />
          <rect x={x - 3} y="138" width="6" height="14" rx="2" fill="#f3ead6" />
          <path
            className={s.flatFlame}
            d={`M${x} 92c12 16 14 28 14 34a14 14 0 0 1-28 0c0-6 2-18 14-34z`}
            fill="url(#nvFlame)"
            style={{
              opacity: lit[i] ? 1 : 0.12,
              transform: lit[i] ? "scale(1)" : "scale(0.5)",
            }}
          />
        </g>
      ))}
    </svg>
  );
}
