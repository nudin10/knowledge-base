// Every episode that exists, in order. Adding a line here puts the episode in
// the menu on every title screen. Links are relative to the series folder.
export const EPISODES = [
  { n: 1, numeral: 'I', title: 'The first climb', href: './' },
  { n: 2, numeral: 'II', title: 'The day after', href: '2/' },
  { n: 3, numeral: 'III', title: 'Something larger', href: '3/' },
  // `draft: true` on a line lists that episode only on its own title screen, so it can be played before it is published.
  { n: 4, numeral: 'IV', title: 'The road down', href: '4/' },



];

// The episode menu on the title screen: a button that opens a list of links.
export function episodeMenu(root, current) {
  if (!root) return;
  const here = EPISODES.find((e) => e.n === current) || EPISODES[0];
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  const btn = el('button', 'ep-btn');
  btn.type = 'button';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'ep-list');
  btn.append(el('span', '', 'Episode'), el('b', '', here.numeral));
  btn.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16l8-9 8 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square"/></svg>');

  const list = el('ul', 'ep-list');
  list.id = 'ep-list';
  list.hidden = true;
  for (const e of EPISODES) {
    if (e.draft && e !== here) continue;
    const a = el('a');
    a.href = e.href;
    if (e === here) a.setAttribute('aria-current', 'page');
    a.append(el('b', '', e.numeral), el('span', '', e.title));
    const li = el('li');
    li.append(a);
    list.append(li);
  }
  root.append(btn, list);

  const links = () => [...list.querySelectorAll('a')];
  const open = (v) => {
    list.hidden = !v;
    btn.setAttribute('aria-expanded', String(v));
    root.classList.toggle('open', v);
  };
  btn.addEventListener('click', () => open(list.hidden));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !list.hidden) {
      open(false);
      btn.focus();
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (list.hidden) open(true);
      const all = links();
      const at = all.indexOf(document.activeElement);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const to = at < 0 ? all.findIndex((a) => a.hasAttribute('aria-current')) : (at + step + all.length) % all.length;
      all[to].focus();
    }
  });
  // Closes when the reader taps elsewhere or tabs away.
  document.addEventListener('pointerdown', (e) => {
    if (!root.contains(e.target)) open(false);
  });
  root.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !root.contains(e.relatedTarget)) open(false);
  });
}
