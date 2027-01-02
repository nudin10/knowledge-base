import { createEngine } from './engine.js';
import { episodeMenu } from './episodes.js';

// Which episode this page is. Each has its own story and its own prompt log;
// everything else (engine, stage, styles) is shared.
const episode = Number(document.documentElement.dataset.episode) || 1;
const file = episode === 1 ? '' : String(episode); // script.js, script2.js, script3.js…
const [ep, { prompts }] = await Promise.all([import(`./script${file}.js`), import(`./prompts${file}.js`)]);

const q = new URLSearchParams(location.search);
const devMode = q.has('at') || q.has('dev');
const still = q.has('still');
if (still) document.documentElement.classList.add('still');
const reduced = still || matchMedia('(prefers-reduced-motion: reduce)').matches;

if (devMode) {
  // Put script errors on screen, where a screenshot can see them.
  const report = (msg) => {
    const p = document.createElement('pre');
    p.textContent = msg;
    p.style.cssText = 'position:fixed;inset:0 0 auto 0;z-index:99;margin:0;padding:12px;background:#b00020;color:#fff;font:14px/1.4 monospace;white-space:pre-wrap';
    document.body.append(p);
  };
  addEventListener('error', (e) => report(`${e.message}\n${e.filename}:${e.lineno}`));
  addEventListener('unhandledrejection', (e) => report(String(e.reason?.stack || e.reason)));
}

// ── Loading screen: the bolt fills as each part arrives.
const loader = document.getElementById('loader');
const game = document.getElementById('game');
const SHARE = { page: 0.1, type: 0.1, faces: 0.2, code: 0.35, paintings: 0.25 }; // rough share of the wait
const got = { page: 0, type: 0, faces: 0, code: 0, paintings: 0 };
const fill = (part, amount = 1) => {
  got[part] = amount;
  const p = Object.keys(SHARE).reduce((sum, k) => sum + SHARE[k] * got[k], 0);
  loader.style.setProperty('--p', p.toFixed(3));
  loader.setAttribute('aria-valuenow', String(Math.round(p * 100)));
};
const settled = (promise) => Promise.resolve(promise).catch(() => {});
fill('page'); // this file and the story are here

// The typefaces and each character's first face start downloading now, alongside the 3D code.
const type = document.fonts ? [document.fonts.load('900 1em "Big Shoulders Display"'), document.fonts.load('500 1em "Alegreya Sans"')] : [];
const typeIn = settled(Promise.all(type)).then(() => fill('type'));
const firstFaces = ep.EP.faces.map((name) => new Promise((done) => {
  const img = new Image();
  img.onload = img.onerror = done;
  img.src = 'assets/img/' + name + '.webp';
}));
const facesIn = Promise.all(firstFaces).then(() => fill('faces'));

// The story still plays if the 3D stage cannot load or start.
const idle = () => {};
let stage = { ok: false, setScene: idle, fx: idle, resize: idle, setPaused: idle, sleep: idle, ready: Promise.resolve() };
try {
  const { createStage } = await import('./stage.js');
  // An episode with a 3D set of its own brings it along.
  let sets = {};
  if (episode >= 3) {
    // Episode four's set is episode three's finished town with a road added.
    sets = { floor: episode === 3 ? (await import('./floor.js')).buildFloor : (await import('./road.js')).buildRoad };

  }

  performance.mark('stage-code');
  stage = createStage(document.getElementById('stage'), { reduced, episode, sets, cover: ep.EP.cover, ink: q.get('ink') !== '0', onProgress: (f) => fill('paintings', f) });

} catch (err) {
  console.warn('3D stage unavailable:', err);
}
performance.mark('stage-built');
fill('code');
document.documentElement.classList.toggle('no-webgl', !stage.ok);

if (devMode) window.__stage = stage;
const engine = createEngine({ stage, prompts, reduced, ep });
engine.boot();
episodeMenu(document.getElementById('ep-menu'), episode);


// Wait for the stage's first frame, the two typefaces and each character's
// first face. Nothing here can hold the page for ever: after twelve seconds
// the story opens with whatever has arrived.
Promise.race([
  Promise.all([settled(stage.ready).then(() => fill('paintings')), typeIn, facesIn]),
  new Promise((r) => setTimeout(r, 12000)),
]).then(() => {
  performance.mark('ready');
  document.documentElement.classList.add('ready');

  game.inert = false;
  loader.classList.add('done');
  setTimeout(() => { loader.hidden = true; }, reduced ? 0 : 900);
});

if (devMode && q.has('at')) {
  engine.dev({
    name: q.get('name'),
    domain: q.get('domain'),
    thing: q.get('thing'),
    made: q.get('made'),
    // ?v=why:make,sundial:asked stands in for answers given in an earlier episode
    answers: Object.fromEntries((q.get('v') || '').split(',').filter(Boolean).map((p) => p.split(':'))),
    at: q.get('at'),

    steps: Number(q.get('steps') || 0),
    choose: Number(q.get('choose') || 0),
  });
}

// Dev: ?entry opens the name form, ?log opens the backlog.
if (devMode && q.has('entry')) {
  document.getElementById('begin').click();
  if (q.get('entry') === '2') {
    document.getElementById('in-name').value = 'Theo';
    document.getElementById('entry-next').click();
  }
}
if (devMode && q.has('log')) document.getElementById('log-open').click();
