/*
 * The whole scroll story lives in this file as plain data.
 *
 * `p` is scroll progress through the film section: 0 = top, 1 = bottom.
 * To change the story (timing, camera angles, text), edit the numbers here;
 * main.js just reads them. No animation library needed.
 */

// Camera and car state at key moments. Values in between are eased.
//   az / el: camera angle around the car in degrees (az 0 = looking at the nose)
//   r:       camera distance
//   t:       the point the camera looks at
//   explode: 0 = assembled car, 1 = fully apart
//   xray:    0 = solid body, 1 = see-through body with the glass lifted off
export const KEYFRAMES = [
  { p: 0.0, az: 38, el: 7, r: 7.4, t: [0.15, 0.62, 0], explode: 0, xray: 0 },
  { p: 0.08, az: 52, el: 8, r: 7.2, t: [0.1, 0.62, 0], explode: 0, xray: 0 },
  { p: 0.26, az: 398, el: 14, r: 7.6, t: [0, 0.65, 0], explode: 0, xray: 0 }, // one full lap
  { p: 0.34, az: 412, el: 20, r: 11, t: [0, 1.7, 0], explode: 1, xray: 0 }, // comes apart
  { p: 0.37, az: 420, el: 16, r: 8.4, t: [0, 2.6, 0], explode: 1, xray: 0 }, // body + canopy
  { p: 0.42, az: 428, el: 18, r: 8.2, t: [0, 2.7, 0], explode: 1, xray: 0 },
  { p: 0.45, az: 445, el: 38, r: 6.2, t: [0, 0.4, 0], explode: 1, xray: 0 }, // battery
  { p: 0.49, az: 452, el: 34, r: 6, t: [0, 0.4, 0], explode: 1, xray: 0 },
  { p: 0.52, az: 478, el: 12, r: 5.4, t: [-2.2, 1.05, 0], explode: 1, xray: 0 }, // rear motor
  { p: 0.56, az: 486, el: 14, r: 5.2, t: [-2.2, 1.05, 0], explode: 1, xray: 0 },
  { p: 0.59, az: 500, el: 10, r: 4.6, t: [-1.45, 0.95, 1.6], explode: 1, xray: 0 }, // rear wheel
  { p: 0.63, az: 506, el: 12, r: 4.4, t: [-1.45, 0.95, 1.6], explode: 1, xray: 0 },
  { p: 0.73, az: 528, el: 8, r: 7.8, t: [0, 0.62, 0], explode: 0, xray: 0 }, // back together
  { p: 0.79, az: 540, el: 24, r: 2.6, t: [0.25, 0.88, 0], explode: 0, xray: 1 }, // inside
  { p: 0.84, az: 552, el: 28, r: 2.1, t: [-0.3, 0.7, 0.2], explode: 0, xray: 1 }, // seats
  { p: 0.88, az: 532, el: 18, r: 1.7, t: [0.3, 0.92, -0.38], explode: 0, xray: 1 }, // steering
  { p: 0.93, az: 545, el: 22, r: 2.0, t: [0.45, 0.9, 0.1], explode: 0, xray: 1 }, // screen + dials
  { p: 0.98, az: 565, el: 9, r: 8.2, t: [0, 0.62, 0], explode: 0, xray: 0 }, // closing shot
  { p: 1.0, az: 568, el: 9, r: 8.2, t: [0, 0.62, 0], explode: 0, xray: 0 },
];

// While a part is "in focus", every other part fades back.
export const FOCUS = [
  { parts: ["body", "canopy"], from: 0.36, to: 0.435 },
  { parts: ["battery"], from: 0.435, to: 0.505 },
  { parts: ["motorFront", "motorRear"], from: 0.505, to: 0.575 },
  { parts: ["wheels"], from: 0.575, to: 0.65 },
];

// Labels pinned to a point on a part. `at` is in that part's own coordinates.
export const CALLOUTS = [
  { part: "body", at: [1.2, 0.86, 0.6], from: 0.37, to: 0.435, n: "01", title: "Body shell",
    text: "A carbon-fibre monocoque under seven layers of paint and clear coat. The whole car weighs 1,190 kg." },
  { part: "canopy", at: [-0.4, 1.25, 0.45], from: 0.38, to: 0.435, n: "02", title: "Glass canopy",
    text: "One piece of UV-cut glass, from the windscreen to the tail." },
  { part: "battery", at: [0.55, 0.1, 0.5], from: 0.445, to: 0.505, n: "03", title: "Battery pack",
    text: "108 kWh across 40 modules, cooled from below. Good for 720 km." },
  { part: "motorRear", at: [0, 0.18, 0.2], from: 0.515, to: 0.575, n: "04", title: "Twin motors",
    text: "One on each axle. 760 hp together, with torque shared 100 times a second." },
  { part: "wheelRearRight", at: [0, 0.32, 0.15], from: 0.59, to: 0.65, n: "05", title: "Wheels and brakes",
    text: "21-inch forged wheels over carbon-ceramic discs and champagne calipers." },
  { part: "interior", at: [-0.35, 0.68, 0.38], from: 0.815, to: 0.858, n: "06", title: "Seats",
    text: "Hand-stitched leather, heated and cooled, shaped from 3D body scans." },
  { part: "interior", at: [0.32, 1.12, -0.38], from: 0.862, to: 0.9, n: "07", title: "Steering",
    text: "A slim wheel with no buttons on it. Just you and the road." },
  { part: "interior", at: [0.62, 1.1, 0.35], from: 0.905, to: 0.95, n: "08", title: "One curved display",
    text: "34 inches of glass that goes fully dark when you just want to drive." },
  { part: "interior", at: [0.3, 0.77, 0], from: 0.915, to: 0.95, n: "09", title: "Three dials",
    text: "Drive mode, volume, climate. Physical, because some things should be." },
];

// Big headlines between the chapters.
export const BEATS = [
  { id: "hero", from: 0, to: 0.09 },
  { id: "angles", from: 0.11, to: 0.25 },
  { id: "apart", from: 0.275, to: 0.345 },
  { id: "together", from: 0.665, to: 0.735 },
  { id: "inside", from: 0.75, to: 0.805 },
  { id: "closing", from: 0.965, to: 1.01 },
];

// ---------- Helpers ----------
const ease = (t) => t * t * (3 - 2 * t); // smoothstep: slow in, slow out
const lerp = (a, b, t) => a + (b - a) * t;

/** Camera and car state for any scroll progress. */
export function stateAt(p) {
  let i = 0;
  while (i < KEYFRAMES.length - 2 && p > KEYFRAMES[i + 1].p) i++;
  const a = KEYFRAMES[i];
  const b = KEYFRAMES[i + 1];
  const t = ease(Math.min(1, Math.max(0, (p - a.p) / (b.p - a.p))));
  return {
    az: lerp(a.az, b.az, t),
    el: lerp(a.el, b.el, t),
    r: lerp(a.r, b.r, t),
    t: a.t.map((v, k) => lerp(v, b.t[k], t)),
    explode: lerp(a.explode, b.explode, t),
    xray: lerp(a.xray, b.xray, t),
  };
}

/** 0 → 1 → 0 bump for a [from, to] window, with soft edges. */
export function windowAmount(p, from, to, edge = 0.012) {
  if (p < from || p > to) return 0;
  return Math.min(1, (p - from) / edge, (to - p) / edge);
}

/** Which part names are in focus right now, and how strongly (0–1). */
export function focusAt(p) {
  for (const f of FOCUS) {
    const amount = windowAmount(p, f.from, f.to, 0.015);
    if (amount > 0) return { parts: f.parts, amount };
  }
  return { parts: [], amount: 0 };
}
