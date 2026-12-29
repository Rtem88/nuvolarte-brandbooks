/* Standalone adaptation of site/js/intro.js. No fetch or module imports on file://. */
(() => {
  'use strict';
  const root = document.documentElement;
  const intro = document.querySelector('#intro');
  const field = intro.querySelector('.intro__field');
  const skip = intro.querySelector('.intro__skip');
  const replay = document.querySelector('.replay');
  const heading = document.querySelector('.heading h1');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 760px)');
  const source = id => 'media/intro/work-' + id + '.webp';
  const ready = [];
  let started = false;
  let active = false;
  let frame;
  let timeout;

  // Keep decoded works available between the first play and replays.
  function loadWorks() {
    if (started) return;
    started = true;
    for (const work of window.introWorks || []) {
      const img = new Image();
      img.className = 'intro__p';
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      img.src = source(work.id);
      img.decode().then(() => ready.push(img)).catch(() => {});
    }
  }

  let cursor, nextTile;
  function spawn(x, y) {
    if (!ready.length || field.childElementCount >= (compact.matches ? 18 : 35)) return;
    const first = cursor === 0;
    if (cursor >= ready.length) return;
    const image = ready[cursor++];
    const tile = image.cloneNode();
    const vw = innerWidth, vh = innerHeight;
    const size = Math.round(first ? Math.min(vw * .46,vh * .43,416) : compact.matches
      ? vw * (.16 + Math.random() * .24)
      : Math.min(vw,1680) * (.045 + Math.random() * .115));
    const left = first ? vw/2 : x == null ? vw * Math.random() : x + (Math.random() - .5) * vw * .45;
    const top = first ? vh/2 : y == null ? vh * Math.random() : y + (Math.random() - .5) * vh * .45;
    const position = (p, extent, span) => Math.max(-span * .4, Math.min(extent - span * .6, p - span / 2));
    tile.width = size;
    tile.height = Math.round(size * image.naturalHeight / image.naturalWidth);
    tile.style.left = Math.round(position(left, vw, tile.width)) + 'px';
    tile.style.top = Math.round(position(top, vh, tile.height)) + 'px';
    tile.depth = .35 + .9 * Math.random();
    field.appendChild(tile);
    const angle = Math.random() * Math.PI * 2;
    const distance = first ? 34 : 32 + Math.random() * 68;
    const dx = Math.cos(angle) * distance, dy = Math.sin(angle) * distance;
    const pose = (d,s) => 'translate3d(' + dx*d + 'px,' + dy*d + 'px,0) scale(' + s + ')';
    const fly = tile.animate([
      {opacity:0, transform:pose(-.4,.82)},
      {opacity:1, transform:pose(0,1), offset:.14},
      {opacity:1, offset:.3},
      {opacity:.3, offset:.55},
      {opacity:0, transform:pose(1,1)}
    ], {duration:first ? 2950 : 2000 + Math.random() * 1500,easing:'cubic-bezier(.25,.1,.5,1)'});
    fly.onfinish = () => tile.remove();
  }

  // Parallax uses the individual translate property and never overrides a tile's flight.
  let mx, my, sy, tx, ty, scroll, pointer, last, distance;
  function move(e) {
    const {clientX:x, clientY:y} = e;
    tx = (x/innerWidth - .5) * -40;
    ty = (y/innerHeight - .5) * -30;
    if (pointer) {
      distance += Math.hypot(x - pointer.x, y - pointer.y);
      if (e.pointerType === 'touch') scroll = Math.max(-220, Math.min(220, scroll + y - pointer.y));
      if (distance > 95) {
        distance = 0;
        spawn(x, y);
      }
    }
    pointer = {x,y};
  }
  function wheel(e) {
    const delta = e.deltaY || e.deltaX;
    scroll = Math.max(-240, Math.min(240, scroll - delta * .9));
    distance += Math.abs(delta);
    if (distance > 48) {
      distance = 0;
      spawn();
    }
  }
  function stopFlight() {
    cancelAnimationFrame(frame);
    removeEventListener('pointermove',move);
    removeEventListener('wheel',wheel);
  }
  function key(e) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      finish();
    }
  }
  function reveal() {
    if (root.classList.contains('is-revealing')) return;
    root.classList.add('is-revealing');
    document.dispatchEvent(new Event('introend'));
  }
  function finish() {
    if (!active) return;
    active = false;
    clearTimeout(timeout);
    clearTimeout(window.introFallback);
    stopFlight();
    removeEventListener('keydown',key);
    const hadFocus = intro.contains(document.activeElement);
    reveal();
    root.classList.remove('intro-on','is-revealing');
    field.replaceChildren();
    intro.getAnimations({subtree:true}).forEach(a => a.cancel());
    if (hadFocus) heading.focus({preventScroll:true});
  }
  function play() {
    if (active) return;
    active = true;
    root.classList.add('intro-on');
    const replaying = document.activeElement === replay;
    if (replaying) skip.focus({preventScroll:true,focusVisible:false});
    addEventListener('keydown', key);
    if (reduced.matches || !intro.animate) {
      finish();
      return;
    }
    timeout = setTimeout(finish, 4600);
    loadWorks();
    const t0 = performance.now();
    last = t0;
    cursor = distance = mx = my = sy = tx = ty = scroll = 0;
    pointer = null;
    nextTile = t0;
    addEventListener('pointermove',move,{passive:true});
    addEventListener('wheel',wheel,{passive:true});
    function tick(now) {
      const elapsed = Math.max(0, now - t0);
      if (elapsed >= 3200) {
        stopFlight();
        reveal();
        const exit = intro.animate([{opacity:1},{opacity:0}],
          {duration:540,easing:'ease-in-out',fill:'forwards'});
        exit.onfinish = finish;
        return;
      }
      if (ready.length && now >= nextTile) {
        spawn();
        nextTile = now + (compact.matches ? 185 : 158) + Math.random()*26;
      }
      const dt = Math.min(3, Math.max(0, (now - last) / 16.67));
      last = now;
      scroll *= Math.pow(.9,dt);
      sy += (scroll - sy) * (1 - Math.pow(.86,dt));
      mx += (tx - mx) * (1 - Math.pow(.92,dt));
      my += (ty - my) * (1 - Math.pow(.92,dt));
      if (pointer || sy) {
        for (const tile of field.children) {
          tile.style.translate = (tile.depth*mx).toFixed(1) + 'px ' + (tile.depth*(my+sy)).toFixed(1) + 'px';
        }
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  const nav = document.querySelector('.hdr .nav');
  const buttons = [...nav.querySelectorAll('[data-mode]')];
  const cards = [...document.querySelectorAll('.editions > div')];
  function setMode() {
    const selected = buttons.find(b => b.dataset.mode === location.hash.slice(1)) || buttons[0];
    const mode = selected.dataset.mode;
    const lang = root.dataset.lang;
    root.dataset.mode = mode;
    for (const button of buttons) button.setAttribute('aria-pressed',button === selected);
    heading.textContent = selected.textContent;
    document.title = 'NuvolArte · ' + selected.textContent;
    for (const card of cards) {
      const id = card.dataset.id;
      const link = card.querySelector('.cover');
      link.dispatchEvent(new Event('previewstop'));
      link.setAttribute('href', mode === 'brandbooks' ? id+'/index.html?lang='+lang :
        card.querySelector('[data-to="'+mode+'"]').getAttribute('href'));
      const figure = link.querySelector('figure');
      const viewId = ['instagram','youtube'].includes(mode) ? mode+lang : mode;
      figure.querySelectorAll('.alternative').forEach(item => {
        if (item.dataset.view !== viewId) item.classList.remove('visible');
      });
      if (mode === 'brandbooks') continue;
      let view = figure.querySelector('[data-view="'+viewId+'"]');
      if (!view) {
        view = document.createElement('span');
        view.dataset.view = viewId;
        view.className = 'alternative ' + mode;
        const thumbs = mode === 'films' ? [id+'/cover.jpg?v=22'] :
          mode === 'mockups' ? [id+'/mockups/paper.jpg?v=22'] :
          mode === 'youtube' ? [id+'/youtube/'+lang+'/banner.jpg?v=22'] :
          ['01','02','03'].map(n => id+'/instagram/'+(lang==='uk'?'uk-':'')+n+'.png?v=22');
        for (const src of thumbs) {
          const img = new Image();
          img.alt = '';
          img.src = src;
          view.appendChild(img);
        }
        if (mode === 'films') view.appendChild(replay.querySelector('svg').cloneNode(true));
        figure.appendChild(view);
      }
      Promise.all([...view.querySelectorAll('img')].map(img => img.decode())).then(() => {
        if (root.dataset.mode === mode && (!['instagram','youtube'].includes(mode) || root.dataset.lang === lang))
          view.classList.add('visible');
      }).catch(() => {});
    }
  }
  nav.addEventListener('click',e => {
    const button = e.target.closest('[data-mode]');
    if (button) location.hash = button.dataset.mode;
  });
  addEventListener('hashchange',setMode);
  document.addEventListener('editionchange',setMode);
  setMode();
  replay.addEventListener('click',play);
  skip.addEventListener('click',finish);
  reduced.addEventListener('change',finish);
  addEventListener('pagehide',finish);
  if (location.protocol === 'file:') {
    document.querySelector('.editions').addEventListener('click',e => {
      if (e.target.closest('a[data-local]') && !e.metaKey && !e.ctrlKey)
        try {sessionStorage.setItem('na-return',String(Date.now()+1800000))} catch {}
    });
  }
  if (root.classList.contains('intro-on')) play();
})();
