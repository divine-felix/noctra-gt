/*
 * Wires the 3D car to the page scroll.
 *
 * Flow on every animation frame:
 *   scroll position → progress (0–1) → eased "shown" progress
 *   → stateAt(progress) from timeline.js → move camera and parts → render
 *   → position the HTML labels over their 3D points.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { buildCar } from "./car.js";
import { CALLOUTS, BEATS, stateAt, windowAmount, focusAt } from "./timeline.js";

const section = document.getElementById("reel");
const canvas = document.getElementById("reel-canvas");
const calloutLayer = document.getElementById("callouts");
const progressBar = document.getElementById("reel-progress");
const chapterLabel = document.getElementById("reel-chapter");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSmall = () => window.innerWidth < 768;

// ---------- Renderer ----------
// If 3D can't start (no WebGL, very old phone, or a bug), keep the poster image,
// show the first headline, and say why in a status line for screen readers.
function fallback(err) {
  document.documentElement.classList.add("no-webgl");
  document.getElementById("beat-hero")?.classList.add("is-visible");
  const status = document.getElementById("reel-status");
  if (status) status.textContent = `3D view unavailable: ${err && err.message ? err.message : err}`;
  console.error(err);
}
window.addEventListener("error", (e) => fallback(e.error || e.message));
window.addEventListener("unhandledrejection", (e) => fallback(e.reason));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (err) {
  fallback(err);
  throw err;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---------- Scene ----------
const scene = new THREE.Scene();
const BG = 0x07080a;
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 14, 30); // the floor melts into the dark

// Soft studio reflections without downloading an HDR file.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;

const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 100);

// Lights: a soft key from above, a warm champagne rim from behind, a cool fill.
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(3, 8, 4);
key.castShadow = true;
key.shadow.mapSize.set(isSmall() ? 1024 : 2048, isSmall() ? 1024 : 2048);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
key.shadow.radius = 6;
scene.add(key);

const rim = new THREE.SpotLight(0xc9a46a, 60, 20, Math.PI / 5, 0.8);
rim.position.set(-6, 3, -4);
scene.add(rim);
const fill = new THREE.PointLight(0x8fa6c8, 8, 15);
fill.position.set(5, 2, -5);
scene.add(fill);

// Glossy dark floor.
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(30, 64),
  new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.32, metalness: 0.3 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// ---------- The car ----------
const { car, parts } = buildCar();
scene.add(car);
const named = { ...parts, wheelRearRight: parts.wheels[2] };
const allParts = Object.entries(parts).flatMap(([name, p]) => (Array.isArray(p) ? p.map((w) => ["wheels", w]) : [[name, p]]));

function setOpacity(group, factor) {
  group.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const target = m.userData.baseOpacity * factor;
    m.opacity = target;
    const fading = target < 0.999;
    if (m.transparent !== fading) { m.transparent = fading; m.needsUpdate = true; }
    m.depthWrite = target > 0.5;
    o.castShadow = target > 0.5;
  });
}

// ---------- Labels (HTML over the canvas) ----------
const calloutEls = CALLOUTS.map((c) => {
  const el = document.createElement("div");
  el.className = "callout";
  el.innerHTML = `
    <span class="callout__dot"></span>
    <span class="callout__line"></span>
    <div class="callout__card">
      <p class="callout__n">${c.n}</p>
      <h3>${c.title}</h3>
      <p>${c.text}</p>
    </div>`;
  calloutLayer.appendChild(el);
  return { ...c, el, point: new THREE.Vector3(...c.at) };
});
const beatEls = BEATS.map((b) => ({ ...b, el: document.getElementById(`beat-${b.id}`) }));

const CHAPTERS = [
  [0, "01 Arrival"], [0.11, "02 Every angle"], [0.275, "03 Anatomy"],
  [0.665, "04 Assembly"], [0.75, "05 Interior"], [0.965, "06 Arrival"],
];

// ---------- Scroll ----------
let target = 0;
let shown = 0;
let lastRendered = -1;

function readScroll() {
  const rect = section.getBoundingClientRect();
  const scrollable = section.offsetHeight - window.innerHeight;
  target = scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 0;
}

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isSmall() ? 1.5 : 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  lastRendered = -1;
}

const tmp = new THREE.Vector3();

function apply(p) {
  const s = stateAt(p);

  // Camera: orbit (az, el) at distance r around the look-at point.
  // Portrait screens need to stand further back to fit the car's length.
  const r = s.r * (camera.aspect < 1 ? 1.25 / Math.max(camera.aspect, 0.45) : 1);
  const az = THREE.MathUtils.degToRad(s.az);
  const el = THREE.MathUtils.degToRad(s.el);
  const look = new THREE.Vector3(...s.t);
  camera.position.set(
    look.x + r * Math.cos(el) * Math.cos(az),
    look.y + r * Math.sin(el),
    look.z + r * Math.cos(el) * Math.sin(az),
  );
  camera.lookAt(look);

  // Parts slide between home and exploded positions; the whole car lifts a little.
  for (const [, g] of allParts) {
    g.position.copy(g.userData.home).addScaledVector(g.userData.explode, s.explode);
    g.position.y += 0.5 * s.explode;
  }
  // Canopy lifts away when we go inside.
  parts.canopy.position.y += 1.6 * s.xray;

  // Wheels roll as you scroll while the car is together.
  for (const w of parts.wheels) w.rotation.z = -p * 60 * (1 - s.explode);

  // Fading: focus dims everything except the part being described; x-ray thins the shell.
  const focus = focusAt(p);
  for (const [name, g] of allParts) {
    let f = 1;
    if (focus.amount > 0 && !focus.parts.includes(name)) f = 1 - 0.82 * focus.amount;
    if (name === "body") f *= 1 - 0.9 * s.xray;
    if (name === "canopy") f *= 1 - 0.75 * s.xray;
    setOpacity(g, f);
  }

  renderer.render(scene, camera);

  // Labels.
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  // On phones only the newest label shows, so cards never stack on each other.
  const active = calloutEls.filter((c) => windowAmount(p, c.from, c.to) > 0.5);
  const newest = active[active.length - 1];
  for (const c of calloutEls) {
    const on = active.includes(c) && (!isSmall() || c === newest);
    c.el.classList.toggle("is-visible", on);
    if (!on) continue;
    tmp.copy(c.point);
    named[c.part].localToWorld(tmp);
    tmp.project(camera);
    const x = (tmp.x * 0.5 + 0.5) * w;
    const y = (-tmp.y * 0.5 + 0.5) * h;
    c.el.style.setProperty("--x", `${x}px`);
    c.el.style.setProperty("--y", `${y}px`);
    c.el.classList.toggle("callout--left", x > w * 0.6);
  }
  for (const b of beatEls) b.el?.classList.toggle("is-visible", windowAmount(p, b.from, b.to, 0.001) > 0);
  progressBar.style.transform = `scaleX(${p})`;
  const chapter = [...CHAPTERS].reverse().find(([from]) => p >= from);
  if (chapter && chapterLabel.textContent !== chapter[1]) chapterLabel.textContent = chapter[1];
}

function tick() {
  // Ease towards the scroll position so flicks feel smooth instead of jumpy.
  shown += (target - shown) * 0.09;
  if (Math.abs(target - shown) < 0.0002) shown = target;
  if (shown !== lastRendered) {
    apply(shown);
    lastRendered = shown;
  }
  requestAnimationFrame(tick);
}

window.addEventListener("resize", resize);
resize();

if (reducedMotion) {
  // One still, composed frame; the "Anatomy" list below carries the story in text.
  apply(0);
  document.getElementById("beat-hero").classList.add("is-visible");
} else {
  window.addEventListener("scroll", readScroll, { passive: true });
  readScroll();
  shown = target;
  requestAnimationFrame(tick);
}
document.documentElement.classList.add("is-ready");
