"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export const WICK_COUNT = 5;

interface LampSceneProps {
  /** Which of the five wicks are burning */
  lit: boolean[];
  onLight: (index: number) => void;
  /** Called once if this device cannot draw 3D, so a flat lamp can be shown */
  onUnavailable: () => void;
  className?: string;
}

/* The lamp is one turned brass form, so it is drawn as a single profile
   spun around its centre. Each pair is [radius, height]. */
const PROFILE: [number, number][] = [
  [0.0, 0.0],
  [1.04, 0.0],
  [1.08, 0.05],
  [1.03, 0.12],
  [0.82, 0.16],
  [0.75, 0.22],
  [0.79, 0.28],
  [0.56, 0.36],
  [0.31, 0.46],
  [0.2, 0.56],
  [0.14, 0.7],
  [0.13, 0.84],
  [0.22, 0.92],
  [0.27, 1.0],
  [0.22, 1.08],
  [0.13, 1.16],
  [0.11, 1.34],
  [0.12, 1.5],
  [0.24, 1.58],
  [0.31, 1.68],
  [0.24, 1.78],
  [0.13, 1.86],
  [0.12, 2.0],
  [0.2, 2.08],
  [0.46, 2.16],
  [0.79, 2.26],
  [0.98, 2.36],
  [1.03, 2.42],
  [1.01, 2.47],
  [0.95, 2.45],
  [0.86, 2.39],
  [0.4, 2.35],
  [0.18, 2.36],
  [0.14, 2.44],
  [0.12, 2.6],
  [0.2, 2.68],
  [0.23, 2.76],
  [0.15, 2.85],
  [0.09, 2.93],
  [0.11, 3.0],
  [0.16, 3.06],
  [0.13, 3.14],
  [0.05, 3.24],
  [0.02, 3.34],
  [0.0, 3.38],
];

const RIM_RADIUS = 0.98;
const RIM_HEIGHT = 2.47;

const FLAME_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLAME_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSeed;
  uniform float uLit;

  void main() {
    float y = vUv.y;
    float x = (vUv.x - 0.5) * 2.0;

    // The flame leans and wavers more toward its tip.
    float sway = sin(uTime * 5.3 + uSeed) * 0.10 + sin(uTime * 11.7 + uSeed * 2.3) * 0.045;
    x += sway * y * y;

    float halfWidth = 0.50 * sin(3.14159 * pow(y, 0.52)) * (1.0 - y * 0.42);
    float d = abs(x) / max(halfWidth, 0.0001);

    float body = smoothstep(1.0, 0.30, d);
    vec3 outer = vec3(1.00, 0.42, 0.06);
    vec3 mid = vec3(1.00, 0.80, 0.38);
    vec3 core = vec3(1.00, 0.97, 0.86);

    vec3 col = mix(outer, mid, smoothstep(0.95, 0.25, d));
    col = mix(col, core, smoothstep(0.55, 0.0, d) * smoothstep(0.80, 0.12, y));
    // A small blue heart where the flame meets the wick.
    col = mix(vec3(0.22, 0.38, 1.0), col, smoothstep(0.0, 0.16, y));

    float alpha = body * smoothstep(0.0, 0.05, y) * uLit;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

function makeGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255, 196, 110, 1)");
  g.addColorStop(0.25, "rgba(255, 150, 50, 0.45)");
  g.addColorStop(0.6, "rgba(255, 110, 20, 0.10)");
  g.addColorStop(1, "rgba(255, 100, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeFloorFade(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.45, "#9a9a9a");
  g.addColorStop(1, "#000000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export default function LampScene({
  lit,
  onLight,
  onUnavailable,
  className,
}: LampSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const litRef = useRef(lit);
  const onLightRef = useRef(onLight);
  const onUnavailableRef = useRef(onUnavailable);

  useEffect(() => {
    litRef.current = lit;
    onLightRef.current = onLight;
    onUnavailableRef.current = onUnavailable;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      onUnavailableRef.current();
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

    // Soft reflections so the brass reads as metal, kept very low until lit.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.1;

    // A faint cool light from behind, like a doorway at night, so the
    // unlit lamp is a silhouette and not a black hole.
    const moon = new THREE.DirectionalLight(0x8fa6d8, 0.55);
    moon.position.set(-3.5, 4.5, -4);
    scene.add(moon);
    const fill = new THREE.HemisphereLight(0x3a2a1a, 0x050302, 0.25);
    scene.add(fill);

    const lamp = new THREE.Group();
    scene.add(lamp);

    const disposables: { dispose: () => void }[] = [envTarget, pmrem];

    // ── Brass body ───────────────────────────────────────────────────────
    const curve = new THREE.SplineCurve(
      PROFILE.map(([r, y]) => new THREE.Vector2(r, y)),
    );
    const bodyGeometry = new THREE.LatheGeometry(curve.getPoints(260), 96);
    bodyGeometry.computeVertexNormals();
    const brass = new THREE.MeshStandardMaterial({
      color: 0xc99a3f,
      metalness: 1,
      roughness: 0.3,
    });
    lamp.add(new THREE.Mesh(bodyGeometry, brass));
    disposables.push(bodyGeometry, brass);

    // ── Oil ──────────────────────────────────────────────────────────────
    const oilGeometry = new THREE.CircleGeometry(0.87, 64);
    const oil = new THREE.MeshStandardMaterial({
      color: 0x7a5510,
      metalness: 0.6,
      roughness: 0.26,
      envMapIntensity: 0.25,
    });
    const oilMesh = new THREE.Mesh(oilGeometry, oil);
    oilMesh.rotation.x = -Math.PI / 2;
    oilMesh.position.y = 2.405;
    lamp.add(oilMesh);
    disposables.push(oilGeometry, oil);

    // ── Wicks, flames and their light ────────────────────────────────────
    const wickGeometry = new THREE.CylinderGeometry(0.02, 0.03, 0.22, 10);
    const wickMaterial = new THREE.MeshStandardMaterial({
      color: 0xf3ead6,
      roughness: 0.95,
      metalness: 0,
    });
    const flameGeometry = new THREE.PlaneGeometry(0.34, 0.62);
    flameGeometry.translate(0, 0.31, 0);
    const glowTexture = makeGlowTexture();
    const hitGeometry = new THREE.SphereGeometry(0.34, 10, 10);
    const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });
    disposables.push(
      wickGeometry,
      wickMaterial,
      flameGeometry,
      glowTexture,
      hitGeometry,
      hitMaterial,
    );

    const flames: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];
    const glows: THREE.Sprite[] = [];
    const lights: THREE.PointLight[] = [];
    const hits: THREE.Mesh[] = [];
    const amount = new Array<number>(WICK_COUNT).fill(0);

    for (let i = 0; i < WICK_COUNT; i += 1) {
      // The first wick faces the guest; the rest go round the bowl.
      const angle = Math.PI / 2 + (i * Math.PI * 2) / WICK_COUNT;
      const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));

      const wick = new THREE.Mesh(wickGeometry, wickMaterial);
      wick.position.copy(dir).multiplyScalar(RIM_RADIUS - 0.01);
      wick.position.y = RIM_HEIGHT + 0.015;
      // Lay the wick over the rim, pointing outward and a little upward.
      const lean = dir.clone().multiplyScalar(0.72).setY(0.7).normalize();
      wick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lean);
      lamp.add(wick);

      const tip = dir.clone().multiplyScalar(RIM_RADIUS + 0.07);
      tip.y = RIM_HEIGHT + 0.1;

      const flameMaterial = new THREE.ShaderMaterial({
        vertexShader: FLAME_VERTEX,
        fragmentShader: FLAME_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uSeed: { value: i * 1.731 },
          uLit: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        side: THREE.DoubleSide,
      });
      const flame = new THREE.Mesh(flameGeometry, flameMaterial);
      flame.position.copy(tip);
      flame.renderOrder = 3;
      lamp.add(flame);
      flames.push(flame);
      disposables.push(flameMaterial);

      const glowMaterial = new THREE.SpriteMaterial({
        map: glowTexture,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0,
      });
      const glow = new THREE.Sprite(glowMaterial);
      glow.position.copy(tip);
      glow.userData.baseY = tip.y;
      glow.renderOrder = 2;
      lamp.add(glow);
      glows.push(glow);
      disposables.push(glowMaterial);

      const light = new THREE.PointLight(0xffa348, 0, 9, 1.8);
      light.position.copy(tip).setY(tip.y + 0.28);
      lamp.add(light);
      lights.push(light);

      const hit = new THREE.Mesh(hitGeometry, hitMaterial);
      hit.position.copy(tip).setY(tip.y + 0.14);
      hit.userData.index = i;
      lamp.add(hit);
      hits.push(hit);
    }

    // ── Floor that catches the pool of light ─────────────────────────────
    const floorGeometry = new THREE.CircleGeometry(7, 64);
    const floorFade = makeFloorFade();
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x3a2412,
      roughness: 0.62,
      metalness: 0.15,
      transparent: true,
      alphaMap: floorFade,
    });
    const floor = new THREE.Mesh(floorGeometry, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.001;
    scene.add(floor);
    disposables.push(floorGeometry, floorFade, floorMaterial);

    // ── Sizing ───────────────────────────────────────────────────────────
    const resize = () => {
      const width = host.clientWidth || 1;
      const height = host.clientHeight || 1;
      renderer.setSize(width, height, false);
      const aspect = width / height;
      camera.aspect = aspect;
      // The lamp takes a little under half the screen height and stands in
      // the lower part, leaving the upper part for the names and a strip at
      // the bottom for the hint. On very narrow screens it steps back so the
      // flames at the sides still fit.
      const distance = Math.max(14.2, 5.6 / aspect);
      const lookAtY = 2.56;
      camera.position.set(0, lookAtY + distance * 0.21, distance);
      camera.lookAt(0, lookAtY, 0);
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);

    // ── Touch: tap a wick to light it, drag sideways to turn the lamp ────
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let startX = 0;
    let startY = 0;
    let turn = 0;
    let turnVelocity = 0;

    const pick = (clientX: number, clientY: number): number | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const found = raycaster.intersectObjects(hits, false);
      // Prefer an unlit wick when two overlap from this angle.
      const unlit = found.find((f) => !litRef.current[f.object.userData.index]);
      const chosen = unlit ?? found[0];
      return chosen ? (chosen.object.userData.index as number) : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      startX = e.clientX;
      startY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) {
        renderer.domElement.style.cursor =
          pick(e.clientX, e.clientY) !== null ? "pointer" : "grab";
        return;
      }
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved = Math.max(
        moved,
        Math.hypot(e.clientX - startX, e.clientY - startY),
      );
      if (Math.abs(e.clientX - startX) > 8) {
        turnVelocity = dx * 0.006;
        turn += turnVelocity;
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (moved < 10) {
        const index = pick(e.clientX, e.clientY);
        if (index !== null && !litRef.current[index]) {
          onLightRef.current(index);
        }
      }
    };
    const onPointerCancel = () => {
      dragging = false;
    };
    const canvas = renderer.domElement;
    canvas.style.touchAction = "pan-y";
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("pointerleave", onPointerCancel);

    // ── Draw loop, paused when off screen ────────────────────────────────
    let frame = 0;
    let running = true;
    let visible = true;
    let last = performance.now();
    let elapsed = 0;
    const billboard = new THREE.Vector3();

    const draw = () => {
      if (!running) return;
      frame = requestAnimationFrame(draw);
      if (!visible) return;

      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      const t = reduceMotion ? 0 : elapsed;

      if (!dragging) {
        turn += turnVelocity;
        turnVelocity *= 0.92;
      }
      lamp.rotation.y = turn + (reduceMotion ? 0 : Math.sin(elapsed * 0.22) * 0.16);

      let total = 0;
      for (let i = 0; i < WICK_COUNT; i += 1) {
        const target = litRef.current[i] ? 1 : 0;
        amount[i] += (target - amount[i]) * Math.min(1, dt * 3.2);
        const a = amount[i];
        total += a;

        const flicker =
          1 +
          Math.sin(t * 9.1 + i * 2.1) * 0.05 +
          Math.sin(t * 17.3 + i * 4.7) * 0.03;

        const flame = flames[i];
        flame.material.uniforms.uTime.value = t;
        flame.material.uniforms.uLit.value = a;
        flame.scale.set(0.75 + a * 0.25, (0.35 + a * 0.65) * flicker, 1);
        // Flames always face the guest, standing upright.
        billboard.copy(camera.position);
        lamp.worldToLocal(billboard);
        billboard.y = flame.position.y;
        flame.lookAt(lamp.localToWorld(billboard));

        // Unlit wicks breathe a faint ember so guests see where to tap.
        const ember = (1 - a) * (0.16 + (Math.sin(elapsed * 2.4 + i * 1.3) + 1) * 0.1);
        glows[i].material.opacity = a * 0.85 * flicker + ember;
        const glowSize = 0.42 + a * 1.3;
        glows[i].scale.set(glowSize, glowSize, 1);
        // The ember sits on the wick tip; the glow rises with the flame.
        glows[i].position.y = (glows[i].userData.baseY as number) + 0.02 + a * 0.2;

        lights[i].intensity = a * 3.3 * flicker;
      }

      const glow = total / WICK_COUNT;
      scene.environmentIntensity = 0.1 + glow * 0.3;
      moon.intensity = 0.55 - glow * 0.3;

      renderer.render(scene, camera);
    };
    draw();

    const visibility = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) last = performance.now();
      },
      { threshold: 0.01 },
    );
    visibility.observe(host);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onUnavailableRef.current();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      visibility.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerCancel);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      disposables.forEach((d) => d.dispose());
      roomEnv.dispose?.();
      renderer.dispose();
      if (canvas.parentNode === host) host.removeChild(canvas);
    };
  }, []);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
