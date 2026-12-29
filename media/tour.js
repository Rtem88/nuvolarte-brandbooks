(()=>{
const $=q=>document.querySelector(q),player=$('video'),list=$('ol'),url=new URL(location.href);
const pad=n=>String(n).padStart(2,'0');
let lang=url.searchParams.get('lang');
try{lang=lang||localStorage.getItem('nuvol-lang')}catch{}
let current=-1;
const buttons=chapters.map(({time},i)=>{
 const li=document.createElement('li'),btn=document.createElement('button');
 btn.innerHTML='<i>'+pad(i+1)+'</i><span></span><time>'+pad(Math.floor(time/60))+':'+pad(Math.floor(time%60))+'</time>';
 btn.onclick=()=>{player.currentTime=time;mark(i);player.play().catch(()=>{})};
 li.append(btn);list.append(li);return btn
});
function mark(i){
 if(current===i)return;
 if(buttons[current])buttons[current].removeAttribute('aria-current');
 current=i;
 const btn=buttons[i];btn.setAttribute('aria-current','true');
 const area=list.getBoundingClientRect(),r=btn.getBoundingClientRect();
 if(r.top<area.top||r.bottom>area.bottom)list.scrollTop+=r.top-area.top-area.height*.32;
 $('#now').textContent=pad(i+1)+'   /   '+chapters[i][lang];
 $('#jump').href='index.html?lang='+lang+'#s'+(i+1);
 url.hash='s'+(i+1);
 try{history.replaceState(null,'',url)}catch{}
}
function load(code,start,play){
 lang=code==='de'?'de':'uk';const uk=lang==='uk';
 document.documentElement.lang=uk?'uk':'en';
 url.searchParams.set('lang',lang);
 try{localStorage.setItem('nuvol-lang',lang)}catch{}
 $('#home').href='../index.html?lang='+lang+'#films';
 $('#translate').textContent=uk?'Original':'Українська';
 $('#jump').textContent=uk?'Брендбук':'Brandbook';
 $('h2').textContent=(uk?'Розділи':'Chapters')+'  /  '+chapters.length;
 buttons.forEach((btn,i)=>{btn.querySelector('span').textContent=chapters[i][lang];btn.removeAttribute('aria-current')});
 current=-1;
 const seek=()=>mark(Math.max(0,chapters.findLastIndex(c=>c.time<=start+.005)));
 seek();
 player.ontimeupdate=null;
 player.onloadedmetadata=()=>{
  player.currentTime=start;
  player.ontimeupdate=()=>mark(Math.max(0,chapters.findLastIndex(c=>c.time<=player.currentTime+.005)));
  if(play)player.play().catch(()=>{});
 };
 player.src=$('#save').href='tour-'+lang+'.mp4?v=23';
}
$('#translate').onclick=()=>load(lang==='uk'?'de':'uk',player.currentTime,!player.paused);
const n=Number(location.hash.slice(2))-1;
load(lang,chapters[n]?.time||0,n>=0&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
})();
