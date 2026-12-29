/* Brand film at the top of a brandbook: opens through the shape of the identity, plays silently, sound on request. */
(() => {
'use strict';
const hero = document.querySelector('.bh'); if (!hero) return;
const $ = q => hero.querySelector(q), root = document.documentElement, id = hero.dataset.id;
const film = $('.bh__film'), stage = $('.bh__stage'), glow = $('.bh__glow'), line = $('.bh__line'), time = $('.bh__time'), play = $('.bh__play'), sound = $('.bh__sound'), down = $('.bh__down'), main = document.querySelector('main'), nav = document.querySelector('nav');
const reduced = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width:800px)'), LAST = 33.4;
const uk = () => root.lang === 'uk', clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), stamp = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
let held = false, seen = true, raf = 0, last = 0;

/* ---------- film ---------- */
const base = () => 'brand-film' + (uk() ? '' : '-en');
function source() {
  const src = base() + (small.matches ? '-s' : '') + '.mp4?v=' + hero.dataset.v, link = document.querySelector('footer [data-film]'); if (link) link.href = base() + '.mp4?v=' + hero.dataset.v;
  film.poster = base() + '.jpg?v=' + hero.dataset.v; if (film.getAttribute('src') === src) return;
  const t = film.currentTime, had = film.hasAttribute('src'); film.src = src; if (had) { film.currentTime = t; if (seen && !held) start() }
}
const start = () => film.play().catch(() => { if (!film.muted) { film.muted = true; return film.play().catch(() => {}) } });
function words() {
  const a = uk(), on = !film.muted; hero.classList.toggle('is-loud', on); hero.classList.toggle('is-playing', !film.paused);
  play.setAttribute('aria-label', film.paused ? (a ? 'Відтворити фільм' : 'Play film') : (a ? 'Призупинити фільм' : 'Pause film'));
  $('.bh__sound span').textContent = on ? (a ? 'Вимкнути звук' : 'Sound off') : (a ? 'Увімкнути звук' : 'Sound on');
  line.setAttribute('aria-label', a ? 'Час фільму' : 'Film position'); film.setAttribute('aria-label', a ? 'Бренд-фільм' : 'Brand film');
}
function mark() { const d = film.duration || 34.2, t = film.currentTime; line.max = d; if (document.activeElement !== line || !line.matches(':active')) line.value = t; line.style.setProperty('--p', (t / d * 100).toFixed(2) + '%'); const s = stamp(t) + ' / ' + stamp(d); if (time.textContent !== s) { time.textContent = s; line.setAttribute('aria-valuetext', s) } }
const paint = glow.getContext('2d'); glow.width = 48; glow.height = 27;
function tick(now) { raf = 0; mark(); if (stage.clientWidth - film.clientWidth > 2 && now - last > 60 && film.readyState > 1) { last = now; paint.drawImage(film, 0, 0, 48, 27) } if (seen && !film.paused) raf = requestAnimationFrame(tick) }
const wake = () => { if (!raf) raf = requestAnimationFrame(tick) };
for (const e of ['play', 'pause', 'volumechange']) film.addEventListener(e, () => { words(); wake() });
for (const e of ['seeked', 'loadeddata', 'durationchange']) film.addEventListener(e, wake);
const toggle = () => { held = !film.paused; held ? film.pause() : start() };
play.addEventListener('click', toggle); stage.addEventListener('click', toggle);
sound.addEventListener('click', () => { film.muted = !film.muted; if (!film.muted && film.paused) { held = false; start() } });
line.addEventListener('input', () => { film.currentTime = +line.value; wake() });
addEventListener('volumechange', e => { if (e.target !== film && e.target.matches?.('video') && !e.target.muted) film.muted = true }, true);
new IntersectionObserver(([e]) => { seen = e.intersectionRatio > .12; if (!seen) film.pause(); else { if (!held && !reduced.matches && opened) start(); wake() } }, { threshold: [0, .12, .4] }).observe(hero); // the stage itself is clipped while it opens
document.addEventListener('visibilitychange', () => { if (document.hidden) film.pause(); else if (seen && !held && !reduced.matches && opened) start() });

/* ---------- opening ---------- */
const SHAPE = {
  '01': { c: [266, 266], h: 47, to: [16, 8.8], d: 'M247 285C238.4 285 231.5 278.1 231.5 269.5C231.5 260.9 238.4 254 247 254Q248 254 249 254C251 245 259 238 269 238C280 238 289 247 289 258C295 259 300 265 300 271C300 279 294 285 286 285Z' },
  '02': { c: [0, 0], h: 50, to: [40, 25], d: 'M-40 -25L40 -25L40 25L-40 25Z' },
  '03': { c: [0, 4], h: 70, to: [22, 22], d: 'M-25 35L-25 -10C-25 -23.8 -13.8 -35 0 -35C13.8 -35 25 -23.8 25 -10L25 35Z' },
}[id];
let opened = false;
function open() {
  const marks = [...hero.querySelectorAll('.bh__mark')], t0 = performance.now(), ms = 1500;
  hero.classList.remove('is-shut');
  return new Promise(done => (function run() {
    const t = clamp((performance.now() - t0) / ms), w = stage.clientWidth, h = stage.clientHeight, e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    if (t >= 1) { stage.style.clipPath = ''; stage.style.opacity = ''; marks.forEach(m => m.remove()); done(); return }
    const k0 = h * .3 / SHAPE.h, k1 = Math.max(w / 2 / SHAPE.to[0], h / 2 / SHAPE.to[1]) * 1.04, k = k0 * (k1 / k0) ** e;
    stage.style.opacity = clamp(t * 7); stage.style.clipPath = `path("${SHAPE.d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => ((x - SHAPE.c[0]) * k + w / 2).toFixed(1) + ' ' + ((y - SHAPE.c[1]) * k + h / 2).toFixed(1))}")`;
    if (id === '02') marks.forEach((m, i) => { const s = m.offsetWidth, g = s * .3, x = 40 * k + g, y = 25 * k + g; m.style.opacity = clamp(t * 7); m.style.transform = i ? `translate(${w / 2 - x}px,${h / 2 + y - s}px)` : `translate(${w / 2 + x - s}px,${h / 2 - y}px)` });
    requestAnimationFrame(run);
  })());
}
async function begin() {
  source(); words(); mark();
  if (reduced.matches) { film.preload = 'metadata'; opened = true; hero.classList.remove('is-shut'); return }
  let from; try { const s = JSON.parse(sessionStorage.getItem('na-film')); sessionStorage.removeItem('na-film'); if (s?.id === id && Date.now() - s.at < 6000) { from = (s.t + (Date.now() - s.at) / 1000) % 34; if (s.on) film.muted = false } } catch {}
  if (from != null) film.currentTime = from;
  if (scrollY > stage.offsetHeight * .7 || location.hash.length > 2) { opened = true; hero.classList.remove('is-shut'); if (seen) start(); return }
  await Promise.race([new Promise(r => film.addEventListener('playing', r, { once: true })), start().then?.(() => new Promise(r => setTimeout(r, 250))), new Promise(r => setTimeout(r, 2500))]);
  if (from == null) { film.currentTime = 0; await open() } else hero.classList.remove('is-shut');
  opened = true; if (seen && !held && film.paused) start(); wake();
}

/* ---------- moving on to the pages ---------- */
const edge = () => main.getBoundingClientRect().top + scrollY - nav.offsetHeight, above = () => scrollY < edge() - 4, go = y => scrollTo({ top: y, behavior: reduced.matches ? 'instant' : 'smooth' });
down.addEventListener('click', e => { e.preventDefault(); go(edge()) });
const guide = (e, dir) => { const top = above(), first = !top && scrollY < edge() + 40; if (dir > 0 && top) go(edge()); else if (dir < 0 && (first || top)) go(0); else return; e.preventDefault(); e.stopImmediatePropagation() };
addEventListener('click', e => { const b = e.target.closest?.('#prevScene,#nextScene'); if (b) guide(e, b.id === 'nextScene' ? 1 : -1) }, true);
addEventListener('keydown', e => { if (e.metaKey || e.altKey || e.ctrlKey || e.target.matches?.('video,input,textarea')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') guide(e, e.key === 'ArrowRight' ? 1 : -1) }, true);
document.addEventListener('booklang', () => { source(); words(); if (above()) try { const u = new URL(location.href); u.hash = ''; history.replaceState(null, '', u) } catch {} });
small.addEventListener('change', source);
reduced.addEventListener('change', () => { if (reduced.matches) film.pause() });
begin();
})();
