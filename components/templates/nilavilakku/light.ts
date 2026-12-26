/**
 * The light in the house, shared by every scene of Nilavilakku.
 *
 * Each picture in /public/templates/nilavilakku was rendered with its lights
 * kept apart. A scene adds those layers together in a small WebGL shader, so a
 * flame here really brightens the wall it stands by. Nothing in this file
 * draws on its own; the components each bring their own shader.
 */

import type { InviteContent } from "@/types/invite.types";
import { dayParts } from "@/lib/invite/format";

const FOLDER = "/templates/nilavilakku/";

export const asset = (file: string) => `${FOLDER}${file}`;

/** Where the wicks, panes and doors sit in the pictures, and how bright each layer is. */
export const SCENE = {
  room: {
    W: [0.90417, 1.68951, 3, 3, 1.64583],
    wall: 1.3922,
    hand: [0.73457, 1.19143, 0.68754],
    dusk: 0.1853,
    tips: [
      [0.5, 0.4973],
      [0.7787, 0.4792],
      [0.6606, 0.453],
      [0.3394, 0.453],
      [0.2213, 0.4792],
    ],
  },
  wall: { lamp: 0.43065, dusk: 0.06028, ratio: 157 / 160, far: [0.05462, 0.01158, 0.0019] },
  voice: { flame: 0.27036, dusk: 0.03697, tip: [0.3268, 0.714] },
  hang: {
    flame: 0.84772,
    dusk: 0.04154,
    edge: [0.09699, 0.04988, 0.01788],
    link: 0.03199,
    base: 0.6241,
    tips: [
      [0.5, 0.4768],
      [0.6179, 0.4654],
      [0.5729, 0.4469],
      [0.4271, 0.4469],
      [0.3821, 0.4654],
    ],
  },
  frame: { flame: 0.40075, dusk: 0.02042, photo: [0.212, 0.4092, 0.788, 0.7708], flameY: 0.92 },
  window: { frames: 16, open: [0.1774, 0.2312, 0.8226, 0.7688], back: [0.1991, 0.2493, 0.8009, 0.7507] },
  door: {
    frames: 24,
    tips: [
      [0.8363, 0.6195],
      [0.988, 0.6089],
      [0.9059, 0.5931],
      [0.7151, 0.5931],
      [0.6639, 0.6089],
    ],
  },
};

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Move v toward its target at a steady rate, whatever the frame rate. */
export const ease = (v: number, to: number, dt: number, rate: number) =>
  v + (to - v) * (1 - Math.exp(-dt * rate));

export const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- shaders */

/** One oil flame. p is measured from the wick tip, y up, flame height = 1. */
const FLAME = `
vec3 flame(vec2 p,float seed,float t,float amt){
  float y=p.y, lean=(sin(t*2.1+seed*3.)*.05+sin(t*5.7+seed*7.)*.03)*y*y;
  float h=amt*(1.+.05*sin(t*8.3+seed*5.)+.03*sin(t*13.1+seed));
  vec2 s=vec2(p.x-lean,y/max(h,.001));
  vec3 halo=vec3(1.,.42,.10)*exp(-length((p-vec2(0.,.42))*vec2(1.25,1.))*3.4)*.42*amt;
  if(s.y<-.06||s.y>1.05||amt<.01) return halo;
  float u=clamp(s.y+.05,0.,1.), w=.185*pow(u,.55)*pow(1.-clamp(s.y,0.,1.),.62)*1.55;
  float d=abs(s.x)/max(w,.0005), body=smoothstep(1.05,.55,d);
  vec3 c=mix(vec3(1.4,.36,.04),vec3(3.0,1.62,.50),smoothstep(1.,.05,d));
  c=mix(c,vec3(1.9,.72,.14),smoothstep(.55,1.,s.y)*.75);
  float root=smoothstep(.24,.0,s.y);
  c=mix(c,vec3(.10,.17,.75),root*.85); body*=mix(1.,.5,root);
  return halo+c*body;
}`;

const HEAD = `precision highp float;varying vec2 q;uniform float time;
${FLAME}
vec3 dec(vec3 c){return pow(c,vec3(2.2));}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec4 done(vec3 c){return vec4(pow(aces(c),vec3(1./2.2))+(hash(gl_FragCoord.xy)-.5)/100.,1.);}
const vec3 DUSK=vec3(.42,.66,1.35);
`;

const VERTEX =
  "attribute vec2 a;varying vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0.,1.);}";

/* ---------- WebGL */

type Pixels = TexImageSource | { data: Uint8Array; width: number; height: number };

export interface Brush {
  gl: WebGLRenderingContext;
  /** Look up a uniform by name */
  u: (name: string) => WebGLUniformLocation | null;
  /** Make a texture and return a function that puts a new picture in it */
  tex: (name: string, first?: Pixels) => (next: Pixels) => void;
}

function prepare(canvas: HTMLCanvasElement, fragment: string): Brush | null {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, HEAD + fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const places = new Map<string, WebGLUniformLocation | null>();
  const u = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name) ?? null;
  };

  let units = 0;
  const tex: Brush["tex"] = (name, first) => {
    const unit = units++;
    const texture = gl.createTexture();
    const bind = () => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };
    const put = (next: Pixels) => {
      bind();
      if ("data" in next && next.data instanceof Uint8Array) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, next.width, next.height, 0, gl.RGB, gl.UNSIGNED_BYTE, next.data);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, next as TexImageSource);
      }
    };
    bind();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(u(name), unit);
    if (first) put(first);
    return put;
  };

  return { gl, u, tex };
}

/** One of the design's own pictures, ready to draw. */
export function picture(file: string): Promise<HTMLImageElement> {
  return loadImage(asset(file));
}

/** Any picture. Guests' photos live on another address, so they are asked for openly (CORS). */
export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("A picture could not be loaded"));
    image.src = url;
  });
}

/* ---------- running a scene */

export interface Drawing {
  /** Move everything on by dt seconds */
  step: (dt: number, time: number) => void;
  /** Set the uniforms; the triangle itself is drawn for you */
  paint: (time: number) => void;
  /** The canvas changed size, in CSS pixels */
  fit?: (width: number, height: number) => void;
}

export interface Scene<D extends Drawing> {
  /** Load the pictures if that has not happened yet */
  wake: () => Promise<void>;
  /** The drawing once it is ready, or null */
  readonly drawing: D | null;
  refit: () => void;
  stop: () => void;
}

/**
 * Run one canvas. The scene loads when it is nearly on screen, draws only while
 * it is seen, and lowers its own resolution on a slow phone. If this phone
 * cannot draw it, `flat` is called and the section shows a still picture.
 */
export function runScene<D extends Drawing>(
  canvas: HTMLCanvasElement,
  fragment: string,
  setup: (brush: Brush) => Promise<D>,
  flat: () => void,
): Scene<D> {
  const still = reducedMotion();
  let brush: Brush | null = null;
  let drawing: D | null = null;
  let waking: Promise<void> | null = null;
  let stopped = false;
  let onScreen = false;
  let frame = 0;
  let last = 0;
  let slow = 0;
  let scale = Math.min(window.devicePixelRatio || 1, 2);
  let time = 20 + (canvas.clientHeight % 17);

  const refit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!brush || !drawing || !w || !h) return;
    const k = Math.min(scale, 3600 / h);
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    brush.gl.viewport(0, 0, canvas.width, canvas.height);
    drawing.fit?.(w, h);
  };

  const tick = (now: number) => {
    frame = 0;
    if (stopped || !onScreen || !brush || !drawing) {
      last = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
    const gap = now - last;
    const dt = last ? Math.min(gap / 1000, 0.05) : 0.016;
    if (last && gap < 400) {
      slow = slow * 0.95 + gap * 0.05;
      if (slow > 32 && scale > 1.1) {
        scale = Math.max(1, scale - 0.35);
        slow = 0;
        refit();
      }
    }
    last = now;
    time += dt;
    drawing.step(dt, time);
    brush.gl.uniform1f(brush.u("time"), still ? 0 : time % 600);
    drawing.paint(time);
    brush.gl.drawArrays(brush.gl.TRIANGLES, 0, 3);
  };
  const run = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    waking ??= (async () => {
      try {
        const made = prepare(canvas, fragment);
        if (!made) throw new Error("This phone cannot draw the scene");
        const ready = await setup(made);
        if (stopped) return;
        brush = made;
        drawing = ready;
        refit();
        run();
      } catch {
        if (!stopped) flat();
      }
    })();
    return waking;
  };

  // A phone may take the picture away while the page is in the background.
  const lost = (e: Event) => {
    e.preventDefault();
    brush = null;
    drawing = null;
  };
  const restored = () => {
    waking = null;
    if (!stopped) void wake();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);

  const size = new ResizeObserver(refit);
  size.observe(canvas);
  const near = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        near.disconnect();
        void wake();
      }
    },
    { rootMargin: "90% 0px" },
  );
  near.observe(canvas);
  const seen = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
    if (onScreen) run();
  });
  seen.observe(canvas);

  return {
    wake,
    get drawing() {
      return drawing;
    },
    refit,
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      near.disconnect();
      seen.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      // Give the graphics memory back once the canvas has really left the page.
      setTimeout(() => {
        if (!canvas.isConnected) {
          canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
        }
      }, 0);
    },
  };
}

/** Call once, when enough of the element is on screen. Returns a way to stop waiting. */
export function whenSeen(element: Element, then: () => void, threshold = 0.4): () => void {
  const watch = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        watch.disconnect();
        then();
      }
    },
    { threshold },
  );
  watch.observe(element);
  return () => watch.disconnect();
}

/* ---------- something that opens: the shutters and the front door */

export interface Opening extends Drawing {
  readonly isOpen: boolean;
  turn: (open: boolean, then?: () => void) => void;
}

export function runOpening(
  canvas: HTMLCanvasElement,
  name: "window" | "door",
  shape: { height: number; flame: number; tips?: number[][] },
  flat: () => void,
): Scene<Opening> {
  const still = reducedMotion();
  const count = SCENE[name].frames;
  const tall = shape.height.toFixed(3);
  const fragment = `
uniform sampler2D now,next;uniform float mixed,n;uniform vec2 tip[5];
void main(){
  vec2 uv=vec2(q.x,1.-q.y),p=vec2(uv.x,uv.y*${tall});vec3 c=mix(texture2D(now,uv).rgb,texture2D(next,uv).rgb,mixed);vec3 f=vec3(0.);
  for(int i=0;i<5;i++){if(float(i)>=n)break;vec2 d=(p-vec2(tip[i].x,tip[i].y*${tall}))/${shape.flame.toFixed(3)};d.y=-d.y;if(dot(d,d)<9.)f+=flame(d+vec2(0.,.04),float(i)*1.7,time,.9);}
  c+=(1.-c)*(1.-exp(-f*1.2));gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/100.,1.);
}`;

  return runScene<Opening>(
    canvas,
    fragment,
    async ({ gl, u, tex }) => {
      const frames = await Promise.all(
        Array.from({ length: count }, (_, i) => picture(`${name}-${String(i).padStart(2, "0")}.webp`)),
      );
      const now = tex("now", frames[0]);
      const next = tex("next", frames[1]);
      if (shape.tips) gl.uniform2fv(u("tip"), shape.tips.flat());
      gl.uniform1f(u("n"), shape.tips ? 5 : 0);

      let at = 0;
      let to = 0;
      let shown = 0;
      let after: (() => void) | undefined;
      const set = (v: number) => {
        const i = Math.min(count - 2, Math.floor(v));
        if (i !== shown) {
          now(frames[i]);
          next(frames[i + 1]);
          shown = i;
        }
        at = v;
      };
      const arrive = () => {
        const then = after;
        after = undefined;
        then?.();
      };
      return {
        get isOpen() {
          return to > 0;
        },
        turn(open, then) {
          to = open ? count - 1 : 0;
          after = then;
          if (still || at === to) {
            set(to);
            arrive();
          }
        },
        step(dt) {
          if (at === to) return;
          const v = at + (Math.sign(to - at) * dt) / 0.078;
          set(to > at ? Math.min(v, to) : Math.max(v, to));
          if (at === to) arrive();
        },
        paint() {
          gl.uniform1f(u("mixed"), clamp((at - shown - 0.3) / 0.4, 0, 1));
        },
      };
    },
    flat,
  );
}

/** The last picture of a moving scene, for a phone that cannot move it. */
export const lastFrame = (name: "window" | "door") =>
  asset(`${name}-${String(SCENE[name].frames - 1).padStart(2, "0")}.webp`);

/* ---------- letters cut into the wall */

function soften(src: Float32Array, w: number, h: number, r: number): Float32Array {
  let a = src;
  const span = 2 * r + 1;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const o = y * w;
      let sum = 0;
      for (let x = -r; x < w; x++) {
        if (x + r < w) sum += a[o + x + r];
        if (x - r - 1 >= 0) sum -= a[o + x - r - 1];
        if (x >= 0) b[o + x] = sum / span;
      }
    }
    const c = new Float32Array(w * h);
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = -r; y < h; y++) {
        if (y + r < h) sum += b[(y + r) * w + x];
        if (y - r - 1 >= 0) sum -= b[(y - r - 1) * w + x];
        if (y >= 0) c[y * w + x] = sum / span;
      }
    }
    a = c;
  }
  return a;
}

/**
 * Turn white letters on a canvas into a chisel cut: red holds the depth (deepest
 * along the middle of each stroke), green holds the letter itself.
 */
export function cutLetters(pen: CanvasRenderingContext2D, depth: number) {
  const { width: w, height: h } = pen.canvas;
  const pixels = pen.getImageData(0, 0, w, h).data;
  const ink = new Float32Array(w * h);
  const d = new Float32Array(w * h);
  for (let i = 0; i < ink.length; i++) {
    ink[i] = pixels[i * 4] / 255;
    d[i] = ink[i] > 0.5 ? 1e3 : ink[i] * 0.5;
  }
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.414, d[i - w + 1] + 1.414);
    }
  for (let y = h - 2; y > 0; y--)
    for (let x = w - 2; x > 0; x--) {
      const i = y * w + x;
      if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.414, d[i + w - 1] + 1.414);
    }
  for (let i = 0; i < d.length; i++) d[i] = Math.min(d[i] / depth, 1);
  const soft = soften(d, w, h, 1);
  const data = new Uint8Array(w * h * 3);
  for (let i = 0; i < ink.length; i++) {
    data[i * 3] = soft[i] * 255;
    data[i * 3 + 1] = ink[i] * 255;
  }
  return { data, width: w, height: h };
}

/** A white-on-black canvas to write on before cutting. */
export function slate(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) throw new Error("This phone cannot write on a canvas");
  pen.fillStyle = "#fff";
  pen.textBaseline = "alphabetic";
  return pen;
}

/** Wait for a typeface to be ready for these letters. A missing one is not a reason to stop. */
export async function fontsReady(text: string, ...fonts: string[]): Promise<void> {
  await Promise.all(fonts.map((font) => document.fonts.load(font, text).catch(() => [])));
}

/* ---------- words used in several places */

/** Font families as the browser knows them, for writing on a canvas. */
export interface Faces {
  display: string;
  malayalam: string;
  body: string;
}

export const coupleLine = (content: InviteContent) =>
  `${content.coupleName1} and ${content.coupleName2}`;

/** "Sunday 24 January 2027", the same on the server and on every phone. */
export function longDate(iso: string): string {
  const parts = dayParts(iso);
  return parts ? `${parts.weekday} ${parts.day} ${parts.month} ${parts.year}` : iso;
}

/** Lets one voice speak at a time: the music steps back, and any other recording stops. */
export interface Quiet {
  hold: (media: HTMLMediaElement) => void;
  release: (media: HTMLMediaElement) => void;
}

/** For useSyncExternalStore, to read what only the guest's phone knows, such as today's date. */
export const neverChanges = () => () => {};
