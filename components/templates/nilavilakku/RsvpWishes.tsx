"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import type { InviteContent, InviteWish } from "@/types/invite.types";
import { coupleLine, picture, reducedMotion, runScene, SCENE, type Drawing, type Scene } from "./light";
import s from "./nilavilakku.module.css";

const COLUMNS = 6;
const MOST_GUESTS = 20;

const LAMP_WALL = `
uniform sampler2D one,dusk,lit;uniform vec2 size,grid;uniform vec3 far;uniform float cell,sl,sd,asp;
float on(vec2 c){if(c.x<0.||c.y<0.||c.x>=grid.x||c.y>=grid.y)return 0.;return texture2D(lit,(c+.5)/grid).r;}
float beat(vec2 c){float s=hash(c)*40.;return 1.+.06*sin(time*7.+s)+.05*sin(time*11.7+s*1.7);}
void main(){
  vec2 p=vec2(q.x*size.x,(1.-q.y)*size.y)/vec2(cell,cell*asp);
  vec2 c=floor(p),f=p-c;
  vec3 warm=vec3(0.),fl=vec3(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),k=c+o;float a=on(k);
    if(a>.004){warm+=dec(texture2D(one,(f-o+1.)/3.).rgb)*a*beat(k);
      vec2 d=(f-o-vec2(.5,.655))/.40;d.y=-d.y*asp;fl+=flame(d,hash(k)*20.,time,min(a,1.))*.9;}}
  float s=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)s+=texture2D(lit,(p+vec2(float(i),float(j))*1.6)/grid).r;
  vec3 col=warm*sl+dec(texture2D(dusk,f).rgb)*(sd*1.25+far*vec3(1.,.8,.7)*s*.16)+fl;
  gl_FragColor=done(col*1.05);
}`;

interface Lamp {
  burning: boolean;
  level: number;
  /** Seconds to wait before it catches, so the wall comes up lamp by lamp */
  wait: number;
  wish: InviteWish | null;
  mine: boolean;
}

/** A repeatable shuffle, so the wall looks the same each time it is opened. */
function dice(seed: number) {
  let r = seed;
  return () => (r = (r * 16807) % 2147483647) / 2147483647;
}

/**
 * Set out the wall. Lamps near the middle are lit first, as people reach for
 * those. On a real invitation every burning lamp is one guest's wish; the demo
 * wall is filled so a visitor sees what it grows into.
 */
function setOut(rows: number, wishes: InviteWish[], fill: boolean, mine: Lamp[]): Lamp[] {
  const roll = dice(7);
  const total = rows * COLUMNS;
  const order = Array.from({ length: total }, (_, i) => {
    const middle = 1 - Math.abs(Math.floor(i / COLUMNS) / rows - 0.52) * 1.7;
    return { i, pull: middle + roll() * 0.9 };
  }).sort((a, b) => b.pull - a.pull);
  const burning = !wishes.length ? 0 : fill ? Math.round(total * 0.34) : Math.min(wishes.length, total);

  const lamps: Lamp[] = Array.from({ length: total }, () => ({
    burning: false,
    level: 0,
    wait: 0,
    wish: null,
    mine: false,
  }));
  order.slice(0, burning).forEach(({ i }, n) => {
    lamps[i] = {
      burning: true,
      level: 0,
      wait: 0.3 + roll() * 3.2,
      wish: wishes[n % wishes.length],
      mine: false,
    };
  });
  mine.forEach((lamp) => {
    const free = nextFree(lamps, rows);
    if (free >= 0) lamps[free] = lamp;
  });
  return lamps;
}

/** The unlit lamp closest to the middle of the wall, or -1 when all are burning. */
function nextFree(lamps: Lamp[], rows: number): number {
  let best = -1;
  let least = Infinity;
  lamps.forEach((lamp, i) => {
    if (lamp.burning) return;
    const far = Math.abs(Math.floor(i / COLUMNS) - rows * 0.5) + Math.abs((i % COLUMNS) - 2.5) * 0.4;
    if (far < least) {
      least = far;
      best = i;
    }
  });
  return best;
}

type Status = "idle" | "sending" | "sent";

const NO_WISHES: InviteWish[] = [];

/**
 * Moment 8: a wall of small lamps, as on a temple wall at Karthika. A guest's
 * reply lights one of them, and touching a burning lamp reads the wish left with it.
 * A live invitation saves the reply the same way the existing invitations do.
 * Demos and previews never send anything.
 */
export default function RsvpWishes({ content }: { content: InviteContent }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lamps = useRef<Lamp[]>([]);
  const rows = useRef(14);
  const picked = useRef(-1);
  const wishes = content.wishes ?? NO_WISHES;
  const isLive = content.mode === "live";

  const [reading, setReading] = useState<InviteWish | null>(wishes[0] ?? null);
  const [writing, setWriting] = useState(false);
  const [coming, setComing] = useState(true);
  const [name, setName] = useState("");
  const [guests, setGuests] = useState(2);
  const [wish, setWish] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState("");
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const still = reducedMotion();
    lamps.current = setOut(rows.current, wishes, !isLive, []);

    const scene: Scene<Drawing> = runScene(
      canvas,
      LAMP_WALL,
      async ({ gl, u, tex }) => {
        const [one, dusk] = await Promise.all([picture("wall-lamp.jpg"), picture("wall-dusk.jpg")]);
        tex("one", one);
        tex("dusk", dusk);
        const put = tex("lit", { data: new Uint8Array(3), width: 1, height: 1 });
        gl.uniform1f(u("sl"), SCENE.wall.lamp);
        gl.uniform1f(u("sd"), SCENE.wall.dusk);
        gl.uniform1f(u("asp"), SCENE.wall.ratio);
        gl.uniform3fv(u("far"), SCENE.wall.far);
        return {
          fit(w, h) {
            const cell = w / COLUMNS;
            const fits = Math.ceil(h / (cell * SCENE.wall.ratio));
            if (fits !== rows.current) {
              const mine = lamps.current.filter((lamp) => lamp.mine);
              rows.current = fits;
              lamps.current = setOut(fits, wishes, !isLive, mine);
              picked.current = -1;
            }
            gl.uniform2f(u("size"), w, h);
            gl.uniform2f(u("grid"), COLUMNS, fits);
            gl.uniform1f(u("cell"), cell);
          },
          step(dt) {
            lamps.current.forEach((lamp) => {
              if (lamp.wait > 0) lamp.wait -= dt;
              else lamp.level += ((lamp.burning ? 1 : 0) - lamp.level) * (1 - Math.exp(-dt * 3));
            });
          },
          paint() {
            const data = new Uint8Array(COLUMNS * rows.current * 3);
            lamps.current.forEach((lamp, i) => {
              data[i * 3] = Math.min(255, (still && lamp.burning ? 1 : lamp.level) * 215 * (i === picked.current ? 1.18 : 1));
            });
            put({ data, width: COLUMNS, height: rows.current });
          },
        };
      },
      () => setFlat(true),
    );
    return () => scene.stop();
  }, [wishes, isLive]);

  const write = () => {
    setError("");
    setWriting(true);
  };

  const touchWall = (e: MouseEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const cell = box.width / COLUMNS;
    const i =
      Math.floor((e.clientY - box.top) / (cell * SCENE.wall.ratio)) * COLUMNS +
      Math.floor((e.clientX - box.left) / cell);
    const lamp = lamps.current[i];
    if (!lamp) return;
    picked.current = i;
    if (lamp.burning) {
      setReading(lamp.wish);
      setWriting(false);
    } else {
      write();
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const guest = name.trim();
    if (guest.length < 2) {
      setError("Please write your name.");
      return;
    }

    if (isLive) {
      setStatus("sending");
      try {
        const response = await fetch("/api/rsvp/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invite_id: content.inviteId,
            guest_name: guest,
            attending: coming,
            guest_count: coming ? guests : 0,
            message: wish.trim() || null,
            phone_number: null,
          }),
        });
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error);
        }
      } catch (err) {
        setStatus("idle");
        setError(
          (err instanceof Error && err.message) || "Your reply could not be saved. Please try again.",
        );
        return;
      }
    }

    const mine: InviteWish = {
      name: guest,
      message: wish.trim() || (coming ? "With love." : "I cannot come, but this lamp is for you both."),
    };
    const spot = lamps.current[picked.current]?.burning === false
      ? picked.current
      : nextFree(lamps.current, rows.current);
    if (spot >= 0) {
      lamps.current[spot] = { burning: true, level: 0, wait: 0.25, wish: mine, mine: true };
      picked.current = spot;
    }
    navigator.vibrate?.(10);
    setReading(mine);
    setWriting(false);
    setStatus("sent");
    setAnswer(
      !isLive
        ? "This is a preview, so nothing was sent. In a real invitation, each reply reaches the couple."
        : !coming
          ? "Your reply is with the family. Your lamp stays lit here."
          : guests > 1
            ? `Your reply is with the family. They will expect ${guests} of you.`
            : "Your reply is with the family. They will expect you.",
    );
    setName("");
    setWish("");
  };

  // Bring the guest straight to the first line of the form.
  const nameField = useCallback((field: HTMLInputElement | null) => {
    field?.focus({ preventScroll: true });
  }, []);

  return (
    <section className={`${s.lamps} ${flat ? s.still : ""}`} aria-label="Replies and wishes from guests">
      <canvas ref={canvasRef} className={s.wall} aria-hidden="true" onClick={touchWall} />
      <header>
        <h2>Light a lamp for {coupleLine(content)}</h2>
        <p>
          Your reply lights one lamp on this wall.
          {wishes.length ? " Touch a burning lamp to read the wish left with it." : ""}
        </p>
      </header>

      <div className={s.leaf} aria-live={writing ? undefined : "polite"}>
        {writing ? (
          <form onSubmit={submit} noValidate>
            <label htmlFor="nv-name">Your name</label>
            <input
              id="nv-name"
              ref={nameField}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              maxLength={40}
              autoComplete="name"
            />
            <fieldset>
              <legend className={s.sr}>Will you come?</legend>
              <label>
                <input type="radio" name="nv-come" checked={coming} onChange={() => setComing(true)} />
                We will come
              </label>
              <label>
                <input type="radio" name="nv-come" checked={!coming} onChange={() => setComing(false)} />
                We cannot come
              </label>
            </fieldset>
            {coming ? (
              <div className={s.party}>
                <span>How many?</span>
                <button type="button" aria-label="One fewer" onClick={() => setGuests((n) => Math.max(1, n - 1))}>
                  &minus;
                </button>
                <output aria-live="polite">{guests}</output>
                <button
                  type="button"
                  aria-label="One more"
                  onClick={() => setGuests((n) => Math.min(MOST_GUESTS, n + 1))}
                >
                  +
                </button>
              </div>
            ) : null}
            <label htmlFor="nv-wish">Your wish</label>
            <input id="nv-wish" value={wish} onChange={(e) => setWish(e.target.value)} maxLength={160} />
            {error ? (
              <p className={s.sent} role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Lighting your lamp" : "Light my lamp"}
            </button>
          </form>
        ) : (
          <>
            <p className={s.wish}>
              {reading ? reading.message : "Leave your blessing here, and it will burn on this wall."}
            </p>
            {reading ? <p className={s.who}>{reading.name}</p> : null}
            {status === "sent" ? <p className={s.sent}>{answer}</p> : null}
            <button
              type="button"
              className={s.openForm}
              onClick={() => {
                picked.current = -1;
                write();
              }}
            >
              {status === "sent" ? "Light another lamp" : "Reply and leave a wish"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
