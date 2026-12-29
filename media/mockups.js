(() => {
  const root = document.documentElement;
  const tabs = [...document.querySelectorAll('[data-edition]')];
  const groups = [...document.querySelectorAll('.collection-grid')];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const dialog = document.querySelector('.viewer');
  const target = document.querySelector('#zoom');
  const get = id => document.getElementById(id);
  let shots = [], current = 0, sequence = 0;
  function update() {
    const tab = tabs.find(el => el.hash === location.hash) || tabs[0];
    const id = tab.dataset.edition;
    const lang = root.dataset.lang;
    root.dataset.edition = id;
    document.title = 'NuvolArte · ' + document.querySelector('h1').textContent + ' · ' + tab.textContent;
    document.querySelector('.open-book').href = id+'/index.html?lang='+lang;
    tabs.forEach(el => {
      if (el === tab) el.setAttribute('aria-current','page');
      else el.removeAttribute('aria-current');
    });
    groups.forEach(group => {
      group.hidden = group.dataset.id !== id;
      if (group.hidden) return;
      shots = [...group.querySelectorAll('.item')];
      shots.forEach((shot,index) => {
        const img = shot.querySelector('img');
        if (!img.src) img.src = img.dataset.source;
        shot.querySelector('.photo').onclick = () => show(index);
      });
    });
  }
  function show(index) {
    current = (index+shots.length)%shots.length;
    const shot = shots[current];
    const img = shot.querySelector('img');
    const label = shot.querySelector('figcaption > span').textContent;
    get('counter').textContent = (current+1) + ' / ' + shots.length;
    get('caption').textContent = label;
    get('save').href = img.src;
    get('save').download = 'NuvolArte-'+root.dataset.edition+'-'+img.dataset.source.split('/').pop().split('?')[0];
    get('open').href = shot.querySelector('a').href;
    const task = ++sequence;
    const present = () => {
      if (sequence !== task) return;
      target.src = img.src;
      target.alt = label;
      if (!reduced.matches && target.animate)
        target.animate([{opacity:.5},{opacity:1}], {duration:240,easing:'ease-out'});
    };
    if (!dialog.open) {
      target.src = img.src;
      target.alt = label;
      dialog.showModal();
    } else img.decode().then(present,present);
  }
  get('prev').onclick = () => show(current-1);
  get('next').onclick = () => show(current+1);
  get('close').onclick = () => dialog.close();
  dialog.addEventListener('click',e => {
    if (e.target === dialog || e.target.classList.contains('stage')) dialog.close();
  });
  dialog.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      show(current+(e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  let start;
  target.addEventListener('touchstart',e => { start=e.touches.length===1?e.touches[0]:null },{passive:true});
  target.addEventListener('touchend',e => {
    if (!start) return;
    const stop = e.changedTouches[0];
    const dx = stop.clientX - start.clientX;
    if (Math.abs(dx)>44 && Math.abs(dx)>1.5*Math.abs(stop.clientY-start.clientY)) show(current+(dx<0?1:-1));
    start = null;
  }, {passive:true});
  addEventListener('hashchange',() => {
    if(dialog.open) dialog.close();
    update();
    scrollTo({top:0,behavior:'instant'});
  });
  document.addEventListener('editionchange',()=>{update();if(dialog.open)show(current)});
  update();
})();
