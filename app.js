'use strict';
// touch phones: no hover cursor, lower canvas resolution, 30fps canvas loop, tap instead of hover
const COARSE = matchMedia('(hover: none), (pointer: coarse)').matches;

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- tabs ---------- */
const ids = ['home', 'portfolio', 'contacts'];
function route() {
  const id = ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === id));
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === id));
  const h = document.querySelector('#' + id + ' .scr-in'); if (h) scramble(h.querySelector('[data-i18n]') || h);
  if (id === 'home') scrambleTo(heroTxt, PHRASES[phrase]);
  scrollTo(0, 0);
  requestAnimationFrame(sizeAll);
}
addEventListener('hashchange', route);

/* ---------- text scramble ---------- */
const CH = '█▓▒░#%&@$*+=/\\<>01';
function scramble(el) {
  if (reduce) return;
  const nodes = [...el.childNodes].filter(n => n.nodeType === 3);
  nodes.forEach(n => {
    const key = el.dataset && el.dataset.i18n;
    const final = key ? I18N[lang][key] : n.__t || (n.__t = n.textContent); let f = 0;
    clearInterval(n.__i); clearInterval(el.__i);
    n.__i = setInterval(() => {
      n.textContent = [...final].map((c, i) => i < f / 2 || c === ' ' ? c : CH[Math.random() * CH.length | 0]).join('');
      if (++f > final.length * 2) { clearInterval(n.__i); n.textContent = final; }
    }, 28);
  });
}
document.querySelectorAll('.scr, .logo').forEach(el => el.addEventListener('mouseenter', () => scramble(el.querySelector('span') || el)));

/* ---------- language ---------- */
const I18N = {
  uk: { tab1: 'Головна', tab2: 'Портфоліо', tab3: 'Контакти',
        lab1: '( 01 / Головна )', lab2: '( 02 / Портфоліо )', lab3: '( 03 / Контакти )',
        hint: COARSE ? 'Тап = наступний скан' : 'Клік = наступний скан',
        h2: 'Портфоліо', h3: 'Контакти', empty2: 'Тут будуть роботи', empty3: 'Тут будуть контакти',
        time: 'місцевий час', sndOn: 'Увімкнути звук', sndOff: 'Вимкнути звук', close: 'Закрити ✕', soon: 'Посилання скоро', copied: 'Пошту скопійовано' },
  en: { tab1: 'Home', tab2: 'Portfolio', tab3: 'Contacts',
        lab1: '( 01 / Home )', lab2: '( 02 / Portfolio )', lab3: '( 03 / Contacts )',
        hint: COARSE ? 'Tap = next scan' : 'Click = next scan',
        h2: 'Portfolio', h3: 'Contacts', empty2: 'Work will be here', empty3: 'Contacts will be here',
        time: 'local time', sndOn: 'Sound on', sndOff: 'Sound off', close: 'Close ✕', soon: 'Link coming soon', copied: 'Email copied' },
};
let lang = localStorage.getItem('bezruh-lang') || 'uk';
if (!I18N[lang]) lang = 'uk';
function swapText(el, to) {
  if (reduce || el.textContent === to) { el.textContent = to; return; }
  const len = Math.max(el.textContent.length, to.length); let f = 0;
  clearInterval(el.__i); el.childNodes.forEach(n => clearInterval(n.__i));
  el.__i = setInterval(() => {
    let out = '';
    for (let i = 0; i < len; i++) out += i < f / 2 ? (to[i] || '') : to[i] === ' ' ? ' ' : CH[Math.random() * CH.length | 0];
    el.textContent = out;
    if (++f > len * 2) { clearInterval(el.__i); el.textContent = to; }
  }, 25);
}
function setLang(l, animate) {
  lang = l; localStorage.setItem('bezruh-lang', l);
  document.documentElement.lang = l;
  document.querySelectorAll('#lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === l));
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const to = I18N[l][el.dataset.i18n];
    animate ? swapText(el, to) : el.textContent = to;
  });
  if (window.__works) renderWorks();
}
document.querySelectorAll('#lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang, true)));
setLang(lang, false);

/* ---------- hero phrases ---------- */
const PHRASES = ['BEZRUH', 'Любіть', 'Мамо пробач', 'Безрух з вами назавжди'];
const CH2 = CH + 'ЖЩШЮЯБЇҐ';
const hero = document.getElementById('hero'), heroTxt = hero.querySelector('.txt');
let phrase = 0, heroTimer = null, heroBusy = false, heroArmed = true;
function scrambleTo(el, to, done) {
  clearInterval(heroTimer);
  if (reduce) { el.textContent = to; done && done(); return; }
  // only as many glyphs as the target has, so the line never overflows and the block keeps its size
  const len = to.length, ticks = 22; let f = 0;
  heroTimer = setInterval(() => {
    const shown = Math.floor(len * f / ticks);
    let out = '';
    for (let i = 0; i < len; i++) out += i < shown || to[i] === ' ' ? to[i] : CH2[Math.random() * CH2.length | 0];
    el.textContent = out;
    if (++f > ticks) { clearInterval(heroTimer); el.textContent = to; done && done(); }
  }, 32);
}
// one phrase per hover: locked while animating, re-armed only after the pointer really leaves
hero.addEventListener('mouseenter', () => {
  if (heroBusy || !heroArmed) return;
  heroBusy = true; heroArmed = false;
  phrase = (phrase + 1) % PHRASES.length;
  const to = PHRASES[phrase];
  hero.classList.toggle('long', to.length > 10);
  scrambleTo(heroTxt, to, () => setTimeout(() => heroBusy = false, 250));
});
hero.addEventListener('mouseleave', e => {
  const r = hero.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) heroArmed = true;
});
// touch: tap = next phrase
hero.addEventListener('touchstart', () => { heroArmed = true; }, { passive: true });

/* ---------- on-screen tracking (canvases pause when scrolled away) ---------- */
const onScreen = new Set();
const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target)), { rootMargin: '100px' });

/* ---------- device ---------- */
// touch phones: no hover cursor, lower canvas resolution, 30fps canvas loop

/* ---------- cursor ---------- */
const cur = document.querySelector('.cur'), ring = document.querySelector('.cur-ring');
let cx = -100, cy = -100, rx = -100, ry = -100;
addEventListener('mousemove', e => { cx = e.clientX; cy = e.clientY; });
document.querySelectorAll('a, button, .thermal, .pix, .giant span, #hero').forEach(el => {
  el.addEventListener('mouseenter', () => ring.classList.add('big'));
  el.addEventListener('mouseleave', () => ring.classList.remove('big'));
});
if (!COARSE) (function loopCur() {
  rx += (cx - rx) * .18; ry += (cy - ry) * .18;
  cur.style.transform = `translate(${cx}px,${cy}px)`;
  ring.style.transform = `translate(${rx}px,${ry}px)`;
  requestAnimationFrame(loopCur);
})();

/* ---------- value noise ---------- */
function hash(x, y) { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = t => t * t * (3 - 2 * t), u = s(xf), v = s(yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/* ---------- thermal map ---------- */
const box = document.getElementById('thermal'), cv = document.getElementById('cv'), g = cv.getContext('2d');
seen.observe(box);
const xh = document.getElementById('xh'), xv = document.getElementById('xv'), xbox = document.getElementById('xbox');
const read = document.getElementById('read'), readTxt = document.getElementById('readTxt'), scan = document.getElementById('scan');
const tags = [...document.querySelectorAll('[data-tag]')];
// narrow screens get finer pixels so scenes read as shapes, not noise
let CELL = 16, GAP = 2, SC = 1; // SC: CELL relative to desktop 16px
const TEAL = ['#1F4C55', '#2C6B73', '#3A8A90', '#4AA8AC', '#5CC4C6', '#8FE0DC'];
const HOT = ['#C4532F', '#FF5A2B', '#FF9A5C', '#FFE2C4'];
let W, H, cols, rows, dpr = 1, rnd, blob, textMask, bg, readW = 0, lastRead = '', lastScan = '';
let mx = .72, my = .5, tmx = .72, tmy = .5, inside = false, t = 0;
let scene = 0, prev = 0, sceneT = 0;
const SCENE_LEN = 4.2, MORPH = 1.4;
const ripples = [];
const aspect = () => W / H;

/* scenes: each returns [value 0..1, hot 0..1] for cell x,y; u,v = cell coords normalised by rows */
const SCENES = [
  // 01 islands
  (x, y, u, v, k) => {
    const n = noise(x * .11 + k * .25, y * .13 - k * .15) * .7 + noise(x * .27, y * .27 + k * .3) * .3;
    return [n > .6 ? (n - .45) * 2.2 : 0, 0];
  },
  // 02 vortex with hot core
  (x, y, u, v, k) => {
    const dx = u - .62 * aspect(), dy = v - .48, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const arm = Math.sin(a * 3 + r * 22 - k * 2.2);
    let val = arm > .55 && r < .55 ? .45 + .5 * (1 - r / .55) : 0;
    if (r < .11) val = Math.max(val, .9);
    return [val, r < .07 ? 1 - r / .07 : 0];
  },
  // 03 web / rays
  (x, y, u, v, k) => {
    const dx = u - .55 * aspect(), dy = v - .5, r = Math.hypot(dx, dy) * rows, a = Math.atan2(dy, dx) + k * .08;
    const step = Math.PI / 6, a0 = Math.round(a / step) * step;
    const ray = r > 2 && Math.abs(Math.sin(a - a0)) * r < .55;
    const rr = ((r - k * 3) % 6 + 6) % 6;
    const ring = r > 3 && (rr < .9) && hash(x, y) > .3;
    const fade = 1 - Math.min(1, r / (rows * 1.1));
    return [ray || ring ? .4 + .45 * fade : 0, 0];
  },
  // 04 BEZRUH pixel type, U = laughing skull
  (x, y, u, v, k) => {
    if (!textMask) return [0, 0];
    const s = skullAt(x, y, k);
    if (s) return s;
    const i = y * cols + x, m = textMask[i];
    const glow = !m && (textMask[i + 1] || textMask[i - 1]) && hash(x, y + (k * 3 | 0)) > .6;
    return [m ? .75 + .2 * Math.sin(x * .4 + k * 3) : glow ? .3 : 0, 0];
  },
  // 05 waves
  (x, y, u, v, k) => {
    const w = Math.sin(u * 9 + Math.sin(v * 4 + k) * 1.5 - k * 1.6);
    return [w > .78 ? .4 + (w - .78) * 2.5 : 0, 0];
  },
  // 06 heat bloom
  (x, y, u, v, k) => {
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const px = (.2 + .6 * noise(i * 7.1, k * .35)) * aspect(), py = .15 + .7 * noise(i * 3.3 + 50, k * .35);
      s += Math.exp(-((u - px) ** 2 + (v - py) ** 2) * 60);
    }
    return [s > .35 ? Math.min(1, s) : 0, s > .85 ? (s - .85) * 2.5 : 0];
  },
];

/* laughing skull: '#' bone, 'o' glowing eye, '.' empty */
const SKULL_TOP = [
  '...######...',
  '.##########.',
  '############',
  '##..####..##',
  '#....##....#',
  '#.oo.##.oo.#',
  '##..####..##',
  '#####..#####',
  '.####..####.',
  '..########..',
  '..#.#..#.#..',
];
const SKULL_JAW = [
  '..#.#..#.#..',
  '..########..',
  '...######...',
];
const SKULL_W = 12;
let skull = null;

function skullAt(x, y, k) {
  if (!skull) return null;
  // chattering laugh: jaw drops 0..2 rows, skull bobs up when it opens wide
  const open = Math.round(Math.abs(Math.sin(k * 9)) * 2);
  const bob = open === 2 ? -1 : 0;
  const lx = x - skull.x, ly = y - skull.y - bob;
  if (lx < 0 || lx >= SKULL_W) return null;
  let ch = '.';
  if (ly >= 0 && ly < SKULL_TOP.length) ch = SKULL_TOP[ly][lx];
  const jy = ly - SKULL_TOP.length - open;
  if (jy >= 0 && jy < SKULL_JAW.length) ch = SKULL_JAW[jy][lx];
  if (ly < -1 || ly > SKULL_TOP.length + 2 + SKULL_JAW.length) return null;
  if (ch === '#') return [.85, 0];
  if (ch === 'o') return [.9, .55 + .45 * Math.abs(Math.sin(k * 4))];
  return [0, 0];
}

function buildTextMask() {
  const c = document.createElement('canvas'); c.width = cols; c.height = rows;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle';
  const font = fs => `700 ${fs}px "Inter Tight", system-ui, sans-serif`;
  const SK_H = SKULL_TOP.length + SKULL_JAW.length + 1;
  if (cols < 45) { // narrow (phones): "BEZ" over "R☠H"
    let fs = Math.min(rows * .36, cols / 2.3);
    x.font = font(fs);
    const fit = () => { const g = Math.max(1, fs * .08); return [x.measureText('BEZ').width, x.measureText('R').width + g + SKULL_W + g + x.measureText('H').width, g]; };
    let [w1, w2, gap] = fit();
    while ((w1 > cols - 4 || w2 > cols - 4) && fs > 6) { fs -= .5; x.font = font(fs); [w1, w2, gap] = fit(); }
    const lh2 = Math.max(fs, SK_H), total = fs + 2 + lh2, top = (rows - total) / 2 + 1;
    const y1 = top + fs / 2, y2 = top + fs + 2 + lh2 / 2;
    x.fillText('BEZ', (cols - w1) / 2, y1);
    const x2 = (cols - w2) / 2, wR = x.measureText('R').width;
    x.fillText('R', x2, y2);
    x.fillText('H', x2 + wR + gap + SKULL_W + gap, y2);
    skull = { x: Math.round(x2 + wR + gap), y: Math.round(y2 - SK_H / 2) };
  } else {
    const fs = Math.min(rows * .55, cols / 4.2);
    x.font = font(fs);
    const wL = x.measureText('BEZR').width, wR = x.measureText('H').width, gap = Math.max(1, fs * .06);
    const total = wL + gap + SKULL_W + gap + wR, x0 = (cols - total) / 2, cy = rows / 2 + 1;
    x.fillText('BEZR', x0, cy);
    x.fillText('H', x0 + wL + gap + SKULL_W + gap, cy);
    skull = { x: Math.round(x0 + wL + gap), y: Math.round(rows / 2 + 1 - SK_H / 2) };
  }
  const d = x.getImageData(0, 0, cols, rows).data; textMask = new Uint8Array(cols * rows);
  for (let i = 0; i < cols * rows; i++) textMask[i] = d[i * 4 + 3] > 110 ? 1 : 0;
}

function sizeThermal() {
  const r = box.getBoundingClientRect(); if (!r.width) return;
  dpr = Math.min(COARSE ? 1.5 : 2, devicePixelRatio || 1);
  W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  CELL = W < 600 ? 10 : 16; GAP = W < 600 ? 1.5 : 2; SC = 16 / CELL;
  cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
  rnd = new Float32Array(cols * rows).map((_, i) => hash(i % cols + 99, (i / cols | 0) + 7));
  blob = new Float32Array(cols * rows);
  // static background grid, drawn once and blitted each frame
  bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
  const b = bg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
  b.fillStyle = '#0B1D23'; b.fillRect(0, 0, W, H);
  b.fillStyle = 'rgba(120,200,210,.045)';
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) b.fillRect(x * CELL, y * CELL, CELL - GAP, CELL - GAP);
  readW = 0; lastRead = '';
  buildTextMask();
}
if (document.fonts) document.fonts.ready.then(() => { if (cols) buildTextMask(); });

let tapUntil = 0; // phones: crosshair holds the tapped spot until this time, then wanders
function nextScan(x, y) { // x, y in px inside the box
  ripples.push({ x: x / CELL, y: y / CELL, r: 0 });
  if (sceneT < MORPH) return;
  prev = scene; scene = (scene + 1) % SCENES.length; sceneT = 0;
}
if (!COARSE) {
  box.addEventListener('mousemove', e => { const r = box.getBoundingClientRect(); tmx = (e.clientX - r.left) / r.width; tmy = (e.clientY - r.top) / r.height; inside = true; });
  box.addEventListener('mouseleave', () => { inside = false; tmx = .72; tmy = .5; });
  box.addEventListener('click', e => { const r = box.getBoundingClientRect(); nextScan(e.clientX - r.left, e.clientY - r.top); });
} else {
  // phones: a tap (not a scroll) jumps the crosshair there, heats it up and switches the scan.
  // Dragging over the map just scrolls the page.
  let down = null;
  box.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  box.addEventListener('pointercancel', () => { down = null; });
  box.addEventListener('pointerup', e => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), long = performance.now() - down.t;
    down = null;
    if (moved > 10 || long > 500) return;
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    tmx = mx = x / r.width; tmy = my = y / r.height; // snap, no slow glide
    inside = true; tapUntil = t + 2.2;
    nextScan(x, y);
  });
}
function drawThermal(dt) {
  if (!box.offsetParent || !onScreen.has(box)) return;
  if (!W) { sizeThermal(); if (!W) return; } // first layout can happen before the map has a size
  if (!reduce) { t += dt; sceneT += dt; }
  if (sceneT > SCENE_LEN) { prev = scene; scene = (scene + 1) % SCENES.length; sceneT = 0; }
  const morph = Math.min(1, sceneT / MORPH);

  if (COARSE && t > tapUntil) { // idle on phones: crosshair drifts by itself
    inside = false;
    tmx = .5 + Math.sin(t * .31) * .3 + Math.sin(t * .83) * .06;
    tmy = .5 + Math.sin(t * .47 + 1.3) * .26;
  }
  const ease = k => 1 - Math.pow(1 - k, dt * 60); // same speed at 30 and 60 fps
  const kM = ease(.07); mx += (tmx - mx) * kM; my += (tmy - my) * kM;
  const kB = ease(COARSE ? .2 : .08);
  const gx = mx * W / CELL, gy = my * H / CELL;
  const maxR = Math.hypot(cols, rows) * .75;
  ripples.forEach(r => r.r += dt * 26 * SC);
  while (ripples.length && ripples[0].r > maxR) ripples.shift();

  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bg, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);

  const A = SCENES[scene], B = SCENES[prev];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x, u = x / rows, v = y / rows;
    // pixel-by-pixel dissolve between scenes
    let [val, hot] = morph > rnd[i] ? A(x, y, u, v, t) : B(x, y, u, v, t);
    // blob that grows around the cursor while hovering
    const d = Math.hypot(x - gx, y - gy);
    blob[i] += ((inside ? Math.max(0, 1 - d / (4.2 * SC)) : 0) - blob[i]) * kB;
    if (blob[i] > .15 && hash(x, y) > .12) val = Math.max(val, .35 + blob[i] * .6);
    // click ripples
    for (const r of ripples) {
      const rd = Math.abs(Math.hypot(x - r.x, y - r.y) - r.r);
      if (rd < .9) { const f = 1 - r.r / maxR; hot = Math.max(hot, f * f * (1 - rd / .9)); val = Math.max(val, .5); }
    }
    // random sparkle
    if (val === 0 && hash(x * 3 + (t * 6 | 0), y) > .996) val = .3;
    if (val <= 0) continue;
    g.fillStyle = hot > .08 ? HOT[Math.min(HOT.length - 1, hot * HOT.length | 0)] : TEAL[Math.min(TEAL.length - 1, val * TEAL.length | 0)];
    g.fillRect(x * CELL, y * CELL, CELL - GAP, CELL - GAP);
  }

  // HUD
  const px = mx * W, py = my * H;
  xh.style.top = py + 'px'; xv.style.left = px + 'px';
  xbox.style.left = px + 'px'; xbox.style.top = py + 'px';
  const rw = readW / 2 + 8; read.style.left = Math.min(Math.max(px, rw), W - rw) + 'px';
  read.style.top = (py + 44 > H - 60 ? py - 94 : py + 44) + 'px';
  const temp = 16 + noise(gx * .15, gy * .15) * 4 + (blob[(gy | 0) * cols + (gx | 0)] || 0) * 7;
  const rt = `X ${mx.toFixed(2)}  Y ${my.toFixed(2)}  ·  ${temp.toFixed(1)}°C`;
  if (rt !== lastRead) { if (rt.length !== lastRead.length) readW = 0; readTxt.textContent = lastRead = rt; if (!readW) readW = read.offsetWidth; }
  const st = `Scan 0${scene + 1} / 0${SCENES.length}`;
  if (st !== lastScan) scan.textContent = lastScan = st;
  tags.forEach((el, n) => {
    const dx = (mx - .5) * (n ? -24 : 30), dy = (my - .5) * (n ? -18 : 22);
    el.style.transform = `translate(${dx}px,${dy}px)`;
  });
}

/* ---------- pixel hover boxes ---------- */
const pixes = [...document.querySelectorAll('.pix')].map(el => {
  const c = el.querySelector('canvas'), p = { el, c, g: c.getContext('2d'), m: null, cells: null, cols: 0, rows: 0 };
  el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(); p.m = [e.clientX - r.left, e.clientY - r.top]; });
  el.addEventListener('mouseleave', () => p.m = null);
  return p;
});
function sizePix(p) {
  const r = p.el.getBoundingClientRect(); if (!r.width) return;
  p.c.width = r.width * dpr; p.c.height = r.height * dpr; p.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  p.cols = Math.ceil(r.width / 20); p.rows = Math.ceil(r.height / 20); p.cells = new Float32Array(p.cols * p.rows);
}
function drawPix(p) {
  if (!p.cells || !p.el.offsetParent) return;
  const { g, cols, rows, cells } = p; g.clearRect(0, 0, p.c.width, p.c.height);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    if (p.m) { const d = Math.hypot(x * 20 + 10 - p.m[0], y * 20 + 10 - p.m[1]); if (d < 80 && Math.random() < .25) cells[i] = Math.max(cells[i], 1 - d / 80); }
    cells[i] *= .94;
    if (cells[i] < .03) continue;
    g.fillStyle = cells[i] > .6 ? `rgba(255,90,43,${cells[i]})` : `rgba(92,196,198,${cells[i] * .9})`;
    g.fillRect(x * 20 + 1, y * 20 + 1, 18, 18);
  }
}

/* ---------- giant footer letters ---------- */
const giant = document.getElementById('giant');
giant.innerHTML = [...giant.textContent].map(c => `<span>${c}</span>`).join('');
giant.querySelectorAll('span').forEach(s => s.addEventListener('mouseenter', () => ring.classList.add('big')));

/* ---------- portfolio ---------- */
const W_ = f => 'works/' + f + '.jpg';
const PROJ = [
  { a: '01-logo-bezruh', b: '01-mockup-tee', imgs: ['01-logo-bezruh', '01-mockup-tee'], tags: ['Logo', 'Merch'],
    t: { uk: 'BEZRUH — лого і мерч', en: 'BEZRUH — logo & merch' },
    d: { uk: 'Скейт-бренд для тих, хто ламає дошки. Рукописне лого з потьоками, футболка, шапка, наліпка.',
         en: 'A skate brand for people who break boards. Hand-drawn dripping logo, tee, beanie, sticker.' } },
  { a: '02-logo-sink', b: '02-mockup-cans', imgs: ['02-logo-sink', '02-mockup-cans'], tags: ['Logo', 'Packaging'],
    t: { uk: 'SINK — бар у підвалі', en: 'SINK — basement bar' },
    d: { uk: 'Айдентика андерграунд-бару: лого з труб і банка власного лагера.',
         en: 'Identity for an underground bar: a logo built from pipes and a can of house lager.' } },
  { a: '03-banner-snapped', b: '03-mockup-billboard', imgs: ['03-banner-snapped', '03-mockup-billboard'], tags: ['Ad', 'Billboard'],
    t: { uk: 'SNAPPED? — кампанія', en: 'SNAPPED? — campaign' },
    d: { uk: 'Зламав деку? Принеси уламки й отримай −20% на нову. Банер і білборд.',
         en: 'Snapped your deck? Bring the pieces, get 20% off a new one. Banner and billboard.' } },
  { a: '04-banner-open-mic', b: '04-mockup-fence', imgs: ['04-banner-open-mic', '04-mockup-fence'], tags: ['Poster', 'Print'],
    t: { uk: 'OPEN MIC — афіша', en: 'OPEN MIC — gig poster' },
    d: { uk: 'Афіша вечора в SINK: рваний папір, вантуз замість мікрофона, розклейка на паркані.',
         en: 'A poster for a night at SINK: torn paper, a plunger for a mic, pasted up on a fence.' } },
  { a: '05-mockup-three-phones', b: '05-mockup-laptop-phone-4x5', imgs: ['05-mockup-laptop-phone-wide', '05-mockup-three-phones', '05-mockup-laptop-phone-4x5', '05-landing-desktop'], tags: ['Web', 'UI'],
    t: { uk: 'BEZRUH — сайт', en: 'BEZRUH — website' },
    d: { uk: 'Лендінг магазину: дошки, одяг, архів, контакти. Десктоп і мобайл.',
         en: 'Store landing page: boards, clothes, archive, contacts. Desktop and mobile.' } },
  { a: '06-infographic-board', b: '06-mockup-poster', imgs: ['06-infographic-board', '06-mockup-poster'], tags: ['Infographic', 'Poster'],
    t: { uk: 'What’s under your feet', en: 'What’s under your feet' },
    d: { uk: 'Інфографіка: з чого складається скейт — дека, траки, колеса, підшипники, болти.',
         en: 'Infographic: what a skateboard is made of — deck, trucks, wheels, bearings, bolts.' } },
];
const ALL = PROJ.flatMap((p, n) => p.imgs.map(f => ({ n, f })));
const PILE = ['06-mockup-poster', '04-mockup-fence', '02-mockup-cans', '05-mockup-three-phones', '03-mockup-billboard', '01-mockup-tee'];
const UI = {
  uk: { h: 'BEZRUH · андерграунд', d: 'Скейт-бренд, бар у підвалі, афіші, кампанія, сайт та інфографіка — в одній стопці.', open: 'Гортати галерею →', works: 'робіт' },
  en: { h: 'BEZRUH · underground', d: 'A skate brand, a basement bar, posters, a campaign, a website and an infographic — in one pile.', open: 'Browse the gallery →', works: 'works' },
};
const worksEl = document.getElementById('works');
function renderWorks() {
  const u = UI[lang], k = PILE.length;
  const imgs = PILE.map((f, i) => {
    const c = i - (k - 1) / 2;
    return `<img src="${W_(f)}" alt="" style="z-index:${i + 1};--r:${(hash(i, 3) * 14 - 7).toFixed(1)}deg;--x:${(hash(i, 5) * 16 - 8).toFixed(0)}px;--y:${(hash(i, 9) * 16 - 8).toFixed(0)}px;--fr:${(c * 7).toFixed(1)}deg;--fx:${(c * 22).toFixed(0)}%;--fy:${(Math.abs(c) * 5).toFixed(0)}%">`;
  }).join('');
  worksEl.innerHTML = `<button class="stack" type="button" aria-label="${u.open}">${imgs}<span class="count">${ALL.length} ${u.works}</span></button>
    <div class="stack-info"><h3>${u.h}</h3><p>${u.d}</p>
      <ol>${PROJ.map((p, n) => `<li data-n="${n}">${p.t[lang]}<span>0${n + 1}</span></li>`).join('')}</ol>
      <button class="open" type="button">${u.open}</button></div>`;
  const go = i => () => openLb(i);
  worksEl.querySelector('.stack').addEventListener('click', go(0));
  worksEl.querySelector('.open').addEventListener('click', go(0));
  worksEl.querySelectorAll('li').forEach(li => li.addEventListener('click', go(ALL.findIndex(x => x.n === +li.dataset.n))));
  worksEl.querySelectorAll('.stack, li, .open').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('big'));
    el.addEventListener('mouseleave', () => ring.classList.remove('big'));
  });
}

/* lightbox: one gallery through every work */
const lb = document.getElementById('lb'), lbImg = document.getElementById('lbImg'), lbCap = document.getElementById('lbCap');
let lbI = 0;
function showLb() {
  const { n, f } = ALL[lbI], p = PROJ[n];
  lb.classList.toggle('tall', f === '05-landing-desktop');
  lbImg.src = W_(f); lbImg.alt = p.t[lang];
  document.getElementById('lbTitle').textContent = `0${n + 1} · ${p.t[lang]}`;
  document.getElementById('lbCount').textContent = `${lbI + 1} / ${ALL.length}`;
  lbCap.textContent = p.d[lang];
  lb.scrollTop = 0;
  // warm up the neighbours
  [1, -1].forEach(d => { const im = new Image(); im.src = W_(ALL[(lbI + d + ALL.length) % ALL.length].f); });
}
function openLb(i) { lbI = i; showLb(); lb.classList.add('on'); document.body.style.overflow = 'hidden'; }
function closeLb() { lb.classList.remove('on'); document.body.style.overflow = ''; }
function stepLb(d) { lbI = (lbI + d + ALL.length) % ALL.length; showLb(); }
document.getElementById('lbClose').onclick = closeLb;
document.getElementById('lbPrev').onclick = () => stepLb(-1);
document.getElementById('lbNext').onclick = () => stepLb(1);
lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-stage')) closeLb(); });
addEventListener('keydown', e => {
  if (!lb.classList.contains('on')) return;
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowRight') stepLb(1);
  if (e.key === 'ArrowLeft') stepLb(-1);
});
// swipe left / right on phones
let sx = null, sy = 0;
lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
lb.addEventListener('touchend', e => {
  if (sx === null) return;
  const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) stepLb(dx < 0 ? 1 : -1);
}, { passive: true });

/* showreel: plays muted while visible, sound on request */
const vid = document.getElementById('reelVid'), snd = document.getElementById('reelSnd');
new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting && !reduce) vid.play().catch(() => {}); else vid.pause();
}), { threshold: .3 }).observe(vid);
snd.addEventListener('click', () => {
  vid.muted = !vid.muted;
  if (!vid.muted) vid.play().catch(() => {});
  snd.dataset.i18n = vid.muted ? 'sndOn' : 'sndOff';
  snd.textContent = I18N[lang][snd.dataset.i18n];
});

window.__works = true;
renderWorks();

/* ---------- email (assembled at runtime so scrapers don't see it in the HTML) ---------- */
const MAIL = ['mykytaalekseev', 'gmail.com'].join('@');
{
  const a = document.getElementById('soc-mail');
  a.href = 'mailto:' + MAIL;
  a.querySelector('.meta span').textContent = MAIL;
}

/* ---------- pixel social logos ---------- */
const N = 20;
const inRR = (x, y, m, r) => { // inside rounded square [m, N-1-m] with corner radius r
  const a = m, b = N - 1 - m, cx = Math.min(Math.max(x, a + r), b - r), cy = Math.min(Math.max(y, a + r), b - r);
  return x >= a && x <= b && y >= a && y <= b && Math.hypot(x - cx, y - cy) <= r + .35;
};
const SPRITES = {
  li: (x, y) => {
    if (!inRR(x, y, 0, 3)) return 0;
    const hole = (x >= 4 && x <= 5 && y >= 4 && y <= 5) ||              // i dot
                 (x >= 4 && x <= 5 && y >= 8 && y <= 16) ||             // i stem
                 (x >= 8 && x <= 9 && y >= 8 && y <= 16) ||             // n left stem
                 (x >= 8 && x <= 14 && y >= 8 && y <= 9) ||             // n arch
                 (x >= 14 && x <= 15 && y >= 9 && y <= 16);             // n right stem
    return hole ? 0 : 1;
  },
  ig: (x, y) => {
    const ring = inRR(x, y, 0, 5) && !inRR(x, y, 2, 3);
    const d = Math.hypot(x - 9.5, y - 9.5);
    const lens = d >= 3.3 && d <= 5.1;
    const dot = Math.hypot(x - 14.5, y - 4.5) <= 1.1;
    return ring || lens || dot ? 1 : 0;
  },
};
const MAIL_ROWS = ["....................", "....................", "....................", ".##################.", ".##################.", ".####..........####.", ".##.##........##.##.", ".##..##......##..##.", ".##...##....##...##.", ".##....##..##....##.", ".##.....####.....##.", ".##..............##.", ".##..............##.", ".##..............##.", ".##..............##.", ".##################.", ".##################.", "....................", "....................", "...................."];
SPRITES.mail = (x, y) => MAIL_ROWS[y][x] === '#' ? 1 : 0;
const IG_GRAD = ['#FEDA75', '#FA7E1E', '#D62976', '#962FBF', '#4F5BD5'];
const LI_COL = ['#0A66C2', '#2D7FD6', '#5AA0EA'];
const socs = [...document.querySelectorAll('.soc')].map(el => {
  const c = el.querySelector('canvas'), net = el.dataset.net, cells = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (SPRITES[net](x, y)) cells.push({ x, y, ox: 0, oy: 0 });
  const s = { el, c, g: c.getContext('2d'), net, cells, m: null, f: 0, burst: 0 };
  const pos = e => { const r = c.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return [(p.clientX - r.left) / r.width, (p.clientY - r.top) / r.height]; };
  el.addEventListener('mousemove', e => s.m = pos(e));
  el.addEventListener('mouseleave', () => s.m = null);
  el.addEventListener('mouseenter', () => ring.classList.add('big'));
  el.addEventListener('mouseleave', () => ring.classList.remove('big'));
  el.addEventListener('touchstart', e => s.m = pos(e), { passive: true });
  el.addEventListener('click', e => {
    s.burst = 1;
    if (s.net === 'mail') { // also copy the address: mailto does nothing without a mail app
      navigator.clipboard && navigator.clipboard.writeText(MAIL).catch(() => {});
      el.classList.add('show-soon'); setTimeout(() => el.classList.remove('show-soon'), 1800);
    }
    if (el.getAttribute('href') === '#') { // link not set yet
      e.preventDefault(); el.classList.add('show-soon'); setTimeout(() => el.classList.remove('show-soon'), 1600);
    }
  });
  return s;
});
socs.forEach(s => seen.observe(s.el));
function sizeSocs() { socs.forEach(s => { const r = s.c.getBoundingClientRect(); if (!r.width) return; s.c.width = r.width * dpr; s.c.height = r.height * dpr; s.g.setTransform(dpr, 0, 0, dpr, 0, 0); s.W = r.width; }); }
function drawSoc(s, t) {
  if (!s.el.offsetParent || !onScreen.has(s.el)) return;
  if (!s.W) { sizeSocs(); if (!s.W) return; }
  const { g, W } = s, pad = 2, cs = W / (N + pad * 2), gap = Math.max(1, cs * .12);
  s.f += ((s.m ? 1 : 0) - s.f) * .06 * (COARSE ? 2 : 1);
  s.burst *= .9;
  g.clearRect(0, 0, W, W);
  g.fillStyle = 'rgba(120,200,210,.05)';
  for (let y = 0; y < N + pad * 2; y++) for (let x = 0; x < N + pad * 2; x++) g.fillRect(x * cs, y * cs, cs - gap, cs - gap);
  const mx = s.m ? s.m[0] * (N + pad * 2) - pad : -99, my = s.m ? s.m[1] * (N + pad * 2) - pad : -99;
  for (const p of s.cells) {
    const dx = p.x + .5 - mx, dy = p.y + .5 - my, d = Math.hypot(dx, dy) || 1;
    const push = Math.max(0, 1 - d / 4.5) * 1.6 + s.burst * 3 * hash(p.x, p.y + 7);
    p.ox += ((dx / d) * push - p.ox) * .2; p.oy += ((dy / d) * push - p.oy) * .2;
    let col;
    if (hash(p.x * 7, p.y * 3) < s.f * 1.15) { // brand colour floods in on hover
      col = s.net === 'ig'
        ? IG_GRAD[Math.min(4, ((p.x + (N - p.y)) / (2 * N)) * 5 | 0)]
        : s.net === 'mail' ? HOT[1 + ((hash(p.x, p.y + (t * 4 | 0)) * 2) | 0)]
        : LI_COL[(hash(p.x, p.y + (t * 4 | 0)) * 3) | 0];
      if (d < 1.6) col = '#FFE2C4';
    } else {
      col = TEAL[2 + ((hash(p.x, p.y) * 3 + Math.sin(t * 2 + p.x * .5 + p.y * .3) * .9 + 1) | 0) % 4];
    }
    g.fillStyle = col;
    g.fillRect((p.x + pad + p.ox) * cs, (p.y + pad + p.oy) * cs, cs - gap, cs - gap);
  }
}

/* ---------- clock ---------- */
const clock = document.getElementById('clock');
setInterval(() => clock.textContent = new Date().toLocaleTimeString(lang === 'en' ? 'en-GB' : 'uk-UA') + ' · ' + I18N[lang].time, 1000);

function sizeAll() { sizeThermal(); pixes.forEach(sizePix); sizeSocs(); }
// phones fire resize when the URL bar shows/hides while scrolling: only rebuild when the width changes
let lastVW = innerWidth, resizeT;
addEventListener('resize', () => {
  if (innerWidth === lastVW) return;
  lastVW = innerWidth; clearTimeout(resizeT); resizeT = setTimeout(sizeAll, 150);
});
let last = performance.now(), acc = 0;
const STEP = COARSE ? 1 / 30 : 0;
(function loop(now = performance.now()) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (document.hidden) return;
  acc += dt; if (acc < STEP) return;
  const step = Math.min(.1, acc); acc = 0;
  drawThermal(step); pixes.forEach(drawPix); socs.forEach(s => drawSoc(s, now / 1000));
})();
route();
