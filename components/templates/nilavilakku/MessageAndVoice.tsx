"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { InviteContent } from "@/types/invite.types";
import { dayParts, daysUntil } from "@/lib/invite/format";
import {
  asset,
  clamp,
  coupleLine,
  cutLetters,
  ease,
  fontsReady,
  neverChanges,
  picture,
  reducedMotion,
  runScene,
  SCENE,
  slate,
  whenSeen,
  type Faces,
  type Quiet,
} from "./light";
import s from "./nilavilakku.module.css";

/* ---------- moment 3: the message, on strips of palm leaf */

const PLAIN_MESSAGE =
  "With the blessings of our parents and elders, we invite you to our wedding. Please come, and bless us.";

interface Leaves {
  size: number;
  /** Lines of the message, two to a leaf */
  message: string[][];
  names: string[];
}

function layLeaves(content: InviteContent, faces: Faces, width: number): Leaves {
  const size = clamp((width - 20) * 0.0465, 15.5, 19);
  const room = (width - 20) * 0.735;
  const pen = document.createElement("canvas").getContext("2d");
  if (pen) pen.font = `700 ${size}px ${faces.body}`;
  const wide = (text: string) => pen?.measureText(text).width ?? text.length * size * 0.5;

  const wrap = (text: string, limit: number) => {
    const lines: string[] = [];
    let line = "";
    for (const word of text.trim().split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word;
      if (line && wide(longer) > limit) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    if (line) lines.push(line);
    return lines;
  };
  // Even out the lines, so no word is left alone on a leaf.
  const balance = (text: string) => {
    const count = wrap(text, room).length;
    let low = room * 0.5;
    let high = room;
    while (high - low > 3) {
      const middle = (low + high) / 2;
      if (wrap(text, middle).length > count) low = middle;
      else high = middle;
    }
    return wrap(text, high);
  };
  const pairs = (lines: string[]) =>
    lines.flatMap((_, i) => (i % 2 === 0 ? [lines.slice(i, i + 2)] : []));

  const text = content.message?.trim() || PLAIN_MESSAGE;
  const sentences = text.match(/[^.!?।]+[.!?।]*\s*/g) ?? [text];
  let message = sentences.flatMap((sentence) => pairs(balance(sentence)));
  if (message.length > 6) message = pairs(wrap(text, room));

  const names = coupleLine(content);
  return {
    size,
    message,
    names:
      wide(names) > room ? [`${content.coupleName1} `, `and ${content.coupleName2}`] : [names],
  };
}

function Message({ content, faces }: { content: InviteContent; faces: Faces }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [leaves, setLeaves] = useState<Leaves | null>(null);
  const [spread, setSpread] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let last = 0;
    let stopped = false;
    const lay = () => {
      if (!stopped) setLeaves(layLeaves(content, faces, section.clientWidth));
    };
    const size = new ResizeObserver(() => {
      if (section.clientWidth === last) return;
      last = section.clientWidth;
      lay();
    });
    size.observe(section);
    void fontsReady(content.message ?? "", `700 18px ${faces.body}`).then(lay);
    const wait = whenSeen(section, () => setSpread(true), 0.25);
    return () => {
      stopped = true;
      size.disconnect();
      wait();
    };
  }, [content, faces]);

  const strips = leaves
    ? [
        { leaf: 5, look: s.board, lines: ["ക്ഷണപത്രം"], cover: true },
        ...leaves.message.map((lines, i) => ({
          leaf: i % 5,
          look: i % 2 ? s.tilt : "",
          lines,
          cover: false,
        })),
        { leaf: (leaves.message.length + 2) % 5, look: s.sign, lines: leaves.names, cover: false },
        { leaf: 5, look: `${s.board} ${s.end}`, lines: [], cover: false },
      ]
    : [];

  return (
    <section
      ref={sectionRef}
      className={s.message}
      style={{ "--floor": `url(${asset("floor.webp")})` } as CSSProperties}
      aria-label="A message from the couple"
    >
      <div
        className={`${s.bundle} ${spread ? s.spread : ""}`}
        style={{ "--size": `${leaves?.size ?? 17}px`, "--n": strips.length } as CSSProperties}
      >
        {strips.map((strip, i) => (
          <div
            key={i}
            className={`${s.strip} ${strip.look}`}
            style={
              { backgroundImage: `url(${asset(`leaf-${strip.leaf}.webp`)})`, "--i": i } as CSSProperties
            }
          >
            <div>
              {strip.lines.map((line, n) => (
                <span
                  key={n}
                  className={strip.cover ? s.cover : undefined}
                  lang={strip.cover ? "ml" : undefined}
                >
                  {line}{" "}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- moment 4: the voice, which is a flame, with the days cut above it */

const CUT_WIDTH = 900;
const CUT_HEIGHT = 860;

const LEDGE = `
uniform sampler2D warm,dusk,words;uniform float sf,sd,amt,gust,part;uniform vec2 tip;
void main(){
  vec2 uv=vec2(q.x,1.-q.y),p=vec2(uv.x,uv.y*1.6),tp=vec2(tip.x+gust*.012,tip.y*1.6-.05);
  float cut=0.,deep=0.;vec2 g=vec2(0.);
  if(uv.y<part){vec2 t=vec2(uv.x,uv.y/part),e=vec2(1./900.,1./860.)*1.3;vec3 k=texture2D(words,t).rgb;deep=k.r;cut=k.g;
    g=vec2(texture2D(words,t+vec2(e.x,0.)).r-texture2D(words,t-vec2(e.x,0.)).r,texture2D(words,t+vec2(0.,e.y)).r-texture2D(words,t-vec2(0.,e.y)).r)*1.9;}
  vec3 n=normalize(vec3(g,1.)),l=normalize(vec3(tp-p,.34));float f=clamp(dot(n,l)/max(l.z,.2),0.,2.4);
  float roll=dot(p-tp,p-tp);                      // the pool of light swells more near the flame
  vec3 a=dec(texture2D(warm,uv).rgb)*sf*f*(amt*(.86+.14*exp(-roll*3.)));
  vec3 b=dec(texture2D(dusk,uv).rgb)*sd*mix(1.,clamp(dot(n,normalize(vec3(-.75,-.35,.75)))/.67,.2,2.),.9)*1.5;
  vec3 c=a*mix(vec3(1.),vec3(.40,.105,.065),cut)+b*mix(vec3(1.),vec3(.42,.22,.22),cut);c*=1.-.22*deep*(1.-cut);
  vec2 d=(p-vec2(tip.x,tip.y*1.6))/.155;d.y=-d.y;d.x-=gust*max(d.y,0.)*d.y;if(dot(d,d)<9.)c+=flame(d+vec2(0.,.05),3.,time,.80+.30*(amt-.8));
  gl_FragColor=done(c);
}`;

/** The big word and the small line under it */
function countdown(iso: string, days: number | null): [string, string] {
  if (days === null) return ["Soon", "is the wedding day"];
  if (days > 1) return [String(days), "days until the wedding"];
  if (days === 1) return ["Tomorrow", "is the wedding day"];
  if (days === 0) return ["Today", "is the wedding day"];
  const parts = dayParts(iso);
  return ["Married", parts ? `on ${parts.day} ${parts.month} ${parts.year}` : ""];
}

async function cutDays([big, small]: [string, string], faces: Faces) {
  await fontsReady(big + small, `700 90px ${faces.display}`, `400 90px ${faces.display}`);
  const pen = slate(CUT_WIDTH, CUT_HEIGHT);
  const left = CUT_WIDTH * 0.1;
  const width = CUT_WIDTH * 0.8;
  const face = (weight: number, px: number) => {
    pen.font = `${weight} ${px}px ${faces.display}`;
  };

  let size = CUT_WIDTH * 0.46;
  face(700, size);
  size *= Math.min(1, width / pen.measureText(big).width);
  face(700, size);
  const box = pen.measureText(big);
  const x = left - size * 0.03;
  const base = CUT_WIDTH * 0.2 + box.actualBoundingBoxAscent;
  pen.fillText(big, x, base);

  // This typeface draws 1 like a capital I. Give it a flag, so nobody misreads the count.
  [...big].forEach((digit, i) => {
    if (digit !== "1") return;
    const o = x + pen.measureText(big.slice(0, i)).width;
    pen.clearRect(o + 0.342 * size, base - 0.7 * size, 0.17 * size, 0.42 * size);
    pen.beginPath();
    for (const [a, b] of [[0.2, 0.585], [0.342, 0.6], [0.342, 0.5], [0.2, 0.455], [0.02, 0.4], [0, 0.455]]) {
      pen.lineTo(o + a * size, base - b * size);
    }
    pen.fill();
  });

  let line = CUT_WIDTH * 0.062;
  face(400, line);
  line *= Math.min(1, width / Math.max(1, pen.measureText(small).width));
  face(400, line);
  pen.fillText(small, left, base + Math.max(box.actualBoundingBoxDescent, 0) + CUT_WIDTH * 0.095);
  return cutLetters(pen, Math.max(5, size * 0.036));
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

interface Ear {
  /** How loud the voice is at this instant, from 0 to 1 */
  level: () => number;
  close: () => void;
}

/** Must be made inside the guest's touch, or the phone keeps it silent. */
function listenTo(audio: HTMLAudioElement): Ear | null {
  try {
    const context = new AudioContext();
    const ear = context.createAnalyser();
    ear.fftSize = 512;
    ear.smoothingTimeConstant = 0.3;
    context.createMediaElementSource(audio).connect(ear);
    ear.connect(context.destination);
    void context.resume();
    const wave = new Uint8Array(512);
    return {
      level() {
        if (context.state === "suspended") void context.resume();
        ear.getByteTimeDomainData(wave);
        let sum = 0;
        for (const v of wave) sum += (v - 128) ** 2;
        return Math.min(1, Math.sqrt(sum / 512) / 30);
      },
      close: () => void context.close(),
    };
  } catch {
    return null;
  }
}

type Speech = "quiet" | "speaking" | "paused" | "broken";

function Voice({ content, faces, quiet }: { content: InviteContent; faces: Faces; quiet: Quiet }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const ear = useRef<Ear | null | undefined>(undefined);
  const [speech, setSpeech] = useState<Speech>("quiet");
  const [left, setLeft] = useState(0);
  const [flat, setFlat] = useState(false);

  const date = content.weddingDate;
  // Undefined until the page is on the guest's phone, because only the phone knows today.
  const days = useSyncExternalStore(neverChanges, () => daysUntil(date), () => undefined);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || days === undefined) return;
    const still = reducedMotion();
    let talk = 0;
    let gust = 0;
    let glow = 0;

    const scene = runScene(
      canvas,
      LEDGE,
      async ({ gl, u, tex }) => {
        const [warm, dusk, letters] = await Promise.all([
          picture("voice-f.jpg"),
          picture("voice-d.jpg"),
          cutDays(countdown(date, days), faces),
        ]);
        tex("warm", warm);
        tex("dusk", dusk);
        tex("words", letters);
        gl.uniform1f(u("sf"), SCENE.voice.flame * 3.1);
        gl.uniform1f(u("sd"), SCENE.voice.dusk);
        gl.uniform2fv(u("tip"), SCENE.voice.tip);
        gl.uniform1f(u("part"), CUT_HEIGHT / (CUT_WIDTH * 1.6));
        return {
          step(dt, time) {
            const audio = audioRef.current;
            const speaking = Boolean(audio && !audio.paused && !audio.ended);
            let loud = 0;
            if (speaking) {
              loud = ear.current
                ? ear.current.level()
                : Math.max(0, Math.sin(time * 9) * 0.3 + Math.sin(time * 5.3) * 0.3 + 0.25);
            }
            talk = ease(talk, loud, dt, loud > talk ? 26 : 9);
            gust = ease(gust, talk * Math.sin(time * 6.1) * 0.55, dt, 9);
            glow = ease(glow, speaking ? 0.84 + talk * 0.62 : 0.8, dt, 14);
          },
          paint(time) {
            const flicker = still ? 1 : 1 + 0.025 * Math.sin(time * 7.7) + 0.02 * Math.sin(time * 12.3);
            gl.uniform1f(u("amt"), glow * flicker);
            gl.uniform1f(u("gust"), still ? 0 : gust);
          },
        };
      },
      () => setFlat(true),
    );
    return () => scene.stop();
  }, [date, days, faces]);

  // A recording never goes on speaking from a phone that was put away.
  useEffect(() => {
    const audio = audioRef.current;
    const hide = () => {
      if (document.hidden) audio?.pause();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      audio?.pause();
      ear.current?.close();
    };
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (ear.current === undefined) ear.current = listenTo(audio);
    audio.play().catch(() => setSpeech("broken"));
  };

  const words = days === undefined ? null : countdown(date, days);
  const label = {
    quiet: "Touch the lamp and it will speak",
    speaking: Number.isFinite(left) ? `Touch to pause, ${clock(left)} left` : "Touch to pause",
    paused: "Touch the lamp to go on listening",
    broken: "This voice note could not be played",
  }[speech];

  return (
    <section
      className={`${s.voice} ${s.beam} ${flat ? s.still : ""}`}
      aria-label={content.voiceUrl ? "Voice note and countdown" : "Countdown"}
    >
      <canvas ref={canvasRef} className={s.fill} aria-hidden="true" />
      <p className={`${s.sr} ${s.days}`}>{words ? words.join(" ") : ""}</p>
      {content.voiceUrl ? (
        <>
          <button type="button" className={s.speak} onClick={toggle}>
            <span className={s.speakText}>{label}</span>
          </button>
          <audio
            ref={audioRef}
            src={content.voiceUrl}
            crossOrigin="anonymous"
            preload="none"
            onPlay={(e) => {
              setSpeech("speaking");
              quiet.hold(e.currentTarget);
            }}
            onPause={(e) => {
              if (!e.currentTarget.ended) setSpeech("paused");
              quiet.release(e.currentTarget);
            }}
            onEnded={(e) => {
              setSpeech("quiet");
              quiet.release(e.currentTarget);
            }}
            onDurationChange={(e) => setLeft(e.currentTarget.duration || 0)}
            onTimeUpdate={(e) => {
              const { duration, currentTime } = e.currentTarget;
              setLeft(Math.max(0, (duration || 0) - currentTime));
            }}
          />
        </>
      ) : null}
    </section>
  );
}

export default function MessageAndVoice({
  content,
  faces,
  quiet,
}: {
  content: InviteContent;
  faces: Faces;
  quiet: Quiet;
}) {
  return (
    <>
      <Message content={content} faces={faces} />
      <Voice content={content} faces={faces} quiet={quiet} />
    </>
  );
}
