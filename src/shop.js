import green from './assets/green.webp';
import light from './assets/light.webp';
import medium from './assets/medium.webp';
import dark from './assets/dark.webp';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const beans = { green, light, medium, dark };
$$('img[data-bean]').forEach(i => i.src = beans[i.dataset.bean]);

const LEVELS = {
  light: 'Bright and lively, with more of the origin in the cup. Lovely as a pour-over.',
  medium: 'Rounded and sweet, with a balance of brightness and body. The easy all-rounder.',
  dark: 'Heavy and bold, with bitter cocoa and smoke. Stands up well to milk.'
};
function level(name) {
  $$('.lineup button').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === name));
  $('#verdict').textContent = LEVELS[name];
}
$$('.lineup button').forEach(b => b.onclick = () => level(b.dataset.level));
level('medium');

const COFFEES = [
  { id: 'house', name: 'House blend', roast: 'Medium roast', colour: '#a8300f', ink: '#fff3e2' },
  { id: 'single', name: 'Single origin', roast: 'Light roast', colour: '#ecd27c', ink: '#1c1606' },
  { id: 'dark', name: 'Dark roast', roast: 'Dark roast', colour: '#2a130a', ink: '#ffb257' },
  { id: 'decaf', name: 'Decaf', roast: 'Medium roast', colour: '#f3e3b4', ink: '#2a130a' }
];
const bag = c => `<svg class="bag" viewBox="0 0 100 130" aria-hidden="true"><path d="M14 14h72l8 112H6z" fill="${c.colour}" stroke="#1c1606" stroke-width="2"/><path d="M14 4h72v14H14z" fill="${c.colour}" stroke="#1c1606" stroke-width="2"/><ellipse cx="50" cy="68" rx="19" ry="27" transform="rotate(25 50 68)" fill="${c.ink}"/><path d="M62 45C38 60 66 76 39 92" fill="none" stroke="${c.colour}" stroke-width="5"/></svg>`;
$('#list').innerHTML = COFFEES.map(c => `<li class="row"><div><h3>${c.name}</h3><p>${c.roast}. [Origin], [tasting notes], [price per 250 g]</p></div>${bag(c)}<button type="button" class="add" data-id="${c.id}" aria-label="Add ${c.name} to order">Add to order</button></li>`).join('');

const basket = {};
function drawBasket() {
  const items = COFFEES.filter(c => basket[c.id]);
  const total = items.reduce((n, c) => n + basket[c.id], 0);
  $('#basket').innerHTML = items.length ? items.map(c => `<li><span>${c.name}</span><span class="qty"><button type="button" data-id="${c.id}" data-d="-1" aria-label="One less ${c.name}">−</button><b>${basket[c.id]}</b><button type="button" data-id="${c.id}" data-d="1" aria-label="One more ${c.name}">+</button></span></li>`).join('') : '<li>No bags yet. <a href="#coffees">Pick one</a></li>';
  const tray = $('.tray'); tray.hidden = !total; tray.textContent = `Your order: ${total} ${total === 1 ? 'bag' : 'bags'}`;
  $('#status').textContent = '';
}
function change(id, d) { basket[id] = Math.max(0, (basket[id] || 0) + d); drawBasket(); }
$('#list').addEventListener('click', e => {
  const b = e.target.closest('.add'); if (!b) return;
  change(b.dataset.id, 1); b.textContent = 'Added';
  clearTimeout(b.t); b.t = setTimeout(() => b.textContent = 'Add to order', 1200);
});
$('#basket').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const { id, d } = b.dataset; change(id, +d);
  ($(`#basket [data-id="${id}"][data-d="${d}"]`) || $('#place')).focus({ preventScroll: true });
});
$('#place').onclick = () => {
  const any = Object.values(basket).some(Boolean);
  $('#status').textContent = any ? `Checkout is not connected yet, so nothing was ordered or charged. You chose: ${$('[name=freq]:checked').value.toLowerCase()}.` : 'Add a bag first.';
};
new IntersectionObserver(([e]) => document.body.classList.toggle('at-order', e.isIntersecting)).observe($('#order'));
drawBasket();

const BREW = {
  'Pour-over': { g: 15, r: 16, time: '3 to 4 minutes', grind: 'medium-fine', dot: 7 },
  'French press': { g: 17, r: 15, time: '4 minutes', grind: 'coarse', dot: 14 },
  'Espresso': { g: 18, r: 2, time: '25 to 30 seconds', grind: 'fine', dot: 4 },
  'Cold brew': { g: 30, r: 8, time: '12 to 18 hours in the fridge', grind: 'coarse', dot: 14 }
};
let method = 'Pour-over';
$('#methods').innerHTML = Object.keys(BREW).map(m => `<button type="button">${m}</button>`).join('');
function brew() {
  const m = BREW[method], cups = +$('#cups').value, grams = m.g * cups, out = grams * m.r;
  $$('#methods button').forEach(b => b.setAttribute('aria-pressed', b.textContent === method));
  $('#dose').innerHTML = `${grams} g<small>of coffee for ${cups} ${cups === 1 ? 'cup' : 'cups'}</small>`;
  $('#recipe').textContent = `${method === 'Espresso' ? `Aim for ${out} g in the cup` : `Use ${out} ml of water`}. Grind ${m.grind}. Time: ${m.time}${method === 'Espresso' ? ' per shot' : ''}.`;
  const g = $('#grind'); g.setAttribute('aria-label', `Grind size: ${m.grind}`);
  g.innerHTML = `<i style="width:${m.dot}px;height:${m.dot}px"></i>`.repeat(420);
}
$('#methods').onclick = e => { if (e.target.tagName === 'BUTTON') { method = e.target.textContent; brew(); } };
$('#cups').oninput = brew;
brew();
