"use client";

import { useEffect, useRef, useState } from "react";
import type { InviteContent, InviteEvent } from "@/types/invite.types";
import { buildCalendarFile, dayParts, formatTime, mapsLink } from "@/lib/invite/format";
import { clamp, coupleLine, ease, picture, reducedMotion, runScene, SCENE } from "./light";
import s from "./nilavilakku.module.css";

const MOST_LAMPS = 8;
/** How far down its own piece of wall each lamp hangs */
const LAMP_AT = 0.47;
const BRIGHT = 1.5;

const HALL = `
uniform sampler2D one,body;uniform vec3 lamp[${MOST_LAMPS}];uniform float n,wide,sf,sd,link,foot;uniform vec2 size,tips[5],mid;uniform vec3 edge;
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
vec2 place(vec2 p,vec3 l){return mid+(p-l.xy)/wide*vec2(1.,1./.9);}
vec2 chain(vec2 u){return u.y<link*1.2?vec2(u.x,mod(u.y,link)+link*.2+link):u;}
float matte(vec2 u){if(abs(u.x-.5)>.5||u.y>1.)return 0.;return texture2D(body,chain(u)).g;}
void main(){
  vec2 p=vec2(q.x*size.x,(1.-q.y)*size.y);float M=0.;vec3 col=vec3(0.);
  float hung=-1e4;for(int i=0;i<${MOST_LAMPS};i++){if(float(i)>=n)break;if(p.y>hung)M=max(M,matte(place(p,lamp[i])));hung=lamp[i].y+wide*foot;}hung=-1e4;
  for(int i=0;i<${MOST_LAMPS};i++){if(float(i)>=n)break;float a=lamp[i].z;vec2 u=place(p,lamp[i]);float own=p.y>hung?matte(u):0.,b=1.+.045*sin(time*7.+float(i)*9.)+.035*sin(time*11.9+float(i)*3.);
    vec2 e=smoothstep(vec2(0.),vec2(.2),min(u,1.-u));float k=e.x*e.y;if(own>.5)k=1.;
    float r=length((u-mid)*vec2(1.,.9));vec3 tail=edge*min(1.6,pow(.5/max(r,.2),2.6));
    vec3 f=k>0.?dec(texture2D(one,own>.5?chain(u):u).rgb)*sf:vec3(0.);if(own>.5)f*=mix(.35,1.,smoothstep(-1.2,.25,u.y));
    col+=mix(tail,f,k)*a*b*(1.-M+min(M,own));
    if(r<.42)for(int j=0;j<5;j++){vec2 d=(u-tips[j])*vec2(1.,.9)/.040;d.y=-d.y;if(dot(d,d)<9.)col+=flame(d+vec2(0.,.04),float(i)*5.+float(j)*1.7,time,min(a,1.))*.9*(j==2||j==3?.75:1.);}hung=lamp[i].y+wide*foot;}
  float g=grain(p*.045)*.5+grain(p*.11)*.3+grain(p*.4)*.2;col+=DUSK*sd*(.75+.5*g)*(1.-.8*M);
  float top=smoothstep(0.,wide*.5,p.y);col*=mix(.8,1.,top);
  gl_FragColor=done(col);
}`;

const TITLES = [
  "",
  "One lamp, one gathering",
  "Two lamps, two gatherings",
  "Three lamps, three gatherings",
  "Four lamps, four gatherings",
];

/** Hand the guest a calendar file made on their own phone. */
function addToCalendar(event: InviteEvent, couple: string) {
  const file = buildCalendarFile(event, couple);
  if (!file) return;
  const url = URL.createObjectURL(new Blob([file], { type: "text/calendar" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${event.name.replace(/[^\p{L}\p{N}]+/gu, "-") || "wedding"}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Moment 7: one hanging lamp for each gathering, all on a single chain. */
export default function Events({ content }: { content: InviteContent }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);
  const count = content.events.length;

  useEffect(() => {
    const canvas = canvasRef.current;
    const list = listRef.current;
    if (!canvas || !list) return;
    const still = reducedMotion();
    const cards = Array.from(list.children).slice(0, MOST_LAMPS) as HTMLElement[];
    const level = cards.map(() => 0);
    let hooks = cards.map(() => [0, 0]);

    const scene = runScene(
      canvas,
      HALL,
      async ({ gl, u, tex }) => {
        const { flame, dusk, link, base, tips, edge } = SCENE.hang;
        const [one, body] = await Promise.all([picture("hang-f.jpg"), picture("hang-m.jpg")]);
        tex("one", one);
        tex("body", body);
        gl.uniform1f(u("sf"), flame * BRIGHT);
        gl.uniform1f(u("sd"), dusk * 0.55);
        gl.uniform1f(u("link"), link);
        // Each lamp hangs from the foot of the one above it.
        gl.uniform1f(u("foot"), (base - tips[0][1]) * 0.9 - 0.012);
        gl.uniform2fv(u("tips"), tips.flat());
        gl.uniform2f(u("mid"), 0.5, tips[0][1]);
        gl.uniform3fv(u("edge"), edge.map((v) => v * BRIGHT));
        return {
          fit(w, h) {
            const top = canvas.getBoundingClientRect().top;
            hooks = cards.map((card) => {
              const box = card.getBoundingClientRect();
              return [w * 0.23, box.top - top + box.height * LAMP_AT];
            });
            gl.uniform2f(u("size"), w, h);
            gl.uniform1f(u("wide"), w * 1.16);
            gl.uniform1f(u("n"), cards.length);
          },
          step(dt) {
            const top = canvas.getBoundingClientRect().top;
            hooks.forEach(([, y], i) => {
              const reached = still || top + y < window.innerHeight * 0.86;
              level[i] = ease(level[i], reached || level[i] > 0.5 ? 1 : 0, dt, 2.4);
              cards[i].style.opacity = String(clamp(level[i] * 1.6 - 0.3, 0, 1));
            });
          },
          paint() {
            gl.uniform3fv(u("lamp"), hooks.flatMap(([x, y], i) => [x, y, level[i]]));
          },
        };
      },
      () => {
        cards.forEach((card) => card.style.removeProperty("opacity"));
        setFlat(true);
      },
    );
    return () => scene.stop();
  }, [count]);

  if (!count) return null;

  return (
    <section className={`${s.events} ${s.beam} ${flat ? s.still : ""}`} aria-label="Ceremonies">
      <canvas ref={canvasRef} className={s.fill} aria-hidden="true" />
      <h2 className={s.eventsTitle}>{TITLES[count] ?? "A lamp for each gathering"}</h2>
      <div ref={listRef} className={s.list}>
        {content.events.map((event, i) => {
          const day = dayParts(event.date);
          const time = formatTime(event.time);
          const address = [event.venueAddress, event.city].filter(Boolean).join(", ");
          return (
            <article key={`${event.name}-${i}`} className={s.event}>
              <h3>{event.name}</h3>
              {day ? <p>{`${day.weekday} ${day.day} ${day.month}`}</p> : null}
              {time ? <p>{time}</p> : null}
              <p className={s.venue}>{event.venueName}</p>
              {address ? <p>{address}</p> : null}
              <a
                href={mapsLink(event)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Directions, ${event.name}`}
              >
                Directions
              </a>
              {day ? (
                <button
                  type="button"
                  aria-label={`Add to calendar, ${event.name}`}
                  onClick={() => addToCalendar(event, coupleLine(content))}
                >
                  Add to calendar
                </button>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
