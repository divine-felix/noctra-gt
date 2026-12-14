/*
 * The Noctra GT, built from code.
 *
 * Every part is its own THREE.Group so the scroll timeline can move it on its
 * own: that's what makes the "exploded view" possible. Each part stores:
 *   - home:    where it sits in the assembled car
 *   - explode: how far it travels when the car comes apart
 *
 * Units are roughly metres. +x is the front of the car, +y is up, z is width.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// ---------- Materials ----------
function makeMaterials() {
  return {
    paint: new THREE.MeshPhysicalMaterial({
      color: 0x0c0d10, metalness: 0.55, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x0a0e14, metalness: 0.2, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.82,
    }),
    trim: new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.65, metalness: 0.2 }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.92 }),
    rim: new THREE.MeshStandardMaterial({ color: 0x2a2c31, metalness: 1, roughness: 0.22 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9ea2a8, metalness: 1, roughness: 0.28 }),
    champagne: new THREE.MeshStandardMaterial({ color: 0xc9a46a, metalness: 1, roughness: 0.3 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb46a3c, metalness: 1, roughness: 0.35 }),
    cell: new THREE.MeshStandardMaterial({
      color: 0x1a1c20, metalness: 0.4, roughness: 0.4, emissive: 0xc9a46a, emissiveIntensity: 0.35,
    }),
    lightFront: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e8, emissiveIntensity: 3 }),
    lightRear: new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a1a, emissiveIntensity: 2.2 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x5e3720, roughness: 0.55 }),
    dash: new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.5 }),
  };
}

// ---------- Shapes ----------

// Side silhouette of the lower body, with the two wheel arches cut out.
function bodyProfile() {
  const s = new THREE.Shape();
  s.moveTo(-2.26, 0.42);
  s.lineTo(-1.99, 0.4);
  s.absarc(-1.45, 0.4, 0.54, Math.PI, 0, true); // rear arch (the bevel shrinks it to ~0.46)
  s.lineTo(0.91, 0.4);
  s.absarc(1.45, 0.4, 0.54, Math.PI, 0, true); // front arch
  s.lineTo(2.2, 0.42);
  s.quadraticCurveTo(2.36, 0.46, 2.34, 0.6); // nose
  s.quadraticCurveTo(2.3, 0.75, 2.0, 0.8);
  s.lineTo(0.75, 0.9); // hood
  s.lineTo(-1.6, 0.92); // shoulder line, the cabin sits on this
  s.quadraticCurveTo(-2.12, 0.93, -2.3, 0.82); // rear deck
  s.lineTo(-2.34, 0.6);
  s.quadraticCurveTo(-2.34, 0.45, -2.26, 0.42);
  return s;
}

// Side silhouette of the glass cabin (a panoramic canopy).
function canopyProfile() {
  const s = new THREE.Shape();
  s.moveTo(0.8, 0.88);
  s.quadraticCurveTo(0.25, 1.2, -0.1, 1.27); // windscreen
  s.quadraticCurveTo(-0.45, 1.31, -0.8, 1.25); // roof
  s.quadraticCurveTo(-1.4, 1.1, -1.82, 0.9); // fastback
  s.lineTo(0.8, 0.88);
  return s;
}

// Extrude a side profile across the car's width, centred on z = 0.
function extrudeAcross(shape, width, bevel, segments = 32) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width, curveSegments: segments, bevelEnabled: true,
    bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 6,
  });
  geo.translate(0, 0, -width / 2);
  return geo;
}

// Pinch the geometry inwards near the top and the nose so it doesn't look like a slab.
function sculpt(geo, { topFrom, topTo, topScale, noseFrom = 1.7, noseScale = 0.9 }) {
  const p = geo.attributes.position;
  const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const top = 1 - (1 - topScale) * smooth(topFrom, topTo, y);
    const nose = 1 - (1 - noseScale) * smooth(noseFrom, 2.35, x);
    p.setZ(i, z * top * nose);
  }
  geo.computeVertexNormals();
  return geo;
}

// A canvas texture for the curved dashboard screen.
function screenTexture() {
  if (typeof document === "undefined") return null; // lets us test this file in Node
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, "#0b0d12"); grad.addColorStop(0.5, "#151922"); grad.addColorStop(1, "#0b0d12");
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#f2f1ee"; g.font = "600 96px Inter, sans-serif"; g.fillText("128", 430, 150);
  g.fillStyle = "#8d8f94"; g.font = "400 26px Inter, sans-serif"; g.fillText("km/h", 445, 195);
  g.strokeStyle = "#c9a46a"; g.lineWidth = 6; g.beginPath(); g.arc(160, 128, 80, Math.PI * 0.8, Math.PI * 1.9); g.stroke();
  g.fillStyle = "#c9a46a"; g.fillRect(720, 110, 220, 6);
  g.fillStyle = "#8d8f94"; g.fillText("RANGE 612 KM", 720, 160);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  // The screen is seen from its inside (concave) face, so flip it to keep the text readable.
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = -1;
  return tex;
}

// ---------- Parts ----------
function part(name, home, explode) {
  const g = new THREE.Group();
  g.name = name;
  g.userData.home = new THREE.Vector3(...home);
  g.userData.explode = new THREE.Vector3(...explode);
  g.position.copy(g.userData.home);
  return g;
}

function addMesh(group, geometry, material, { pos = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  group.add(m);
  return m;
}

function buildWheel(M, side, front) {
  const g = part(`wheel-${front ? "front" : "rear"}-${side > 0 ? "right" : "left"}`,
    [front ? 1.45 : -1.45, 0.41, 0.88 * side], [0, 0, 0.75 * side]);
  // Tyre: a torus stretched wide.
  const tyre = addMesh(g, new THREE.TorusGeometry(0.31, 0.1, 24, 72), M.tyre);
  tyre.scale.set(1, 1, 1.3);
  // Rim with five spokes.
  addMesh(g, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 48, 1, true), M.rim, { pos: [0, 0, 0.1 * side], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 5; i++) {
    const spoke = addMesh(g, new THREE.BoxGeometry(0.05, 0.27, 0.04), M.rim, { pos: [0, 0, 0.11 * side] });
    spoke.rotation.z = (i / 5) * Math.PI * 2;
    spoke.translateY(0.14);
  }
  addMesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), M.champagne, { pos: [0, 0, 0.12 * side], rot: [Math.PI / 2, 0, 0] });
  // Brake disc and a champagne caliper behind the spokes.
  addMesh(g, new THREE.CylinderGeometry(0.24, 0.24, 0.025, 48), M.steel, { pos: [0, 0, 0.02 * side], rot: [Math.PI / 2, 0, 0] });
  addMesh(g, new RoundedBoxGeometry(0.16, 0.1, 0.07, 2, 0.02), M.champagne, { pos: [-0.12, 0.17, 0.04 * side], rot: [0, 0, 0.6] });
  return g;
}

function buildMotor(M, front) {
  const x = front ? 1.45 : -1.45;
  const g = part(`motor-${front ? "front" : "rear"}`, [x, 0.41, 0], [front ? 0.9 : -0.9, 0.15, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.17, 0.17, 0.55, 40), M.steel, { rot: [Math.PI / 2, 0, 0] });
  for (const z of [-0.18, 0, 0.18]) {
    addMesh(g, new THREE.TorusGeometry(0.17, 0.018, 12, 48), M.copper, { pos: [0, 0, z] });
  }
  // Half-shafts out to the wheels.
  addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 1.5, 16), M.trim, { rot: [Math.PI / 2, 0, 0] });
  return g;
}

function buildBattery(M) {
  const g = part("battery", [0, 0.26, 0], [0, -0.45, 0]);
  addMesh(g, new RoundedBoxGeometry(1.9, 0.1, 1.5, 2, 0.03), M.steel);
  // 8 × 5 modules with a soft glow on top.
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 5; j++) {
      addMesh(g, new RoundedBoxGeometry(0.2, 0.05, 0.25, 1, 0.015), M.cell, {
        pos: [-0.79 + i * 0.226, 0.07, -0.56 + j * 0.28],
      });
    }
  }
  return g;
}

function buildInterior(M) {
  const g = part("interior", [0, 0, 0], [0, 0.6, 0]);
  // Two sculpted seats.
  for (const z of [-0.38, 0.38]) {
    addMesh(g, new RoundedBoxGeometry(0.5, 0.14, 0.46, 4, 0.06), M.leather, { pos: [-0.35, 0.6, z] });
    addMesh(g, new RoundedBoxGeometry(0.12, 0.58, 0.44, 4, 0.05), M.leather, { pos: [-0.62, 0.88, z], rot: [0, 0, 0.28] });
  }
  // Centre console with three physical dials.
  addMesh(g, new RoundedBoxGeometry(0.9, 0.12, 0.18, 3, 0.04), M.dash, { pos: [0.05, 0.66, 0] });
  for (let i = 0; i < 3; i++) {
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.04, 32), M.champagne, { pos: [0.2 + i * 0.1, 0.74, 0] });
  }
  // Dashboard and the curved screen.
  addMesh(g, new RoundedBoxGeometry(0.3, 0.12, 1.55, 3, 0.05), M.dash, { pos: [0.6, 0.88, 0] });
  const tex = screenTexture();
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: 0xffffff, emissiveIntensity: tex ? 1.1 : 0.2, emissiveMap: tex, side: THREE.DoubleSide,
  });
  const screen = addMesh(g, new THREE.CylinderGeometry(1.4, 1.4, 0.16, 48, 1, true, Math.PI / 2 - 0.5, 1.0), screenMat, { pos: [-0.75, 1.02, 0] });
  screen.name = "screen";
  // Steering wheel (driver on the left).
  const wheel = addMesh(g, new THREE.TorusGeometry(0.16, 0.022, 16, 64), M.dash, { pos: [0.32, 0.95, -0.38], rot: [0, Math.PI / 2, -0.35] });
  wheel.name = "steering";
  addMesh(g, new THREE.CylinderGeometry(0.045, 0.045, 0.05, 24), M.champagne, { pos: [0.32, 0.95, -0.38], rot: [0, 0, Math.PI / 2 - 0.35] });
  return g;
}

export function buildCar() {
  const M = makeMaterials();
  const car = new THREE.Group();
  car.name = "noctra-gt";

  const body = part("body", [0, 0, 0], [0, 1.45, 0]);
  addMesh(body, sculpt(extrudeAcross(bodyProfile(), 1.76, 0.1, 48), { topFrom: 0.75, topTo: 0.95, topScale: 0.93 }), M.paint);
  // Light signatures: a thin bar across the nose and the tail.
  addMesh(body, new RoundedBoxGeometry(0.03, 0.025, 1.5, 2, 0.01), M.lightFront, { pos: [2.29, 0.74, 0] });
  addMesh(body, new RoundedBoxGeometry(0.03, 0.03, 1.6, 2, 0.012), M.lightRear, { pos: [-2.355, 0.76, 0] });
  // Dark sill so the sides don't read as one flat panel.
  addMesh(body, new RoundedBoxGeometry(1.86, 0.06, 1.98, 2, 0.02), M.trim, { pos: [0, 0.37, 0] });

  const canopy = part("canopy", [0, 0, 0], [0, 2.35, 0]);
  addMesh(canopy, sculpt(extrudeAcross(canopyProfile(), 1.36, 0.07, 48), { topFrom: 0.95, topTo: 1.3, topScale: 0.82 }), M.glass);

  const parts = {
    body, canopy,
    battery: buildBattery(M),
    motorFront: buildMotor(M, true),
    motorRear: buildMotor(M, false),
    interior: buildInterior(M),
    wheels: [buildWheel(M, 1, true), buildWheel(M, -1, true), buildWheel(M, 1, false), buildWheel(M, -1, false)],
  };
  for (const p of Object.values(parts).flat()) car.add(p);

  // Every material gets its own copy per part, so parts can fade independently.
  for (const p of Object.values(parts).flat()) {
    p.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.material.userData.baseOpacity = o.material.opacity;
        o.castShadow = true;
      }
    });
  }
  return { car, parts };
}
