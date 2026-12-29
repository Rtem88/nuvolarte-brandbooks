(() => {
 const all = q => document.querySelectorAll(q);
 const button=document.getElementById('translate'), film=document.querySelector('video[aria-label="film"]');
 let lang=new URLSearchParams(location.search).get('lang');
 try{lang=lang||localStorage.getItem('nuvol-lang')}catch{}
 const setLang=(uk,initial=false)=>{
  lang=uk?'uk':'de';
  document.documentElement.lang=uk?'uk':'en';
  const select=(a,b)=>uk?b:a;
  try{localStorage.setItem('nuvol-lang',lang)}catch{}
  button.textContent=select('Українська','Original');
  button.setAttribute('aria-label',select('Перемкнути на українську','Показати оригінал'));
  for(const el of all('section[data-caption]'))el.setAttribute('aria-label',select(el.dataset.original,el.dataset.caption));
  for(const el of all('[data-label]'))el.textContent=select(el.dataset.label,el.dataset.caption);
  for(const el of all('.txt[data-uk]')){
   const {orig,uk:translation,ukSize,originalSize}=el.dataset;
   el.style.fontSize=select(originalSize,ukSize)+'px';
   const text=select(orig,translation);
   if(!initial&&el.firstElementChild?.classList.contains('line')){
    el.replaceChildren(...text.split('\n').map(v=>{const line=document.createElement('span');line.className='line';line.textContent=v;return line}));
   }else el.textContent=text;
  }
  for(const el of all('img[data-uk-src]'))el.src=select(el.dataset.origSrc,el.dataset.ukSrc);
  for(const el of all('a[href*="index.html"],a[href*="mockups.html"],a[href*="tour.html"],a[href*="transcripts.html"]')){
   const href=el.getAttribute('href').split(/[?#]/)[0];
   el.href=href+'?lang='+lang+el.hash;
  }
  for(const a of all('[data-yt]')){
   a.href='youtube/'+lang+'/'+a.dataset.yt+'.jpg';
   a.setAttribute('aria-label',select('Download ','Завантажити ')+a.dataset.yt+' JPG');
  }
  const id=document.body.dataset.id;
  document.querySelector('footer a[download]').href='https://github.com/Rtem88/nuvolarte-brandbooks/releases/download/presentation-v1/NuvolArte-'+id+(uk?'-UA':'')+'.pdf';
  document.getElementById('prevScene').setAttribute('aria-label',select('Previous','Попередній слайд'));
  document.getElementById('nextScene').setAttribute('aria-label',select('Next','Наступний слайд'));
  for(const track of film.textTracks)track.mode=uk&&track.language==='uk'?'showing':'disabled';
  if(!initial){
   const url=new URL(location.href);url.searchParams.set('lang',lang);
   url.hash='s'+Number.parseInt(document.getElementById('position').textContent,10);
   try{history.replaceState(null,'',url)}catch{}
   document.dispatchEvent(new CustomEvent('booklang'));
  }
 };
 setLang(lang!=='de',true);
 button.addEventListener('click',()=>setLang(lang!=='uk'));
})();
