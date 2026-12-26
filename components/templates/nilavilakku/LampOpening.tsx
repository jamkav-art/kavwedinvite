"use client";

import { useEffect, useRef, useState } from "react";
import type { InviteContent } from "@/types/invite.types";
import {
  coupleLine,
  cutLetters,
  ease,
  fontsReady,
  longDate,
  picture,
  reducedMotion,
  runScene,
  SCENE,
  slate,
  type Faces,
} from "./light";
import s from "./nilavilakku.module.css";

const TIPS = SCENE.room.tips;

/** The part of the wall that carries the letters, and the size they are cut at. */
const WALL_WIDTH = 1400;
const WALL_PART = 0.36;
const WALL_HEIGHT = Math.round(WALL_WIDTH * 2 * WALL_PART);

const ROOM = `
uniform sampler2D colour,la,lb,lc,dusk,mask,words;
uniform vec4 view;            // visible part of the picture: x, y (top), width, height
uniform vec3 sa,sb,sc;uniform float sd;
uniform float w[5];uniform vec2 tip[5];uniform float room,duskOn;
uniform vec3 hand;uniform vec4 lines;uniform float wordsH;uniform vec4 lineOn;
void main(){
  vec2 uv=vec2(view.x+q.x*view.z,view.y+(1.-q.y)*view.w), p=vec2(uv.x,uv.y*2.);
  vec3 A=dec(texture2D(la,uv).rgb)*sa,B=dec(texture2D(lb,uv).rgb)*sb,C=dec(texture2D(lc,uv).rgb)*sc;
  vec3 hue=texture2D(colour,uv).rgb,blue=dec(texture2D(dusk,uv).rgb)*sd*duskOn;
  // the carving: a groove pressed in wet lime, its slope read from a blurred copy of the letters
  float cut=0.,deep=0.;vec2 g=vec2(0.);
  if(uv.y<wordsH){vec2 t=vec2(uv.x,uv.y/wordsH);vec2 e=vec2(1./1400.,1./(1400.*wordsH*2.))*1.4;
    vec3 k=texture2D(words,t).rgb;cut=k.g;deep=k.r;
    g=vec2(texture2D(words,t+vec2(e.x,0.)).r-texture2D(words,t-vec2(e.x,0.)).r,texture2D(words,t+vec2(0.,e.y)).r-texture2D(words,t-vec2(0.,e.y)).r)*1.7;}
  vec3 n=normalize(vec3(g,1.));
  float L[5];L[0]=A.x;L[1]=A.y;L[2]=A.z;L[3]=B.x;L[4]=B.y;
  float lum=B.z*room;
  for(int i=0;i<5;i++){vec2 tp=vec2(tip[i].x,tip[i].y*2.);float z=i==0?.72:(i==1||i==4)?.52:.30;
    vec3 l=normalize(vec3(tp-p,z*1.1));float f=clamp(dot(n,l)/max(l.z,.16),0.,2.4);lum+=L[i]*w[i]*f;}
  float hx=clamp((hand.x-.10)/.40,0.,2.);
  float hb=hx<1.?mix(C.x,C.y,hx):mix(C.y,C.z,hx-1.);
  vec2 hp=vec2(hand.x,hand.y*2.);float below=smoothstep(.20,.50,uv.y);
  float r2=dot(hp-p,hp-p);vec3 hl=normalize(vec3(hp-p,.17));
  float pool=.040/(r2+.045)*clamp(dot(n,hl)/max(hl.z,.2),0.,2.4);
  float wall=texture2D(mask,uv).r;lum+=hand.z*mix(hb*1.25,pool+hb*.35,wall*(1.-below));
  vec3 dl=normalize(vec3(-.75,-.35,.75));blue*=mix(1.,clamp(dot(n,dl)/dl.z,.2,2.),.9);
  // red-oxide pigment in the groove; it only shows where the lamp's own light falls
  float row=uv.y<lines.x?lineOn.x:uv.y<lines.y?lineOn.y:uv.y<lines.z?lineOn.z:lineOn.w;
  float seen=smoothstep(.02,.16,lum)*max(row,hand.z*smoothstep(.16,.0,r2));
  vec3 col=hue*lum*mix(vec3(1.),vec3(.40,.105,.065),cut*seen)+blue*mix(vec3(1.),mix(vec3(.80),vec3(.42,.20,.20),seen),cut);
  col*=1.-.22*deep*(1.-cut);
  for(int i=0;i<5;i++){vec2 d=(p-vec2(tip[i].x,tip[i].y*2.))/.105;d.y=-d.y;if(w[i]>.005&&dot(d,d)<9.)col+=flame(d+vec2(0.,.04),float(i)*1.7,time,min(w[i],1.));}
  vec2 d=(p-hp)/.12;d.y=-d.y;
  if(hand.z>.01&&dot(d,d)<9.){float st=smoothstep(.045,.02,abs(d.x+d.y*.32))*step(d.y,.06)*smoothstep(-1.5,-1.2,d.y);
    col=mix(col,vec3(.62,.44,.24)*(.25+1.1*exp(d.y*2.2)),st*hand.z);col+=flame(d,9.,time*1.15,hand.z);}
  gl_FragColor=done(col*1.06);
}`;

type View = [number, number, number, number];

/** Set the names, date and place on the wall, as large as they fit, and cut them in. */
async function carve(content: InviteContent, faces: Faces, view: View) {
  const { coupleName1: a, coupleName2: b, place = "" } = content;
  const when = longDate(content.weddingDate);
  const letters = `${a}${b}&${when}${place}`;
  await fontsReady(
    letters,
    `700 100px ${faces.display}`,
    `400 100px ${faces.display}`,
    `700 100px ${faces.malayalam}`,
  );

  const pen = slate(WALL_WIDTH, WALL_HEIGHT);
  const left = (view[0] + view[2] * 0.085) * WALL_WIDTH;
  const right = (view[0] + view[2] * 0.915) * WALL_WIDTH;
  const width = right - left;
  const top = Math.max(view[1], 0) * 2 * WALL_WIDTH;
  const room = 0.338 * 2 * WALL_WIDTH - top;

  const face = (size: number, weight = 700) => {
    pen.font = `${weight} ${size}px ${faces.display}, ${faces.malayalam}, serif`;
  };
  const wide = (text: string, size: number, weight?: number) => {
    face(size, weight);
    return pen.measureText(text).width;
  };
  const perA = wide(a, 100) / 100;
  const perB = wide(b, 100) / 100;
  const perAnd = wide("&", 66, 400) / 100;

  // Both names share one size, as large as the longer allows. The "&" stands
  // before the second name if there is room, or after the first one.
  const alone = width / Math.max(perA, perB);
  const joined = width / (perB + perAnd + 0.2);
  const before = joined > width * 0.16;
  let size = Math.min(room * 0.29, width * 0.28, alone, before ? joined : alone);
  let small = Math.min(WALL_WIDTH * view[2] * 0.047, width / (wide(when, 100, 400) / 100));
  let tall = size * 2.14 + small * 3.6;
  while (tall >= room * 0.87) {
    size *= 0.96;
    small *= 0.985;
    tall = size * 2.14 + small * 3.6;
  }
  const y1 = top + (room - tall) * 0.46 + size * 0.8;
  const y2 = y1 + size * 1.24;
  const y3 = y2 + size * 0.1 + small * 1.95;

  const put = (text: string, x: number, y: number, px: number, weight: number, align: CanvasTextAlign) => {
    face(px, weight);
    pen.textAlign = align;
    pen.fillText(text, x, y);
  };
  put(a, left - size * 0.04, y1, size, 700, "left");
  put(b, right + size * 0.02, y2, size, 700, "right");
  if (before) {
    put("&", right - perB * size - size * 0.16, y2 - size * 0.02, size * 0.66, 400, "right");
  } else if (perA * size + perAnd * size + size * 0.3 < width) {
    put("&", left + perA * size + size * 0.2, y1 - size * 0.02, size * 0.66, 400, "left");
  }
  put(when, left, y3, small, 400, "left");
  put(place, left, y3 + small * 1.34, small, 400, "left");

  const row = (y: number) => y / (2 * WALL_WIDTH);
  return {
    letters: cutLetters(pen, Math.max(5, size * 0.04)),
    /** Where each line of writing ends, so each can come up with its own wick */
    lines: [row(y1 + size * 0.2), row(y2 + size * 0.16), row(y3 + small * 0.34), 1],
  };
}

interface LampOpeningProps {
  content: InviteContent;
  faces: Faces;
  /** The guest's own touch, the only moment a phone lets music begin */
  onTouch: () => void;
}

/**
 * Moments 1 and 2. A dark room, a brass lamp and a small flame that follows the
 * guest's finger. Each wick that catches brings one line of the names out of the wall.
 */
export default function LampOpening({ content, faces, onTouch }: LampOpeningProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lightAll = useRef<() => void>(() => {});
  const [touched, setTouched] = useState(false);
  const [lit, setLit] = useState(false);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const still = reducedMotion();
    const wicks = TIPS.map(() => false);
    const level = TIPS.map(() => 0);
    const hand = { x: 0.86, y: 0.62, toX: 0.86, toY: 0.62, on: 0, want: 0 };
    const timers: number[] = [];
    let view: View = [0, 0, 1, 1];
    let lines = [0, 0, 0, 1];
    let down = false;
    let moved = 0;
    let next: number | null = null;
    let idle = 0;
    let quiet = 0;
    let glow = 0;
    let stopped = false;

    const done = () => wicks.every(Boolean);
    const light = (i: number) => {
      if (wicks[i]) return;
      wicks[i] = true;
      quiet = 0;
      setTouched(true);
      navigator.vibrate?.(10);
      if (done()) {
        hand.want = 0;
        timers.push(window.setTimeout(() => setLit(true), 1400));
      }
    };
    lightAll.current = () => {
      TIPS.forEach((_, i) => timers.push(window.setTimeout(() => light(i), i * 350)));
    };

    const nearest = (x: number, y: number) => {
      let best = 0;
      let least = Infinity;
      TIPS.forEach(([tx, ty], i) => {
        const far = Math.hypot(tx - x, (ty - y) * 2);
        if (!wicks[i] && far < least) {
          least = far;
          best = i;
        }
      });
      return best;
    };
    const point = (e: PointerEvent): [number, number] => {
      const box = canvas.getBoundingClientRect();
      return [
        view[0] + ((e.clientX - box.left) / box.width) * view[2],
        view[1] + ((e.clientY - box.top) / box.height) * view[3],
      ];
    };
    const follow = (e: PointerEvent) => {
      const [x, y] = point(e);
      hand.toX = x;
      hand.toY = y - (e.pointerType === "touch" ? 0.035 : 0); // a little above the finger, so it can be seen
    };

    const onDown = (e: PointerEvent) => {
      if (done()) return;
      down = true;
      moved = 0;
      next = null;
      follow(e);
      if (hand.on < 0.1) {
        hand.x = hand.toX;
        hand.y = hand.toY + 0.02;
      }
      hand.want = 1;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (done()) return;
      if (down) {
        moved += Math.abs(e.movementX) + Math.abs(e.movementY);
        follow(e);
      } else if (e.pointerType === "mouse") {
        hand.want = 1;
        idle = -1e3;
        if (next === null) follow(e);
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (!done() && moved < 12) next = nearest(...point(e));
    };
    const onCancel = () => {
      down = false;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);

    const scene = runScene(
      canvas,
      ROOM,
      async ({ gl, u, tex }) => {
        const names = ["colour", "a", "b", "c", "dusk", "mask"];
        const layers = await Promise.all(names.map((n) => picture(`room-${n}.jpg`)));
        ["colour", "la", "lb", "lc", "dusk", "mask"].forEach((n, i) => tex(n, layers[i]));
        const words = tex("words", { data: new Uint8Array(3), width: 1, height: 1 });

        const { W, wall, hand: palm, dusk } = SCENE.room;
        gl.uniform3f(u("sa"), W[0], W[1], W[2]);
        gl.uniform3f(u("sb"), W[3], W[4], wall);
        gl.uniform3f(u("sc"), palm[0], palm[1], palm[2]);
        gl.uniform1f(u("sd"), dusk);
        gl.uniform2fv(u("tip"), TIPS.flat());
        gl.uniform1f(u("wordsH"), WALL_PART);

        let turn = 0;
        let cutFor = "";
        const recarve = async () => {
          if (cutFor === view.join()) return;
          cutFor = view.join();
          const mine = ++turn;
          const cut = await carve(content, faces, view);
          if (stopped || mine !== turn) return;
          words(cut.letters);
          lines = cut.lines;
        };

        return {
          fit(w, h) {
            // Always show the lamp's foot; give up wall above it first, then the sides.
            const shape = w / h;
            let vw = 1;
            let vh = 0.5 / shape;
            if (vh > 0.985) {
              vh = 0.985;
              vw = vh * shape * 2;
            }
            view = [(1 - vw) / 2, 0.985 - vh, vw, vh];
            void recarve();
          },
          step(dt, time) {
            idle += dt;
            quiet += dt;
            const any = wicks.some(Boolean);
            // With no touch yet, a small flame comes in from the side and waits by the front wick.
            if (!any && !down && next === null && idle > 2.2) {
              hand.want = 1;
              hand.toX = 0.62 + Math.sin(time * 0.8) * 0.012;
              hand.toY = 0.515 + Math.sin(time * 1.3) * 0.006;
            }
            // Once started, it carries on by itself if the guest stops.
            if (any && !done() && !down && next === null && quiet > 1.5) next = nearest(hand.x, hand.y);
            if (next !== null) {
              [hand.toX, hand.toY] = TIPS[next];
              hand.want = 1;
            }
            hand.x = ease(hand.x, hand.toX, dt, down ? 16 : 5);
            hand.y = ease(hand.y, hand.toY, dt, down ? 16 : 5);
            hand.on = ease(hand.on, hand.want, dt, hand.want ? 5 : 2.6);
            if (hand.on > 0.5 && (down || next !== null)) {
              TIPS.forEach(([x, y], i) => {
                if (!wicks[i] && Math.hypot(x - hand.x, (y - hand.y) * 2) < 0.045) {
                  light(i);
                  if (next === i) next = null;
                }
              });
            }
            let sum = 0;
            wicks.forEach((on, i) => {
              level[i] = ease(level[i], on ? 1 : 0, dt, 2.6);
              sum += level[i];
            });
            glow = ease(glow, sum / 5, dt, 1.8);
          },
          paint(time) {
            const flicker = (i: number) =>
              still
                ? 1
                : 1 +
                  0.055 * Math.sin(time * 8.3 + i * 8.5) +
                  0.04 * Math.sin(time * 13.1 + i * 1.7) +
                  0.03 * Math.sin(time * 3.1 + i * 4);
            const sum = level.reduce((a, b) => a + b, 0);
            const rise = (from: number, to: number) => {
              const t = Math.min(1, Math.max(0, (sum - from) / (to - from)));
              return t * t * (3 - 2 * t);
            };
            gl.uniform4fv(u("view"), view);
            gl.uniform1fv(u("w"), level.map((v, i) => v * flicker(i)));
            gl.uniform1f(u("room"), glow);
            gl.uniform1f(u("duskOn"), 1 - 0.8 * glow);
            gl.uniform3f(u("hand"), hand.x, hand.y, hand.on * flicker(7));
            gl.uniform4fv(u("lines"), lines);
            gl.uniform4f(u("lineOn"), rise(0.3, 1.6), rise(1.3, 2.7), rise(2.8, 4), rise(3.6, 4.8));
          },
        };
      },
      () => {
        setFlat(true);
        setLit(true);
      },
    );

    return () => {
      stopped = true;
      timers.forEach((t) => window.clearTimeout(t));
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      scene.stop();
    };
  }, [content, faces]);

  const state = `${touched ? s.touched : ""} ${lit ? s.lit : ""} ${flat ? s.still : ""}`;

  return (
    <section className={`${s.room} ${state}`} aria-label="A brass lamp in a dark room">
      <canvas
        ref={canvasRef}
        className={s.roomCanvas}
        aria-hidden="true"
        onPointerUp={onTouch}
        onClick={onTouch}
      />
      <h1 className={`${s.sr} ${s.title}`}>
        {coupleLine(content)}, {longDate(content.weddingDate)}
        {content.place ? `, ${content.place}` : ""}
      </h1>
      {flat ? null : <p className={s.ask}>Touch a wick to light the lamp</p>}
      {lit ? null : (
        <button
          type="button"
          className={s.sr}
          onClick={() => {
            onTouch();
            lightAll.current();
          }}
        >
          Light the lamp
        </button>
      )}
      <p className={s.on} aria-hidden={!lit}>
        Swipe up
      </p>
    </section>
  );
}
