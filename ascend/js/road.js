// The road down: the set for episode four. It is episode three's finished town
// with what Hermes's lesson needs added to it: the things that get carried off,
// the stones that mark what stays, a sign by the door, and a road over the edge.
//
// Like floor.js, fx(name) is idempotent and can jump to any step at once, so a
// reload in the middle of the episode lands in the right state.
import * as THREE from '../vendor/three/three.module.min.js';
import { buildFloor, FLOOR_Y } from './floor.js';

// The order things happen in, and what has already happened when each scene opens.
const ORDER = ['haul', 'recall', 'mark', 'sign1', 'sign2', 'open', 'visitor', 'update'];
const BEFORE = { quiet: null, bag: 'haul', door: 'mark', road: 'sign2', sent: 'update', town: 'update' };

export function buildRoad(helpers) {
  const base = buildFloor({ ...helpers, finished: true });
  const { M, toon, box, cyl, ink, flat, expoOut, reduced, portrait } = helpers;
  const g = base.g;
  const TOP = 0.16;
  const saffron = new THREE.MeshBasicMaterial({ color: 0xf7a052, fog: false });
  const paper = new THREE.MeshBasicMaterial({ color: 0xf6f0e2, fog: false });
  const cream = toon(0xf1e6c8);
  const wood = toon(0x5a3fae);
  const put = (parent, obj, x, y, z, ry = 0) => {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    parent.add(obj);
    return obj;
  };

  // ── The same small animation helper as the floor has.
  let now = 0;
  let quick = false;
  const anims = [];
  const anim = (delay, ms, fn, ease = expoOut) => {
    if (quick || reduced) return fn(1);
    fn(0);
    anims.push({ t0: now + delay, ms, fn, ease });
  };
  const line = (k) => k;
  const unit = (v) => Math.min(1, Math.max(0, v));
  const drop = (obj, delay, h = 7, ms = 340) => {
    const y = obj.userData.y ?? (obj.userData.y = obj.position.y);
    anim(delay, ms, (e) => {
      obj.visible = e > 0;
      obj.position.y = y + (1 - e) * h;
    });
  };
  const pop = (obj, delay, ms = 260) => anim(delay, ms, (e) => {
    obj.visible = e > 0;
    obj.scale.setScalar(Math.max(0.001, e));
  });

  // ── What was lying about on the floor: a key, a list of names, and the heap
  // that was tidied away under it.
  const key = new THREE.Group();
  {
    const shaft = ink(box(0.3, 2, 0.3, M.flame), 1.12);
    shaft.position.y = 1.2;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.19, 6, 10), M.flame);
    bow.position.y = 2.7;
    const teeth = [0.5, 0.95].map((y) => {
      const t = ink(box(0.62, 0.24, 0.28, M.flame), 1.12);
      t.position.set(0.42, y, 0);
      return t;
    });
    key.add(shaft, bow, ...teeth);
    key.rotation.z = 0.22;
    key.userData.rz = 0.22;
  }
  const names = new THREE.Group();
  {
    const slab = ink(box(1.8, 2.4, 0.22, M.marble), 1.05);
    slab.position.y = 1.35;
    names.add(slab);
    for (let i = 0; i < 5; i++) {
      const dot = box(0.16, 0.16, 0.04, M.iron);
      dot.position.set(-0.62, 2.2 - i * 0.4, 0.13);
      const row = box(0.95, 0.1, 0.04, M.iron);
      row.position.set(0.12, 2.2 - i * 0.4, 0.13);
      names.add(dot, row);
    }
    names.rotation.x = -0.12;
  }
  const heap = new THREE.Group();
  {
    const a = ink(box(1.7, 0.8, 1.3, M.rockDark), 1.05);
    a.position.y = 0.4;
    a.rotation.y = 0.3;
    const b = ink(box(1.1, 0.7, 0.9, wood), 1.06);
    b.position.set(0.35, 1.05, 0.1);
    b.rotation.z = 0.5;
    const c = ink(cyl(0.26, 0.26, 1.7, 6, M.marble), 1.08);
    c.position.set(-0.5, 1.0, 0.3);
    c.rotation.z = 1.15;
    const d = ink(new THREE.Mesh(flat(new THREE.ConeGeometry(0.55, 1.1, 5)), M.paveA), 1.07);
    d.position.set(0.2, 1.85, -0.1);
    d.rotation.z = -0.4;
    heap.add(a, b, c, d);
  }
  const STAYS = [[names, -8.4, 8.4], [key, -4.8, 9.3], [heap, -1.2, 8.6]];
  for (const [o, x, z] of STAYS) put(g, o, x, TOP, z);

  // Everything Talos carries off when told "everything": the town itself, then these.
  const { well, house, slabs, ticks, seals } = base.parts;
  const cargo = [...slabs.slice().reverse(), house, well, names, heap, key];
  for (const o of cargo) o.userData.home = o.position.clone();
  // Off over the right-hand edge and down the mountain, turning as it goes.
  const away = (o, e) => {
    const p = o.userData.home;
    o.position.set(p.x + 46 * e * e, p.y + Math.min(1, e * 5) * 2.4 - 36 * e * e * e, p.z + 6 * e * e);
    o.rotation.z = (o.userData.rz ?? 0) - 1.5 * e;
  };

  // ── A herm: the pile of stones at a boundary. One beside each thing that stays.
  const herms = STAYS.map(([, x, z]) => {
    const h = new THREE.Group();
    const post = ink(box(0.7, 2, 0.7, M.marbleShade), 1.06);
    post.position.y = 1;
    const head = ink(box(0.92, 0.5, 0.92, M.marble), 1.06);
    head.position.y = 2.25;
    const band = box(0.76, 0.24, 0.76, saffron);
    band.position.y = 1.55;
    h.add(post, head, band);
    h.visible = false;
    return put(g, h, x + 1.75, TOP, z + 0.3);
  });
  const bounds = STAYS.map(([, x, z]) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.2, 10), saffron);
    r.rotation.x = -Math.PI / 2;
    r.visible = false;
    return put(g, r, x + 0.6, TOP + 0.03, z);
  });

  // ── The sign by the door, and the four hundred lines it first came with.
  const SIGN = [3.1, 5.2];
  const sign = new THREE.Group();
  const board = ink(box(2.3, 1.5, 0.16, M.marble), 1.05);
  const note = box(0.62, 0.62, 0.05, saffron);
  const scroll = new THREE.Group(); // grows from the foot of the board towards the camera
  {
    const post = ink(box(0.24, 2.1, 0.24, wood), 1.1);
    post.position.y = 1.05;
    board.position.y = 2.7;
    for (let i = 0; i < 4; i++) {
      const row = box(i === 3 ? 1.1 : 1.7, 0.12, 0.04, M.iron);
      row.position.set(i === 3 ? -0.3 : 0, 0.48 - i * 0.32, 0.1);
      board.add(row);
    }
    note.position.set(0.95, 3.5, 0.14);
    note.rotation.z = -0.2;
    note.visible = false;
    const hang = box(2.1, 1.95, 0.05, paper);
    hang.position.set(0, 0.98, 0.12);
    const LONG = 17;
    const run = box(2.1, 0.05, LONG, paper);
    run.position.set(0, 0.03, LONG / 2 + 0.12);
    scroll.add(hang, run);
    for (let i = 0; i < 40; i++) {
      const row = box(1.6 - (i % 3) * 0.25, 0.02, 0.14, M.iron);
      row.position.set(-(i % 3) * 0.12, 0.07, 0.6 + i * 0.41);
      scroll.add(row);
    }
    scroll.visible = false;
    sign.add(post, board, note, scroll);
    sign.visible = false;
    put(g, sign, SIGN[0], TOP, SIGN[1]);
  }

  // ── The road down: three more slabs to the rim, a gate with the road's name
  // hung across it, and steps that go over the edge.
  const step = (x, y, z, thick = 0.22) => {
    const s = ink(box(1.5, thick, 1.8, M.marbleShade), 1.04);
    s.visible = false;
    return put(g, s, x, y, z);
  };
  const reach = [[18.5, 3.0], [20.1, 2.2], [21.7, 1.5], [23.3, 1.1]].map(([x, z]) => step(x, TOP + 0.11, z));
  const stairs = [];
  // They turn towards the camera as they go down, so the whole flight stays in view.
  for (let i = 0; i < 9; i++) stairs.push(step(25.1 + i * 0.95, -0.45 - i * 0.95, 1.3 + i * 1.25, 0.42));
  const gate = new THREE.Group();
  const banner = new THREE.Group(); // hangs from the far post and faces the camera
  {
    for (const [z, h] of [[-1.75, 6.2], [1.75, 3.2]]) {
      const p = ink(box(0.6, h, 0.6, M.marble), 1.06);
      p.position.set(0, h / 2, z);
      const cap = ink(box(0.84, 0.4, 0.84, M.marbleShade), 1.06);
      cap.position.set(0, h + 0.2, z);
      gate.add(p, cap);
    }
    const cloth = box(3.6, 1.5, 0.08, saffron);
    cloth.position.set(1.8, 0, 0);
    banner.add(cloth);
    // The name of the road: one short line of letters.
    for (let i = 0; i < 7; i++) {
      const mark = box(0.2, i % 2 ? 0.5 : 0.78, 0.04, M.iron);
      mark.position.set(0.55 + i * 0.42, 0, 0.06);
      banner.add(mark);
    }
    banner.position.set(0.3, 5.1, -1.75);
    gate.add(banner);
    gate.visible = false;
    put(g, gate, 22.6, TOP, 1.25, -0.12);
  }
  const roadAll = [...slabs, ...reach, ...stairs];

  // ── The first traveller.
  const walker = new THREE.Group();
  {
    const cloak = ink(new THREE.Mesh(flat(new THREE.ConeGeometry(0.62, 1.7, 6)), cream), 1.08);
    cloak.position.y = 0.85;
    const head = ink(new THREE.Mesh(flat(new THREE.IcosahedronGeometry(0.34, 0)), toon(0xd9a27a)), 1.1);
    head.position.y = 1.95;
    const brim = ink(cyl(0.62, 0.62, 0.1, 8, wood), 1.08);
    brim.position.y = 2.25;
    const crown = ink(cyl(0.2, 0.36, 0.36, 8, wood), 1.08);
    crown.position.y = 2.46;
    walker.add(cloak, head, brim, crown);
    walker.scale.setScalar(1.5);
    walker.visible = false;
    g.add(walker);
  }
  // Up the steps, along the road, to the well for a drink, then in at the door.
  const last = stairs[stairs.length - 1].position;
  const WAY = [
    [last.x, last.y + 0.3, last.z], [25.2, -0.2, 1.1], [23.3, TOP, 1.1], [18.5, TOP, 3.0], [12.2, TOP, 6.5], [8.4, TOP, 5.4], [4.6, TOP, 3.6], [0.5, TOP, 4.9],
    [-5.4, TOP, 2.8], [-5.4, TOP, 2.8], [-1.2, TOP, 4.7], [0.2, TOP, 3.2], [0.2, TOP, 1.4],

  ];
  const wayLen = [0];
  for (let i = 1; i < WAY.length; i++) {
    const d = Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1], WAY[i][2] - WAY[i - 1][2]);
    wayLen.push(wayLen[i - 1] + Math.max(d, 3.2)); // a repeated point is a pause
  }
  const along = (k) => {
    const d = k * wayLen[wayLen.length - 1];
    let i = 1;
    while (i < WAY.length - 1 && wayLen[i] < d) i++;
    const f = unit((d - wayLen[i - 1]) / (wayLen[i] - wayLen[i - 1]));
    const a = WAY[i - 1];
    const b = WAY[i];
    const still = a[0] === b[0] && a[2] === b[2];
    walker.position.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + (still ? 0 : Math.abs(Math.sin(d * 2.1)) * 0.28), a[2] + (b[2] - a[2]) * f);
  };

  // ── The steps.
  const done = new Set();
  const STEP = {
    // "Everything" goes: the town first, the key last.
    haul() {
      for (const o of [...ticks, ...seals]) o.visible = false;
      cargo.forEach((o, i) => {
        const isKey = o === key;
        anim(isKey ? 2500 : 150 + i * 150, isKey ? 950 : 700, (e) => {
          away(o, e);
          if (isKey) o.rotation.y = e * 9;
          o.visible = e < 1;
        }, (k) => k);
      });
      // The heap comes up from under the floor just before its turn.
      anim(1750, 320, (e) => { heap.position.y = TOP - 2.6 * (1 - e); });
    },
    // And comes straight back, faster than it left.
    recall() {
      cargo.slice().reverse().forEach((o, i) => {
        anim(i * 55, 520, (e) => {
          away(o, 1 - e);
          o.rotation.y = o.userData.ry ?? 0;
          o.visible = true;
        });
      });
      anim(900, 300, (e) => {
        for (const o of [...ticks, ...seals]) {
          o.visible = e > 0;
          o.scale.setScalar(Math.max(0.001, e));
        }
        seals[2].scale.set(Math.max(0.001, e), Math.max(0.001, 0.62 * e), Math.max(0.001, e));
      });
    },
    // A stone beside each thing that stays.
    mark() {
      herms.forEach((h, i) => {
        drop(h, 200 + i * 560, 9, 360);
        anim(200 + i * 560 + 360, 420, (e) => { STAYS[i][0].rotation.x = (STAYS[i][0] === names ? -0.12 : 0) + Math.sin(e * Math.PI * 3) * 0.09 * (1 - e); }, line);
        pop(bounds[i], 200 + i * 560 + 300, 320);
      });
    },
    // The sign, and its four hundred lines.
    sign1() {
      sign.visible = true;
      drop(sign, 100, 8, 360);
      scroll.visible = true;
      anim(560, 1300, (e) => {
        scroll.scale.set(1, Math.max(0.001, unit(e * 5)), Math.max(0.001, e));
      }, (k) => 1 - Math.pow(1 - k, 2));
    },
    // Rolled back up to four.
    sign2() {
      anim(0, 520, (e) => {
        scroll.scale.set(1, Math.max(0.001, 1 - unit((e - 0.8) * 5)), Math.max(0.001, 1 - e));
        scroll.visible = e < 1;
      }, (k) => k * k);
      anim(520, 420, (e) => { board.scale.setScalar(1 + Math.sin(Math.PI * e) * 0.2); }, line);
    },
    // The road is opened: to the rim, through the gate, and down.
    open() {
      reach.forEach((s, i) => drop(s, 150 + i * 170, 5, 300));
      gate.visible = true;
      drop(gate, 900, 10, 420);
      anim(1350, 380, (e) => { banner.scale.set(Math.max(0.001, e), 1, 1); });
      stairs.forEach((s, i) => drop(s, 1500 + i * 130, 5, 300));
    },
    // Somebody comes up it.
    visitor() {
      anim(200, 3400, (k) => {
        along(unit(k / 0.97));
        walker.visible = k > 0 && k < 1;
        walker.scale.setScalar(1.5 * (1 - unit((k - 0.95) / 0.05)) + 0.001);
      }, line);
      pop(note, 3650, 300);
    },
    // The fix goes down the same road.
    update() {
      anim(0, 520, (e) => { house.position.y = house.userData.home.y + Math.sin(Math.PI * e) * 0.7; }, line);
      anim(420, 560, (e) => { seals[1].scale.setScalar(1 + Math.sin(Math.PI * e) * 0.2); }, line);
      anim(300, 300, (e) => {
        note.scale.setScalar(Math.max(0.001, 1 - e));
        note.visible = e < 1;
      }, line);
      roadAll.forEach((s, i) => {
        const y = s.userData.y ?? (s.userData.y = s.position.y);
        anim(700 + i * 55, 380, (e) => { s.position.y = y + Math.sin(Math.PI * e) * 0.5; }, line);
      });
    },
  };

  // Everything as it is when the episode opens: the town standing, nothing of Hermes's yet.
  const reset = () => {
    anims.length = 0;
    done.clear();
    for (const o of cargo) {
      o.position.copy(o.userData.home);
      o.rotation.z = o.userData.rz ?? 0;
      o.rotation.y = o.userData.ry ?? 0;
      o.visible = true;
    }
    heap.visible = false; // still under the floor
    for (const o of [...ticks, ...seals]) {
      o.visible = true;
      o.scale.setScalar(1);
    }
    seals[2].scale.set(1, 0.62, 1);
    for (const o of [...herms, ...bounds, ...reach, ...stairs, sign, scroll, note, gate, walker]) {
      o.visible = false;
      if (o.userData.y !== undefined) o.position.y = o.userData.y;
    }
    for (const o of bounds) o.scale.setScalar(1);
    names.rotation.x = -0.12;
    key.rotation.x = 0;
    heap.rotation.x = 0;
    scroll.scale.set(1, 1, 1);
    board.scale.setScalar(1);
    banner.scale.set(1, 1, 1);
    note.scale.setScalar(1);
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
  for (const o of cargo) o.userData.ry = o.rotation.y;

  // The road leaves by the right-hand edge, so the camera stands further right for it.
  const east = () => ({ p: [portrait() ? 6 : 3, FLOOR_Y + (portrait() ? 12 : 8), portrait() ? 66 : 35], t: [portrait() ? 8 : 11, FLOOR_Y + (portrait() ? -2 : 1.6), 1] });


  return {
    g,
    has: (name) => name in BEFORE,
    shots: {
      // The title screen: the finished town from above and the east, where the road will leave.
      'cover:quiet': () => ({ p: [portrait() ? 3 : 16, FLOOR_Y + (portrait() ? 25 : 15), portrait() ? 45 : 41], t: [portrait() ? 0 : -9, FLOOR_Y + (portrait() ? -8 : -7), portrait() ? 2 : 0] }),
      quiet: base.shots.after, bag: base.shots.after, door: base.shots.build, road: east, sent: east, town: base.shots.town,
    },

    enter(name) {
      base.enter('after');
      reset();
      if (BEFORE[name]) upTo(BEFORE[name]);
    },
    fx(name, t) {
      if (!(name in STEP)) return base.fx(name, t);
      now = t;
      const at = ORDER.indexOf(name);
      if (at > 0) upTo(ORDER[at - 1]);
      if (done.has(name)) return;
      done.add(name);
      STEP[name]();
    },
    frame(t) {
      now = t;
      base.frame(t);
      for (let i = anims.length - 1; i >= 0; i--) {
        const a = anims[i];
        if (t < a.t0) continue;
        const k = Math.min(1, (t - a.t0) / a.ms);
        a.fn(a.ease(k));
        if (k >= 1) anims.splice(i, 1);
      }
    },
    moving: () => anims.length > 0 || base.moving(),
  };
}
