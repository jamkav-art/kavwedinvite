"use client";

import { useEffect, useRef, useState } from "react";
import type { InviteContent } from "@/types/invite.types";
import { clamp, ease, loadImage, picture, reducedMotion, runScene, SCENE } from "./light";
import s from "./nilavilakku.module.css";

/** How much of the screen one photo and its piece of wall take up */
const CELL = 0.84;
const MOST = 12;
const PRINT = { w: 512, h: 640 };

const WALL = `
uniform sampler2D hue,la,lb,pics;uniform float at,cell,sp,sd,n,fy;uniform vec2 grid,hand;uniform vec4 pane;
void main(){
  float x=at+(q.x-.5)/cell,i=floor(x+.5);vec2 uv=vec2(clamp(x-i+.5,.0015,.9985),1.-q.y);
  float r=clamp((hand.x-i)*2.+2.,0.,4.);vec3 A=dec(texture2D(la,uv).rgb),B=dec(texture2D(lb,uv).rgb);
  vec4 w=clamp(1.-abs(vec4(0.,1.,2.,3.)-r),0.,1.);float lum=(A.x*w.x+A.y*w.y+A.z*w.z+B.x*w.w+B.y*clamp(r-3.,0.,1.))*sp;
  lum*=exp(-max(abs(hand.x-i)-1.,0.)*3.)*hand.y;
  vec3 warm=texture2D(hue,uv).rgb*lum,cool=DUSK*B.z*sd;
  vec2 t=(uv-pane.xy)/(pane.zw-pane.xy);
  if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){float k=mod(i,n);vec2 a=vec2(mod(k,4.),floor(k/4.));vec3 c=dec(texture2D(pics,(a+t)/grid).rgb);
    float g=dot(c,vec3(.33));warm=mix(vec3(dot(warm,vec3(.33))),warm,.42)*c*2.0;cool*=c*1.3;}   // a photograph keeps more of its own colour than bare plaster
  vec3 col=warm+cool;
  vec2 d=vec2(x-hand.x,uv.y*2.-fy*2.)/.125;d.y=-d.y;
  if(dot(d,d)<9.){float st=smoothstep(.045,.02,abs(d.x+d.y*.32))*step(d.y,.06)*smoothstep(-2.2,-1.9,d.y);col=mix(col,vec3(.62,.44,.24)*(.25+1.1*exp(d.y*2.2)),st);col+=flame(d,5.,time,min(hand.y,1.));}
  gl_FragColor=done(col);
}`;

/** Lay every photo on one sheet, four across, each cropped to its frame. */
function layOut(images: HTMLImageElement[]) {
  const columns = Math.min(4, images.length);
  const rows = Math.ceil(images.length / 4);
  const sheet = document.createElement("canvas");
  sheet.width = columns * PRINT.w;
  sheet.height = rows * PRINT.h;
  const pen = sheet.getContext("2d");
  images.forEach((image, i) => {
    if (!pen) return;
    const k = Math.max(PRINT.w / image.naturalWidth, PRINT.h / image.naturalHeight);
    const w = image.naturalWidth * k;
    const h = image.naturalHeight * k;
    const x = (i % 4) * PRINT.w;
    const y = Math.floor(i / 4) * PRINT.h;
    pen.save();
    pen.beginPath();
    pen.rect(x, y, PRINT.w, PRINT.h);
    pen.clip();
    // Tall photos keep more of the top, where the faces are.
    pen.drawImage(image, x + (PRINT.w - w) / 2, y + (PRINT.h - h) * (h > PRINT.h ? 0.3 : 0.5), w, h);
    pen.restore();
  });
  return { sheet, columns, rows };
}

/** Moment 5: the family wall. The guest's flame walks from frame to frame. */
export default function Photos({ content }: { content: InviteContent }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(0);
  const [large, setLarge] = useState(0);
  const [missing, setMissing] = useState<string[]>([]);
  const [flat, setFlat] = useState(false);

  const all = content.photos.slice(0, MOST);
  const photos = all.filter((photo) => !missing.includes(photo.url));
  const urls = all.map((photo) => photo.url).join("\n");

  useEffect(() => {
    const canvas = canvasRef.current;
    const rail = railRef.current;
    if (!canvas || !rail || !urls) return;
    const still = reducedMotion();
    const place = () => rail.scrollLeft / (rail.clientWidth * CELL || 1);
    let x = -0.7;
    let glow = 0;

    const scene = runScene(
      canvas,
      WALL,
      async ({ gl, u, tex }) => {
        const list = urls.split("\n");
        const [hue, a, b, ...prints] = await Promise.all([
          picture("frame-hue.jpg"),
          picture("frame-a.jpg"),
          picture("frame-b.jpg"),
          ...list.map((url) => loadImage(url).catch(() => null)),
        ]);
        const found = prints.filter((p): p is HTMLImageElement => p !== null);
        setMissing(list.filter((_, i) => !prints[i]));
        if (!hue || !a || !b || !found.length) throw new Error("There is nothing to hang on the wall");

        const { sheet, columns, rows } = layOut(found);
        tex("hue", hue);
        tex("la", a);
        tex("lb", b);
        tex("pics", sheet);
        gl.uniform2f(u("grid"), columns, rows);
        gl.uniform1f(u("n"), found.length);
        gl.uniform1f(u("cell"), CELL);
        gl.uniform1f(u("sp"), SCENE.frame.flame * 3.6);
        gl.uniform1f(u("sd"), SCENE.frame.dusk * 1.4);
        gl.uniform1f(u("fy"), SCENE.frame.flameY);
        gl.uniform4fv(u("pane"), SCENE.frame.photo);
        return {
          step(dt, time) {
            x = ease(x, place() + (still ? 0 : Math.sin(time * 0.7) * 0.07), dt, 3.2);
            glow = ease(glow, 1, dt, 2.2);
            if (captionRef.current) captionRef.current.style.opacity = String(glow);
          },
          paint(time) {
            const flicker = still ? 1 : 1 + 0.03 * Math.sin(time * 8.1) + 0.025 * Math.sin(time * 12.7);
            gl.uniform1f(u("at"), place());
            gl.uniform2f(u("hand"), x, glow * flicker);
          },
        };
      },
      () => setFlat(true),
    );
    return () => scene.stop();
  }, [urls]);

  if (!photos.length) return null;

  const walk = (steps: number) => {
    const rail = railRef.current;
    rail?.scrollBy({
      left: steps * rail.clientWidth * CELL,
      behavior: reducedMotion() ? "instant" : "smooth",
    });
  };

  return (
    <section className={`${s.photos} ${s.beam} ${flat ? s.still : ""}`} aria-label="Photos">
      <canvas ref={canvasRef} className={s.fill} aria-hidden="true" />
      <h2 className={s.photosTitle}>On the wall at home</h2>
      <div
        ref={railRef}
        className={s.rail}
        tabIndex={0}
        role="group"
        aria-label="Photos, swipe sideways"
        onScroll={(e) => {
          const { scrollLeft, clientWidth } = e.currentTarget;
          setCurrent(clamp(Math.round(scrollLeft / (clientWidth * CELL)), 0, photos.length - 1));
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          walk(e.key === "ArrowRight" ? 1 : -1);
        }}
      >
        {photos.map((photo, i) => (
          <button
            key={photo.url}
            type="button"
            aria-label={`${photo.alt || `Photo ${i + 1}`}. Open larger`}
            style={flat ? { backgroundImage: `url("${photo.url.replace(/["\\\n]/g, encodeURIComponent)}")` } : undefined}
            onClick={() => {
              setLarge(i);
              dialogRef.current?.showModal();
            }}
          />
        ))}
      </div>
      <p ref={captionRef} className={s.caption} aria-live="polite">
        {photos[current]?.alt ?? ""}
      </p>
      <dialog
        ref={dialogRef}
        className={s.large}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        {/* A guest's photo at its own shape and size, so next/image has nothing to add here. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos[large]?.url} alt={photos[large]?.alt ?? ""} loading="lazy" crossOrigin="anonymous" />
        <button type="button" onClick={() => dialogRef.current?.close()}>
          Close
        </button>
      </dialog>
    </section>
  );
}
