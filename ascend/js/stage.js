// The 3D stage: a low-poly Olympus in a night storm. Five ledges up a mountain;
// the camera climbs one per act. Everything is built in code, no model files.

import * as THREE from '../vendor/three/three.module.min.js';
import { createInk } from './inkpass.js';

const C = {
  ink: 0x0b0920,
  skyTop: 0x130d4d,
  skyMid: 0x2c1f9a,
  skyLow: 0x5a3fd6,
  rock: 0x4436b8,
  rockDark: 0x2c2288,
  marble: 0xdcd6ff,
  marbleShade: 0x8f84e6,
  cloud: 0x4636b5,
  bolt: 0xffe03a,
  boltHot: 0xfff6c2,
  bronze: 0x3fd1a2,
};

const LEDGE_Y = [0, 16, 32, 48, 64];
const LEDGE_X = [-3, 3, 0, -2.5, 0];
const LEDGE_Z = [-1, -7, -13, -19.5, -27]; // each ledge sits on the mountain's front face
const MOUNTAIN_Z = -34;
const CEILING_Y = 84;

// Deterministic random, so the mountain is the same on every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const expoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function noopStage() {
  const f = () => {};
  return { ok: false, setScene: f, fx: f, resize: f, setPaused: f, sleep: f, ready: Promise.resolve() };
}

export function createStage(canvas, { reduced = false, ink: wantInk = true, onProgress = () => {}, episode = 1, sets = {}, cover = '' } = {}) {
  // Episode one is a night storm. Episode two is the morning after, with a second
  // set inside the mountain (the spring). Episode three is a gold afternoon, with
  // a set of its own that arrives as `sets.floor` (see floor.js).
  const day = episode >= 2;
  const ep2 = episode === 2;
  const ep3 = episode >= 3; // the draft of episode four borrows this afternoon until it has a sky of its own
  // What has to arrive before the stage is worth showing: each painting, then
  // the first drawn frame (which is also when the shaders get compiled).
  let wanted = 1;
  let arrived = 0;
  let announce;
  const ready = new Promise((r) => { announce = r; });
  const landed = () => {
    arrived++;
    onProgress(Math.min(1, arrived / wanted));
    if (arrived >= wanted) announce();
  };
  let drawn = false;
  let renderer;
  try {
    // The ink pass draws into its own smoothed buffer and then covers the canvas
    // with one flat sheet, so smoothing the canvas as well would be paid for twice.
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !wantInk, powerPreference: 'high-performance' });
  } catch (err) {
    return noopStage();
  }
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  // How finely to draw. The cost of a frame rises with every pixel, so there is a
  // ceiling on the pixel count as well as on the density: a laptop is drawn as
  // before, and a large monitor gets a picture of about the same size, scaled up,
  // instead of one with three times the pixels. `quality` is lowered further on a
  // device that still cannot keep up. That is remembered for this tab only, so the
  // next episode starts from it but one bad afternoon does not follow the reader.
  const BUDGET = 3.4e6;
  const GFX = 'ascend.gfx';
  let quality = 1;
  let inkAllowed = true;
  try {
    const kept = JSON.parse(sessionStorage.getItem(GFX) || 'null');
    if (kept) {
      quality = Math.min(1, Math.max(0.5, Number(kept.q) || 1));
      inkAllowed = kept.ink !== false;
    }
  } catch (err) { /* private mode, or nothing kept */ }
  const keepGfx = () => {
    try {
      sessionStorage.setItem(GFX, JSON.stringify({ q: quality, ink: Boolean(inkPass) }));
    } catch (err) { /* not kept; it will be found again next time */ }
  };
  const pixelRatio = () => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const densest = Math.min(window.devicePixelRatio || 1, wantInk ? 1.5 : small ? 1.75 : 2);
    return Math.max(0.5, Math.min(densest, Math.sqrt(BUDGET / (w * h))) * quality);
  };
  renderer.setPixelRatio(pixelRatio());
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.skyMid, 50, 260);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 900);

  // ── Toon shading: three hard steps, so shadows have edges like inked art.
  const steps = new Uint8Array([70, 150, 255]);
  const ramp = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
  ramp.needsUpdate = true;
  const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra });
  const flat = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.computeVertexNormals();
    return g;
  };
  const inkMat = new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide });
  inkMat.userData.g = 'skip'; // the ink pass draws its own lines; see inkpass.js
  // Inverted-hull outline: a slightly larger, inside-out black copy behind the mesh.
  // Only drawn when the ink pass is off: the pass draws these lines itself.
  const hulls = [];
  const ink = (mesh, k = 1.07) => {
    const o = new THREE.Mesh(mesh.geometry, inkMat);
    o.scale.setScalar(k);
    mesh.add(o);
    hulls.push(o);
    return mesh;
  };

  // ── Fire, drawn not modelled: a flat card that always faces the camera, with
  // the flame painted on it by a small shader in three flat colours and an ink
  // outline. It changes shape eight times a second, like hand-drawn animation.
  const flameGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const flameTime = { value: 0 };
  const bufferPass = { value: 0 }; // 1 while the ink pass is drawing its buffer
  const FIRE = { rim: 0xff9a1f, body: C.bolt, core: C.boltHot };
  const ROSE_FIRE = { rim: 0xc93a7c, body: 0xff8db4, core: 0xffe6ef }; // the spring's lamps burn in Mnemosyne's colour
  const flame = (seed, pal = FIRE) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: flameTime,
        uBuffer: bufferPass,
        uSeed: { value: seed },
        uInk: { value: new THREE.Color(C.ink) },
        uRim: { value: new THREE.Color(pal.rim) },
        uBody: { value: new THREE.Color(pal.body) },
        uCore: { value: new THREE.Color(pal.core) },
      },
      fog: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mv.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime, uSeed, uBuffer;
        uniform vec3 uInk, uRim, uBody, uCore;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        // Half-width of a teardrop at height y: round at the base, pointed at the top.
        float drop(float y, float w, float top) {
          float u = clamp(y / top, 0.0, 1.0);
          return w * pow(1.0 - u, 0.72) * smoothstep(-0.03, 0.2, u) * step(y, top);
        }
        void main() {
          float t = floor((uTime * 1.5 + uSeed) * 8.0) / 8.0;
          float x = (vUv.x - 0.5) * 2.0;
          float y = vUv.y / 0.72; // the flame fills the lower part of the card; embers use the rest
          float a = noise(vec2(x * 1.9 + uSeed, y * 2.3 - t * 2.6));
          float b = noise(vec2(x * 4.6 - uSeed, y * 4.8 - t * 4.4));
          float sway = ((a - 0.5) * 0.62 + (b - 0.5) * 0.26) * y;
          float lick = (b - 0.5) * 0.3;
          float px = abs(x + sway);
          float body = drop(y + lick, 0.6, 1.0) - px;
          float core = drop(y * 1.15 + lick + 0.02, 0.3, 0.62) - px;
          vec3 col;
          if (core > 0.0) col = uCore;
          else if (body > 0.11) col = uBody;
          else if (body > 0.0) col = uRim;
          else if (body > -0.055 && y < 1.02) col = uInk;
          else {
            // Embers: a few small diamonds that climb and shrink above the flame.
            float lit = 0.0;
            for (int i = 0; i < 4; i++) {
              float fi = float(i);
              float life = fract(t * 0.55 + fi * 0.27 + uSeed * 0.13);
              vec2 c = vec2((hash(vec2(fi, uSeed)) - 0.5) * 0.9 + sin(life * 6.0 + fi) * 0.12, 0.5 + life * 0.5);
              vec2 d = abs(vec2(x, vUv.y) - c);
              lit = max(lit, step(d.x + d.y * 1.4, 0.055 * (1.0 - life)));
            }
            if (lit < 0.5 || uBuffer > 0.5) discard; // embers are too small to block anything
            col = uBody;
          }
          // In the ink pass's buffer the flame only blocks what is behind it.
          if (uBuffer > 0.5) { gl_FragColor = vec4(0.5, 0.5, 1.0, 0.0); return; }
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    mat.userData.g = 'self';
    return new THREE.Mesh(flameGeo, mat);
  };

  const M = {
    rock: toon(C.rock),
    rockDark: toon(C.rockDark),
    marble: toon(C.marble),
    marbleShade: toon(C.marbleShade),
    cloud: toon(C.cloud, { emissive: 0x1a1270 }),
    paveA: toon(0xa398ee),
    paveB: toon(0x7d72d8),
    iron: toon(0x1d1763),
    bronze: toon(C.bronze),
    flame: new THREE.MeshBasicMaterial({ color: C.bolt, fog: false }),
    hot: new THREE.MeshBasicMaterial({ color: C.boltHot, fog: false }),
  };
  M.cloud.userData.g = 'flat';
  const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  const cyl = (rTop, rBot, h, sides, mat) => new THREE.Mesh(flat(new THREE.CylinderGeometry(rTop, rBot, h, sides)), mat);

  // ── Lights
  const hemi = new THREE.HemisphereLight(0x6a5cf0, 0x0a0722, 1.5);
  const moon = new THREE.DirectionalLight(0xcfc8ff, 2.6);
  moon.position.set(-30, 50, 40);
  // A warm rim from the side, so edges catch yellow the way the character art does.
  const rim = new THREE.DirectionalLight(0xffd23a, 1.1);
  rim.position.set(60, 6, -24);
  const flash = new THREE.DirectionalLight(C.boltHot, 0);
  flash.position.set(20, -10, 30);
  scene.add(hemi, moon, rim, flash);

  // ── Sky dome with a vertical gradient, and a `dawn` mix for the ending.
  const skyU = {
    top: { value: new THREE.Color(C.skyTop) },
    mid: { value: new THREE.Color(C.skyMid) },
    low: { value: new THREE.Color(C.skyLow) },
    dawnTop: { value: new THREE.Color(ep3 ? 0x3344c4 : day ? 0x3a2bb0 : 0x2a1d8f) },
    dawnMid: { value: new THREE.Color(ep3 ? 0xf2a65a : day ? 0xe8799f : 0xff9d3c) },
    dawnLow: { value: new THREE.Color(ep3 ? 0xffe7ad : day ? 0xffd9a6 : 0xffe03a) },
    dawn: { value: day ? 1 : 0 },
  };
  // What the fog, the cloud sea and the paintings turn toward as `dawn` rises:
  // gold for episode one's sunrise, rose for episode two's morning.
  const DAWN_FOG = new THREE.Color(ep3 ? 0xe9a465 : day ? 0xe58aa6 : 0xffb347);
  const DAWN_CLOUD = new THREE.Color(ep3 ? 0xffd2a0 : day ? 0xf7b7c9 : 0xffd36b);
  const DAWN_PAINT = ep3 ? [0.95, 0.42, -0.55] : day ? [0.75, 0.32, -0.3] : [1.1, 0.5, -0.7];
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(600, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyU,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 top, mid, low, dawnTop, dawnMid, dawnLow;
        uniform float dawn;
        vec3 grad(vec3 a, vec3 b, vec3 c, float h){
          return h > 0.0 ? mix(b, a, smoothstep(0.0, 0.8, h)) : mix(b, c, smoothstep(0.0, 0.35, -h));
        }
        void main(){
          float h = vDir.y;
          vec3 night = grad(top, mid, low, h);
          vec3 day = grad(dawnTop, dawnMid, dawnLow, h - 0.08);
          gl_FragColor = vec4(mix(night, day, dawn), 1.0);
        }`,
    }),
  );
  scene.add(sky);

  // ── Stars
  {
    const r = rng(11);
    const n = 700;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = r() * Math.PI * 2;
      const v = Math.acos(r() * 0.98);
      const R = 520;
      pos[i * 3] = Math.sin(v) * Math.cos(u) * R;
      pos[i * 3 + 1] = Math.cos(v) * R * 0.9 + 20;
      pos[i * 3 + 2] = Math.sin(v) * Math.sin(u) * R;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf4efff, size: 2, sizeAttenuation: false, fog: false }));
    stars.visible = !day;
    scene.add(stars);
  }

  // Nudge shared vertices by the same amount so low-poly rock stays watertight.
  const crumple = (geo, amt, seed) => {
    const r = rng(seed);
    const p = geo.attributes.position;
    const seen = new Map();
    let top = -Infinity;
    for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > top - 0.01) continue; // leave the apex ring alone
      const key = p.getX(i).toFixed(2) + ',' + p.getY(i).toFixed(2) + ',' + p.getZ(i).toFixed(2);
      if (!seen.has(key)) seen.set(key, [(r() - 0.5) * amt, (r() - 0.5) * amt * 0.6, (r() - 0.5) * amt]);
      const d = seen.get(key);
      p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
    }
    return geo;
  };

  // ── The mountain: one big mass, then crags around it for a broken silhouette.
  const world = new THREE.Group();
  scene.add(world);
  {
    const r = rng(7);
    const jitter = (geo, amt) => {
      const p = geo.attributes.position;
      const seen = new Map();
      for (let i = 0; i < p.count; i++) {
        const key = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
        if (!seen.has(key)) seen.set(key, [(r() - 0.5) * amt, (r() - 0.5) * amt * 0.5, (r() - 0.5) * amt]);
        const d = seen.get(key);
        p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
      }
      return geo;
    };
    const mass = new THREE.Mesh(flat(jitter(new THREE.ConeGeometry(58, 150, 9, 7), 3.5)), M.rockDark);
    mass.position.set(0, -5, MOUNTAIN_Z);
    world.add(mass);
    for (let i = 0; i < 26; i++) {
      const h = 18 + r() * 60;
      const crag = new THREE.Mesh(flat(jitter(new THREE.ConeGeometry(5 + r() * 12, h, 5, 3), 4)), r() > 0.5 ? M.rock : M.rockDark);
      const a = r() * Math.PI * 2;
      const d = 34 + r() * 60;
      const cx = Math.cos(a) * d * 1.5;
      const cz = MOUNTAIN_Z - 10 + Math.sin(a) * d * 0.7;
      if (Math.abs(cx) < 38 && cz > MOUNTAIN_Z) continue; // keep the view of the ledges clear
      crag.position.set(cx, -10 + h / 2 + r() * 14, cz);
      crag.rotation.set((r() - 0.5) * 0.25, r() * 3, (r() - 0.5) * 0.25);
      world.add(crag);
    }
  }

  // ── Parts
  // A fluted shaft: a star in plan, so every flute catches a line of ink, with
  // the slight swelling toward the middle that real columns have.
  const fluted = (rTop, rBot, h, flutes = 9, depth = 0.88) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, flutes * 2, 4);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      if (Math.hypot(x, z) < 1e-6) continue; // the centre of each end
      const k = Math.round((Math.atan2(z, x) / (Math.PI * 2)) * flutes * 2);
      const up = p.getY(i) / h + 0.5;
      const s = (k % 2 === 0 ? 1 : depth) * (1 + 0.05 * Math.sin(Math.PI * Math.min(1, up * 1.2)));
      p.setX(i, x * s);
      p.setZ(i, z * s);
    }
    return flat(g);
  };
  // Doric, more or less: plinth, two base rings, fluted shaft, neck, flared capital, square slab.
  // The top of the slab is at h + 0.79.
  const column = (h = 6, rad = 0.5) => {
    const g = new THREE.Group();
    const add = (m, y) => { m.position.y = y; g.add(m); };
    add(ink(box(rad * 3.1, 0.24, rad * 3.1, M.marbleShade), 1.06), 0.12);
    add(ink(cyl(rad * 1.3, rad * 1.42, 0.22, 12, M.marble), 1.05), 0.35);
    add(cyl(rad * 1.12, rad * 1.12, 0.12, 12, M.marbleShade), 0.52);
    const shaftH = h - 0.55;
    add(ink(new THREE.Mesh(fluted(rad * 0.82, rad, shaftH), M.marble), 1.05), 0.58 + shaftH / 2);
    add(cyl(rad * 0.9, rad * 0.9, 0.12, 12, M.marbleShade), h + 0.09);
    add(ink(cyl(rad * 1.45, rad * 0.9, 0.34, 12, M.marble), 1.05), h + 0.32);
    add(ink(box(rad * 3.05, 0.3, rad * 3.05, M.marble), 1.06), h + 0.64);
    return g;
  };
  const flames = [];
  // `own` gives the brazier a light of its own. The mountain's fires share two
  // between them instead (see fireLights).
  const brazier = (pal = FIRE, own = false) => {
    const g = new THREE.Group();
    // A tripod: three splayed iron legs, a brace ring, and a shallow bowl with a rim.
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const leg = cyl(0.07, 0.1, 2.15, 5, M.iron);
      leg.position.set(Math.cos(a) * 0.36, 1.02, Math.sin(a) * 0.36);
      leg.rotation.set(0, -a, 0.2);
      g.add(leg);
    }
    const brace = cyl(0.34, 0.34, 0.08, 8, M.iron);
    brace.position.y = 0.95;
    const bowl = ink(new THREE.Mesh(flat(new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.42, 0.02), new THREE.Vector2(0.8, 0.3), new THREE.Vector2(0.95, 0.52), new THREE.Vector2(0.84, 0.58), new THREE.Vector2(0, 0.5),
    ], 9)), M.marbleShade), 1.08);
    bowl.position.y = 1.92;
    const seed = flames.length * 1.7 + 0.4;
    const fire = flame(seed, pal);
    fire.scale.set(2, 3.1, 1);
    fire.position.y = 2.32;
    g.add(brace, bowl, fire);
    let light = null;
    if (own) {
      light = new THREE.PointLight(pal.body, 26, 26, 1.8);
      light.position.y = 3.2;
      g.add(light);
    }
    flames.push({ light, seed, at: g });
    return g;
  };
  // A triangular gable: a three-sided prism turned to face the camera.
  const pediment = (width, height, depth, mat, outline = true) => {
    const r = width / Math.sqrt(3);
    const squash = height / (1.5 * r);
    const m = new THREE.Mesh(flat(new THREE.CylinderGeometry(r, r, depth, 3)), mat);
    if (outline) ink(m, 1.05);
    m.rotation.x = -Math.PI / 2;
    m.scale.z = squash;
    m.userData.rise = (r / 2) * squash; // how far the base sits below the mesh origin
    return m;
  };
  const ledge = (i, radius = 11, sides = 7, depth = 11) => {
    const g = new THREE.Group();
    g.position.set(LEDGE_X[i], LEDGE_Y[i], LEDGE_Z[i]);
    const slab = ink(new THREE.Mesh(flat(new THREE.CylinderGeometry(radius, radius * 0.94, 0.7, sides)), M.marbleShade), 1.02);
    slab.position.y = -0.35;
    // The rock under each ledge leans back into the mountain, so the front of
    // the slab juts out thin and nothing on the ledge below pokes up into it.
    const under = new THREE.Mesh(flat(crumple(new THREE.ConeGeometry(radius * 0.8, depth, sides, 2), radius * 0.14, 40 + i)), M.rock);
    under.rotation.x = Math.PI;
    under.position.set(0, -depth / 2 - 0.6, -radius * 0.42);
    const bridge = new THREE.Mesh(flat(new THREE.BoxGeometry(radius * 1.3, 6, 30)), M.rockDark);
    bridge.position.set(0, -3.6, -17);
    g.add(slab, under, bridge);
    world.add(g);
    return g;
  };
  const place = (parent, obj, x, y, z, ry = 0) => {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    parent.add(obj);
    return obj;
  };

  // Ledge 1: the terrace where Zeus receives you.
  const L1 = ledge(0);
  {
    const Z = -2.2;
    // Three steps up to the colonnade.
    const RISE = 0.26;
    [[18.4, 5], [17.5, 4.2], [16.6, 3.4]].forEach(([w, d], i) => {
      place(L1, ink(box(w, RISE, d, i === 2 ? M.marble : M.marbleShade), 1.012), 0, RISE * (i + 0.5), Z);
    });
    const floor = RISE * 3;
    const H = 8;
    for (const x of [-6.6, -2.6, 2.6, 6.6]) place(L1, column(H, 0.62), x, floor, Z);
    // What the columns carry: beam, a frieze with its row of blocks, and an overhanging cornice.
    const y0 = floor + H + 0.79;
    place(L1, ink(box(15.9, 0.56, 1.9, M.marble), 1.03), 0, y0 + 0.28, Z);
    place(L1, box(16.2, 0.1, 2.06, M.marbleShade), 0, y0 + 0.61, Z);
    place(L1, ink(box(15.7, 0.72, 1.8, M.marbleShade), 1.03), 0, y0 + 1.02, Z);
    for (let i = 0; i < 12; i++) place(L1, box(0.46, 0.72, 0.16, M.marble), -7.15 + i * 1.3, y0 + 1.02, Z + 0.93);
    place(L1, ink(box(17, 0.3, 2.6, M.marble), 1.03), 0, y0 + 1.53, Z);
    // The gable, its darker recessed face, a gold disc, and a finial on each corner.
    const roof = y0 + 1.68;
    const gable = pediment(17, 3.1, 2.3, M.marble);
    place(L1, gable, 0, roof + gable.userData.rise, Z);
    const face = pediment(12.6, 2.1, 0.2, M.marbleShade, false);
    place(L1, face, 0, roof + 0.32 + face.userData.rise, Z + 1.12);
    const disc = cyl(0.6, 0.6, 0.12, 10, M.flame);
    disc.rotation.x = Math.PI / 2;
    place(L1, disc, 0, roof + 1.05, Z + 1.3);
    for (const [x, y, s] of [[0, 3.1, 0.6], [-8.3, 0, 0.7], [8.3, 0, 0.7]]) {
      const finial = ink(new THREE.Mesh(flat(new THREE.OctahedronGeometry(0.42, 0)), M.marble), 1.12);
      finial.scale.set(s, s * 1.7, s);
      place(L1, finial, x, roof + y + 0.55 * s, Z);
    }
    // A paved court in front, in two tones.
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      place(L1, box(2.08, 0.07, 1.58, (i + j) % 2 ? M.paveA : M.paveB), -5.5 + i * 2.2, 0.035, 1.3 + j * 1.7);
    }
  }
  place(L1, brazier(), -4.6, 0, 2.6);
  place(L1, brazier(), 4.6, 0, 2.6);

  // Ledge 2: the workshop's doorstep.
  const L2 = ledge(1);
  {
    const plinth = ink(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 2.6), M.marble), 1.06);
    place(L2, plinth, -4.2, 0.55, -1.2, 0.3);
    const anvilBase = ink(new THREE.Mesh(flat(new THREE.CylinderGeometry(0.7, 1, 1.3, 6)), M.rockDark), 1.1);
    place(L2, anvilBase, 4.6, 0.65, -2.4);
    const anvilTop = ink(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 1.1), M.bronze), 1.1);
    place(L2, anvilTop, 4.6, 1.65, -2.4, 0.2);
    const broken = column(3.2, 0.6);
    place(L2, broken, 6.8, 0, -3);
    place(L2, column(8, 0.6), -7, 0, -3);
    place(L2, brazier(), 1.4, 0, -3.4);
  }

  // Ledge 3: the building plot. Holds the absurd temple and, later, the shrine.
  const L3 = ledge(2, 19.5, 9);
  const GRID = 20;
  const STEP = 1.3; // gap between temple columns
  const temple = new THREE.Group();
  const colGeo = flat(new THREE.CylinderGeometry(0.3, 0.36, 5, 12)); // round enough that four hundred of them stay clean of crease lines
  const cols = new THREE.InstancedMesh(colGeo, M.marble, GRID * GRID);
  const colInk = new THREE.InstancedMesh(colGeo, inkMat, GRID * GRID);
  cols.frustumCulled = colInk.frustumCulled = false;
  const colHome = [];
  for (let i = 0; i < GRID * GRID; i++) {
    const gx = i % GRID;
    const gz = Math.floor(i / GRID);
    colHome.push([(gx - (GRID - 1) / 2) * STEP, (gz - (GRID - 1) / 2) * STEP - 3]);
  }
  const makeTower = () => {
    const tower = new THREE.Group();
    const shaft = ink(new THREE.Mesh(flat(new THREE.CylinderGeometry(1.1, 1.8, 10, 8)), M.marble), 1.06);
    shaft.position.y = 5;
    const lamp = new THREE.Mesh(flat(new THREE.CylinderGeometry(1.2, 1.2, 1.7, 8)), M.flame);
    lamp.position.y = 10.8;
    const hat = ink(new THREE.Mesh(flat(new THREE.ConeGeometry(1.9, 1.9, 8)), M.rockDark), 1.08);
    hat.position.y = 12.6;
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(5.5, 46, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: C.bolt, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
    );
    beam.geometry.translate(0, -23, 0);
    beam.rotation.z = Math.PI / 2;
    const pivot = new THREE.Group();
    pivot.position.y = 10.8;
    pivot.add(beam);
    tower.add(shaft, lamp, hat, pivot);
    tower.userData.pivot = pivot;
    return tower;
  };
  const tower = makeTower();
  tower.position.set(15.6, 0, 3);
  temple.add(cols, colInk, tower);
  temple.visible = false;
  L3.add(temple);

  const makeShrine = (s = 1) => {
    const g = new THREE.Group();
    const floor = ink(new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.5, 5), M.marbleShade), 1.04);
    floor.position.y = 0.25;
    g.add(floor);
    for (const [x, z] of [[-2.6, 2], [2.6, 2], [-2.6, -2], [2.6, -2]]) place(g, column(3.6, 0.34), x, 0.5, z);
    const back = ink(new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.8, 0.4), M.marble), 1.04);
    back.position.set(0, 2.5, -2);
    const beam = ink(new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, 5.6), M.marble), 1.04);
    beam.position.y = 5.05;
    const top = pediment(7.4, 2.2, 5.8, M.rock);
    top.position.y = 5.3 + top.userData.rise;
    g.add(back, beam, top);
    g.scale.setScalar(s);
    return g;
  };
  const shrine = makeShrine(1.25);
  shrine.position.set(0, 0, -3);
  shrine.visible = false;
  L3.add(shrine);

  // Episode two, on the same plot: the lighthouse Talos adds to the shrine, the
  // seal that is set around it, and the light of Mnemosyne putting it back.
  let beacon = null;
  let sealRing = null;
  let sealMark = null;
  let mend = null;
  let sweep = null;
  let guess = null;
  let echo = null;
  const PLOT_Z = 8; // in episode two the shrine stands forward, clear of the ledge above
  if (ep2) {
    beacon = makeTower();
    beacon.position.set(0, 0, PLOT_Z);
    beacon.scale.set(1.3, 0.01, 1.3);
    beacon.visible = false;
    const roseMat = new THREE.MeshBasicMaterial({ color: 0xff6fa3, side: THREE.DoubleSide, fog: false });
    sealRing = new THREE.Mesh(new THREE.RingGeometry(7.6, 8.5, 9), roseMat);
    sealRing.rotation.x = -Math.PI / 2;
    sealRing.position.set(0, 0.1, PLOT_Z);
    sealRing.visible = false;
    mend = new THREE.PointLight(0xff8db4, 0, 60, 1.4);
    mend.position.set(0, 9, PLOT_Z + 6);
    // The same seal, small, pressed into the gable like wax.
    sealMark = new THREE.Mesh(new THREE.CircleGeometry(0.95, 9), roseMat);
    sealMark.position.set(0, 1.25 * 6.1, PLOT_Z + 1.25 * 2.9 + 0.08);
    sealMark.visible = false;
    // A second ring, seen only while Talos goes back to the seal: it drops from the
    // lantern to the ground and takes the lighthouse down with it.
    sweep = new THREE.Mesh(sealRing.geometry, roseMat);
    sweep.rotation.x = -Math.PI / 2;
    sweep.position.set(0, 0.1, PLOT_Z);
    sweep.visible = false;

    // What Talos builds from the tablet alone when nothing was sealed. Near enough to
    // be the same shrine and plainly not it: seven columns, each a little shorter
    // than the last, and a roof that follows them downhill.
    guess = new THREE.Group();
    guess.userData.parts = [];
    const part = (obj, at) => {
      obj.userData.at = at;
      obj.userData.y = obj.position.y;
      obj.visible = false;
      guess.userData.parts.push(obj);
      guess.add(obj);
    };
    const gFloor = ink(new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.5, 5), M.marbleShade), 1.04);
    gFloor.position.y = 0.25;
    part(gFloor, 0);
    for (let i = 0; i < 7; i++) {
      const c = column(4.0 - i * 0.13, 0.3);
      c.position.set(-3.6 + i * 1.2, 0.5, 2);
      part(c, 260 + i * 190);
    }
    const LEAN = -0.108;
    const gBeam = ink(new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.5, 5.6), M.marble), 1.04);
    gBeam.position.set(0, 4.36, 0);
    gBeam.rotation.z = LEAN;
    part(gBeam, 1700);
    const gTop = pediment(9.6, 2.2, 5.8, M.rock);
    gTop.position.set(0.1, 4.62 + gTop.userData.rise, 0);
    gTop.rotation.z = LEAN * 1.25;
    part(gTop, 1980);
    guess.scale.setScalar(1.25);
    guess.position.set(0, 0, PLOT_Z);
    guess.visible = false;

    // The tablet's twin. Mnemosyne sets it beside the work, so Talos reads it here
    // and never has to go down to the spring.
    echo = new THREE.Group();
    const eBase = ink(box(2.3, 0.5, 1.1, M.marbleShade), 1.04);
    eBase.position.y = 0.25;
    const eSlab = ink(box(1.7, 2.5, 0.32, toon(0x2a2090)), 1.05);
    eSlab.position.y = 1.75;
    const eCap = pediment(2.0, 0.45, 0.4, M.marbleShade);
    eCap.position.y = 3.0 + eCap.userData.rise;
    echo.add(eBase, eSlab, eCap);
    const eLine = new THREE.BoxGeometry(1, 0.1, 0.05).translate(0.5, 0, 0);
    for (const [w, y] of [[1.2, 0.8], [0.75, 0.55], [1.25, 0.15], [0.95, -0.1], [1.15, -0.5], [0.6, -0.75]]) {
      const m = new THREE.Mesh(eLine, M.flame);
      m.position.set(-0.64, 1.75 + y, 0.18);
      m.scale.x = w;
      echo.add(m);
    }
    const eRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 9), roseMat);
    eRing.rotation.x = -Math.PI / 2;
    eRing.position.y = 0.06;
    echo.add(eRing);
    echo.position.set(4.9, 0, PLOT_Z + 5.2);
    echo.rotation.y = -0.95;
    echo.scale.setScalar(1.3);
    echo.visible = false;
    L3.add(beacon, sealRing, sealMark, sweep, guess, echo, mend);
  }

  // Ledge 4: near the summit. The shrine again, and the untested sundial.
  const L4 = ledge(3, 11, 7, 6); // shallow, so it clears the temple below
  place(L4, makeShrine(0.8), 5.2, 0, -3.2, -0.35);
  {
    const dial = new THREE.Group();
    const post = ink(new THREE.Mesh(flat(new THREE.CylinderGeometry(0.5, 0.75, 1.4, 7)), M.marbleShade), 1.1);
    post.position.y = 0.7;
    const face = ink(new THREE.Mesh(flat(new THREE.CylinderGeometry(1.5, 1.5, 0.22, 12)), M.marble), 1.08);
    face.position.y = 1.5;
    const gShape = new THREE.Shape();
    gShape.moveTo(-0.9, 0);
    gShape.lineTo(0.9, 0);
    gShape.lineTo(0.9, 1.15);
    gShape.closePath();
    const gnomon = ink(new THREE.Mesh(new THREE.ExtrudeGeometry(gShape, { depth: 0.14, bevelEnabled: false }), M.bronze), 1.12);
    gnomon.position.set(0, 1.6, -0.07);
    dial.add(post, face, gnomon);
    place(L4, dial, -4.4, 0, -0.8, 0.5);
  }
  place(L4, column(8, 0.6), -7.4, 0, -3);
  place(L4, brazier(), 0.4, 0, -4);

  // Ledge 5: the summit and the gate.
  const L5 = ledge(4, 10, 7);
  const gate = new THREE.Group();
  {
    place(gate, column(11, 0.7), -3.4, 0, 0);
    place(gate, column(11, 0.7), 3.4, 0, 0);
    const lintel = ink(new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.1, 2.2), M.marble), 1.04);
    lintel.position.y = 12.3;
    const ped = pediment(10.6, 2.8, 2.3, M.marbleShade);
    ped.position.y = 12.85 + ped.userData.rise;
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 11),
      new THREE.MeshBasicMaterial({ color: C.bolt, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
    );
    glow.position.y = 6.2;
    // The beam: once the gate opens, a column of light from the threshold to
    // past the top of the sky, so it never ends inside the picture.
    const beamMat = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 720).translate(0, 360, 0), beamMat(C.bolt));
    const heart = new THREE.Mesh(new THREE.PlaneGeometry(2, 720).translate(0, 360, 0), beamMat(C.boltHot));
    shaft.position.y = heart.position.y = 0.8;
    heart.position.z = 0.05;
    shaft.frustumCulled = heart.frustumCulled = false;
    gate.add(lintel, ped, glow, shaft, heart);
    gate.userData.glow = glow;
    gate.userData.beam = [shaft, heart];
  }
  place(L5, gate, 0, 0, -3);
  place(L5, brazier(), -5.4, 0, 0.4);
  place(L5, brazier(), 5.4, 0, 0.4);

  // ── Clouds: a sea below the first ledge and a ceiling above the summit.
  const blob = flat(new THREE.IcosahedronGeometry(1, 1));
  const makeClouds = (count, y, spreadX, zFrom, zTo, seed, keepClear) => {
    const r = rng(seed);
    const mesh = new THREE.InstancedMesh(blob, M.cloud, count);
    mesh.frustumCulled = false;
    const items = [];
    for (let i = 0; i < count; i++) {
      let x = (r() - 0.5) * spreadX;
      const z = zFrom + r() * (zTo - zFrom);
      if (keepClear && Math.abs(x) < keepClear && z > -30) x += Math.sign(x || 1) * keepClear;
      items.push({ x, y: y + (r() - 0.5) * 5, z, sx: 10 + r() * 20, sy: 2.4 + r() * 3.4, sz: 9 + r() * 16, v: 0.25 + r() * 0.55, rot: r() * 6 });
    }
    scene.add(mesh);
    return { mesh, items, spreadX };
  };
  const sea = makeClouds(150, -9, 420, -230, 40, 3, 0);
  const ceiling = makeClouds(90, CEILING_Y, 340, -200, 70, 5, 0);

  // ── Painted layers: a far mountain range and banks of storm cloud, drawn in
  // the same ink as the characters and hung behind the 3D as flat sheets.
  const painted = [];
  {
    const loader = new THREE.TextureLoader();
    const sheet = (file, w, h, x, y, z, { repeat = 1, flip = false, drift = 0, opacity = 1 } = {}) => {
      wanted++;
      const map = loader.load('assets/img/' + file, landed, undefined, landed); // a painting that fails still counts
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.MirroredRepeatWrapping;
      map.repeat.x = flip ? -repeat : repeat;
      const mat = new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, fog: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w * repeat, h), mat);
      m.position.set(x, y, z);
      m.renderOrder = -1;
      scene.add(m);
      painted.push({ m, mat, x, drift });
      return m;
    };
    // The range repeats mirrored three times across, so its ends always meet.
    // Its summits stay below the third ledge, so the climb leaves it behind.
    sheet('bg-peaks.webp', 330, 186, 0, -12, -215, { repeat: 3 });
    // Cloud banks are long mirrored bands too, so no sheet ever ends in view.
    // The storm (with its lightning) stays low; the banks higher up are quiet.
    sheet('bg-clouds.webp', 260, 146, -40, -22, -185, { repeat: 3, drift: 0.5 });
    sheet('bg-clouds-calm.webp', 200, 112, 70, 56, -165, { repeat: 3, drift: 0.8, flip: true });
    sheet('bg-clouds-calm.webp', 230, 129, -50, 104, -150, { repeat: 3, drift: 1.1 });
  }
  const dummy = new THREE.Object3D();
  // part: 0..1, how far the summit's beam has burned a gap through the layer.
  // A cloud at or in front of the beam shrinks as it drifts toward the beam's
  // column and grows back on the far side, so it never cuts across the light.
  const BEAM_Z = LEDGE_Z[4] - 3;
  const layCloud = (layer, t, part = 0) => {
    const half = layer.spreadX / 2;
    layer.items.forEach((c, i) => {
      let x = c.x + t * c.v;
      x = ((((x + half) % layer.spreadX) + layer.spreadX) % layer.spreadX) - half;
      let k = 1;
      if (part > 0) {
        const reach = Math.max(c.sx, c.sz);
        if (c.z + reach > BEAM_Z - 3) k = 1 + (Math.min(1, Math.max(0, (Math.abs(x) - 7) / reach)) - 1) * part;
      }
      dummy.position.set(x, c.y, c.z);
      dummy.rotation.set(0, c.rot, 0);
      dummy.scale.set(c.sx * k, c.sy * k, c.sz * k);
      dummy.updateMatrix();
      layer.mesh.setMatrixAt(i, dummy.matrix);
    });
    layer.mesh.instanceMatrix.needsUpdate = true;
  };
  for (const l of [sea, ceiling]) layCloud(l, 0);

  // ── Episode two's second set: the spring of memory, in a cavern inside the
  // mountain. It is built far below everything else and the camera cuts to it.
  const CAVE_Y = -400;
  const POOL_Z = -12;
  const WALL_Z = -30;
  const cave = ep2 ? buildCave() : null;

  // ── Episode three's set: Athena's drawing floor. It stands on its own above
  // the clouds, with the mountain put away while the camera is there.
  const agora = sets.floor
    ? sets.floor({ M, toon, box, cyl, ink, flat, column, pediment, crumple, makeTower, makeShrine, rng, expoOut, reduced, portrait: () => camera.aspect < 0.8 })
    : null;
  if (agora) scene.add(agora.g);
  if (ep3) {
    // Afternoon sun: a warm key light and a cool one from behind.
    moon.color.setHex(0xfff0d0);
    rim.color.setHex(0x9dbcff);
  }
  function buildCave() {
    const g = new THREE.Group();
    g.position.y = CAVE_Y;
    g.visible = false;
    scene.add(g);
    const r = rng(91);

    // The dark all round: the inside of a drum, so nothing outside shows.
    const drumMat = new THREE.MeshBasicMaterial({ color: 0x0d0830, side: THREE.BackSide, fog: false });
    drumMat.userData.g = 'flat';
    place(g, new THREE.Mesh(new THREE.CylinderGeometry(130, 130, 200, 14, 1), drumMat), 0, 60, 0);
    place(g, new THREE.Mesh(flat(new THREE.CylinderGeometry(80, 80, 1, 11)), M.rockDark), 0, -0.5, 0);

    // Rock standing round the sides and back, and hanging from the roof.
    for (let i = 0; i < 20; i++) {
      const a = Math.PI * (1.04 + 0.92 * (i / 19)); // left, round the back, to the right
      const R = 40 + r() * 16;
      const h = 44 + r() * 50;
      const crag = new THREE.Mesh(flat(crumple(new THREE.ConeGeometry(9 + r() * 10, h, 6, 3), 4, 300 + i)), r() > 0.5 ? M.rock : M.rockDark);
      place(g, crag, Math.cos(a) * R * 1.15, h / 2 - 5, -14 + Math.sin(a) * R * 0.75, r() * 3);
    }
    for (let i = 0; i < 26; i++) {
      const h = 11 + r() * 17;
      const x = (8 + r() * 26) * (i % 2 ? 1 : -1);
      const fang = new THREE.Mesh(flat(crumple(new THREE.ConeGeometry(1.3 + r() * 1.9, h, 5, 2), 0.7, 400 + i)), i % 3 ? M.rockDark : M.rock);
      fang.rotation.x = Math.PI;
      place(g, fang, x, 31 - h / 2, -27 + r() * 31);
      fang.rotation.y = r() * 3;
    }

    // The spring: a round pool with a stone rim, lit from inside.
    const waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: flameTime,
        uDeep: { value: new THREE.Color(0x1a1266) },
        uMid: { value: new THREE.Color(0xe0588f) },
        uHot: { value: new THREE.Color(0xffdbe8) },
      },
      fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        uniform vec3 uDeep, uMid, uHot;
        void main() {
          // Rings spreading from where the water rises, redrawn eight times a second.
          vec2 p = vUv - 0.5;
          float d = length(p) * 2.0;
          float t = floor(uTime * 8.0) / 8.0;
          float a = atan(p.y, p.x);
          float ring = sin(d * 19.0 - t * 2.2 + sin(a * 3.0 + t * 0.7) * 0.5);
          vec3 col = uDeep;
          if (ring > 0.62) col = uMid;
          if (ring > 0.95 && d < 0.8) col = uHot;
          if (d < 0.13 + 0.02 * sin(t * 5.0)) col = uHot;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    waterMat.userData.g = 'flat';
    const water = new THREE.Mesh(new THREE.CircleGeometry(8.6, 30), waterMat);
    water.rotation.x = -Math.PI / 2;
    place(g, water, 0, 0.16, POOL_Z);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const stone = ink(box(3.5, 0.78 + (i % 3) * 0.1, 1.5, i % 2 ? M.marble : M.marbleShade), 1.05);
      place(g, stone, Math.cos(a) * 9.1, 0.38, POOL_Z + Math.sin(a) * 9.1, Math.PI / 2 - a);
    }
    const poolLight = new THREE.PointLight(0xff8db4, 46, 60, 1.5);
    place(g, poolLight, 0, 4, POOL_Z);
    // A shaft of light standing in the pool, so the eye goes to it.
    const shaftMat = new THREE.MeshBasicMaterial({ color: 0xff8db4, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 60).translate(0, 30, 0), shaftMat);
    const shaftCore = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 60).translate(0, 30, 0), shaftMat);
    place(g, shaft, 0, 0.2, POOL_Z);
    place(g, shaftCore, 0, 0.2, POOL_Z + 0.05);

    // The archive: a wall of shelves behind the pool, every pigeonhole full of scrolls.
    const BAYS = 12;
    const ROWS = 15;
    const BAY_W = 5.6;
    const ROW_H = 2.5;
    const W = BAYS * BAY_W;
    place(g, box(W + 2, ROWS * ROW_H + 2, 0.5, M.iron), 0, (ROWS * ROW_H) / 2, WALL_Z - 1);
    for (let k = 0; k <= ROWS; k++) place(g, box(W + 1.2, 0.3, 1.9, M.marbleShade), 0, k * ROW_H + 0.15, WALL_Z);
    for (let k = 0; k <= BAYS; k++) place(g, box(0.42, ROWS * ROW_H, 2, M.marble), -W / 2 + k * BAY_W, (ROWS * ROW_H) / 2, WALL_Z + 0.05);
    const PER = 5; // scrolls side by side in one pigeonhole
    const MINE = { bay: 6, row: 5, slot: 2 }; // the pigeonhole kept empty for the reader
    const scrollGeo = flat(new THREE.CylinderGeometry(0.44, 0.44, 1.7, 9)).rotateX(Math.PI / 2);
    const scrolls = new THREE.InstancedMesh(scrollGeo, toon(0xffffff), BAYS * ROWS * PER * 2);
    // Kept dim, so the wall sits back behind the pool and the people in front of it.
    const tints = [0x8f84e6, 0x8f84e6, 0x7d72d8, 0x7d72d8, 0x6a5fcb, 0xa79bea, 0xc9c0ff, 0xd9709b];
    const tint = new THREE.Color();
    let n = 0;
    for (let b = 0; b < BAYS; b++) for (let row = 0; row < ROWS; row++) {
      const own = b === MINE.bay && row === MINE.row;
      for (let layer = 0; layer < 2; layer++) for (let s = 0; s < PER - layer; s++) {
        if (own || r() < (layer ? 0.55 : 0.1)) continue;
        dummy.position.set(-W / 2 + b * BAY_W + 0.95 + s * 0.93 + layer * 0.46, row * ROW_H + 0.75 + layer * 0.8, WALL_Z + 0.25 + r() * 0.3);
        dummy.rotation.set(0, 0, r() * 2);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        scrolls.setMatrixAt(n, dummy.matrix);
        scrolls.setColorAt(n, tint.setHex(tints[Math.floor(r() * tints.length)]));
        n++;
      }
    }
    scrolls.count = n;
    scrolls.frustumCulled = false;
    g.add(scrolls);
    // The reader's own scroll: lit, and set in its place at the end.
    const mine = new THREE.Group();
    const mineScroll = new THREE.Mesh(scrollGeo, M.flame);
    mineScroll.scale.setScalar(1.25);
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 20),
      new THREE.MeshBasicMaterial({ color: C.bolt, transparent: true, opacity: 0.55, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
    );
    halo.position.z = 1;
    const mineLight = new THREE.PointLight(C.bolt, 0, 34, 1.5);
    mineLight.position.z = 3;
    mine.add(mineScroll, halo, mineLight);
    mine.visible = false;
    place(g, mine, -W / 2 + MINE.bay * BAY_W + 0.95 + MINE.slot * 0.93, MINE.row * ROW_H + 0.85, WALL_Z + 0.5);

    // Two great columns and two lamps to frame it.
    for (const x of [-15.5, 15.5]) place(g, column(22, 1.25), x, 0, -21);
    place(g, brazier(ROSE_FIRE, true), -10.5, 0, -2.6);
    place(g, brazier(ROSE_FIRE, true), 10.5, 0, -2.6);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      place(g, box(2.5, 0.07, 1.9, (i + j) % 2 ? M.paveA : M.paveB), -5.2 + i * 2.6, 0.035, 2.2 + j * 2);
    }

    // The tablet, on its plinth across the pool, in front of the shelves.
    const TAB_Z = -24.6;
    const TAB_Y = 1.7; // the top of the plinth
    place(g, ink(box(6.4, 0.5, 3.6, M.marbleShade), 1.03), 0, 0.25, TAB_Z);
    place(g, ink(box(4.8, TAB_Y - 0.5, 2.6, M.marble), 1.04), 0, 0.5 + (TAB_Y - 0.5) / 2, TAB_Z);
    // Dark stone, so what is carved on it shows as light.
    const slate = toon(0x2a2090);
    const slab = new THREE.Group();
    slab.add(ink(box(3.4, 4.6, 0.5, slate), 1.04));
    const cap = pediment(3.9, 0.8, 0.62, M.marbleShade);
    cap.position.y = 2.3 + cap.userData.rise;
    slab.add(cap);
    place(g, slab, 0, TAB_Y + 2.3, TAB_Z);
    // What is carved on it: three entries of two lines each, cut from the left.
    const lineGeo = new THREE.BoxGeometry(1, 0.17, 0.08).translate(0.5, 0, 0);
    const lines = [[2.4, 1.55], [1.5, 1.1], [2.5, 0.3], [1.9, -0.15], [2.3, -0.95], [1.2, -1.4]].map(([w, y]) => {
      const m = new THREE.Mesh(lineGeo, M.flame);
      m.position.set(-1.28, y, 0.27);
      m.scale.x = 0.001;
      m.visible = false;
      m.userData.w = w;
      slab.add(m);
      return m;
    });
    // "Carve everything": a slab that keeps coming up out of the plinth.
    const LONG_H = 44;
    const long = new THREE.Group();
    long.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, LONG_H, 0.5).translate(0, LONG_H / 2, 0), slate));
    const longLines = new THREE.InstancedMesh(lineGeo, M.flame, 100);
    for (let i = 0; i < 100; i++) {
      dummy.position.set(-1.28, 0.7 + i * 0.43, 0.27);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.1 + r() * 1.45, 1, 1);
      dummy.updateMatrix();
      longLines.setMatrixAt(i, dummy.matrix);
    }
    long.add(longLines);
    long.visible = false;
    place(g, long, 0, TAB_Y - LONG_H, TAB_Z);
    // The band of light that runs down the tablet while Talos reads it.
    const scan = new THREE.Mesh(
      new THREE.PlaneGeometry(3.7, 0.7),
      new THREE.MeshBasicMaterial({ color: C.bronze, transparent: true, opacity: 0.85, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
    );
    scan.visible = false;
    place(g, scan, 0, TAB_Y + 2.3, TAB_Z + 0.34);
    // The twin Mnemosyne draws off the tablet: a rose copy that lifts away and goes up to the mountain.
    const twin = new THREE.Mesh(
      new THREE.PlaneGeometry(3.7, 4.9),
      new THREE.MeshBasicMaterial({ color: 0xff6fa3, transparent: true, opacity: 0, depthWrite: false, fog: false }),
    );
    twin.visible = false;
    place(g, twin, 0, TAB_Y + 2.3, TAB_Z + 0.38);

    return { g, poolLight, shaftMat, slab, lines, long, LONG_H, TAB_Y, scan, twin, mine, mineLight, halo };
  }

  // ── Lightning: a jagged ribbon built fresh for every strike.
  const boltMat = new THREE.MeshBasicMaterial({ color: C.boltHot, side: THREE.DoubleSide, fog: false });
  boltMat.userData.g = 'skip';
  const boltMesh = new THREE.Mesh(new THREE.BufferGeometry(), boltMat);
  boltMesh.visible = false;
  boltMesh.frustumCulled = false;
  scene.add(boltMesh);
  let boltSeed = 1;
  const forkPath = (r, x0, y0, y1, width, sway) => {
    const tris = [];
    let x = x0;
    let y = y0;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const nx = x + (r() - 0.5) * sway;
      const ny = y + (y1 - y0) / n;
      const w0 = width * (1 - i / n) + 0.12;
      const w1 = width * (1 - (i + 1) / n) + 0.12;
      tris.push(x - w0, y, 0, x + w0, y, 0, nx + w1, ny, 0, x - w0, y, 0, nx + w1, ny, 0, nx - w1, ny, 0);
      x = nx;
      y = ny;
    }
    return tris;
  };
  const buildBolt = (cx, top, bottom, z, width) => {
    busy(1200);
    const r = rng(boltSeed++ * 977);
    const v = forkPath(r, 0, top, bottom, width, 9);
    const mid = top + (bottom - top) * (0.3 + r() * 0.3);
    const off = (r() - 0.5) * 6;
    const branch = forkPath(r, off, mid, mid + (bottom - top) * 0.35, width * 0.5, 7);
    const all = new Float32Array(v.length + branch.length);
    all.set(v);
    all.set(branch, v.length);
    boltMesh.geometry.dispose();
    boltMesh.geometry = new THREE.BufferGeometry();
    boltMesh.geometry.setAttribute('position', new THREE.BufferAttribute(all, 3));
    boltMesh.position.set(cx, 0, z);
  };
  // Two beats at most, well under three flashes a second.
  let boltT = -1;
  const strike = (near) => {
    if (reduced) return;
    const y = camera.position.y;
    const side = Math.random() > 0.5 ? 1 : -1;
    if (near) buildBolt(camTarget.x + side * (7 + Math.random() * 6), y + 44, y - 26, -16, 0.55);
    else buildBolt(camTarget.x + side * (30 + Math.random() * 60), y + 60, -10, -120, 0.9);
    boltT = 0;
    boltMesh.userData.power = near ? 1 : 0.35;
  };

  // ── Camera
  const camPos = new THREE.Vector3(0, 12, 60);
  const camTarget = new THREE.Vector3(0, 16, -40);
  let tween = null;
  let current = '';
  const portrait = () => camera.aspect < 0.8;
  const shots = {
    title: () => ({ p: [portrait() ? 2 : -12, 4, portrait() ? 78 : 60], t: [0, portrait() ? 30 : 25, MOUNTAIN_Z] }),
    l1: () => ledgeShot(0, 1),
    l2: () => ledgeShot(1, -1),
    l3: () => ledgeShot(2, 1),
    l4: () => ledgeShot(3, -1),
    l5: () => ({ p: [0, LEDGE_Y[4] + 3.4, LEDGE_Z[4] + (portrait() ? 27 : 19)], t: [0, LEDGE_Y[4] + 5.4, LEDGE_Z[4] - 4] }),
    temple: () => ({ p: [portrait() ? 5 : -14, LEDGE_Y[2] + 21, LEDGE_Z[2] + (portrait() ? 62 : 38)], t: [portrait() ? 4.5 : 1, LEDGE_Y[2] + 2, LEDGE_Z[2] - 2] }),
    ascend: () => ({ p: [0, CEILING_Y + 34, 10], t: [0, CEILING_Y + 46, -90] }),
    // Episode two
    // From the left and a little above, so the lighthouse stands against the sky and not the mountain.
    // On an upright phone the speaker fills the lower half, so the camera looks
    // down a little and the shrine (and, below, the tablet) sits above their head.
    shrine: () => ({ p: [LEDGE_X[2] - (portrait() ? 17 : 14), LEDGE_Y[2] + 7.5, LEDGE_Z[2] + PLOT_Z + (portrait() ? 30 : 18)], t: [LEDGE_X[2] + 2.5, LEDGE_Y[2] + (portrait() ? 0.5 : 6.6), LEDGE_Z[2] + PLOT_Z] }),

    spring: () => ({ p: [0, CAVE_Y + 11, portrait() ? 30 : 18], t: [0, CAVE_Y + 3, -16] }),
    tablet: () => ({ p: [0, CAVE_Y + 5.4, portrait() ? -5 : -7.5], t: [0, CAVE_Y + (portrait() ? -1.2 : 4.9), -24.6] }),

    archive: () => ({ p: [0, CAVE_Y + 12, portrait() ? 38 : 26], t: [0, CAVE_Y + 12, WALL_Z] }),
    // Episode two's title screen: the spring, up and to the right of the words.
    'cover:spring': () => ({ p: [portrait() ? 0 : -6, CAVE_Y + (portrait() ? 12 : 10), portrait() ? 34 : 24], t: [portrait() ? 0 : -11, CAVE_Y + (portrait() ? -8 : -3.5), -16] }),

  };
  if (agora) Object.assign(shots, agora.shots);
  function ledgeShot(i, side) {
    const x = LEDGE_X[i];
    const y = LEDGE_Y[i];
    const z = LEDGE_Z[i];
    const back = portrait() ? 25 : 17.5;
    return { p: [x + side * (portrait() ? 2 : 4.5), y + 3.3, z + back], t: [x - side * 1.2, y + 3.6, z - 3] };
  }
  let shotName = 'title';
  const moveTo = (name, ms, ease = inOut) => {
    shotName = name;
    const s = shots[name]();
    const to = { p: new THREE.Vector3(...s.p), t: new THREE.Vector3(...s.t) };
    if (reduced || ms <= 0) {
      camPos.copy(to.p);
      camTarget.copy(to.t);
      tween = null;
      return;
    }
    tween = { fp: camPos.clone(), ft: camTarget.clone(), to, ms, t0: performance.now(), ease };
  };

  // ── Set pieces on ledge 3
  let templeAnim = null;
  let shrineAnim = null;
  let gateOpen = 0;
  let gateGoal = 0;
  let dawnGoal = day ? 1 : 0;
  const layColumns = (now) => {
    let busy = false;
    for (let i = 0; i < GRID * GRID; i++) {
      const [x, z] = colHome[i];
      let y = 2.5;
      let s = 1;
      if (templeAnim) {
        const order = templeAnim.order[i];
        const t = (now - templeAnim.t0 - order * templeAnim.gap) / 420;
        if (t < 0) s = 0;
        else if (t < 1) {
          y = 2.5 + (1 - expoOut(t)) * 38;
          busy = true;
        }
        if (templeAnim.removed && templeAnim.removed.has(i)) s = 0;
      }
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      cols.setMatrixAt(i, dummy.matrix);
      dummy.scale.set(s * 1.16, s * 1.02, s * 1.16);
      dummy.updateMatrix();
      colInk.setMatrixAt(i, dummy.matrix);
    }
    cols.instanceMatrix.needsUpdate = colInk.instanceMatrix.needsUpdate = true;
    return busy;
  };

  const fx = (name) => {
    busy(9000); // whatever this sets going is drawn at the full rate
    const now = performance.now();
    if (name === 'bolt') strike(true);
    if (name === 'temple400') {
      const r = rng(21);
      const order = colHome.map((_, i) => i).sort(() => r() - 0.5);
      const rank = new Array(order.length);
      order.forEach((idx, k) => { rank[idx] = k; });
      templeAnim = { t0: reduced ? now - 1e5 : now, gap: 5.2, order: rank, removed: null };
      temple.visible = true;
      shrine.visible = false;
      tower.visible = false;
      templeAnim.topAt = reduced ? now : now + 400 * 5.2 + 300;
      layColumns(now);
      moveTo('temple', 2200);
    }
    if (name === 'temple390') {
      if (!templeAnim) fx('temple400');
      const removed = new Set();
      // The ten nearest the camera, so the reader can watch the gap appear.
      for (let gx = 5; gx < 15; gx++) removed.add((GRID - 1) * GRID + gx);
      templeAnim.removed = removed;
      templeAnim.t0 = now - 1e5;
      templeAnim.topAt = now - 1;
      temple.visible = true;
      moveTo('temple', 900);
    }
    if (name === 'shrine') {
      temple.visible = false;
      templeAnim = null;
      shrine.visible = true;
      shrineAnim = { t0: reduced ? now - 1e5 : now };
      moveTo('l3', 1600);
    }
    if (name === 'gate') gateGoal = 1;
    if (agora) {
      agora.fx(name, now);
      return;
    }
    if (!ep2) return;

    // Episode two. On the building plot:
    if (name === 'lighthouse') {
      beaconBuilt++;
      beacon.visible = true;
      // It comes up through the shrine's roof, and the second one is taller.
      beaconAnim = { t0: now + (reduced ? -1e5 : 450), from: 0.01, to: beaconBuilt > 1 ? 1.55 : 1.05, ms: 900 };
    }
    if (name === 'rebuild') {
      // Nothing was sealed. The lighthouse and what is left of the shrine come down,
      // and Talos puts up its best guess, one piece at a time.
      beaconAnim = { t0: now + (reduced ? -1e5 : 150), from: beacon.scale.y, to: 0.01, ms: 420, hide: true };
      fallT = reduced ? now - 1e5 : now + 150;
      guessT = reduced ? now - 1e5 : now + 850;
    }
    if (name === 'restore') {
      // Mnemosyne puts the real one back from memory.
      if (beacon.visible) beaconAnim = { t0: now, from: beacon.scale.y, to: 0.01, ms: 300, hide: true };
      fixT = reduced ? now - 1e5 : now + 200;
      mendT = now;
    }
    if (name === 'revert') {
      // Back to the seal: quick and exact, and the shrine itself never moves.
      revertFrom = beacon.visible ? beacon.scale.y : 0.01;
      revertTop = beacon.visible ? new THREE.Box3().setFromObject(beacon).max.y - beacon.getWorldPosition(new THREE.Vector3()).y : 0;
      beaconAnim = null;
      sweep.visible = !reduced && beacon.visible;
      revertT = reduced ? now - 1e5 : now;
    }
    if (name === 'seal') {
      sealRing.visible = true;
      sealAnim = { t0: reduced ? now - 1e5 : now };
    }
    // At the spring:
    if (name === 'tablet') {
      cave.long.visible = false;
      cave.slab.visible = true;
      carveT = reduced ? now - 1e5 : now + 350;
      for (const l of cave.lines) l.visible = true;
      moveTo('tablet', 900);
    }
    if (name === 'tabletlong') {
      cave.slab.visible = false;
      cave.long.visible = true;
      longT = reduced ? now - 1e5 : now;
    }
    if (name === 'read') scanT = reduced ? -1 : now;
    if (name === 'bind') bindT = reduced ? -1 : now;
    if (name === 'entry') {
      cave.mine.visible = true;
      mineT = reduced ? now - 1e5 : now + 1500;
    }
  };
  let beaconBuilt = 0;
  let beaconAnim = null;
  let sealAnim = null;
  let mendT = -1;
  let fallT = -1;
  let guessT = -1;
  let fixT = -1;
  let revertT = -1;
  let revertFrom = 0.01;
  let revertTop = 0;
  let carveT = -1;
  let longT = -1;
  let scanT = -1;
  let bindT = -1;
  let mineT = -1;
  let inCave = false;
  const isCave = (name) => name === 'spring' || name === 'tablet' || name === 'archive';
  // The cut between the mountain and the spring: everything of the other place
  // is put away, and the picture comes back up out of the dark.
  const goUnder = (v) => {
    inCave = v;
    cave.g.visible = v;
    world.visible = sky.visible = sea.mesh.visible = ceiling.mesh.visible = !v;
    for (const s of painted) s.m.visible = !v;
    boltMesh.visible = false;
    scene.fog.near = v ? 34 : 50;
    scene.fog.far = v ? 120 : 260;
    moon.intensity = v ? 1.5 : 2.6;
    rim.intensity = v ? 0.35 : 1.1;
    if (reduced) return;
    canvas.style.transition = 'none';
    canvas.style.opacity = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      canvas.style.transition = 'opacity 0.7s linear';
      canvas.style.opacity = '1';
    }));
  };

  // Episode three's cut between the mountain (its title) and Athena's floor.
  let onFloor = false;
  const goFloor = (v) => {
    onFloor = v;
    agora.g.visible = v;
    world.visible = ceiling.mesh.visible = !v;
    boltMesh.visible = false;
    scene.fog.near = v ? 70 : 50;
    scene.fog.far = v ? 320 : 260;
    if (reduced) return;
    canvas.style.transition = 'none';
    canvas.style.opacity = '0';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      canvas.style.transition = 'opacity 0.7s linear';
      canvas.style.opacity = '1';
    }));
  };

  const setScene = (name, { instant = false } = {}) => {
    if (name === current && !instant) return;
    const climbing = /^l\d$/.test(name) && /^(l\d|title|temple)$/.test(current || 'title');
    current = name;
    busy(3000);
    if (cave && isCave(name) !== inCave) {
      goUnder(isCave(name));
      instant = true; // a cut, not a flight through the rock
    }
    if (agora) {
      if (agora.has(name) !== onFloor) {
        goFloor(agora.has(name));
        instant = true;
      }
      if (onFloor) agora.enter(name);
    }
    if (echo) echo.visible = name === 'shrine';
    if (name === 'shrine') {
      temple.visible = false;
      templeAnim = shrineAnim = null;
      shrine.visible = true;
      shrine.scale.setScalar(1.25);

      shrine.position.set(0, 0, PLOT_Z);
      if (guess) guess.visible = false;
      fallT = guessT = fixT = revertT = -1;

    }
    if (name === 'l3') {
      temple.visible = shrine.visible = false;
      templeAnim = shrineAnim = null;
    }
    if (name === 'ascend') {
      gateGoal = 1;
      dawnGoal = 1;
      moveTo('ascend', instant ? 0 : 5200, inOut);
      return;
    }
    if (name === 'dawn') {
      gateGoal = 1;
      dawnGoal = 1;
      moveTo('ascend', 0);
      return;
    }
    dawnGoal = day ? 1 : 0;
    gateGoal = 0;
    moveTo(name, instant ? 0 : climbing ? 2600 : 1400);
  };

  // ── Pointer parallax (fine pointers only)
  const par = { x: 0, y: 0, gx: 0, gy: 0 };
  if (!reduced && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      par.gx = (e.clientX / window.innerWidth - 0.5) * 2;
      par.gy = (e.clientY / window.innerHeight - 0.5) * 2;
      busy(1500);
    }, { passive: true });
  }

  const resize = () => {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 58 : 46;
    camera.updateProjectionMatrix();
    if (!tween) moveTo(shotName, 0);
  };
  window.addEventListener('resize', resize);

  let paused = false;
  let asleep = false;
  let nextAmbient = performance.now() + 5000;
  const look = new THREE.Vector3();
  // Watches the frame rate. If the ink pass is too much for this device, first
  // render fewer pixels, and if that is still not enough, go without the pass.
  let lastNow = 0;
  let hullsOn = true;
  let seen = 0;
  let slow = 0;
  // `due` is how long the frame was meant to take. A frame that took well over
  // that is a slow one; when most of a run of frames are slow, draw a fifth fewer
  // pixels, twice if need be, and after that go without the ink pass.
  let watchFrom = 0;
  const watchSpeed = (now, due) => {
    const dt = now - lastNow;
    lastNow = now;
    if (dt <= 0 || dt > 1500) return; // first frame, or the tab was away
    // The first seconds are shader compiling and pictures arriving, which says
    // nothing about how the device will keep up afterwards.
    if (!watchFrom) watchFrom = now + 4000;
    if (now < watchFrom) return;
    seen++;
    if (dt > due * 1.7) slow++;
    if (seen < 50) return;
    if (slow > 30 && (inkPass || quality > 0.6)) {
      if (quality > 0.7) {
        quality *= 0.8;
        resize();
      } else {
        inkPass = null;
      }
      keepGfx();
    }
    seen = 0;
    slow = 0;
  };

  // Only the two fires nearest the camera light the stone. Every lit surface pays
  // for every light in the scene at every pixel, and a fire's light reaches a
  // ledge's width, so the other four were work for light that nobody could see.
  const fireLights = [0, 1].map(() => {
    const l = new THREE.PointLight(FIRE.body, 0, 26, 1.8);
    l.userData.k = 0;
    world.add(l);
    return l;
  });
  let firePos = null;
  const lightFires = (t) => {
    if (!firePos) {
      world.updateMatrixWorld(true);
      firePos = flames.filter((f) => !f.light).map((f) => {
        const p = f.at.getWorldPosition(new THREE.Vector3());
        p.y += 3.2 * f.at.getWorldScale(new THREE.Vector3()).y;
        return { seed: f.seed, p, d: 0 };
      });
    }
    let a = null;
    let b = null;
    for (const f of firePos) {
      f.d = f.p.distanceToSquared(camTarget);
      if (!a || f.d < a.d) {
        b = a;
        a = f;
      } else if (!b || f.d < b.d) b = f;
    }
    // A light keeps the fire it has while that fire is still one of the nearest
    // two; when it has to move it goes dark first, so nothing pops.
    const want = [a, b];
    for (const l of fireLights) {
      const at = want.indexOf(l.userData.f);
      if (at >= 0) want[at] = null;
    }
    for (const l of fireLights) {
      const f = l.userData.f;
      const keep = f && (f === a || f === b);
      if (keep) l.userData.k = Math.min(1, l.userData.k + 0.08);
      else {
        l.userData.k = reduced ? 0 : Math.max(0, l.userData.k - 0.12);
        if (l.userData.k === 0) {
          const next = want.find(Boolean);
          if (next) {
            want[want.indexOf(next)] = null;
            l.userData.f = next;
            l.position.copy(next.p);
            if (reduced) l.userData.k = 1;
          }
        }
      }
      const lit = l.userData.f;
      // The light steps with the drawing, eight times a second.
      const q = lit ? Math.floor((t * 1.5 + lit.seed) * 8) : 0;
      l.intensity = lit ? (reduced ? 25 : 21 + (Math.sin(q * 12.9898 + lit.seed) * 0.5 + 0.5) * 9) * l.userData.k : 0;
    }
  };

  // The picture is drawn sixty times a second while something is moving and thirty
  // when it is only clouds and firelight, whatever the screen's own rate. A fast
  // screen would otherwise ask for twice the work and show no difference.
  let busyUntil = 0;
  let lastDraw = 0;
  const busy = (ms) => { busyUntil = Math.max(busyUntil, performance.now() + ms); };
  const frame = (now) => {
    if (paused || asleep) return;
    requestAnimationFrame(frame);
    const moving = Boolean(tween) || now < busyUntil || (beacon && beacon.visible) || tower.visible || (onFloor && agora.moving());
    const due = moving ? 1000 / 60 : 1000 / 30;
    if (now - lastDraw < due - 1.5) return;
    lastDraw = now;
    watchSpeed(now, due);
    const t = now / 1000;

    if (tween) {
      const k = Math.min(1, (now - tween.t0) / tween.ms);
      const e = tween.ease(k);
      camPos.lerpVectors(tween.fp, tween.to.p, e);
      camTarget.lerpVectors(tween.ft, tween.to.t, e);
      if (k >= 1) tween = null;
    }
    par.x += (par.gx - par.x) * 0.04;
    par.y += (par.gy - par.y) * 0.04;
    const sway = reduced ? 0 : 1;
    camera.position.set(
      camPos.x + Math.sin(t * 0.23) * 0.35 * sway + par.x * 0.9,
      camPos.y + Math.sin(t * 0.31) * 0.22 * sway - par.y * 0.5,
      camPos.z,
    );
    look.copy(camTarget);
    camera.lookAt(look);
    sky.position.copy(camera.position);

    if (reduced && gateOpen > 0.01 && gateOpen < 0.995) layCloud(ceiling, 0, gateOpen);
    if (!inCave && !onFloor) lightFires(t);
    if (onFloor) agora.frame(now);
    if (!reduced && inCave) {
      for (const f of flames) {
        if (!f.light) continue;
        const q = Math.floor((t * 1.5 + f.seed) * 8);
        f.light.intensity = 21 + (Math.sin(q * 12.9898 + f.seed) * 0.5 + 0.5) * 9;
      }
      cave.poolLight.intensity = 42 + Math.sin(Math.floor(t * 8) * 1.7) * 5;
    }
    // Up close to the tablet the camera is past the pool, so the pool's shaft of light is put out.
    if (inCave) cave.shaftMat.opacity += ((shotName === 'tablet' ? 0 : 0.16) - cave.shaftMat.opacity) * (reduced ? 1 : 0.12);
    if (!reduced && !inCave) {
      layCloud(sea, t * 2.2);
      for (const s of painted) if (s.drift) s.m.position.x = s.x + Math.sin(t * 0.02 * s.drift + s.x) * 26;
      layCloud(ceiling, t * 1.6, gateOpen);
      if (tower.visible) tower.userData.pivot.rotation.y = t * 1.3;
      if (beacon && beacon.visible) beacon.userData.pivot.rotation.y = t * 1.3;
      if (!day && now > nextAmbient && boltT < 0) {
        strike(false);
        nextAmbient = now + 7000 + Math.random() * 9000;
      }
    }

    // Lightning envelope: on, gap, dimmer on, out.
    if (boltT >= 0) {
      boltT += 16;
      const p = boltMesh.userData.power || 1;
      let v = 0;
      if (boltT < 130) v = 1;
      else if (boltT < 210) v = 0;
      else if (boltT < 330) v = 0.55;
      else if (boltT < 700) v = 0.55 * (1 - (boltT - 330) / 370);
      else boltT = -1;
      boltMesh.visible = v > 0.3;
      flash.intensity = v * 5 * p;
      M.cloud.emissive.setHex(0x1a1270).lerp(new THREE.Color(0x8a78ff), v * 0.5 * p);
    }

    if (templeAnim && temple.visible) {
      layColumns(now);
      if (now >= templeAnim.topAt) tower.visible = true;
    }
    if (shrineAnim) {
      const k = Math.min(1, (now - shrineAnim.t0) / 700);
      const e = expoOut(k);
      shrine.scale.set(1.25 * e, 1.25 * (0.2 + 0.8 * e), 1.25 * e);
      shrine.position.y = (1 - e) * 10;
      if (k >= 1) shrineAnim = null;
    }

    if (ep2) {
      if (beaconAnim && now >= beaconAnim.t0) {

        const k = Math.min(1, (now - beaconAnim.t0) / beaconAnim.ms);
        beacon.scale.y = beaconAnim.from + (beaconAnim.to - beaconAnim.from) * expoOut(k);
        if (k >= 1) {
          if (beaconAnim.hide) beacon.visible = false;
          beaconAnim = null;
        }
      }
      if (sealAnim) {
        // The seal comes down from above and lands around the shrine.
        const k = Math.min(1, (now - sealAnim.t0) / 650);
        sealRing.position.y = 0.1 + (1 - expoOut(k)) * 22;
        sealRing.rotation.z = (1 - expoOut(k)) * 2;
        sealMark.visible = k > 0.55;
        sealMark.scale.setScalar(k > 0.55 ? 1 + (1 - expoOut((k - 0.55) / 0.45)) * 1.6 : 1);
        if (k >= 1) sealAnim = null;

      }
      // Rose light while the shrine is put back: up fast, down slowly.
      const mk = mendT < 0 ? 1 : (now - mendT) / 1300;
      mend.intensity = mk >= 1 ? 0 : 260 * (mk < 0.15 ? mk / 0.15 : 1 - (mk - 0.15) / 0.85);
      if (mk >= 1) mendT = -1;

      if (fallT >= 0 && now >= fallT) {
        const k = Math.min(1, (now - fallT) / 520);
        shrine.scale.y = 1.25 * (1 - 0.99 * k * k);
        if (k >= 1) {
          shrine.visible = false;
          fallT = -1;
        }
      }
      if (guessT >= 0 && now >= guessT) {
        guess.visible = true;
        guess.scale.y = 1.25;
        let done = true;
        for (const p of guess.userData.parts) {
          const k = Math.min(1, (now - guessT - p.userData.at) / 320);
          p.visible = k > 0;
          p.position.y = p.userData.y + (1 - expoOut(Math.max(0, k))) * 7;
          if (k < 1) done = false;
        }
        if (done) guessT = -1;
      }
      if (fixT >= 0 && now >= fixT) {
        // The guess goes down, then the real shrine comes up in its place.
        const k = Math.min(1, (now - fixT) / 1000);
        const a = Math.min(1, k / 0.35);
        const b = Math.max(0, (k - 0.35) / 0.65);
        guess.scale.y = 1.25 * (1 - 0.99 * a * a);
        if (a >= 1) guess.visible = false;
        shrine.visible = a >= 1;
        shrine.scale.y = 1.25 * (0.04 + 0.96 * expoOut(b));
        if (k >= 1) {
          shrine.scale.y = 1.25;
          fixT = -1;
        }
      }
      if (revertT >= 0) {
        const k = Math.min(1, (now - revertT) / 900);
        const d = Math.min(1, k / 0.42);
        const e = d * d;
        sweep.position.y = 0.1 + (1 - e) * revertTop;
        beacon.scale.y = Math.max(0.01, revertFrom * (1 - e));
        if (d >= 1) beacon.visible = sweep.visible = false;
        // Then the seal answers: the ring and the mark on the gable swell once.
        const p = Math.sin(Math.PI * Math.max(0, (k - 0.42) / 0.58));
        sealRing.scale.setScalar(1 + p * 0.14);
        sealMark.scale.setScalar(1 + p * 1.1);
        mend.intensity += p * 170;
        if (k >= 1) revertT = -1;
      }

      if (carveT >= 0) {
        cave.lines.forEach((l, i) => {
          const k = Math.min(1, Math.max(0, (now - carveT - i * 240) / 230));
          l.scale.x = Math.max(0.001, l.userData.w * expoOut(k));
        });
      }
      if (longT >= 0) {
        const k = Math.min(1, (now - longT) / 2100);
        cave.long.position.y = cave.TAB_Y - cave.LONG_H + cave.LONG_H * inOut(k);
      }
      if (scanT >= 0) {
        // Two passes down the tablet.
        const k = (now - scanT) / 700;
        cave.scan.visible = k < 2;
        cave.scan.position.y = cave.TAB_Y + 4.4 - (k % 1) * 4.2;

        if (k >= 2) scanT = -1;
      }
      if (bindT >= 0) {
        // The copy flares over the tablet, holds, then lifts off and narrows as it goes up.
        const k = Math.min(1, (now - bindT) / 1900);
        const up = Math.max(0, (k - 0.42) / 0.58);
        cave.twin.visible = k < 1;
        cave.twin.material.opacity = k < 0.16 ? (k / 0.16) * 0.92 : 0.92 - up * 0.3;
        cave.twin.position.y = cave.TAB_Y + 2.3 + up * up * 26;
        cave.twin.scale.set(1 - up * 0.45, 1 + up * 0.5, 1);
        if (k >= 1) bindT = -1;
      }
      if (mineT >= 0) {
        const k = Math.min(1, Math.max(0, (now - mineT) / 700));
        const e = expoOut(k);
        cave.mine.scale.setScalar(Math.max(0.001, e * (1 + (1 - k) * 0.8)));
        cave.mineLight.intensity = 120 * e;
        cave.halo.material.opacity = 0.5 * e + (reduced ? 0 : Math.sin(t * 2.6) * 0.08 * e);
      }
    }

    gateOpen += (gateGoal - gateOpen) * 0.03;
    const glow = gate.userData.glow;
    glow.material.opacity = 0.1 + gateOpen * 0.85 + (reduced ? 0 : Math.sin(t * 2.4) * 0.03);
    glow.scale.set(1 + gateOpen * 0.25, 1, 1);
    const [shaft, heart] = gate.userData.beam;
    shaft.material.opacity = gateOpen * 0.62;
    heart.material.opacity = gateOpen * 0.55;
    shaft.scale.x = 0.25 + gateOpen * 1.0 + (reduced ? 0 : Math.sin(t * 3.1) * 0.02 * gateOpen);
    heart.scale.x = 0.2 + gateOpen * 0.9;
    shaft.visible = heart.visible = gateOpen > 0.01;
    skyU.dawn.value += (dawnGoal - skyU.dawn.value) * 0.012;
    const d = skyU.dawn.value;
    if (inCave) scene.fog.color.setHex(0x120c42);
    else scene.fog.color.setHex(C.skyMid).lerp(DAWN_FOG, d);
    M.cloud.color.setHex(C.cloud).lerp(DAWN_CLOUD, d);
    hemi.intensity = inCave ? 1.15 : 1.5 + d * 1.2;
    // The paintings take the night's blue, flare with the lightning, and warm at dawn.
    const glare = flash.intensity / 5;
    for (const s of painted) s.mat.color.setRGB(0.9 + glare * 0.8 + d * DAWN_PAINT[0], 0.86 + glare * 0.8 + d * DAWN_PAINT[1], 1.5 + glare * 0.6 + d * DAWN_PAINT[2]);


    flameTime.value = reduced ? 0 : t;
    if (hullsOn !== !inkPass) {
      hullsOn = !inkPass;
      for (const h of hulls) h.visible = hullsOn;
    }
    if (inkPass) inkPass.render();
    else renderer.render(scene, camera);
    if (!drawn) {
      drawn = true;
      landed();
    }
  };

  const setPaused = (v) => {
    if (paused === v) return;
    paused = v;
    if (!paused && !asleep) requestAnimationFrame(frame);
  };
  // Asleep: the picture is fully covered by a page, so nothing is drawn.
  const sleep = (v) => {
    if (asleep === v) return;
    asleep = v;
    if (!paused && !asleep) requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', () => setPaused(document.hidden));

  let inkPass = null;
  if (wantInk && inkAllowed) {
    try {
      inkPass = createInk(renderer, scene, camera, { light: moon, inkColor: C.ink, bufferPass });
    } catch (err) {
      console.warn('ink pass unavailable:', err);
    }
  }

  resize();
  // The title screen opens on the episode's own setting, not on the same mountain every time.
  current = 'title';
  moveTo('title', 0);
  if (cover && shots[cover]) {
    setScene(cover, { instant: true });
    // Framed for the title: the setting sits up and to the right, clear of the words.
    if (shots['cover:' + cover]) {
      moveTo('cover:' + cover, 0);
      current = 'cover';
    }
  }

  requestAnimationFrame(frame);


  const stats = () => ({ ink: Boolean(inkPass), dpr: renderer.getPixelRatio(), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, w: renderer.domElement.width, h: renderer.domElement.height });
  // Dev: what one frame really costs. Reading a pixel back makes the GPU finish
  // each frame before the next, so the screen's refresh rate does not hide the answer.
  // It draws four frames to each read and keeps the best of several rounds, which
  // leaves out whatever else the machine was doing at the time.
  const bench = (rounds = 6, plain = false) => {
    const gl = renderer.getContext();
    const px = new Uint8Array(4);
    let best = Infinity;
    for (let r = 0; r < rounds + 1; r++) {
      const t0 = performance.now();
      for (let i = 0; i < 4; i++) {
        if (inkPass && !plain) inkPass.render();
        else renderer.render(scene, camera);
      }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      if (r > 0) best = Math.min(best, (performance.now() - t0) / 4); // the first round warms up
    }
    return best;
  };

  return { ok: true, setScene, fx, resize, setPaused, sleep, stats, bench, ready };


}
