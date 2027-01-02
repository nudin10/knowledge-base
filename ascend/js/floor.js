// Episode three's set: Athena's drawing floor, high above the clouds.
//
// The stage builds the mountain; this builds one round stone floor and the
// things that happen on it: the heap Talos makes when asked for a town in one
// sentence, the plan chalked on the stone, and the three steps built from it.
//
// Every effect is a named step in ORDER. Asking for one first puts all the
// earlier ones in place without animation, so a reader who comes back in the
// middle of the episode (or a test that jumps there) sees the floor as it
// should be at that point.

import * as THREE from '../vendor/three/three.module.min.js';

const ORDER = ['heap', 'clear', 'plan1', 'plan3', 'well', 'check1', 'house', 'undo', 'house2', 'check2', 'road', 'bend', 'check3', 'future'];
// What must already have happened when a scene opens.
const BEFORE = { floor: null, heap: 'heap', plan: 'clear', build: 'plan3', after: 'check3', town: 'check3' };

export const FLOOR_Y = 40;

export function buildFloor({ M, toon, box, cyl, ink, flat, column, pediment, crumple, makeTower, makeShrine, rng, expoOut, reduced, portrait, finished = false }) {
  const g = new THREE.Group();
  g.position.set(0, FLOOR_Y, 0);
  g.visible = false;
  const TOP = 0.16; // just above the paving, where chalk lies

  const chalk = new THREE.MeshBasicMaterial({ color: 0xe6f2ff, fog: false });
  const seal = new THREE.MeshBasicMaterial({ color: 0xff6fa3, side: THREE.DoubleSide, fog: false });
  const water = new THREE.MeshBasicMaterial({ color: 0x63b8ff, fog: false });
  const leaf = toon(0x6f9470);
  const wood = toon(0x5a3fae);
  const put = (parent, obj, x, y, z, ry = 0) => {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    parent.add(obj);
    return obj;
  };

  // ── The terrace itself
  put(g, cyl(25, 21, 7, 12, M.rock), 0, -3.5, 0);
  put(g, cyl(24, 24, 0.3, 12, M.paveB), 0, 0, 0);
  // Two paler bands set into the paving, so the floor reads as laid stone.
  for (const [r0, r1] of [[14.6, 15.3], [22.2, 23]]) {
    const band = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 36), M.paveA);
    band.rotation.x = -Math.PI / 2;
    put(g, band, 0, 0.155, 0);
  }
  {
    const r = rng(31);
    // Rim stones, a colonnade round the back, and two olive trees.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      if (Math.sin(a) > 0.35) continue; // the front is left open to the camera
      put(g, ink(box(3.2 + r() * 1.6, 0.9 + r() * 0.5, 1.6, M.marbleShade), 1.04), Math.cos(a) * 23.2, 0.5, Math.sin(a) * 23.2, -a + Math.PI / 2);
    }
    const arc = [-0.62, -0.31, 0, 0.31, 0.62];
    arc.forEach((a, i) => {
      const x = Math.sin(a) * 19;
      const z = -Math.cos(a) * 19;
      put(g, column(11, 0.7), x, 0.15, z);
      if (i > 0) {
        const px = Math.sin(arc[i - 1]) * 19;
        const pz = -Math.cos(arc[i - 1]) * 19;
        const lintel = ink(box(Math.hypot(x - px, z - pz) + 1.8, 1, 1.9, M.marble), 1.03);
        put(g, lintel, (x + px) / 2, 11.7, (z + pz) / 2, -Math.atan2(z - pz, x - px));
      }
    });
    const blob = flat(new THREE.IcosahedronGeometry(1, 1));
    for (const [x, z, s] of [[-18.5, -3, 1], [18, -5.5, 1.15]]) {
      const tree = new THREE.Group();
      const trunk = cyl(0.34, 0.6, 4.2, 6, wood);
      trunk.position.y = 2.1;
      trunk.rotation.z = 0.12;
      tree.add(trunk);
      for (const [bx, by, bz, bs] of [[0, 5.2, 0, 2.3], [1.5, 4.4, 0.5, 1.6], [-1.4, 4.7, -0.4, 1.7], [0.3, 6.4, -0.6, 1.4]]) {
        const b = ink(new THREE.Mesh(blob, leaf), 1.05);
        b.position.set(bx, by, bz);
        b.scale.set(bs, bs * 0.78, bs);
        tree.add(b);
      }
      tree.scale.setScalar(s);
      put(g, tree, x, 0.15, z);
    }
    // Crags behind and beside the floor, so it reads as part of the same mountain.
    for (const [x, z, h, w] of [[-40, -26, 70, 8], [-27, -44, 104, 10], [33, -40, 92, 9], [47, -14, 62, 7], [-52, -6, 54, 7]]) {
      const crag = new THREE.Mesh(flat(crumple(new THREE.ConeGeometry(w, h, 5, 3), 3.5, x + 50)), r() > 0.5 ? M.rock : M.rockDark);
      crag.rotation.y = r() * 3;
      put(g, crag, x, -34 + h / 2, z);
    }
  }

  // ── Small animation helper. Each entry runs fn(0..1) over its time and is then dropped.
  let now = 0;
  let quick = false; // true while earlier steps are being put in place without animation
  const anims = [];
  const anim = (delay, ms, fn, ease = expoOut) => {
    if (quick || reduced) return fn(1);
    fn(0);
    anims.push({ t0: now + delay, ms, fn, ease });
  };
  const drop = (obj, delay, h = 7, ms = 340) => {
    const y = obj.userData.y ?? (obj.userData.y = obj.position.y);
    obj.visible = false;
    anim(delay, ms, (e) => {
      obj.visible = e > 0 || quick || reduced;
      obj.position.y = y + (1 - e) * h;
    });
  };
  const draw = (obj, delay, ms = 300) => {
    obj.visible = true;
    anim(delay, ms, (e) => { obj.scale.x = Math.max(0.001, e); });
  };
  const shut = (obj, delay = 0, ms = 260) => {
    const s = obj.scale.y;
    anim(delay, ms, (e) => {
      obj.scale.y = Math.max(0.001, s * (1 - e));
      if (e >= 1) {
        obj.visible = false;
        obj.scale.y = s;
      }
    }, (k) => k * k);
  };

  // ── Chalk
  const line = (parent, x1, z1, x2, z2, w = 0.3) => {
    const m = box(Math.hypot(x2 - x1, z2 - z1), 0.05, w, chalk);
    m.visible = false;
    return put(parent, m, (x1 + x2) / 2, TOP, (z1 + z2) / 2, -Math.atan2(z2 - z1, x2 - x1));
  };
  const rect = (parent, x, z, w, d) => [
    line(parent, x - w / 2, z - d / 2, x + w / 2, z - d / 2),
    line(parent, x + w / 2, z - d / 2, x + w / 2, z + d / 2),
    line(parent, x + w / 2, z + d / 2, x - w / 2, z + d / 2),
    line(parent, x - w / 2, z + d / 2, x - w / 2, z - d / 2),
  ];
  // A Roman numeral made of bars, with the two lines of "how to check it" under it.
  const numeral = (parent, n, x, z) => {
    const out = [];
    const w = (n - 1) * 0.5;
    for (let i = 0; i < n; i++) out.push(line(parent, x - w / 2 + i * 0.5, z - 0.75, x - w / 2 + i * 0.5, z + 0.75, 0.34));
    out.push(line(parent, x - w / 2 - 0.45, z - 0.75, x + w / 2 + 0.45, z - 0.75, 0.22), line(parent, x - w / 2 - 0.45, z + 0.75, x + w / 2 + 0.45, z + 0.75, 0.22));
    out.push(line(parent, x - 1.5, z + 1.55, x + 1.5, z + 1.55, 0.18), line(parent, x - 1.5, z + 2.1, x + 0.6, z + 2.1, 0.18));
    return out;
  };
  // A gold tick that stands in the air above a finished step, facing the camera.
  const tick = (x, y, z) => {
    const t = new THREE.Group();
    const a = box(1.0, 0.36, 0.12, M.flame);
    a.position.set(-0.62, -0.3, 0);
    a.rotation.z = -0.8;
    const b = box(2.1, 0.36, 0.12, M.flame);
    b.position.set(0.42, 0.2, 0);
    b.rotation.z = 0.95;
    t.add(a, b);
    t.visible = false;
    return put(g, t, x, y, z);
  };
  const ring = (x, z, r) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.42, 9), seal);
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    g.add(m);
    m.position.set(x, TOP + 0.02, z);
    return m;
  };
  // A seal comes down from above and lands round what it keeps.
  const land = (m, delay = 0) => {
    m.visible = true;
    anim(delay, 620, (e) => {
      m.visible = e > 0 || quick || reduced;
      m.position.y = TOP + 0.02 + (1 - e) * 16;
      m.rotation.z = (1 - e) * 2;
    });
  };
  const pulse = (m, delay = 0) => anim(delay, 520, (e) => { m.scale.setScalar(1 + Math.sin(Math.PI * e) * 0.16); }, (k) => k);

  // Where the three steps stand.
  const WELL = [-8, 1];
  const HOUSE = [0, 0.4];
  const ROAD_Z = 3.5;
  const ROCK = [10.5, ROAD_Z];
  const NUM_Z = -5.4; // the numerals are chalked behind each plot, clear of the speakers

  // ── The heap: a town asked for in one sentence.
  const heap = new THREE.Group();
  g.add(heap);
  const heapParts = [];
  {
    const add = (obj, x, y, z, rx, ry, rz, s = 1) => {
      obj.position.set(x, y, z);
      obj.rotation.set(rx, ry, rz);
      obj.scale.setScalar(s);
      obj.visible = false;
      heap.add(obj);
      heapParts.push(obj);
    };
    const wall = () => ink(box(11, 3.2, 0.9, M.marbleShade), 1.03);
    add(wall(), -2, 1.7, 2.5, 0, 0.3, 0);
    add(wall(), 3, 1.7, -1, 0, -0.9, 0.06);
    add(makeShrine(1), -3.5, 0.2, -1.5, 0, 0.5, 0.1);
    add(makeShrine(0.9), 3.6, 2.6, 0.5, 0.2, -0.7, -0.35);
    // The harbour, with its boat, half way up.
    const sea = new THREE.Group();
    sea.add(box(8, 0.5, 5, water));
    const hull = ink(box(3, 0.8, 1.1, wood), 1.05);
    hull.position.y = 0.6;
    const mast = box(0.16, 2.6, 0.16, wood);
    mast.position.y = 2.1;
    const sail = box(0.08, 1.5, 1.3, M.marble);
    sail.position.set(0.2, 2.2, 0);
    sea.add(hull, mast, sail);
    add(sea, 0.5, 5.2, 2.2, 0.12, 0.2, -0.16);
    // A bridge from nowhere to nowhere.
    const bridge = new THREE.Group();
    bridge.add(ink(box(13, 0.6, 2.2, M.marble), 1.03));
    for (const x of [-4.5, 0, 4.5]) {
      const pier = ink(box(1, 4, 1.8, M.marbleShade), 1.04);
      pier.position.set(x, -2.2, 0);
      bridge.add(pier);
    }
    add(bridge, -1.5, 8.2, -1.2, 0, 0.45, 0.32);
    // The theatre, on its side.
    const seats = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const row = new THREE.Mesh(flat(new THREE.CylinderGeometry(3 + i * 1.1, 3 + i * 1.1, 0.7, 10, 1, false, 0, Math.PI)), i % 2 ? M.marble : M.marbleShade);
      row.position.y = i * 0.7;
      seats.add(row);
    }
    add(seats, 6.5, 4.2, -2.5, 1.1, 0.4, 0.5);
    for (const [x, y, z, rz, rx] of [[-7, 2.4, 1.5, 0.9, 0.2], [-6, 5.6, -2.8, -0.5, 0.4], [7.5, 1.8, 3, -1.1, 0], [1, 9.4, 2.4, 1.35, 0.3]]) add(column(5.4, 0.42), x, y, z, rx, 0, rz);
    const fallen = makeTower();
    fallen.userData.pivot.visible = false; // no beam from the one lying down
    add(fallen, -5.2, 5.5, 1.2, 0, 0, 0.75, 0.62);

    // The lighthouse, in the middle, upright and very pleased with itself.
    const light = makeTower();
    heap.userData.pivot = light.userData.pivot;
    add(light, 0.4, 5.6, 0, 0, 0, 0, 0.78);
  }
  const sweep = ring(0, 0, 12.5);

  // ── The first plan: one outline round everything, and one numeral.
  const plan1 = [...rect(g, 1, 1.2, 22, 8.6), ...numeral(g, 1, 1, NUM_Z - 1.4)];

  // ── The second plan: three plots, three numerals, and a long list called Later.
  const wellCircle = new THREE.Mesh(new THREE.RingGeometry(2.25, 2.45, 22), chalk);
  wellCircle.rotation.x = -Math.PI / 2;
  wellCircle.visible = false;
  put(g, wellCircle, WELL[0], TOP, WELL[1]);
  const roadStraight = [line(g, 3.7, ROAD_Z, 8.3, ROAD_Z), line(g, 8.3, ROAD_Z, 17.5, ROAD_Z)];
  const plan3 = [
    ...rect(g, HOUSE[0], HOUSE[1], 6.6, 5.2),
    ...roadStraight,
    ...numeral(g, 1, WELL[0], NUM_Z), ...numeral(g, 2, HOUSE[0], NUM_Z), ...numeral(g, 3, 10.5, NUM_Z),
  ];
  const later = [];
  {
    const r = rng(12);
    later.push(line(g, -17.5, -6, -13.9, -6, 0.4));
    for (let i = 0; i < 15; i++) later.push(line(g, -17.5, -5 + i * 0.62, -17.5 + 1.3 + r() * 2.6, -5 + i * 0.62, 0.2));
  }
  // The road once it has learned about the rock.
  const roadBent = [line(g, 8.3, ROAD_Z, 8.3, ROAD_Z + 3), line(g, 8.3, ROAD_Z + 3, 12.8, ROAD_Z + 3), line(g, 12.8, ROAD_Z + 3, 12.8, ROAD_Z), line(g, 12.8, ROAD_Z, 17.5, ROAD_Z)];

  // The rock is part of the floor and was there all along; nobody looked.
  put(g, new THREE.Mesh(flat(crumple(new THREE.ConeGeometry(1.9, 3.2, 6, 2), 0.7, 5)), M.rockDark), ROCK[0], 1.55, ROCK[1]);

  // ── Step one: the well.
  const well = new THREE.Group();
  put(g, well, WELL[0], TOP, WELL[1]);
  const wellParts = [];
  const bucket = new THREE.Group();
  const wellWater = new THREE.Mesh(new THREE.CircleGeometry(0.42, 8), water);
  {
    const curb = ink(cyl(1.55, 1.75, 1.2, 9, M.marble), 1.05);
    curb.position.y = 0.6;
    const dark = new THREE.Mesh(new THREE.CircleGeometry(1.2, 9), M.iron);
    dark.rotation.x = -Math.PI / 2;
    dark.position.y = 1.22;
    const posts = [-1.45, 1.45].map((x) => {
      const p = ink(box(0.3, 3.6, 0.3, wood), 1.08);
      p.position.set(x, 1.8, 0);
      return p;
    });
    const beam = ink(box(3.6, 0.3, 0.36, wood), 1.08);
    beam.position.y = 3.6;
    const pail = ink(cyl(0.45, 0.36, 0.7, 7, M.bronze), 1.1);
    const rope = box(0.06, 1.1, 0.06, M.iron);
    rope.position.y = 0.9;
    wellWater.rotation.x = -Math.PI / 2;
    wellWater.position.y = 0.36;
    wellWater.visible = false;
    bucket.add(pail, rope, wellWater);
    bucket.position.y = 2.2;
    well.add(curb, dark, ...posts, beam, bucket);
    wellParts.push(curb, dark, ...posts, beam, bucket);
    for (const p of wellParts) p.visible = false;
  }
  const ticks = [tick(WELL[0], 5.6, WELL[1]), tick(HOUSE[0], 7.4, HOUSE[1]), tick(13.2, 3.4, ROAD_Z + 1)];

  const seals = [ring(WELL[0], WELL[1], 3.1), ring(HOUSE[0], HOUSE[1], 5.2), ring(12.6, ROAD_Z + 1.2, 6.1)];
  seals[2].scale.set(1, 0.62, 1);

  // ── Step two: the house. The first one has no door.
  const house = new THREE.Group();
  put(g, house, HOUSE[0], TOP, HOUSE[1]);
  const walls = ink(box(5.8, 3.4, 4.4, M.marble), 1.03);
  walls.position.y = 1.7;
  const roof = pediment(6.8, 1.9, 5.2, M.rock);
  roof.position.y = 3.4 + roof.userData.rise;
  // The door hangs from its left edge, so it can swing.
  const door = new THREE.Group();
  const leafDoor = box(1.3, 2.3, 0.14, M.iron);
  leafDoor.position.set(0.65, 1.15, 0);
  const frame = box(1.7, 2.6, 0.1, M.marbleShade);
  frame.position.set(0, 1.3, 2.21);
  door.add(leafDoor);
  door.position.set(-0.65, 0, 2.3);
  house.add(walls, roof, frame, door);
  const houseParts = [walls, roof];
  const doorParts = [frame, door];
  for (const p of [...houseParts, ...doorParts]) p.visible = false;

  // ── The test for step two: a jar of water over the roof. It runs down both
  // slopes and off the eaves, and then the door is tried.
  const RIDGE = 3.4 + 1.9;
  const SLOPE = Math.hypot(3.4, 1.9);
  const jar = new THREE.Group();
  {
    const body = ink(cyl(0.36, 0.66, 1.3, 8, M.bronze), 1.08);
    const neck = ink(cyl(0.46, 0.3, 0.42, 8, M.bronze), 1.08);
    neck.position.y = 0.86;
    jar.add(body, neck);
  }
  const stream = box(0.34, 1, 0.34, water);
  stream.position.set(-0.2, 0, 0.9);
  const runs = []; // a strip of water down the roof, the fall from the eave, and the pool it leaves
  for (const side of [-1, 1]) {
    for (const z of [-1.8, -0.6, 0.6, 1.8]) {
      const pivot = new THREE.Group();
      pivot.position.set(0, RIDGE + 0.12, z);
      pivot.rotation.z = -side * Math.atan2(1.9, 3.4);
      const strip = box(SLOPE, 0.1, 0.7, water);
      pivot.add(strip);
      const fall = box(0.2, 1, 0.56, water);
      fall.position.set(side * 3.5, 0, z);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 8), water);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(side * 3.75, 0.04, z);
      house.add(pivot, fall, pool);
      runs.push({ side, strip, fall, pool, late: (runs.length % 4) * 0.022 + (side > 0 ? 0.012 : 0) });
    }
  }
  house.add(jar, stream);
  const wet = [jar, stream, ...runs.flatMap((r) => [r.strip, r.fall, r.pool])];
  for (const o of wet) o.visible = false;
  const unit = (v) => Math.min(1, Math.max(0, v));

  // ── Step three: the road, slab by slab.
  const slab = (x, z) => {
    const s = ink(box(1.5, 0.22, 1.7, M.marbleShade), 1.04);
    s.visible = false;
    return put(g, s, x, TOP + 0.11, z);
  };
  const slabsA = [4.6, 6.3, 8.0].map((x) => slab(x, ROAD_Z)); // as far as the rock
  const slabsB = [[8.3, 1.7], [8.6, 3], [10.4, 3], [12.2, 3], [12.8, 1.5], [13.4, 0], [15.1, 0], [16.8, 0]].map(([x, dz]) => slab(x, ROAD_Z + dz));

  // ── The rest of the town, in chalk only: what Later looks like.
  const future = [
    ...rect(g, -8, -11, 5.4, 4.2), ...rect(g, 0.5, -12.5, 5.4, 4.2), ...rect(g, 8.5, -11, 5.4, 4.2),
    ...rect(g, -14.5, 6, 4.6, 4), ...rect(g, 17.5, -3.5, 4.6, 4),
  ];
  {
    // A theatre, at last, as a half circle of seats.
    for (const r of [3.2, 4.4, 5.6]) {
      const arc = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.2, 16, 1, Math.PI, Math.PI), chalk);
      arc.rotation.x = -Math.PI / 2;
      arc.visible = false;
      put(g, arc, -1, TOP, 15.5);
      future.push(arc);
    }
  }

  // ── The steps. Each puts its own things in place; with `quick` set nothing animates.
  const done = new Set();
  const STEP = {
    heap() {
      heapParts.forEach((p, i) => drop(p, 120 + i * 185, 16, 380));
    },
    clear() {
      // The seal's ring comes down over the whole floor and everything since is gone.
      sweep.visible = true;
      anim(0, 520, (e) => {
        sweep.position.y = TOP + 0.02 + (1 - e) * 15;
        heap.scale.y = Math.max(0.001, 1 - e);
        if (e >= 1) {
          heap.visible = false;
          sweep.visible = false;
        }
      }, (k) => k * k);
    },
    plan1() {
      plan1.forEach((l, i) => draw(l, i * 170, 420));
    },
    plan3() {
      for (const l of plan1) shut(l);
      wellCircle.visible = true;
      anim(260, 420, (e) => { wellCircle.scale.setScalar(Math.max(0.001, e)); });
      plan3.forEach((l, i) => draw(l, 300 + i * 55, 280));
      later.forEach((l, i) => draw(l, 1100 + i * 70, 220));
    },
    well() {
      wellParts.forEach((p, i) => drop(p, 150 + i * 260, 6));
    },
    check1() {
      // The bucket goes down empty and comes up full.
      const y = 2.2;
      anim(100, 1300, (e) => {
        const down = e < 0.5 ? e / 0.5 : 1 - (e - 0.5) / 0.5;
        bucket.position.y = y - down * 1.9;
        wellWater.visible = e > 0.5;
      }, (k) => k);
      ticks[0].visible = true;
      anim(1400, 260, (e) => { ticks[0].scale.setScalar(Math.max(0.001, e)); });
      land(seals[0], 1500);
    },
    house() {
      houseParts.forEach((p, i) => drop(p, 200 + i * 700, 8, 420));
    },
    undo() {
      // Back to the seal round the well: only the house goes.
      pulse(seals[0]);
      houseParts.forEach((p) => shut(p, 80, 300));
    },
    house2() {
      doorParts.forEach((p, i) => drop(p, 150 + i * 120, 6));
      houseParts.forEach((p, i) => drop(p, 800 + i * 600, 8, 420));
    },
    check2() {
      // The jar comes down over the ridge and tips. Each part of the water has a
      // head and a tail, so it arrives, runs, and then runs out.
      const T = 2700;
      anim(0, T, (k) => {
        const on = k > 0 && k < 1;
        jar.visible = on;
        const away = unit((k - 0.82) / 0.18);
        jar.position.set(-1.15, 7.05 + (1 - expoOut(unit(k / 0.14))) * 8 + away * away * 10, 0.9);
        jar.rotation.z = -1.95 * (unit((k - 0.12) / 0.08) - unit((k - 0.66) / 0.08));
        const top = 6.6;
        const head = unit((k - 0.19) / 0.05);
        const tail = unit((k - 0.68) / 0.05);
        stream.visible = on && head > tail;
        stream.scale.y = Math.max(0.001, (head - tail) * (top - RIDGE));
        stream.position.y = top - ((head + tail) / 2) * (top - RIDGE);
        for (const r of runs) {
          const a = unit((k - 0.23 - r.late) / 0.13);
          const b = unit((k - 0.72 - r.late) / 0.13);
          r.strip.visible = on && a > b;
          r.strip.scale.x = Math.max(0.001, a - b);
          r.strip.position.x = r.side * SLOPE * (a + b) / 2;
          const c = unit((k - 0.36 - r.late) / 0.07);
          const d = unit((k - 0.85 - r.late) / 0.07);
          r.fall.visible = on && c > d;
          r.fall.scale.y = Math.max(0.001, (c - d) * 3.4);
          r.fall.position.y = 3.4 * (1 - (c + d) / 2);
          const p = unit((k - 0.43 - r.late) / 0.2) * (1 - unit((k - 0.92) / 0.08));
          r.pool.visible = on && p > 0;
          r.pool.scale.setScalar(Math.max(0.001, p));
        }
      }, (k) => k);
      anim(T + 100, 700, (e) => { door.rotation.y = -1.9 * e; });
      ticks[1].visible = true;
      ticks[1].scale.setScalar(0.001);
      anim(T + 900, 260, (e) => { ticks[1].scale.setScalar(Math.max(0.001, e)); });
      land(seals[1], T + 1000);
    },
    road() {
      slabsA.forEach((s, i) => drop(s, 200 + i * 420, 5));
      // The last slab arrives at the rock and stops there, with a small knock.
      const last = slabsA[slabsA.length - 1];
      anim(200 + slabsA.length * 420 + 300, 500, (e) => { last.rotation.z = Math.sin(e * Math.PI * 3) * 0.12 * (1 - e); }, (k) => k);
    },
    bend() {
      shut(roadStraight[1]);
      roadBent.forEach((l, i) => draw(l, 250 + i * 230, 300));
      slabsB.forEach((s, i) => drop(s, 1200 + i * 150, 5, 300));
    },
    check3() {
      ticks[2].visible = true;
      anim(500, 260, (e) => { ticks[2].scale.setScalar(Math.max(0.001, e)); });
      land(seals[2], 600);
    },
    future() {
      future.forEach((l, i) => draw(l, 2200 + i * 90, 360));
    },
  };
  // Shown or hidden without ceremony, for starting over.
  const everything = [...wet, ...heapParts,
 ...plan1, ...plan3, wellCircle, ...later, ...roadBent, ...wellParts, ...ticks, ...seals, ...houseParts, ...doorParts, ...slabsA, ...slabsB, ...future, sweep, wellWater];
  const reset = () => {
    anims.length = 0;
    done.clear();
    for (const o of everything) {
      o.visible = false;
      if (o.userData.y !== undefined) o.position.y = o.userData.y;
    }
    heap.visible = true;
    heap.scale.y = 1;
    door.rotation.y = 0;
    bucket.position.y = 2.2;
    for (const o of [...plan1, ...plan3, ...later, ...roadBent, ...future]) o.scale.set(1, 1, 1);
    for (const t of ticks) t.scale.setScalar(1);
    wellCircle.scale.setScalar(1);
  };
  const upTo = (name) => {
    const at = ORDER.indexOf(name);
    quick = true;
    for (let i = 0; i <= at; i++) {
      if (done.has(ORDER[i])) continue;
      done.add(ORDER[i]);
      STEP[ORDER[i]]();
    }
    quick = false;
  };

  // On a tall screen the camera stands further back, so the whole width of the work is in view.
  const wide = () => ({ p: [portrait() ? 0 : -2, FLOOR_Y + (portrait() ? 10 : 7), portrait() ? 60 : 31], t: [0, FLOOR_Y + (portrait() ? -1 : 4.2), 0] });
  return {
    g,
    // For a later episode that adds to the finished town (see road.js).
    parts: { well, house, slabs: [...slabsA, ...slabsB], ticks, seals },
    has: (name) => name in BEFORE,
    // Camera positions, in the stage's own coordinates.

    shots: {
      // The title screen: the empty floor, up and to the right of the words.
      'cover:floor': () => ({ p: [portrait() ? 0 : -8, FLOOR_Y + (portrait() ? 13 : 6), portrait() ? 38 : 34], t: [portrait() ? 0 : -9, FLOOR_Y + (portrait() ? -7 : -1), 0] }),
      floor: wide,
      heap: wide,

      plan: () => ({ p: [portrait() ? 1.5 : 0, FLOOR_Y + (portrait() ? 44 : 23), portrait() ? 46 : 22], t: [portrait() ? 1.5 : 1, FLOOR_Y + (portrait() ? -16 : -5), 0.5] }),
      build: () => ({ p: [portrait() ? 4 : -1, FLOOR_Y + (portrait() ? 25 : 11), portrait() ? 56 : 25], t: [portrait() ? 4 : 2.5, FLOOR_Y + (portrait() ? -13 : -2.5), 1.5] }),


      after: wide,
      town: () => ({ p: [0, FLOOR_Y + (portrait() ? 44 : 25), portrait() ? 50 : 36], t: [0, FLOOR_Y + (portrait() ? 4 : 0.5), 1] }),
    },
    // A scene opening: the floor is put as it should be by then.
    enter(name) {
      // `finished`: a later episode that only visits. The three steps are always standing.
      if (finished) upTo(done.has('future') ? 'future' : 'check3');
      else if (name === 'floor') reset();

      else if (BEFORE[name]) upTo(BEFORE[name]);
    },
    fx(name, t) {
      if (!(name in STEP)) return;
      now = t;
      const at = ORDER.indexOf(name);
      if (at > 0) upTo(ORDER[at - 1]);
      if (done.has(name)) return;
      done.add(name);
      STEP[name]();
    },
    frame(t) {
      now = t;
      if (heap.visible) heap.userData.pivot.rotation.y = t * 0.0013;
      for (let i = anims.length - 1; i >= 0; i--) {
        const a = anims[i];
        if (t < a.t0) continue;
        const k = Math.min(1, (t - a.t0) / a.ms);
        a.fn(a.ease(k));
        if (k >= 1) anims.splice(i, 1);
      }
    },
    // True while something on the floor is still moving, so the stage draws at its full rate.
    moving: () => anims.length > 0,
  };
}
