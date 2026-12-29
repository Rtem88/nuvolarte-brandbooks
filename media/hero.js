/* Opening screen of the chooser. Three brand films share one strip that bends towards the edges of the window.
   WebGL draws the strip; a flat DOM version covers reduced motion, file:// and browsers without WebGL2. */
(() => {
'use strict';
const root = document.documentElement, hero = document.querySelector('.fh');
if (!hero) return;
const $ = (q, p = hero) => p.querySelector(q), $$ = (q, p = hero) => [...p.querySelectorAll(q)];
const canvas = $('canvas'), slides = $$('.fh__flat a'), films = $$('.fh__flat video'), titles = $$('h2>span'), marks = $$('.fh__logo img');
const count = $('.fh__count'), bar = $('.fh__count i'), ticks = $$('.fh__ticks i'), jumps = $$('.fh__ticks button'), meta = $('.fh__meta>span');
const open = $('.fh__open'), sound = $('.fh__sound'), menu = $('.fh__menu'), burger = $('.fh__burger'), theme = $('.fh__theme'), frameBox = $('.fh__frame'), loader = $('.fh__load');
const chooser = document.querySelector('.hdr'), reduced = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width:800px)');
const N = slides.length, GAP = 10, RATIO = 1.6, OMEGA = 10, HOLD = 33.4; // HOLD: the closing logo frame, identical to the poster
const mod = (a, n) => ((a % n) + n) % n, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const inOut = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, out = t => 1 - (1 - t) ** 4, english = () => root.dataset.lang === 'de';

/* ---------- state ---------- */
let target = 0, pos = 0, vel = 0, active = -1, reveal = 0, side = 0, grow = 0, opened = false, shown = true, audible = false, drag = null, box = {};
function measure() {
  const w = hero.clientWidth, h = hero.clientHeight;
  let H = h * .663, W = H * RATIO; const max = small.matches ? w * .86 : w * .7;
  if (W > max) { W = max; H = W / RATIO }
  box = { w, h, W, H, cy: small.matches ? h * .453 : h * .137 + h * .663 / 2 };
  Object.assign(frameBox.style, { width: W + 'px', height: H + 'px', transform: `translate(${(w - W) / 2}px,${box.cy - H / 2}px)` });
  for (const s of slides) Object.assign(s.style, { width: W + 'px', height: H + 'px', left: (w - W) / 2 + 'px', top: box.cy - H / 2 + 'px', margin: 0, aspectRatio: 'auto' });
}

/* ---------- picture ---------- */
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform vec4 B; uniform vec4 S; uniform vec3 bg; uniform float dpr, sideW; uniform highp sampler2D lut; uniform sampler2D t0, t1, t2;
out vec4 o;
const float GAP = 10., RAD = 4.; const int TAPS = 14;
// B: card width, height, centre y, profile scale.  S: position, velocity in px/s, reveal, side opening
vec2 bend(float d) { float f = clamp(d / B.w, 0., 638.); int i = int(f); return mix(texelFetch(lut, ivec2(i, 0), 0).rg, texelFetch(lut, ivec2(i + 1, 0), 0).rg, fract(f)); }
vec4 strip(float x, float y) {
  float hw = B.x * .5, d = abs(x) - hw, s = 1., X = x;
  if (d > 0.) { vec2 b = bend(d); s = b.x; X = sign(x) * (hw + b.y * B.w); }
  float Y = y / s, yn = clamp(Y / (B.y * .5), -1., 1.);
  X += S.y * .0095 * (1. - yn * yn);
  float P = B.x + GAP, c = X / P + S.x, n = floor(c + .5), lx = (c - n) * P;
  vec2 aa = vec2(1. / (s * s), 1. / s) / dpr, e = vec2(abs(lx) - hw, abs(Y) - B.y * .5);
  float a = clamp(.5 - e.x / aa.x, 0., 1.) * clamp(.5 - e.y / aa.y, 0., 1.);
  a *= clamp(.5 - (length(max(e + RAD, 0.)) - RAD) / aa.y, 0., 1.);
  if (d > 0.) a *= smoothstep(0., .04, S.w - d / sideW); else a *= step(y + B.y * .5, S.z * B.y * 1.002);
  vec2 uv = vec2((lx / B.x) * .9 + .5, Y / B.y + .5); int id = int(mod(n, 3.) + .5);
  float lod = log2(max(1., 1728. / B.x / dpr / (s * s))) * .8 - .35;
  vec3 k = id == 0 ? textureLod(t0, uv, lod).rgb : id == 1 ? textureLod(t1, uv, lod).rgb : textureLod(t2, uv, lod).rgb;
  return vec4(k * a, a);
}
void main() {
  vec2 q = vec2(gl_FragCoord.x, R.y * dpr - gl_FragCoord.y) / dpr; float x = q.x - R.x * .5, y = q.y - B.z;
  float far = clamp((abs(x) - B.x * .5) / sideW, 0., 1.), v = min(abs(S.y) / 6000., 1.);
  float r = far * far * 11. * min(1., sideW / 200.) + v * 15. * smoothstep(0., .5, abs(x) / R.x * 2.);
  if (r < .25) { vec4 c = strip(x, y); o = vec4(c.rgb + bg * (1. - c.a), 1.); return; }
  float split = .55 * clamp(r / 5., 0., 1.) * -sign(x), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  vec3 sum = vec3(0.), al = vec3(0.), ws = vec3(0.);
  for (int i = 0; i < TAPS; i++) {
    float f = (float(i) + .5 + j) / float(TAPS) * 2. - 1.; vec4 c = strip(x + f * r, y);
    vec3 w = max(vec3(1. + f * split * 1.8, 1. - abs(f * split) * .9, 1. - f * split * 1.8), .02);
    sum += c.rgb * w; al += c.a * w; ws += w;
  }
  o = vec4(sum / ws + bg * (1. - al / ws), 1.);
}`;
// Top edge of the strip measured every 12 px from the centre card outwards, for a 596 px high card.
const EDGE = [0, 3, 9.5, 18, 27, 37, 47.5, 59, 70.5, 82, 93, 104, 114.5, 125, 135, 144.5, 153.5, 162.5, 171, 178.8, 186, 193, 199.6, 206, 212, 217.8, 223, 227.6, 231.6, 235, 238, 240.6, 243, 245, 246.8, 248.4, 249.8, 251, 252];
function profile() {
  const a = new Float32Array(640 * 2), at = i => EDGE[clamp(i, 0, EDGE.length - 1)]; let U = 0, last = 1;
  for (let i = 0; i < 640; i++) {
    const f = i / 12, n = Math.floor(f), t = f - n, [p, q, r, s] = [at(n - 1), at(n), at(n + 1), at(n + 2)];
    const y = q + .5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))), k = 1 - Math.max(0, y) / 298;
    if (i) U += .5 * (1 / (k * k) + 1 / (last * last));
    last = k; a[i * 2] = k; a[i * 2 + 1] = U;
  }
  return a;
}
let gl, uni, tex = [], fresh = [], dpr = 1, limit = 2;
function start() {
  if (reduced.matches || location.protocol === 'file:') return false;
  try { gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }) } catch {}
  if (!gl) return false;
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.warn(gl.getShaderInfoLog(s)); return false } }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr);
  uni = Object.fromEntries('R B S bg dpr sideW lut t0 t1 t2'.split(' ').map(n => [n, gl.getUniformLocation(pr, n)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const make = i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t };
  tex = films.map((_, i) => { const t = make(i); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([26, 26, 26, 255])); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1i(uni['t' + i], i); return t });
  make(3); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, 640, 1, 0, gl.RG, gl.FLOAT, profile()); gl.uniform1i(uni.lut, 3);
  return true;
}
function upload(i, source) { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D) }
function draw() {
  const want = Math.min(devicePixelRatio || 1, limit), w = Math.round(box.w * want), h = Math.round(box.h * want); dpr = want;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  films.forEach((v, i) => { if (fresh[i] && v.readyState > 1) { fresh[i] = false; upload(i, v) } });
  const g = inOut(grow), W = mix(box.W, Math.max(box.w, box.h * RATIO) + 2, g), H = mix(box.H, Math.max(box.h, box.w / RATIO) + 2, g), sw = Math.max(1, (box.w - box.W) / 2);
  gl.viewport(0, 0, w, h); gl.uniform2f(uni.R, box.w, box.h); gl.uniform1f(uni.dpr, h / box.h); gl.uniform1f(uni.sideW, sw);
  gl.uniform4f(uni.B, W, H, mix(box.cy, box.h / 2, g), Math.max(sw / 322, box.H / 596 * .7)); gl.uniform4f(uni.S, mod(pos, N), vel * (W + GAP), reveal, side);
  const c = root.dataset.theme === 'dark' ? [15, 15, 17] : [255, 255, 255]; gl.uniform3f(uni.bg, c[0] / 255, c[1] / 255, c[2] / 255); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* ---------- films ---------- */
const file = (i, ext) => `${slides[i].dataset.id}/brand-film${english() ? '-en' : ''}.${ext}?v=${hero.dataset.v}`;
function sources() { films.forEach((v, i) => { const t = v.currentTime, on = !v.paused; v.dataset.src = file(i, 'mp4'); if (!v.getAttribute('src')) return; v.src = v.dataset.src; v.currentTime = t || HOLD; if (on) v.play().catch(() => {}) }) }
function watch(v, i) { if (!v.requestVideoFrameCallback) { v.addEventListener('timeupdate', () => fresh[i] = true); return } const tick = () => { fresh[i] = true; v.requestVideoFrameCallback(tick) }; v.requestVideoFrameCallback(tick) }
function play(i) {
  const v = films[i]; if (reduced.matches || !shown || document.hidden) return;
  if (!v.getAttribute('src')) { v.src = v.dataset.src; v.currentTime = HOLD }
  v.muted = !audible; v.play().catch(() => { v.muted = true; v.play().catch(() => {}) });
}
let resting; const rest = () => { clearTimeout(resting); resting = setTimeout(() => films.forEach((v, i) => { if (i !== active) v.pause() }), 650) };

/* ---------- words ---------- */
for (const t of titles) { const s = t.textContent; t.setAttribute('aria-label', s); t.replaceChildren(...[...s].map(c => { const b = document.createElement('b'); b.ariaHidden = 'true'; b.textContent = c === ' ' ? '\u00a0' : c; return b })) }
const ease = 'cubic-bezier(.22,.8,.24,1)';
function letters(span, dir, show) {
  span.getAnimations({ subtree: true }).forEach(a => a.cancel()); span.style.visibility = 'visible'; span.ariaHidden = String(!show);
  if (reduced.matches || !opened) { span.style.visibility = show ? 'visible' : 'hidden'; return }
  const list = [...span.children]; list.forEach((b, i) => { const a = b.animate(show ? [{ transform: `translateY(${115 * dir}%)` }, { transform: 'none' }] : [{ transform: 'none' }, { transform: `translateY(${-115 * dir}%)` }], { duration: show ? 620 : 380, delay: (dir > 0 ? i : list.length - 1 - i) * 16 + (show ? 90 : 0), easing: show ? ease : 'cubic-bezier(.5,0,.75,.4)', fill: 'both' }); if (!show && i === (dir > 0 ? list.length - 1 : 0)) a.onfinish = () => span.style.visibility = 'hidden' });
}
function counter(dir) {
  const old = $('p', count), p = document.createElement('p'); p.textContent = `${slides[active].dataset.name}, ${active + 1} ${english() ? 'of' : 'з'} ${N}`;
  $$('p', count).slice(1).forEach(n => n.remove());
  if (!old || !dir || reduced.matches || !opened) { old ? old.replaceWith(p) : count.prepend(p); return }
  p.style.position = 'absolute'; count.prepend(p); const o = { duration: 460, easing: ease, fill: 'both' };
  old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-26 * dir}px)`, opacity: 0 }], o).onfinish = () => { old.remove(); p.style.position = '' };
  p.animate([{ transform: `translateY(${26 * dir}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o);
}
function words(dir = 0) {
  counter(dir); const m = slides[active].dataset[english() ? 'metaDe' : 'metaUk'];
  if (!dir || !meta.textContent) meta.textContent = m; else if (meta.textContent !== m) meta.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' }).onfinish = () => { meta.textContent = slides[active].dataset[english() ? 'metaDe' : 'metaUk']; meta.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }) };
  open.setAttribute('href', `${slides[active].dataset.id}/index.html?lang=${root.dataset.lang}`);
  marks.forEach((m, i) => m.classList.toggle('on', i === active)); jumps.forEach((b, i) => b.setAttribute('aria-current', i === active));
}
function sync(dir = 1) {
  const next = mod(Math.round(target), N); if (next === active) return;
  if (active >= 0) letters(titles[active], dir, false); titles.forEach((t, i) => { if (i !== next && i !== active) { t.style.visibility = 'hidden'; t.ariaHidden = 'true' } });
  active = next; letters(titles[active], dir, true); words(dir); play(active); rest();
  if (hero.classList.contains('is-flat')) flat();
}
function flat() { slides.forEach((s, i) => { let o = mod(i - active, N); if (o > N / 2) o -= N; const before = +s.style.getPropertyValue('--o') || 0; s.style.transition = Math.abs(before - o) > 1 ? 'none' : ''; s.style.setProperty('--o', o); s.tabIndex = o ? -1 : 0 }) }
const step = dir => { target = Math.round(target) + dir; sync(dir); wake() };
const go = i => { let d = mod(i - Math.round(target), N); if (d > N / 2) d -= N; if (d) { target = Math.round(target) + d; sync(Math.sign(d)); wake() } };

/* ---------- loop ---------- */
let raf = 0, last = 0, slow = 0, seen = [];
const wake = () => { if (!raf && shown && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop) } };
function loop(now) {
  raf = 0; const real = now - last, dt = Math.min(.05, real / 1000); last = now;
  if (!drag) { const x = pos - target, e = Math.exp(-OMEGA * dt), c = vel + OMEGA * x; pos = target + (x + c * dt) * e; vel = (c - OMEGA * (x + c * dt)) * e; if (Math.abs(pos - target) < 1e-4 && Math.abs(vel) < 1e-3) { pos = target; vel = 0 } }
  if (gl) { draw(); if (opened && dt < .05) { slow = slow * .95 + real * .05; if (slow > 24 && limit > 1) { limit = Math.max(1, limit - .5); slow = 14 } } }
  const v = films[active], prog = v && v.duration ? v.currentTime / v.duration : 0; bar.style.transform = `scaleX(${prog.toFixed(4)})`;
  const per = ticks.length / N, at = mod(pos, N) * per + clamp(prog) * (per - 1);
  ticks.forEach((t, i) => { let d = Math.abs(i - at); d = Math.min(d, ticks.length - d); const k = Math.round(Math.max(0, 1 - d / 2.6) * 50) / 50; if (seen[i] !== k) { seen[i] = k; t.style.transform = `scaleY(${(.5 + k * .5).toFixed(3)})`; t.style.opacity = (.34 + k * .66).toFixed(3) } });
  if (shown && !document.hidden) raf = requestAnimationFrame(loop);
}
const tween = (ms, f, e = x => x) => new Promise(done => { const t0 = performance.now(); (function run() { const t = clamp((performance.now() - t0) / ms); f(e(t)); t < 1 ? requestAnimationFrame(run) : done() })() });

/* ---------- moving between the strip and the chooser ---------- */
let gliding = false;
const edge = () => hero.offsetTop + hero.offsetHeight;
async function glide(y) { if (gliding) return; if (reduced.matches) return scrollTo(0, y); gliding = true; let stop = false; const from = scrollY, halt = () => stop = true; addEventListener('touchstart', halt, { once: true, passive: true }); await tween(820, k => { if (!stop) scrollTo({ top: from + (y - from) * k, behavior: 'instant' }) }, inOut); removeEventListener('touchstart', halt); setTimeout(() => gliding = false, 60) }
let gate = { last: 0, armed: true, at: 0, peak: 0, sum: 0 };
addEventListener('wheel', e => {
  if (e.ctrlKey || root.classList.contains('intro-on') || !opened) return;
  if (gliding) { e.preventDefault(); gate.last = e.timeStamp; gate.armed = false; gate.at = e.timeStamp; return }
  if (scrollY >= edge() - 2) { if (!(e.deltaY < 0 && scrollY <= edge() + 2)) return }
  const vertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX), d = (vertical ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1), now = e.timeStamp, dir = Math.sign(d), size = Math.abs(d);
  if (now - gate.last > 150 || now - gate.at > 380 && size > gate.peak * 1.6 + 6 || now - gate.at > 720 && size >= Math.max(60, gate.peak * .85)) { gate.armed = true; gate.sum = 0; gate.peak = 0 }
  gate.last = now; gate.peak = Math.max(size, gate.peak * .94); e.preventDefault(); if (!gate.armed) return;
  gate.sum += d; if (Math.abs(gate.sum) < 10) return; gate.armed = false; gate.at = now;
  if (scrollY > 2) return void glide(dir > 0 ? edge() : 0);
  const i = mod(Math.round(target), N); if (vertical && dir > 0 && i === N - 1) return void glide(edge()); if (vertical && dir < 0 && i === 0) return; step(dir);
}, { passive: false });
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || root.classList.contains('intro-on') || !opened) return;
  if (e.key === 'Escape' && !menu.inert) { toggle(false); burger.focus(); return }
  if (scrollY > hero.offsetHeight / 2 || !menu.inert) return; const i = mod(Math.round(target), N);
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1) }
  else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); i === N - 1 ? glide(edge()) : step(1) }
  else if ((e.key === 'ArrowUp' || e.key === 'PageUp') && i) { e.preventDefault(); step(-1) }
});

/* ---------- pointer ---------- */
canvas.addEventListener('pointerdown', e => { if (e.button) return; toggle(false); drag = null; canvas.down = { x: e.clientX, y: e.clientY, pos, id: e.pointerId, t: e.timeStamp, live: false } });
canvas.addEventListener('pointermove', e => {
  const s = canvas.down; if (!s || s.id !== e.pointerId) return; const dx = e.clientX - s.x;
  if (!s.live) { if (Math.abs(dx) < 7) return; s.live = true; canvas.setPointerCapture(e.pointerId); hero.classList.add('is-dragging'); s.x = e.clientX; s.pos = pos; drag = s; s.px = e.clientX; s.pt = e.timeStamp; return }
  const dt = Math.max(1, e.timeStamp - s.pt) / 1000, was = pos; pos = s.pos - dx / (box.W + GAP) * 1.15; vel = mix(vel, (pos - was) / dt, .4); s.pt = e.timeStamp; const t = Math.round(pos); if (t !== target) { const d = Math.sign(t - target); target = t; sync(d) }
});
const release = e => {
  const s = canvas.down; canvas.down = null; if (!s) return; hero.classList.remove('is-dragging');
  if (s.live) { drag = null; const t = Math.round(clamp(pos + clamp(vel, -5, 5) * .16, Math.round(s.pos) - 1, Math.round(s.pos) + 1)); if (t !== target) { const d = Math.sign(t - target); target = t; sync(d) } return }
  if (e.type === 'pointercancel') return; const x = e.clientX - hero.getBoundingClientRect().left, l = (box.w - box.W) / 2, y = e.clientY - hero.getBoundingClientRect().top; if (Math.abs(y - box.cy) > box.H / 2) return;
  x < l ? step(-1) : x > box.w - l ? step(1) : enter();
};
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);

/* The chosen film grows to the full window, then its brandbook opens on the same moment of the film. */
async function enter() {
  const v = films[active]; try { sessionStorage.setItem('na-film', JSON.stringify({ id: slides[active].dataset.id, t: v.currentTime || 0, at: Date.now(), on: audible })) } catch {}
  if (gl && !grow) { pos = target; vel = 0; hero.classList.add('is-leaving'); await tween(560, k => grow = k) } location.href = open.href;
}
open.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); enter() });
for (const s of slides) s.addEventListener('click', e => { if (s !== slides[active]) { e.preventDefault(); go(slides.indexOf(s)) } });
jumps.forEach((b, i) => b.addEventListener('click', () => go(i)));
sound.addEventListener('click', () => { audible = !audible; const v = films[active]; v.muted = !audible; if (v.paused) play(active); label() });
function label() { sound.classList.toggle('on', audible); sound.setAttribute('aria-pressed', audible); $('span', sound).textContent = english() ? (audible ? 'Sound off' : 'Sound on') : (audible ? 'Вимкнути звук' : 'Увімкнути звук') }

/* ---------- menu and theme ---------- */
function toggle(on) { menu.inert = !on; burger.setAttribute('aria-expanded', on); if (on) $('button,a', menu).focus({ preventScroll: true, focusVisible: false }) }
burger.addEventListener('click', () => toggle(menu.inert));
document.addEventListener('pointerdown', e => { if (!menu.inert && !e.target.closest('.fh__menu,.fh__burger')) toggle(false) });
menu.addEventListener('click', e => { const m = e.target.closest('[data-go]'); if (m) { location.hash = m.dataset.go; toggle(false); glide(edge()) } if (e.target.closest('[data-replay]')) { toggle(false); document.querySelector('.replay').click() } });
theme.addEventListener('click', () => { const dark = root.dataset.theme !== 'dark'; dark ? root.dataset.theme = 'dark' : delete root.dataset.theme; theme.setAttribute('aria-pressed', dark); try { localStorage.setItem('nuvol-theme', dark ? 'dark' : 'light') } catch {} });
theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');

/* ---------- entrance ---------- */
const posters = slides.map(s => $('img', s)), load = async () => { posters.forEach((p, i) => p.src = file(i, 'jpg')); await Promise.all(posters.map((p, i) => p.decode().then(() => { if (gl && !fresh[i] && !films[i].currentTime) upload(i, p) }).catch(() => {}))) };
async function entrance(quick) {
  if (opened) return; const done = () => { opened = true; hero.classList.add('is-open') }; play(active); wake();
  if (!gl) { done(); return }
  await tween(quick ? 620 : 1050, k => { reveal = k; loader.textContent = Math.round(k * 100) }, inOut); done(); tween(1150, k => side = k * 1.05, out);
}
function begin() {
  measure(); sources(); if (!start()) { gl = null; hero.classList.add('is-flat') } sync(0); flat(); label(); films.forEach(watch);
  const quick = !root.classList.contains('intro-on'), ready = Promise.race([load(), new Promise(r => setTimeout(r, 3500))]); let go;
  const intro = quick ? Promise.resolve() : new Promise(r => { document.addEventListener('introend', r, { once: true }); setTimeout(r, 6500) });
  if (location.hash && /^#(brandbooks|mockups|films|instagram|youtube)$/.test(location.hash) && location.hash !== '#brandbooks') scrollTo({ top: edge(), behavior: 'instant' });
  Promise.all([ready, intro]).then(() => entrance(quick)).then(() => { const next = films[mod(active + 1, N)]; if (!navigator.connection?.saveData && !small.matches && !reduced.matches && !next.getAttribute('src')) setTimeout(() => { if (!next.getAttribute('src')) { next.preload = 'auto'; next.src = next.dataset.src; next.currentTime = HOLD } }, 1500) });
}
new IntersectionObserver(([e]) => { shown = e.intersectionRatio > .02; if (shown) { wake(); if (active >= 0 && opened) play(active) } else films.forEach(v => v.pause()) }, { threshold: [0, .02, .5] }).observe(hero);
document.addEventListener('visibilitychange', () => { if (document.hidden) films.forEach(v => v.pause()); else { wake(); if (opened) play(active) } });
new ResizeObserver(() => { measure(); wake() }).observe(hero);
document.addEventListener('editionchange', () => { sources(); words(); label(); if (gl) for (const f in fresh) fresh[f] = false; load() });
addEventListener('pageshow', e => { if (e.persisted) { grow = 0; hero.classList.remove('is-leaving'); play(active); wake() } });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; hero.classList.add('is-flat'); flat() });
reduced.addEventListener('change', () => { if (reduced.matches) { gl = null; films.forEach(v => v.pause()); hero.classList.add('is-flat', 'is-open'); opened = true; flat() } });
begin();
})();
