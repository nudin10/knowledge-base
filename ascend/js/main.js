import { createEngine } from './engine.js';
import { prompts } from './prompts.js';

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

// The story still plays if the 3D stage cannot load or start.
const idle = () => {};
let stage = { ok: false, setScene: idle, fx: idle, resize: idle, setPaused: idle };
try {
  const { createStage } = await import('./stage.js');
  stage = createStage(document.getElementById('stage'), { reduced, ink: q.get('ink') !== '0' });
} catch (err) {
  console.warn('3D stage unavailable:', err);
}
document.documentElement.classList.toggle('no-webgl', !stage.ok);

if (devMode) window.__stage = stage;
const engine = createEngine({ stage, prompts, reduced });
engine.boot();

if (devMode && q.has('at')) {
  engine.dev({
    name: q.get('name'),
    domain: q.get('domain'),
    thing: q.get('thing'),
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
