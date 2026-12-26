"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { InviteContent } from "@/types/invite.types";
import { dayParts, daysUntil } from "@/lib/invite/format";
import {
  coupleLine,
  lastFrame,
  longDate,
  neverChanges,
  runOpening,
  SCENE,
  whenSeen,
  type Opening,
  type Scene,
} from "./light";
import s from "./nilavilakku.module.css";

/** Moment 9: the front door opens on the morning of the wedding, and the guest can pass the invitation on. */
export default function Closing({ content }: { content: InviteContent }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doorRef = useRef<HTMLButtonElement>(null);
  const door = useRef<Scene<Opening> | null>(null);
  const [flat, setFlat] = useState(false);
  const [note, setNote] = useState("");

  const isLive = content.mode === "live" && Boolean(content.inviteId);
  const couple = coupleLine(content);
  const date = longDate(content.weddingDate);
  const day = dayParts(content.weddingDate);
  const days = useSyncExternalStore(
    neverChanges,
    () => daysUntil(content.weddingDate),
    () => null,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const button = doorRef.current;
    if (!canvas || !button) return;
    const scene = runOpening(
      canvas,
      "door",
      { height: 2, flame: 0.085, tips: SCENE.door.tips },
      () => setFlat(true),
    );
    door.current = scene;
    const wait = whenSeen(
      button,
      () => void scene.wake().then(() => scene.drawing?.turn(true)),
      0.62,
    );
    return () => {
      wait();
      scene.stop();
    };
  }, []);

  const knock = async () => {
    await door.current?.wake();
    const drawing = door.current?.drawing;
    drawing?.turn(!drawing.isOpen);
  };

  const pageUrl = () => window.location.href.split(/[?#]/)[0];

  const share = () => {
    if (!isLive) {
      setNote("This is a preview. In your real invitation, this sends your link on WhatsApp.");
      return;
    }
    const text = `${couple} invite you to their wedding on ${date}. Light the lamp to open the invitation: ${pageUrl()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl());
      setNote("The link is copied.");
    } catch {
      setNote("The link could not be copied. You can copy it from the address bar.");
    }
  };

  return (
    <section
      className={`${s.door} ${flat ? s.still : ""}`}
      style={flat ? { backgroundImage: `url(${lastFrame("door")})` } : undefined}
      aria-label="Closing"
    >
      <canvas ref={canvasRef} className={s.doorCanvas} aria-hidden="true" />
      <button
        ref={doorRef}
        type="button"
        className={s.knock}
        aria-label="Open or close the door"
        onClick={() => void knock()}
      />
      <div className={s.bye}>
        <h2>{couple}</h2>
        <p>
          {days !== null && days < 0
            ? "Thank you for keeping the lamp burning with us."
            : `The lamp will be burning and the door will be open. Come on ${
                day ? `${day.weekday} ${day.day} ${day.month}` : date
              }.`}
        </p>
        <button type="button" className={s.share} onClick={share}>
          Share on WhatsApp
        </button>
        {isLive ? (
          <button type="button" className={s.copy} onClick={() => void copy()}>
            Copy the link
          </button>
        ) : null}
        <p className={s.note} role="status">
          {note}
        </p>
      </div>
    </section>
  );
}
