// Sarvesh Bane portfolio v4. Plain DOM + CSS transforms; no libraries.
// CSP note: styles are set only through el.style (CSSOM), never through style attributes or innerHTML.
import { TILES, WALL } from './tiles.js';
import { rig, bar, note, hz, VOL, BAR, PENT } from './sound.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const short = () => innerHeight < (innerWidth > 760 ? 640 : 540);   // the pinned story needs this much height (tools/gate.sh); below it the scenes stack as cards
const wasShort = short(), calm = reduce || wasShort;
if (!calm) root.classList.add('fx');
if (!reduce) root.classList.add('mo');             // motion that does not need the pinned story (work grid)
$('#year').textContent = new Date().getFullYear();

/* ---------- kinetic type: letters with mixed sizes, a weight wave and a staggered entry ---------- */
function kinetic(node) {
  // "|" breaks the line everywhere, "¦" only on small screens
  const raw = node.textContent.trim(), text = raw.replace(/\s*[|¦]\s*/g, ' ');
  const vis = el('span'); vis.setAttribute('aria-hidden', 'true');
  let i = 0, first = true;
  for (const word of raw.replace(/\s*([|¦])\s*/g, ' $1 ').split(' ')) {
    if (word === '|' || word === '¦') { vis.append(el('br', word === '¦' ? 'mbr' : '')); continue; }
    if (!first) vis.append(' ');
    first = false;
    const w = el('span', 'w');
    for (const c of word) {
      const small = /\p{L}/u.test(c) && !/i/i.test(c) && (i * 7 + word.length) % 4 === 1;
      const ch = el('span', 'ch' + (small ? ' sm' + (i % 3 === 0 ? ' up' : '') : ''), c);
      ch.style.setProperty('--i', i);
      ch.style.setProperty('--r', (((i * 37) % 7) - 3) * 0.55 + 'deg');
      w.append(ch); i++;
    }
    vis.append(w);
  }
  node.textContent = '';
  node.append(el('span', 'vh', text), vis);
}
$$('[data-k]').forEach(kinetic);

// headlines sized to a share of their frame width (data-fit), capped by height
function fit() {
  for (const n of $$('[data-fit]')) {
    const box = n.closest('.scene, .sky, .foot, .quote'), cs = getComputedStyle(box);
    const room = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const share = innerWidth <= 760 ? Math.max(+n.dataset.fit, 0.84) : +n.dataset.fit;
    n.classList.add('fitting'); n.style.fontSize = '100px';
    const w = n.offsetWidth || 1, lines = 1 + $$('br', n).filter(b => getComputedStyle(b).display !== 'none').length;
    n.style.fontSize = Math.min(100 * share * box.clientWidth / w, 100 * room / w, innerHeight * (+n.dataset.cap || 0.42) / lines).toFixed(1) + 'px';
    n.classList.remove('fitting');
  }
}
fit(); document.fonts.ready.then(() => { fit(); measure(); });

/* ---------- loader ---------- */
const loader = $('.loader'), ldName = $('.ld-name'), ldN = $('#ld-n'), LD = calm ? 1200 : 2000;
ldName.classList.add('pre-in');
requestAnimationFrame(() => requestAnimationFrame(() => ldName.classList.remove('pre-in')));
const t0 = performance.now(); let ldEnd = 0;
const ldSeen = () => { try { sessionStorage.setItem('seen', 1); } catch {} };
const ldDone = () => { if (ldEnd++) return; ldSeen(); loader.classList.add('skip'); setTimeout(() => loader.remove(), 450); };   // any input ends the loader
let seenBefore = false; try { seenBefore = !!sessionStorage.getItem('seen'); } catch {}
if (seenBefore || /^#case-/.test(location.hash)) { ldEnd = 1; ldSeen(); loader.remove(); }      // once per tab, never over a deep-linked case
else ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(t => addEventListener(t, ldDone, { once: true, passive: true }));
(function count(now) {
  if (ldEnd) return;
  const p = clamp((now - t0) / LD);
  ldN.textContent = Math.round(ease(p) * 100);
  if (p < 1) requestAnimationFrame(count); else setTimeout(() => { if (!ldEnd++) { ldSeen(); loader.remove(); } }, 950);
})(t0);

/* ---------- hero wall: columns on the inside of a cylinder, each column drifts up or down ---------- */
const hero = $('.hero'), stage = $('.stage'), wall = $('.wall'), world = $('.world');
const intro = $('.intro'), hint = $('.hint'), strip = $('.strip'), cta = $('.cta');
const NCOL = 11, STEP = 14.6, NG = 6;         // degrees between columns; tile groups
// six groups with no shared tile: any six neighbouring columns show different work
const byShape = [...WALL].sort((a, b) => TILES[a][1] / TILES[a][0] - TILES[b][1] / TILES[b][0]);
const groups = Array.from({ length: NG }, (_, g) => byShape.filter((_, i) => i % NG === g));
const MIX = [0, 3, 1, 4, 2, 5];               // wide and tall tiles alternate down a column
let cols = [], G = { R: 1200, D: 880, part: 5 };

wall.addEventListener('click', e => {                   // a wall tile opens the case study it belongs to
  const m = (e.target.src || '').match(/\/t\/([gcfs])-/);
  if (m) location.hash = '#case-' + { g: 'gotham', c: 'cc', f: 'graffica', s: 'static' }[m[1]];
});
function buildWall() {
  const s = clamp(innerWidth / 1440, 0.6, 1.3);
  const W = 244 * s, gap = 30 * s, T = innerHeight * 0.95;
  G = { R: 1200 * s, D: 880 * s, part: 0 };
  if (innerWidth >= 760) {                                // degrees the curtain opens: the tiles next to the centre must clear the intro
    const need = intro.offsetWidth / 2 + clamp(innerWidth * 0.03, 12, 44), P = 1100 * s, k = Math.PI / 180;
    let a = STEP;
    while (a < 40 && (G.R * Math.sin(a * k) - W / 2 * Math.cos(a * k)) * P / (P - G.D * 0.9 + G.R * Math.cos(a * k) + W / 2 * Math.sin(a * k)) < need) a += 0.25;
    G.part = a - STEP;
  }                                                       // narrower windows: the wall stays whole and the intro is a card (CSS)
  wall.style.setProperty('--P', 1100 * s + 'px');
  world.textContent = ''; cols = [];
  for (let c = 0; c < NCOL; c++) {
    const col = el('div', 'col' + (c % 2 ? ' rev' : '')), belt = el('div', 'belt');
    const picks = []; let h = 0;
    const grp = groups[c % NG];
    for (let k = 0; h < 2 * T + 300 || k % grp.length; k++) {   // whole cycles only, so a tile never meets itself at the loop join
      const name = grp[MIX[(k + c * 2) % MIX.length] % grp.length], [w, hh] = TILES[name];
      picks.push(name); h += W * hh / w + gap;
    }
    for (const name of [...picks, ...picks]) {        // two copies: the loop moves by exactly one copy
      const img = new Image(); img.src = `assets/t/${name}.webp`; img.alt = '';
      [img.width, img.height] = TILES[name]; img.decoding = 'async';
      belt.append(img);
    }
    belt.style.setProperty('--w', W + 'px');
    belt.style.setProperty('--g', gap + 'px');
    belt.style.setProperty('--T', T + 'px');
    belt.style.setProperty('--d', Math.round(h / (13 + ((c * 7) % 5) * 3)) + 's');
    belt.style.animationDelay = -((c * 13) % 40) + 's';
    col.append(belt); world.append(col); cols.push(col);
  }
}

const look = { x: 0, y: 0, tx: 0, ty: 0 };       // -1..1, eased toward the target
const setLook = (x, y) => { look.tx = clamp(x / innerWidth * 2 - 1, -1, 1); look.ty = clamp(y / innerHeight * 2 - 1, -1, 1); };
if (!calm) {
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') setLook(e.clientX, e.clientY); }, { passive: true });
  stage.addEventListener('touchmove', e => setLook(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
}
$('.pause').addEventListener('click', e => {
  const on = stage.classList.toggle('paused');
  e.currentTarget.setAttribute('aria-pressed', on);
  $('span', e.currentTarget).textContent = on ? 'Play motion' : 'Pause motion';
});
$('.pause').setAttribute('aria-label', 'Pause motion');

function drawWall(open) {
  const mid = (NCOL - 1) / 2;
  cols.forEach((col, c) => {                              // the columns part like a curtain; the centre one fades
    const a = (c - mid) * STEP + Math.sign(c - mid) * open * G.part;
    col.style.transform = `rotateY(${a.toFixed(3)}deg) translateZ(${-G.R}px)`;
  });
  const paused = stage.classList.contains('paused');
  const yaw = paused ? 0 : look.x * 5.5 * (1 - open * 0.8), pitch = paused ? 0 : -look.y * 3;
  world.style.transform = `translateZ(${(G.D * (1 - open * 0.1)).toFixed(1)}px) rotateX(${pitch.toFixed(3)}deg) rotateY(${yaw.toFixed(3)}deg)`;
  const cur = G.part ? open : 0;
  cols[mid].style.opacity = 1 - clamp(cur * 2.2);
  cols[mid].style.pointerEvents = cur > 0.4 ? 'none' : '';
  wall.style.setProperty('--clr', clamp(cur * 1.5).toFixed(3));
}

/* ---------- strip: endless row on a slight arc (second copy is hidden from assistive tech) ---------- */
const track = $('.strip-track');
let cards = [], stripLoop = 0, sx = 0, sLast = 0;
if (!calm) track.append(...[...track.children].map(li => {
  const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $('a', c).tabIndex = -1; return c;
}));
track.addEventListener('focusin', e => { const li = e.target.closest('li'); if (li && !calm) sx = Math.max(0, li.offsetLeft - innerWidth / 2 + li.offsetWidth / 2); });
function drawStrip(now) {
  const dt = Math.min(64, now - sLast); sLast = now;
  if (!stage.classList.contains('paused') && !strip.matches(':hover,:focus-within')) sx = (sx + dt * 0.04) % stripLoop;
  track.style.transform = `translateX(${(-sx).toFixed(1)}px)`;
  const half = innerWidth / 2;
  for (const c of cards) {
    const d = (c.x - sx - half) / half;
    if (d < -1.5 || d > 1.5) continue;
    c.li.style.transform = `translateY(${(d * d * -9).toFixed(1)}px) rotate(${(d * -1.2).toFixed(2)}deg) scale(${(1 + d * d * 0.05).toFixed(3)})`;
  }
}

/* ---------- reveal on scroll ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in'); e.target.classList.remove('pre-in'); io.unobserve(e.target);
}), { rootMargin: '0px 0px -8% 0px' });
$$('.cell').forEach(c => io.observe(c));
/* ---------- work grid: frames of one case cross-fade (one cell in view at a time), pictures drift inside their frames on scroll, a pill follows the pointer ---------- */
const phs = $$('.cell .ph');
if (!reduce) {
  const reels = $$('.ph img[data-more]').map(img => ({ ph: img.parentNode, first: img, names: img.dataset.more.split(','), k: 0, seen: false, imgs: null }));
  const seen = new IntersectionObserver(es => es.forEach(e => { const r = reels.find(r => r.ph === e.target); r.seen = e.isIntersecting; if (r.seen && !r.imgs) r.imgs = r.names.map(n => { const i = new Image(); i.alt = ''; i.src = `assets/m/${n}.webp`; r.ph.append(i); return i; }); }), { threshold: 0.6 });
  reels.forEach(r => seen.observe(r.ph));
  let turn = 0;
  setInterval(() => {
    const live = reels.filter(r => r.seen && !r.ph.parentNode.matches(':hover,:focus-visible'));   // a cell the visitor looks at holds still
    if (document.hidden || !live.length || !viewer.hidden || stage.classList.contains('paused')) return;
    const r = live[turn++ % live.length];
    if (r.imgs.some(i => !i.complete)) return;
    r.k = (r.k + 1) % (r.imgs.length + 1);
    r.first.classList.toggle('hide', r.k > 0); r.imgs.forEach((i, n) => i.classList.toggle('show', n === r.k - 1));
  }, 2600);
  if (matchMedia('(hover:hover)').matches) phs.forEach(ph => {
    const go = el('span', 'go', 'View case'); go.setAttribute('aria-hidden', 'true'); ph.append(go);
    ph.addEventListener('pointermove', e => { const b = ph.getBoundingClientRect(); go.style.translate = `${(e.clientX - b.left).toFixed(0)}px ${(e.clientY - b.top).toFixed(0)}px`; go.classList.add('live'); });
    addEventListener('scroll', () => go.classList.remove('live'), { passive: true });
  });
}
$$('.talk .big,.fav h2,.mark').forEach(n => { n.classList.add('pre-in'); io.observe(n); });        // letters come in when the line is in view
const tape = $('.tape p');
{ const set = [...tape.children]; for (let n = 0; n < 5; n++) tape.append(...set.map(s => s.cloneNode(true))); }   // six sets: the loop moves by three

/* ---------- journey: pinned frame, colour scenes; a scene can span more than one screen of scroll ---------- */
const nav = $('.nav'), journey = $('.journey'), frame = $('.frame'), scenes = $$('.scene', journey), jRuler = $('.ruler', journey), contact = $('.contact');
const spans = scenes.map(s => +s.dataset.span || 1), starts = [];
let total = 0;
for (const sp of spans) { starts.push(total); total += sp; }
journey.style.setProperty('--n', total);
const sceneColor = scenes.map(s => getComputedStyle(s).getPropertyValue('--c').trim());
const zooms = scenes.map(s => $('.zoom', s));
const wScene = $('.s-work'), wTrack = $('.w-track'), wi = scenes.indexOf(wScene);
const jLabels = scenes.map((s, i) => {
  const sp = el('span', '', s.dataset.label);
  sp.style.left = (starts[i] + spans[i] / 2) / total * 100 + '%';
  jRuler.append(sp); return sp;
});

function drawJourney(jp) {
  const last = scenes.length - 1, f = jp * total;
  const FADE = 42 * total / M.jLen;             // a scene fades over 42 px of scroll, so its copy is readable until just before a change and again just after it
  let active = 0;
  scenes.forEach((s, i) => {
    const t = f - starts[i], sp = spans[i];
    const tin = i === 0 ? 1 : clamp(t / FADE), tout = i === last ? 0 : clamp((t - sp + FADE) / FADE);
    const zin = i === 0 ? 1 : clamp(t / 0.13), zout = i === last ? 0 : clamp((t - sp + 0.1) / 0.1);   // the headline keeps moving over a longer stretch
    const o = t < 0 || (t >= sp && i !== last) ? 0 : Math.min(tin, 1 - tout);
    s.style.opacity = o.toFixed(3);
    s.style.visibility = o > 0 ? 'visible' : 'hidden';
    s.classList.toggle('on', o > 0 && tin > 0.3);
    if (zooms[i]) { zooms[i].style.setProperty('--sc', ((0.62 + 0.38 * ease(zin)) * (1 + 0.1 * zout + 1.3 * tout * tout)).toFixed(3)); s.style.setProperty('--rest', (1 - clamp(tout * 2)).toFixed(3)); }
    if (t > -FADE / 2) active = i;
  });
  // the work cards move sideways while their scene holds
  wTrack.style.setProperty('--wx', (-ease(clamp((f - starts[wi] - 0.18) / (spans[wi] - 0.6))) * M.wMax).toFixed(1) + 'px');
  frame.style.setProperty('--bg', sceneColor[active]);
  jLabels.forEach((l, i) => l.classList.toggle('on', i === active));
  if (active !== sceneNow) { sceneNow = active; blip(PENT[active % PENT.length]); }
  $('i', jRuler).style.setProperty('--x', (jp * jRuler.clientWidth).toFixed(1) + 'px');
}

wTrack.addEventListener('focusin', e => {              // keyboard: bring the focused card into the frame by moving the page to the matching scroll position
  const card = e.target.closest('.w-card,.w-more'); if (!card || calm || !M.wMax) return;
  const want = clamp((card.offsetLeft + card.offsetWidth / 2 - wScene.clientWidth / 2) / M.wMax);
  let lo = 0, hi = 1; for (let n = 0; n < 20; n++) { const mid = (lo + hi) / 2; if (ease(mid) < want) lo = mid; else hi = mid; }
  scrollTo({ top: M.jTop + M.jLen * (starts[wi] + 0.18 + lo * (spans[wi] - 0.6)) / total, behavior: 'instant' });
});
/* ---------- sound: off until the visitor turns it on; the choice is kept ---------- */
const AUTO_SOUND = false;                      // true: the music starts on the first click or key (reference B does this)
const snd = $('.snd');
let R = null, sndOn = false, barN = 0, nextBar = 0, pumpT = 0, offT = 0, lastBlip = 0, sceneNow = 0, sndPick = null;
try { sndPick = localStorage.getItem('snd'); } catch {}
function pump() { const now = R.ctx.currentTime; if (nextBar < now) nextBar = now + 0.1; while (nextBar < now + 1.5) { bar(R, barN++, nextBar); nextBar += BAR; } }
function sound(on, keep) {
  if (on && !R) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; R = rig(new C()); R.ctx.onstatechange = () => { snd.dataset.state = R.ctx.state; }; }
  if (!R) return;
  sndOn = on; clearTimeout(offT); clearInterval(pumpT);
  const g = R.out.gain, t = R.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
  if (on) { R.ctx.resume(); g.linearRampToValueAtTime(VOL, t + 1.5); pump(); pumpT = setInterval(pump, 400); }
  else { g.linearRampToValueAtTime(0, t + 0.55); offT = setTimeout(() => R.ctx.suspend(), 650); }
  snd.setAttribute('aria-pressed', on); snd.classList.remove('new', 'tip');
  if (keep) try { localStorage.setItem('snd', on ? 1 : 0); } catch {}
}
function blip(m, level = 0.06) {               // one soft bell note: scene changes and clicks, only while the music is on
  if (!sndOn || !R || performance.now() - lastBlip < 500) return;
  lastBlip = performance.now(); note(R, R.bell, 'sine', hz(m), R.ctx.currentTime + 0.02, 0.012, 0, 1.1, level);
}
snd.addEventListener('click', () => sound(!sndOn, true));
document.addEventListener('click', e => { if (e.target.closest('a,button') && !e.target.closest('.snd')) blip(81, 0.045); });
document.addEventListener('visibilitychange', () => {      // a hidden tab is silent; the music fades back in on return
  if (!R || !sndOn) return; const g = R.out.gain, t = R.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0, t);
  if (document.hidden) R.ctx.suspend(); else { R.ctx.resume(); g.linearRampToValueAtTime(VOL, t + 0.6); }
});
if (sndPick === null) { snd.classList.add('new'); setTimeout(() => { if (!sndOn && scrollY < innerHeight) { snd.classList.add('tip'); setTimeout(() => snd.classList.remove('tip'), 6000); } }, 6500); }
if (AUTO_SOUND ? sndPick !== '0' : sndPick === '1') ['pointerup', 'keydown'].forEach(ev => addEventListener(ev, e => { if (!R && !(e.target.closest && e.target.closest('.snd'))) sound(true, false); }, { once: true }));   // a context may start only after a gesture

/* ---------- one frame loop: reads scroll, draws only on change ---------- */
let M = {}, lastKey = '';
function measure() {
  const vh = innerHeight;
  M = { vh, heroLen: Math.max(1, hero.offsetHeight - vh), jTop: journey.offsetTop, jH: journey.offsetHeight, jLen: Math.max(1, journey.offsetHeight - vh),
        cTop: contact.offsetTop, dock: vh / 2 - 22 - cta.offsetHeight / 2, dk: innerWidth < 760 ? 0.17 : 0.09, wMax: Math.max(0, wTrack.scrollWidth - wScene.clientWidth) };
  cards = [...track.children].map(li => ({ li, x: li.offsetLeft + li.offsetWidth / 2 }));
  stripLoop = calm ? 1 : cards[cards.length / 2].li.offsetLeft - cards[0].li.offsetLeft;   // calm = no second copy
  lastKey = '';
}
let gridY = -1;
function tick(now) {
  requestAnimationFrame(tick);
  look.x += (look.tx - look.x) * 0.06; look.y += (look.ty - look.y) * 0.06;
  const y = scrollY;
  if (!calm && y > M.heroLen * 0.5 && y < M.heroLen + M.vh) drawStrip(now);
  if (!reduce && y !== gridY) {                  // pictures move a little slower than their frames
    gridY = y; const vh = innerHeight;
    for (const ph of phs) { const b = ph.getBoundingClientRect(); if (b.bottom > -60 && b.top < vh + 60) ph.style.setProperty('--py', (((b.top + b.height / 2) / vh - 0.5) * -24).toFixed(1) + 'px'); }
  }
  const key = y + '|' + look.x.toFixed(3) + '|' + look.y.toFixed(3) + '|' + stage.className;
  if (key === lastKey) return;
  lastKey = key;
  const hp = clamp(y / M.heroLen), open = calm ? 0 : ease(clamp(hp / 0.62));
  if (y < M.heroLen + M.vh) {
    drawWall(open);
    if (!calm) {
      const it = clamp((hp - 0.24) / 0.3);          // starts while the centre column is still fading: no empty clearing
      intro.style.opacity = it; intro.style.transform = `translateX(-50%) translateY(${(1 - ease(it)) * 24}px)`;
      hint.style.opacity = 1 - clamp(hp / 0.1);
      strip.style.setProperty('--sy', (1 - ease(clamp((hp - 0.55) / 0.35))) * 100 + '%');
    }
  }
  // call-to-action: lives in the hero only (the nav keeps "say hello" for the rest of the page)
  cta.style.setProperty('--dy', (calm ? 0 : -M.dock + open * M.vh * M.dk).toFixed(1) + 'px');
  cta.classList.toggle('away', y > M.heroLen + 4);
  nav.classList.toggle('gone', y > M.cTop + 24);
  const out = y - M.jTop - M.jLen;             // story frame scrolls away: its nav goes with it
  nav.style.translate = out > 0 && out < M.vh - 46 ? `0 ${-out.toFixed(0)}px` : '';
  nav.classList.toggle('on-dark', !calm && ((y > M.jTop - 30 && y < M.jTop + M.jH - 46) || y > M.cTop - 30));
  if (!calm && y > M.jTop - M.vh && y < M.jTop + M.jLen + M.vh) drawJourney(clamp((y - M.jTop) / M.jLen));
}
let rz;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
  if (!reduce && short() !== wasShort && matchMedia('(pointer:fine)').matches) return location.reload();   // desktop window crossed the height limit: switch layout
  buildWall(); fit(); measure();
}, 150); });
buildWall(); measure(); addEventListener('load', measure); requestAnimationFrame(tick);

/* ---------- case studies: slides scroll sideways ---------- */
const CASES = {
  gotham: {
    name: 'Gotham 25th Anniversary', kind: 'PR hero imagery campaign', dir: 'gotham', color: '#3a3468',
    lead: 'Gotham turned 25 with a variable font launch. Four hero images took the story out of the specimen and onto the streets of New York.',
    facts: [['Role', 'Senior Designer'], ['Launch', 'Gotham Variable, 120 styles'], ['Seen in', 'Creative Bloq, STIR, PRINT, Dieline']],
    slides: ['Cover: Gotham 25 case study', 'Campaign brief', 'The idea', 'Moodboard: specimen images for the Gotham campaign', 'Hero image 01: the iconic wall billboard',
      'Hero image 02: the poster wall', 'Hero image 03: wearable typography', 'Hero image 04: Gotham’s directional heritage', 'Gotham 25th Anniversary: celebrating a cultural artifact through the heartbeat of New York City',
      'Billboard hero image, full frame', 'Poster wall hero image, full frame', 'Wearable typography hero image, full frame', 'Directional signs hero image, full frame', 'Campaign in the wild: articles featuring campaign imagery'],
  },
  graffica: {
    name: 'Monotype × Gràffica', kind: 'Spanish market ad campaign', dir: 'graffica', color: '#8b4777',
    lead: 'Print and digital ads for the Spanish design magazine Gràffica. Three directions explored. The foundry typeface specimens won.',
    facts: [['Role', 'Senior Designer'], ['Market', 'Spain'], ['Digital reach', '48,000+ verified']],
    slides: ['Cover: Monotype × Gràffica, Spanish market ad campaign', 'Solve the unfamiliarity gap', 'Leading the creative: campaign scope and global identity', 'Exploring three directions and layouts',
      'Direction 1: Living Identity with an Easter egg word', 'Direction 2: mockup-based ads', 'Direction 3, the winner: foundry typeface specimens', 'Campaign distribution and learnings'],
  },
  cc: {
    name: 'Creative Characters', kind: 'Social media campaign system', dir: 'cc', color: '#2f6f69',
    lead: 'A visual system for making the first three seconds impossible to ignore.',
    facts: [['Series', 'About 13 episodes'], ['Average views', 'About 3.4K to 12K'], ['Average likes', 'About 50 to 320']],
    slides: ['Cover: Creative Characters, a visual system for the first three seconds', 'Attention drops before the story starts', 'Leading the design strategy', 'The hook needed a visual language: concept A',
      'The hook needed a visual language: concept B', 'Make the idea easy to recognise and remember', 'A shorter format created a stronger series'],
  },
  static: {
    name: 'Static ad production system', kind: 'Ad production architecture', dir: 'static', color: '#4763ad',
    lead: 'From 3 days to 1 day. A master-template workflow that kept design consistent across sizes and languages.',
    facts: [['Role', 'Senior Designer'], ['Batch', '14 to 15 ad sets'], ['Tool', 'The Brief']],
    slides: ['Cover: from 3 days to 1 day', 'Building a scalable static ad production system with The Brief', 'The production bottleneck', 'Tool evaluation',
      'The handoff changed', 'One master system, multiple sizes and languages', 'Outcomes and learnings'],
  },
};
const ORDER = Object.keys(CASES);
const viewer = $('#viewer'), vTrack = $('.v-track'), vCount = $('.v-count'), vRuler = $('.ruler', viewer), vFrame = $('.v-frame');
const outside = [$('.skip'), $('.nav'), $('main'), $('.foot'), cta];
let opener = null;

function openCase(key) {
  const c = CASES[key], next = CASES[ORDER[(ORDER.indexOf(key) + 1) % ORDER.length]];
  vTrack.textContent = '';
  const title = el('div', 'v-title'), h = el('h2', 'k', c.name), dl = el('dl');
  h.id = 'v-title'; kinetic(h);
  for (const [k, v] of c.facts) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d); }
  title.append(el('p', 'v-kind', c.kind), h, el('p', 'v-lead', c.lead), dl, el('p', 'v-go', 'Scroll sideways →'));
  vTrack.append(title);
  c.slides.forEach((alt, i) => {
    const fig = el('figure'), img = new Image(1600, 900);
    img.src = `assets/cs/${c.dir}/${String(i + 1).padStart(2, '0')}.webp`; img.alt = alt; img.decoding = 'async'; img.draggable = false;   // a native image drag would end the pointer stream and leave the track stuck to the mouse
    if (i > 2) img.loading = 'lazy';
    fig.append(img); vTrack.append(fig);
  });
  const nx = el('a', 'v-next'); nx.href = '#case-' + next.dir; nx.append(el('small', '', 'Next case study'), el('b', '', next.name));
  nx.addEventListener('click', e => { e.preventDefault(); const st = history.state; location.replace(nx.href); history.replaceState(st, ''); });   // the next case takes the place of this one in history
  vTrack.append(nx);
  vFrame.style.setProperty('--vc', c.color);
  vFrame.style.animation = 'none'; void vFrame.offsetWidth; vFrame.style.animation = '';   // replay the entry
  viewer.hidden = false; root.classList.add('lock'); outside.forEach(n => { n.inert = true; });
  vTrack.scrollLeft = 0; $('[data-close]', viewer).focus({ preventScroll: true }); drawViewer();
}
function closeCase() {
  if (viewer.hidden) return;
  viewer.hidden = true; root.classList.remove('lock'); outside.forEach(n => { n.inert = false; });
  vTrack.textContent = '';
  if (opener && opener.isConnected) opener.focus({ preventScroll: true });
}
function drawViewer() {
  const max = vTrack.scrollWidth - vTrack.clientWidth, p = max > 0 ? vTrack.scrollLeft / max : 0;
  $('i', vRuler).style.setProperty('--x', (p * vRuler.clientWidth).toFixed(1) + 'px');
  const figs = $$('figure', vTrack), mid = vTrack.scrollLeft + vTrack.clientWidth * 0.35;
  const n = figs.filter(f => f.offsetLeft < mid).length;
  vCount.textContent = n ? `Slide ${n} of ${figs.length}` : 'Case study';
}
function step(dir) {
  const stops = [...vTrack.children].map(c => c.offsetLeft - Math.max(16, (vTrack.clientWidth - c.offsetWidth) / 2));   // a slide wider than the window starts at its left edge
  const x = vTrack.scrollLeft, target = dir > 0 ? stops.find(s => s > x + 8) : stops.reverse().find(s => s < x - 8);
  vTrack.scrollTo({ left: target ?? (dir > 0 ? vTrack.scrollWidth : 0), behavior: calm ? 'auto' : 'smooth' });
}
function route() {
  const m = location.hash.match(/^#case-(\w+)$/);
  if (m && CASES[m[1]]) openCase(m[1]); else closeCase();
}
function leave() {                                 // Close equals Back when the case was opened from this page; a deep link has no earlier entry
  if (history.state && history.state.own) return history.back();
  history.replaceState(null, '', location.pathname + location.search); closeCase();
}

document.addEventListener('click', e => { const a = e.target.closest('a[href^="#case-"]'); if (a && !viewer.contains(a)) opener = a; });
vTrack.addEventListener('scroll', drawViewer, { passive: true });
viewer.addEventListener('wheel', e => {             // a vertical wheel anywhere in the viewer moves the slides sideways
  if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  e.preventDefault(); vTrack.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 32 : 1);
}, { passive: false });
$('[data-close]', viewer).addEventListener('click', leave);
$('[data-prev]', viewer).addEventListener('click', () => step(-1));
$('[data-next]', viewer).addEventListener('click', () => step(1));
addEventListener('keydown', e => {
  if (viewer.hidden) return;
  if (e.key === 'Escape') leave();
  if (e.key === 'Tab') {                            // keep focus inside the dialog
    const f = $$('button,a[href],[tabindex="0"]', viewer), i = f.indexOf(document.activeElement);
    if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  }
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
});
addEventListener('hashchange', () => { const was = !viewer.hidden; route(); if (!was && !viewer.hidden) history.replaceState({ own: 1 }, ''); });
let dragX = null;                                  // mouse drag moves the slides
vTrack.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.target.closest('a')) { dragX = e.clientX; vTrack.classList.add('drag'); } });
addEventListener('pointermove', e => { if (dragX !== null) { vTrack.scrollLeft -= e.clientX - dragX; dragX = e.clientX; } });
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { dragX = null; vTrack.classList.remove('drag'); }));
addEventListener('resize', () => { if (!viewer.hidden) drawViewer(); });
route();
