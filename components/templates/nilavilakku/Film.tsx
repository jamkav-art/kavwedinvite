"use client";

import { useEffect, useRef, useState } from "react";
import type { InviteContent } from "@/types/invite.types";
import { lastFrame, runOpening, SCENE, whenSeen, type Opening, type Quiet, type Scene } from "./light";
import s from "./nilavilakku.module.css";

/** The film sits a little behind the shutters, between the opening and the back of the wall. */
const [LEFT, TOP, RIGHT, BOTTOM] = SCENE.window.back.map((v, i) => (v + SCENE.window.open[i]) / 2);
const pane = {
  left: `${LEFT * 100}%`,
  top: `${TOP * 100}%`,
  width: `${(RIGHT - LEFT) * 100}%`,
  height: `${(BOTTOM - TOP) * 100}%`,
};

/** iPhones only let the video itself go full screen */
type PhoneVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/**
 * Moment 6: a pair of wooden shutters. Touch them and the film plays in the window.
 * With no film, the shutters open by themselves on an evening sky.
 */
export default function Film({ content, quiet }: { content: InviteContent; quiet: Quiet }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const shutters = useRef<Scene<Opening> | null>(null);
  const [opened, setOpened] = useState(false);
  const [showing, setShowing] = useState(false);
  const [film, setFilm] = useState<"new" | "playing" | "paused" | "ended" | "broken">("new");
  const [flat, setFlat] = useState(false);
  const hasFilm = Boolean(content.filmUrl);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const scene = runOpening(canvas, "window", { height: 1.5, flame: 0.1 }, () => setFlat(true));
    shutters.current = scene;
    const wait = hasFilm
      ? undefined
      : whenSeen(
          section,
          () => void scene.wake().then(() => scene.drawing?.turn(true)),
          0.5,
        );
    return () => {
      wait?.();
      scene.stop();
    };
  }, [hasFilm]);

  useEffect(() => {
    const video = videoRef.current;
    const hide = () => {
      if (document.hidden) video?.pause();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      video?.pause();
    };
  }, []);

  const touch = async () => {
    const scene = shutters.current;
    const video = videoRef.current;
    if (!video) {
      await scene?.wake();
      scene?.drawing?.turn(!scene.drawing.isOpen);
      return;
    }
    if (!video.paused) {
      video.pause();
      return;
    }
    video.play().catch(() => setFilm("broken"));
    if (opened) return;
    setOpened(true);
    await scene?.wake();
    if (scene?.drawing) scene.drawing.turn(true, () => setShowing(true));
    else setShowing(true);
  };

  const line = !hasFilm
    ? ""
    : {
        new: "Touch the window to watch our film",
        playing: "",
        paused: "Touch to go on watching",
        ended: "Touch to watch again",
        broken: "This film could not be played",
      }[film];
  const action = !hasFilm
    ? "Evening through the window"
    : film === "playing"
      ? "Pause the film"
      : opened
        ? "Play the film"
        : "Open the window and play the film";

  return (
    <section
      ref={sectionRef}
      className={`${s.film} ${s.beam} ${showing ? s.open : ""} ${flat ? s.still : ""}`}
      style={flat ? { backgroundImage: `url(${lastFrame("window")})` } : undefined}
      aria-label={hasFilm ? "Film" : "Evening through the window"}
    >
      <canvas ref={canvasRef} className={s.fill} aria-hidden="true" />
      {hasFilm ? (
        <video
          ref={videoRef}
          className={s.reel}
          style={pane}
          src={content.filmUrl}
          playsInline
          preload="none"
          onPlay={(e) => {
            setFilm("playing");
            quiet.hold(e.currentTarget);
          }}
          onPause={(e) => {
            setFilm(e.currentTarget.ended ? "ended" : "paused");
            quiet.release(e.currentTarget);
          }}
          onEnded={(e) => {
            setFilm("ended");
            quiet.release(e.currentTarget);
          }}
        />
      ) : null}
      <button type="button" className={s.shutters} aria-label={action} onClick={() => void touch()}>
        <span className={`${s.filmText} ${showing ? s.filmTextOpen : ""}`}>{line}</span>
      </button>
      {opened ? (
        <button
          type="button"
          className={s.full}
          onClick={() => {
            const video = videoRef.current as PhoneVideo | null;
            if (video?.requestFullscreen) void video.requestFullscreen();
            else video?.webkitEnterFullscreen?.();
          }}
        >
          Watch full screen
        </button>
      ) : null}
    </section>
  );
}
