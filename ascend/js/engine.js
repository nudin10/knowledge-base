// The visual-novel engine: walks the story data, drives the page and the stage,
// and remembers where the reader got to.

import { EPISODES } from './episodes.js';

const CPS = 58; // typewriter speed, characters per second
const $ = (id) => document.getElementById(id);

// `ep` is one episode's story module: script.js, script2.js and so on.
export function createEngine({ stage, prompts, reduced, ep }) {
  const { story, DECREE, TRIAL, CAST, SUMMIT, EP } = ep;
  const KEY = EP.key;
  const game = $('game');
  const dlg = $('dlg');
  const choices = $('choices');
  const cutin = $('cutin');
  const actcard = $('actcard');
  const logDialog = $('log');

  const state = { i: 0, name: '', domain: '', thing: '', made: '', cp: null };
  const used = {}; // one-shot choices already taken this session
  let mode = 'idle'; // typing | line | choice | wait | input | trial | final | scrolls
  let fullText = '';
  let typer = 0;
  let timer = 0;
  let waitDone = null;
  let fast = false; // dev stepping: no typing, no waits
  let keyboard = false;
  let lastSpeaker = '';
  const vars = {}; // what the reader chose this session, for lines that depend on it
  let queue = []; // replies owed to the choice just made
  let queued = false; // the line on screen came from that queue
  let current = null; // the line on screen, kept so it can be written again if the reader changes their name

  const labels = new Map();
  story.forEach((n, i) => {
    if (n.label) labels.set(n.label, i);
    if (n.id) labels.set(n.id, i);
  });

  // "solar farms" becomes "Solar Farms" wherever it is part of the reader's
  // title. Small joining words stay low, and anything the reader already
  // capitalised (AI, HVAC, iOS) is left exactly as typed.
  const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);
  const titleCase = (v) => v.split(' ').map((w, i) => {
    if (/[A-Z]/.test(w)) return w;
    if (i > 0 && SMALL.has(w)) return w;
    return w.split('-').map((p) => p.replace(/^[^\p{L}]*\p{L}/u, (m) => m.toUpperCase())).join('-');
  }).join(' ');
  // A typed name gets a capital on each word: "ada lovelace" becomes "Ada Lovelace".
  // Capitals the reader typed are kept ("McKay", "JD") unless the whole name
  // was shouted, and name particles typed in lower case stay that way.
  const PARTICLES = new Set(['al', 'bin', 'binti', 'bte', 'da', 'de', 'del', 'den', 'der', 'di', 'dos', 'du', 'ibn', 'la', 'le', 'van', 'von']);
  const properName = (v) => {
    const base = /\p{Ll}/u.test(v) || v.length <= 3 ? v : v.toLowerCase();
    return base.split(' ').map((w, i) => {
      if (i > 0 && PARTICLES.has(w)) return w;
      return w
        .replace(/(^|-)(\p{Ll})/gu, (m, a, c) => a + c.toUpperCase())
        .replace(/(^|-)(\p{L}['’])(\p{Ll})/gu, (m, a, q, c) => a + q + c.toUpperCase()); // O'Brien, D'Angelo
    }).join(' ');
  };
  const fmt = (t) => {
    const thing = state.thing.replace(/[.!?]+$/, '');
    const made = state.made.replace(/[.!?]+$/, '');
    return t
      .replaceAll('{made}', made)
      .replaceAll('{Made}', made.charAt(0).toUpperCase() + made.slice(1))
      .replaceAll('{name}', state.name)
      .replaceAll('{domain}', state.domain)
      .replaceAll('{Domain}', titleCase(state.domain))
      .replaceAll('{thing}', thing)
      .replaceAll('{Thing}', thing.charAt(0).toUpperCase() + thing.slice(1));
  };
  const show = (el, on) => { el.hidden = !on; };
  const screen = (name) => { game.dataset.screen = name; };

  // ── Saving
  const read = (key) => {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  };
  const load = () => read(KEY);
  // Who the reader is, when this episode can be started without asking:
  // a later episode reads the name, field and answers saved by the one before.
  const known = () => {
    // EP.from may list several saves, latest episode first; the first that knows the reader is used.
    const p = [].concat(EP.from || []).map(read).find((s) => s && s.name && s.domain);
    if (!p) return null;
    return { name: properName(p.name), domain: p.domain, thing: p.thing || '', v: p.v || {} };
  };
  const reset = () => {
    Object.assign(state, { name: '', domain: '', thing: '', made: '', cp: null });
    for (const k of Object.keys(vars)) delete vars[k];
    const who = known();
    if (who) {
      Object.assign(state, { name: who.name, domain: who.domain, thing: who.thing });
      Object.assign(vars, who.v);
    }
    return Boolean(who);
  };
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...state, v: vars })); } catch { /* private mode: play on without saving */ }
  };
  const wipe = () => {
    try { localStorage.removeItem(KEY); } catch { /* nothing to clear */ }
  };

  // ── Cast
  const src = (who, e) => `assets/img/${who}-${e}.webp`;
  const sprites = {};
  // Every expression is its own image, stacked in the same box and decoded up
  // front. Changing face only flips which one is visible, so nothing reloads
  // and nothing flickers.
  document.querySelectorAll('.sprite').forEach((el) => {
    const who = el.dataset.who;
    const list = CAST[who].expressions;
    const faces = {};
    for (const e of list) {
      const img = new Image();
      img.alt = '';
      img.decoding = 'sync';
      img.addEventListener('error', () => {
        img.dataset.bad = '1';
        if (e === list[0]) el.classList.add('missing');
        // If this face was already called for, show the resting one in its place.
        const s = sprites[who];
        if (s && s.e === e && e !== list[0]) {
          img.classList.remove('show');
          faces[list[0]].classList.add('show');
          s.e = list[0];
        }
      });

      img.src = src(who, e);
      if (img.decode) img.decode().catch(() => {});
      if (e === list[0]) img.classList.add('show');
      el.append(img);
      faces[e] = img;
    }
    if (who === 'talos') {
      // Drawn over the sprite while he works: a scan band, a visor flare, effort marks.
      const scan = document.createElement('span');
      scan.className = 'work-scan';
      const visor = document.createElement('span');
      visor.className = 'work-visor';
      const marks = document.createElement('span');
      marks.className = 'work-marks';
      marks.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
      el.append(scan, visor, marks);
    }
    sprites[who] = { el, faces, e: list[0] };
  });
  $('cutin').querySelector('img').addEventListener('error', (e) => e.target.remove());

  const setExpr = (who, e, pop) => {
    const s = sprites[who];
    const list = CAST[who].expressions;
    let ex = list.includes(e) ? e : list[0];
    if (s.faces[ex].dataset.bad) ex = list[0]; // a missing face falls back to the default one
    if (s.e === ex) return;
    const visible = s.el.classList.contains('on');
    const old = s.faces[s.e];
    // Off stage, the change is instant, so he never walks on mid-fade from his last face.
    if (!visible) old.style.transition = 'none';
    old.classList.remove('show');
    s.faces[ex].classList.add('show');
    s.e = ex;
    if (!visible) {
      void old.offsetWidth;
      old.style.transition = '';
    }
    if (pop && visible) {
      s.el.classList.remove('swap');
      void s.el.offsetWidth;
      s.el.classList.add('swap');
    }
  };
  const setWork = (on) => {
    sprites.talos.el.classList.toggle('working', on);
    dlg.classList.toggle('working', on);
  };
  const enter = (who) => {
    sprites[who].el.classList.add('on');
  };
  const leave = (who) => {
    sprites[who].el.classList.remove('on', 'speaking');
  };
  const clearStage = () => {
    for (const s of Object.values(sprites)) s.el.classList.remove('on', 'speaking');
    setWork(false);
    show(dlg, false);
    cutin.classList.remove('on');
    choices.classList.remove('on');
    choices.replaceChildren();
    lastSpeaker = '';
  };
  const speak = (who) => {
    for (const [k, s] of Object.entries(sprites)) s.el.classList.toggle('speaking', k === who);
  };

  // ── HUD
  let altShown = 0;
  let altAnim = 0;
  const paintAlt = (m) => {
    $('alt-num').textContent = Math.round(m).toLocaleString('en-US');
    $('alt-fill').parentElement.style.setProperty('--h', (m / SUMMIT).toFixed(4));
  };
  const setAlt = (m, instant) => {
    cancelAnimationFrame(altAnim);
    if (instant || reduced || fast) {
      altShown = m;
      paintAlt(m);
      return;
    }
    const from = altShown;
    const t0 = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / 2400);
      altShown = from + (m - from) * (1 - Math.pow(1 - k, 3));
      paintAlt(altShown);
      if (k < 1) altAnim = requestAnimationFrame(tick);
    };
    altAnim = requestAnimationFrame(tick);
  };
  const setHud = (tag, title) => {
    const b = document.createElement('b');
    b.textContent = tag;
    const s = document.createElement('span');
    s.textContent = title;
    $('hud-act').replaceChildren(b, s);
  };
  const actBefore = (i) => {
    for (let k = i; k >= 0; k--) if (story[k].act) return story[k];
    return null;
  };

  // ── Backlog
  const logLine = (who, name, text) => {
    const li = document.createElement('li');
    li.dataset.who = who;
    const b = document.createElement('b');
    b.textContent = name;
    li.append(b, text);
    $('log-list').append(li);
  };

  // ── Typewriter. The whole line is laid out at once and revealed in place,
  //    so words never jump to a new row while they are being typed.
  const paint = (n) => {
    $('dlg-on').textContent = fullText.slice(0, n);
    $('dlg-off').textContent = fullText.slice(n);
  };
  const finishTyping = () => {
    cancelAnimationFrame(typer);
    paint(fullText.length);
    mode = 'line';
    dlg.classList.add('ready');
  };
  const type = (text) => {
    cancelAnimationFrame(typer);
    fullText = text;
    $('dlg-sr').textContent = text;
    dlg.classList.remove('ready');
    if (reduced || fast) return finishTyping();
    mode = 'typing';
    paint(0);
    // The clock starts at the first frame's own timestamp. A frame's timestamp
    // can be earlier than "now", and counting from "now" once made the first
    // frame compute a negative length and flash nearly the whole line.
    let t0 = -1;
    let shown = 0;
    const tick = (now) => {
      if (t0 < 0) t0 = now;
      const n = Math.max(0, Math.min(text.length, Math.floor(((now - t0) / 1000) * CPS)));
      if (n !== shown) {
        shown = n;
        paint(n);
      }
      if (n >= text.length) return finishTyping();
      typer = requestAnimationFrame(tick);
    };
    typer = requestAnimationFrame(tick);
  };

  const wait = (ms, fn) => {
    mode = 'wait';
    waitDone = fn;
    clearTimeout(timer);
    if (fast) return;
    timer = setTimeout(() => {
      const f = waitDone;
      waitDone = null;
      if (f) f();
    }, ms);
  };

  // ── Node handlers
  const doAct = (n) => {
    state.cp = n.id;
    save();
    clearStage();
    screen('play');
    stage.setScene(n.scene);
    setHud(`Act ${n.act}`, n.title);
    setAlt(n.alt);
    $('actcard-n').textContent = n.act;
    $('actcard-t').textContent = n.title;
    actcard.classList.add('on');
    game.classList.add('carding');
    wait(reduced ? 1400 : 2500, () => {
      actcard.classList.remove('on');
      game.classList.remove('carding');
      next();
    });
  };

  const doLine = (n) => {
    // Face first, entrance second: someone walking on arrives already wearing
    // the right face, instead of changing it halfway through the walk.
    // Whoever is not speaking goes back to their resting face.
    for (const who of Object.keys(sprites)) {
      const list = CAST[who].expressions;
      if (list.length > 1) setExpr(who, who === n.s ? n.e || list[0] : list[0], who === n.s);
    }
    (n.exit || []).forEach(leave);
    (n.enter || []).forEach(enter);
    enter(n.s);
    speak(n.s);
    setWork(Boolean(n.work));
    show(dlg, true);
    dlg.dataset.who = n.s;
    $('dlg-name').textContent = CAST[n.s].name;
    if (lastSpeaker !== n.s) {
      dlg.classList.remove('pop');
      void dlg.offsetWidth; // restart the name plate's entrance
      dlg.classList.add('pop');
      lastSpeaker = n.s;
    }
    cutin.classList.toggle('on', Boolean(n.cut));
    if (n.fx) stage.fx(n.fx);
    current = n;
    const text = fmt(n.t);
    logLine(n.s, CAST[n.s].name, text);
    type(text);
  };

  const pick = (n, at, o) => {
    logLine('you', state.name, fmt(o.t));
    if (o.once) used[`${at}:${o.k}`] = true;
    if (o.set) Object.assign(vars, o.set);
    choices.classList.remove('on');
    choices.replaceChildren();
    queue = (o.r || []).slice(); // what they say back to this particular answer
    state.i = o.go ? labels.get(o.go) : at + 1;
    run();
  };
  const doChoice = (n) => {
    const at = state.i;
    const opts = n.choice.map((o, k) => ({ ...o, k })).filter((o) => !(o.once && used[`${at}:${o.k}`]));
    choices.replaceChildren(...opts.map((o, j) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice';
      b.style.setProperty('--i', j);
      const num = document.createElement('span');
      num.className = 'choice-n';
      num.textContent = j + 1;
      num.setAttribute('aria-hidden', 'true');
      const t = document.createElement('span');
      t.textContent = fmt(o.t);
      b.append(num, t);
      b.addEventListener('click', () => pick(n, at, o));
      return b;
    }));
    choices.classList.add('on');
    setWork(false);
    dlg.classList.remove('ready');
    mode = 'choice';
  };

  const doFx = (n) => {
    stage.fx(n.fx);
    game.classList.add('watch'); // clear the cast away so the stage can be seen
    wait(reduced ? 900 : n.wait, () => {
      game.classList.remove('watch');
      next();
    });
  };

  // Someone walks off, and the stage holds for a moment before the next line.
  const doLeave = (n) => {
    n.leave.forEach(leave);
    setWork(false);
    show(dlg, false);
    lastSpeaker = '';
    wait(reduced ? 300 : n.wait || 900, next);
  };

  const doTrial = (n) => {
    state.cp = n.id;
    save();
    clearStage();
    screen('trial');
    stage.setScene(n.scene);
    const act = actBefore(state.i);
    setHud(`Act ${act.act}`, act.title);
    setAlt(n.alt, true);
    $('decree').textContent = fmt(DECREE);
    $('trial-say-a').textContent = TRIAL.say;
    $('trial-say-b').textContent = TRIAL.say;
    // On a wide screen the teacher stands beside the card; on a narrow one the styles hide them.
    enter(TRIAL.who);
    setExpr(TRIAL.who, TRIAL.e);
    speak(TRIAL.who);
    $('copy-note').textContent = '';
    show($('trial'), true);
    $('trial').scrollTop = 0;
    mode = 'trial';
    $('trial-yes').onclick = () => leaveTrial(n.yes);
    $('trial-no').onclick = () => leaveTrial(n.no);
  };
  const leaveTrial = (label) => {
    show($('trial'), false);
    // On a narrow screen the cast was hidden behind the card, so send the
    // teacher off first and let them walk back on with the next line.
    if (getComputedStyle(sprites[TRIAL.who].el.parentElement).display === 'none') clearStage();
    screen('play');
    state.i = labels.get(label);
    run();
  };

  const doInput = (n) => {
    const form = $('answer');
    const field = $('answer-in');
    $('answer-q').textContent = n.ask;
    field.placeholder = n.placeholder || '';
    field.value = '';
    show(form, true);
    dlg.classList.remove('ready');
    mode = 'input';
    const done = (value) => {
      state[n.input] = value;
      save();
      show(form, false);
      if (value) logLine('you', state.name, value);
      next();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      done(field.value.trim().replace(/\s+/g, ' '));
    };
    $('answer-skip').onclick = () => done('');
    if (!fast) field.focus({ preventScroll: true });
  };

  // The name is set as large as the screen allows, then brought down until the
  // whole block (name, rank, first work and the button) fits on screen. A long
  // or two-word name used to push the button off the bottom.
  const fitAsc = () => {
    const asc = $('asc');
    if (asc.hidden) return;
    const name = $('asc-name');
    const body = name.parentElement;
    const longest = Math.max(4, ...state.name.split(/\s+/).map((w) => w.length));
    const pad = parseFloat(getComputedStyle(asc).paddingTop) || 0;
    // The block is tilted five degrees, which costs about 9% of its width in height.
    const room = asc.clientHeight - 2 * pad - body.offsetWidth * 0.09;
    let size = Math.min(window.innerHeight * 0.44, Math.max(48, (window.innerWidth * 0.86) / (0.5 * longest)));
    name.style.fontSize = size + 'px';
    for (let k = 0; k < 60 && size > 40 && body.offsetHeight > room; k++) {
      size = Math.max(40, size * 0.95);
      name.style.fontSize = size + 'px';
    }
  };
  window.addEventListener('resize', fitAsc);
  const doAscend = (n) => {
    state.cp = n.id;
    save();
    clearStage();
    screen('asc');
    stage.fx(n.fx || 'gate');
    stage.setScene(n.scene || 'ascend');
    const asc = $('asc');
    const work = state[n.work || 'thing'];
    $('asc-name').textContent = state.name;
    $('asc-domain').textContent = titleCase(state.domain);
    $('asc-thing').textContent = work;
    show($('asc-work'), Boolean(work));
    wait(reduced ? 500 : 3800, () => {
      show(asc, true);
      fitAsc();
      void asc.offsetWidth;
      asc.classList.add('on');
      mode = 'final';
      if (keyboard) $('asc-next').focus();
    });
    $('asc-next').onclick = () => {
      if (asc.classList.contains('out')) return;
      // The yellow lifts off the top of the screen and the dawn is underneath.
      asc.classList.add('out');
      screen('play');
      setHud('After', 'The scrolls');
      stage.setScene(n.after || 'dawn');
      wait(reduced ? 0 : 850, () => {
        asc.classList.remove('on', 'out');
        show(asc, false);
        next();
      });
    };
  };

  const doScrolls = (n) => {
    state.cp = n.id;
    save();
    // The sheet slides up over Zeus; he is cleared away once it has covered him.
    // The 3D stops drawing for the sheet: the dawn sky holds still while the
    // sheet slides over it, and the long list then scrolls on a quiet GPU.
    const covered = dlg.hidden || reduced || fast ? 0 : 900;
    stage.setScene(n.scene || 'dawn');
    if (covered) {
      stage.sleep(true);
      setTimeout(clearStage, covered);
    } else {
      clearStage();
      // Arriving straight here (a saved game), the dawn is drawn first.
      if (!fast) setTimeout(() => stage.sleep(true), 1500);
    }
    screen('scrolls');
    $('scrolls-list').replaceChildren(...prompts.map((p) => {
      const li = document.createElement('li');
      const meta = document.createElement('p');
      meta.className = 'scroll-meta';
      const b = document.createElement('b');
      b.textContent = p.n;
      meta.append(b, p.meta);
      const text = document.createElement('p');
      text.className = 'scroll-text';
      text.textContent = p.text;
      li.append(meta, text);
      return li;
    }));
    show($('scrolls'), true);
    $('scrolls').scrollTop = 0;
    mode = 'scrolls';
  };

  // ── The loop
  // A line marked `when` only plays after a particular choice or answer.
  const passes = (n) => {
    if (!n.when) return true;
    const have = vars[n.when[0]] ?? state[n.when[0]] ?? '';
    return n.when[1] === '*' ? Boolean(have) : have === n.when[1];
  };
  function run() {

    for (;;) {
      if (queue.length) {
        const q = queue.shift();
        if (!passes(q)) continue;
        queued = true;
        return doLine(q);
      }
      queued = false;
      const n = story[state.i];
      if (!n) return;
      if (!passes(n)) { state.i++; continue; }
      if (n.go) { state.i = labels.get(n.go); continue; }
      if (n.act) return doAct(n);
      if (n.s) return doLine(n);
      if (n.choice) return doChoice(n);
      if (n.ascend) return doAscend(n); // before fx: the ending names a stage effect of its own
      if (n.fx) return doFx(n);
      if (n.leave) return doLeave(n);
      if (n.trial) return doTrial(n);
      if (n.input) return doInput(n);

      if (n.scroll) return doScrolls(n);
      state.i++; // a bare label
    }
  }
  function next() {
    state.i++;
    run();
  }
  const advance = () => {
    if (mode === 'typing') return finishTyping();
    if (mode === 'line') {
      cutin.classList.remove('on');
      dlg.classList.remove('ready');
      return queued ? run() : next();
    }
    if (mode === 'wait') {
      clearTimeout(timer);
      const f = waitDone;
      waitDone = null;
      if (f) f();
    }
  };

  // The menu button shows on the title screen only once there is a name to change.
  const knowReader = () => game.toggleAttribute('data-known', Boolean(state.name && state.domain));

  // The reader changes their name or what they look after, from the menu.
  const rename = (name, domain) => {
    state.name = properName(name);
    state.domain = domain;
    // Every episode's save is the same reader, so each one that exists takes the change.
    for (const key of new Set([KEY, ...EPISODES.map((e) => `ascend.v${e.n}`)])) {
      const s = read(key);

      if (!s || !s.name) continue;
      try { localStorage.setItem(key, JSON.stringify({ ...s, name: state.name, domain: state.domain })); } catch { /* private mode */ }
    }
    // Then whatever is on screen that says it.
    if ($('title-hello-name')) $('title-hello-name').textContent = state.name;
    $('asc-name').textContent = state.name;
    $('asc-domain').textContent = titleCase(state.domain);
    fitAsc();
    if (mode === 'trial') $('decree').textContent = fmt(DECREE);
    if (current && !dlg.hidden) {
      fullText = fmt(current.t);
      $('dlg-sr').textContent = fullText;
      if (mode === 'typing') finishTyping();
      else paint(fullText.length);
    }

    if (mode === 'choice') doChoice(story[state.i]);
  };

  const startAt = (id) => {
    knowReader();
    show($('title'), false);
    show($('entry'), false);
    screen('play');
    state.i = labels.get(id);
    const act = actBefore(state.i);
    if (act) {
      setHud(`Act ${act.act}`, act.title);
      setAlt(act.alt, true);
      // Landing mid-act (a test jump to a label): put the camera where that act happens.
      const n = story[state.i];
      if (!n.act && !n.trial && !n.ascend && !n.scroll) stage.setScene(act.scene, { instant: true });
    }
    run();

  };

  // ── Title and name entry
  const clean = (v) => v.trim().replace(/\s+/g, ' ');
  const openEntry = () => {
    show($('title'), false);
    show($('entry'), true);
    screen('entry');
    $('in-name').focus({ preventScroll: true });
  };
  const boot = () => {
    const s = load();
    let met = reset(); // true when an earlier episode already knows the reader
    if (s && s.name && s.cp && labels.has(s.cp)) {
      Object.assign(state, { name: properName(s.name || ''), domain: s.domain || '', thing: s.thing || '', made: s.made || '', cp: s.cp });
      Object.assign(vars, s.v || {});
      show($('begin'), false);
      show($('continue'), true);
      show($('restart'), true);
    }
    // A later episode greets a returning reader by name.
    const hello = $('title-hello');
    if (hello) {
      hello.hidden = !met;
      if (met) $('title-hello-name').textContent = state.name;
    }
    knowReader();
    const begin = () => (met ? startAt(EP.start) : openEntry());
    $('begin').addEventListener('click', begin);
    $('continue').addEventListener('click', () => startAt(state.cp));
    $('restart').addEventListener('click', () => {
      wipe();
      met = reset();
      begin();
    });

    const steps = [...document.querySelectorAll('.entry-step')];
    let step = 0;
    $('entry').addEventListener('submit', (e) => {
      e.preventDefault();
      if (step === 0) {
        const v = clean($('in-name').value);
        if (!v) {
          $('err-name').textContent = 'Even a minor god has a name. Type yours.';
          return $('in-name').focus();
        }
        state.name = properName(v);
        $('err-name').textContent = '';
        step = 1;
        show(steps[0], false);
        show(steps[1], true);
        $('entry-next').textContent = 'Begin the climb';
        return $('in-domain').focus({ preventScroll: true });
      }
      const v = clean($('in-domain').value).replace(/[.!]+$/, '');
      if (!v) {
        $('err-domain').textContent = 'Name something you work on, however small.';
        return $('in-domain').focus();
      }
      state.domain = v;
      startAt(EP.start);
    });

    // ── Advancing
    game.addEventListener('click', (e) => {
      if (e.target.closest('button, a, input, form, dialog, .trial, .scrolls, .asc')) return;
      advance();
    });
    $('next').addEventListener('click', advance);
    document.addEventListener('pointerdown', () => { keyboard = false; });
    document.addEventListener('keypress', (e) => {
      if (mode === 'choice' && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    }, true);
    document.addEventListener('keydown', (e) => {
      keyboard = true;
      if (logDialog.open || e.target.closest('input, textarea')) return;
      if (mode === 'choice') {
        // Number keys pick outright. Arrows move a highlight; Enter or Space
        // confirms it. The first Enter only highlights, so mashing a key to
        // hurry the text along never picks an answer by accident.
        const btns = [...choices.children];
        const at = btns.indexOf(document.activeElement);
        if (e.repeat) { // a held key must not run on into an answer
          if (e.key === 'Enter' || e.key === ' ') e.preventDefault();
          return;
        }
        if (/^[1-9]$/.test(e.key)) {
          const b = btns[Number(e.key) - 1];
          if (b) b.click();
          return;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
          const to = at < 0 ? (step > 0 ? 0 : btns.length - 1) : (at + step + btns.length) % btns.length;
          btns[to].focus();
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          // Handled here in full, so the browser's own "key press clicks the
          // focused button" never fires a second time.
          e.preventDefault();
          if (at < 0) btns[0].focus();
          else btns[at].click();
        }
        return;
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        if (e.target.closest('button, a')) return;
        if (mode === 'typing' || mode === 'line' || mode === 'wait') {
          e.preventDefault();
          advance();
        }
      }
    });

    // ── Menu: what has been said, who the reader is, and the way out
    const tabs = [...logDialog.querySelectorAll('[role="tab"]')];
    const showTab = (id) => {
      for (const t of tabs) {
        const on = t.id === id;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        $(t.getAttribute('aria-controls')).hidden = !on;
      }
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => showTab(t.id));
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const open = tabs.filter((x) => !x.hidden);
        const to = open[(open.indexOf(t) + (e.key === 'ArrowRight' ? 1 : open.length - 1)) % open.length];
        showTab(to.id);
        to.focus();
      });
    });
    const title = () => { $('you-title').textContent = titleCase(clean($('you-domain').value).replace(/[.!]+$/, '')) || '…'; };
    $('you-domain').addEventListener('input', title);
    $('panel-you').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = clean($('you-name').value);
      const domain = clean($('you-domain').value).replace(/[.!]+$/, '');
      if (!name) {
        $('you-note').textContent = 'Even a minor god has a name. Type yours.';
        return $('you-name').focus();
      }
      if (!domain) {
        $('you-note').textContent = 'Name something you work on, however small.';
        return $('you-domain').focus();
      }
      rename(name, domain);
      $('you-name').value = state.name;
      $('you-note').textContent = 'Saved.';
    });
    $('leave').addEventListener('click', () => {
      // The episode is loaded afresh at its title. The save is untouched, so Continue is waiting there.
      location.href = location.pathname;
    });
    $('log-open').addEventListener('click', () => {
      const list = $('log-list');
      const said = [...list.children].some((li) => !li.classList.contains('log-empty'));
      if (!said && !list.children.length) {
        const li = document.createElement('li');
        li.className = 'log-empty';
        li.textContent = 'Nothing has been said yet.';
        list.append(li);
      } else if (said) {
        list.querySelector('.log-empty')?.remove();
      }
      // Someone we have no name for yet has nothing to change.
      const named = Boolean(state.name && state.domain);
      $('tab-you').hidden = !named;
      $('you-name').value = state.name;
      $('you-domain').value = state.domain;
      $('you-note').textContent = '';
      title();
      show($('menu-foot'), game.dataset.screen !== 'title');
      showTab(named && !said ? 'tab-you' : 'tab-log');
      logDialog.showModal();
      list.scrollTop = list.scrollHeight;
    });

    $('log-close').addEventListener('click', () => logDialog.close());
    logDialog.addEventListener('click', (e) => { if (e.target === logDialog) logDialog.close(); });

    // ── Trial card: copy the decree
    $('copy').addEventListener('click', async () => {
      const text = fmt(DECREE);
      try {
        await navigator.clipboard.writeText(text);
        $('copy-note').textContent = 'Copied. Paste it into your agent.';
      } catch {
        const range = document.createRange();
        range.selectNodeContents($('decree'));
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        $('copy-note').textContent = "Couldn't copy it for you. It's selected, so copy it by hand.";
      }
    });

    $('again').addEventListener('click', () => {
      wipe();
      location.href = location.pathname;
    });
  };

  // ── Dev: jump straight to a point in the story, for screenshots and testing.
  //    ?at=act3&steps=5&choose=1
  const dev = ({ name, domain, thing, made, at, steps = 0, choose = 0, answers = {} }) => {
    Object.assign(state, { name: properName(name || 'Theo'), domain: domain || 'solar farms', thing: thing || '', made: made || '' });
    Object.assign(vars, answers);
    fast = true;
    startAt(labels.has(at) ? at : EP.start);

    for (let k = 0; k < steps; k++) {
      if (mode === 'typing' || mode === 'line' || mode === 'wait') advance();
      else if (mode === 'choice') choices.children[Math.min(choose, choices.children.length - 1)].click();
      else if (mode === 'input') $('answer-skip').click();
      else if (mode === 'final') $('asc-next').click();
      else break;
    }
    fast = false;
    return mode;
  };

  return { boot, dev };
}
