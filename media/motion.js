(() => {
'use strict';
const $=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>[...p.querySelectorAll(s)];
const body=document.body,id=body.dataset.id;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), mouse=matchMedia('(hover:hover) and (pointer:fine)');
const out='cubic-bezier(.22,.66,.26,1)',sweep='cubic-bezier(.22,.61,.26,1)';
const clamp=x=>Math.min(1,Math.max(0,x)), pad=n=>String(n).padStart(2,'0');
const lag=i=>[0,80,145,200,245,280,310,340,370][Math.min(i,8)];
const animate=(el,frames,duration=580,delay=0,easing=out)=>{
  if(!el||reduced.matches||!el.animate||matchMedia('print').matches)return;
  return el.animate(frames,{duration,delay,easing,fill:'backwards'});
};
const glide=(el,delay=0,x=0,y=30,zoom=1,time=850,opacity=0)=>{
 const pose='translate3d('+x+'px,'+y+'px,0) scale('+zoom+')';
 return animate(el,[{opacity,transform:pose},{opacity:1,transform:'translate3d(0,0,0) scale(1)'}],time,delay,sweep)
};
const rise=(el,delay=0,dy=22)=>glide(el,delay,0,dy,1,730);
const unfold=(el,delay)=>glide(el,delay,0,26,.988,870);
function onceInView(arr,fn){
  const observer=new IntersectionObserver(entries=>{
    const batch=entries.filter(e=>e.isIntersecting);
    batch.forEach(({target},i)=>{observer.unobserve(target);fn(target,i)});
  },{threshold:.08});
  arr.forEach(el=>observer.observe(el));
}
reduced.addEventListener('change',()=>{if(reduced.matches)document.getAnimations().forEach(a=>a.cancel())});
if(body.matches('.index')){
  // The entrance belongs to the end of the opening sequence, not the first paint.
  const revealEditions=()=>{
    rise($('.hdr__in'),0,10);
    rise($('.heading'),45,18);
    all('.editions>div').forEach((card,i)=>unfold(card,110+lag(i)));
  };
  document.addEventListener('introend',revealEditions);
  if(!document.documentElement.classList.contains('intro-on'))revealEditions();
  for(const link of all('.cover')){
    const v=$('video',link);
    const stop=()=>{link.classList.remove('preview');v.pause()};
    link.onpointermove=()=>{
      if(!mouse.matches||reduced.matches||!v.paused||!['brandbooks',undefined].includes(document.documentElement.dataset.mode))return;
      v.currentTime=0;
      v.play().then(()=>{if(link.matches(':hover'))link.classList.add('preview');else stop()}).catch(()=>{});
    };
    link.onpointerleave=stop;
    link.addEventListener('previewstop',stop);
    reduced.addEventListener('change',stop);
  }
  return;
}
if(body.matches('.ig')){
  onceInView(all('figure,aside a,main p'),(el,i)=>glide(el,lag(i),el.matches('figure')?-15:0,el.matches('figure')?0:18,1,720));
  document.addEventListener('postchange',()=>{
    rise($('#copy'),50,12);animate($('#art'),[{opacity:.55,transform:'scale(.97)'},{opacity:1,transform:'none'}],250);
  });
  return;
}
if(!body.matches('.book'))return;
const scenes=all('main>section'), nav=$('nav'),bar=$('.progress'),position=$('#position'),part=$('#part');
const localized=()=>document.documentElement.lang==='uk';
const lists={[id]:window.gallery.collection.map(row=>row[Number(localized())])};
function collection(a){
  const list=lists[id],panel=document.createElement('div');
  const photo=([src,name])=>'<img alt="'+name+'" src="../'+src+'">';
  panel.className='collection';
  panel.innerHTML='<div class="art">'+list.map(photo).join('')+'</div><div class="caption"><div class="symbol">'+$('.vector',a).innerHTML+'</div><div class="info" aria-live="polite"><div class="cue"></div><h2></h2><div class="by"></div><div class="desc"></div></div><div class="choices">'+list.map(row=>'<button aria-label="'+row[1]+'">'+photo(row)+'</button>').join('')+'<button class="next-art" aria-label="Next artwork">'+$('#nextScene').innerHTML+'</button></div></div>';
  [...a.children].forEach(n=>n.classList.add('original'));a.append(panel);
  const picks=all('.choices button:not(.next-art)',panel),imgs=all('.art img',panel);
  let active=-1;
  function show(index){
    if(index===active)return;
    const [,title,artist,year,medium,size]=list[index];
    $('.cue',panel).textContent=pad(index+1)+(localized()?'   /   КОЛЕКЦІЯ':'   /   COLLECTION');
    $('h2',panel).textContent=title;
    $('.by',panel).textContent=artist+'   /   '+year;
    $('.desc',panel).textContent=medium;
    picks.forEach((p,i)=>{p.setAttribute('aria-pressed',i===index);imgs[i].classList.toggle('chosen',i===index)});
    if(active!==-1)glide($('.info',panel),0,0,7,1,420,.65);
    active=index;
  }
  picks.forEach((el,i)=>{el.onclick=()=>show(i);el.onpointerenter=()=>{if(mouse.matches)show(i)}});
  $('.next-art',panel).onclick=()=>show((active+1)%list.length);show(0);
  document.addEventListener('booklang',()=>{
    const idx=active;active=-1;
    window.gallery.collection.forEach((r,j)=>{list[j]=r[Number(localized())];picks[j].setAttribute('aria-label',list[j][1]);imgs[j].alt=list[j][1]});
    show(idx);
  });
}
// The cover keeps its original artwork and can preview two pieces from the same collection.
function campaign(a){
  const holder=$('.shot',a),image=$('img',holder);
  const options=[[image.getAttribute('src'),'NuvolArte'],...window.gallery.picker.map((key,i)=>['../'+key,'NuvolArte '+(i+2)])];
  const controls=document.createElement('div');
  controls.className='previews';controls.setAttribute('role','group');controls.setAttribute('aria-label','Cover images');
  a.append(controls);
  let active=0;
  const panels=options.map(([url,title],i)=>{
    const img=i?document.createElement('img'):image;
    if(i){img.src=url;img.alt=title;holder.append(img)}
    img.classList.toggle('selected',i===0);
    const pick=document.createElement('button');
    pick.innerHTML='<img src="'+url+'" alt="">';pick.setAttribute('aria-label',title);
    pick.setAttribute('aria-pressed',String(!i));controls.append(pick);
    return {pick,img};
  });
  function select(i){
    if(active===i)return;
    panels[active].pick.setAttribute('aria-pressed','false');
    panels[active].img.classList.remove('selected');active=i;
    panels[i].pick.setAttribute('aria-pressed','true');panels[i].img.classList.add('selected');
  }
  panels.forEach(({pick},i)=>{
    pick.onclick=()=>select(i);
    pick.onpointerenter=()=>{if(mouse.matches)select(i)};
  });
}
function prepare(s){
  const a=$('article',s),k=s.dataset.scene,L=[...a.children].filter(el=>!el.matches(".backdrop")),n=L.length;
  if(k==='wall'){collection(a);return}
  if(k==='thumbnails22')rangesLater();
  function rangesLater(){
    for(const [j,im] of all('img',a).entries())im.dataset.download='thumb'+(j+1);
  }
  if(k==='youtube22'||k==='covers22') $('img',a).dataset.download=k==='covers22'?'banner':'channel';
  if(k==='cloud3')all('.vector',a).forEach((el,i)=>el.dataset.drift=i);
  
  const pos=(el,field)=>parseFloat(el.style[field])||0;
  const group=(start,end,w,h,kind='lift',link='')=>{
    const first=L[start],x=pos(first,'left'),y=pos(first,'top');
    const shell=document.createElement(link?'a':'div'),front=document.createElement('div');
    shell.className='piece '+kind;front.className='front';shell.append(front);
    if(link){shell.href=link;shell.setAttribute('aria-label',link.split('#')[1]||'Instagram')}
    shell.style.cssText='left:'+x+'px;top:'+y+'px;width:'+(w||pos(first,'width'))+'px;height:'+(h||pos(first,'height'))+'px';
    first.before(shell);
    for(const el of L.slice(start,end)){
      el.style.left=pos(el,'left')-x+'px';el.style.top=pos(el,'top')-y+'px';front.append(el);
    }
  };
  const ranges=(starts,stop=n,kind='lift',offset=0)=>starts.forEach((start,i)=>group(start,starts[i+1]??stop,0,0,kind,offset?'instagram/index.html#post-'+(offset+i):''));
  const boxes=(w,h)=>L.flatMap((el,i)=>el.tagName==='DIV'&&!el.className&&Math.abs(pos(el,'width')-w)<1&&Math.abs(pos(el,'height')-h)<1?[i]:[]);
  if(k==='3')for(const start of [4,7,10])group(start,start+3,440,533,'flush');
  if(k==='invert')ranges(Array.from({length:k==='way'?3:4},(_,i)=>i*n/(k==='way'?3:4)),n,'flush');
  if(k==='6')ranges([4,8,12,16],20,'flush');
  if(k==='8'&&id==='01'){
    const starts=L.flatMap((el,i)=>i===0||el.style.left!==L[i-1].style.left||el.style.top!==L[i-1].style.top?[i]:[]);
    const tiles=starts.filter(i=>pos(L[i],'left')%180===0&&pos(L[i],'top')%180===0);
    tiles.forEach((start,i)=>group(start,tiles[i+1]??(n-2),180,180,'tile'));
  }
  if(k==='socialWall'||/^social[012]$/.test(k)) L.forEach((node,index)=>{
    if(node.tagName!=='IMG')return;
    const m=node.getAttribute('src').match(/\/(?:uk-)?0([1-9])\.png$/);
    group(index,index+1,0,0,'social-card','instagram/index.html?lang='+(localized()?'uk':'de')+(m?'#post-'+m[1]:''));
  });
  if(['store','mobile','10','series'].includes(k))ranges([2,5,8]);
  for(const img of all('img',a)){
    const asset=img.dataset.download,holder=document.createElement(asset?'a':'span');holder.className='shot';
    if(asset){
      holder.download='NuvolArte-'+id+'-'+asset+'.jpg'; holder.dataset.yt=asset;
      holder.href=img.src;holder.setAttribute('aria-label',(localized()?'Завантажити ':'Download ')+asset+' JPG');
    }
    holder.style.cssText=img.style.cssText;img.removeAttribute('style');img.before(holder);holder.append(img);
    img.decoding='async';
    if(k!=='hero')img.loading='lazy';
  }
  if(k==='hero')campaign(a);
  for(const el of a.children){
    if(el.matches('.txt')&&pos(el,'fontSize')>=48){
      const lines=el.textContent.split('\n');el.textContent='';
      lines.forEach((v,i)=>{
        const line=document.createElement('span');line.className='line';
        line.textContent=v;el.append(line);
      });
    }
  }
}
function enter({a,k,num}){
  if(reduced.matches)return;
  let card=0,headline=0,small=0,line=0,visual=0;
  const social=k==='12'||k.startsWith('social');
  for(const el of a.children){
    if(el.matches('.original,button,video'))continue;
    if(el.matches('.previews')){[...el.children].forEach((b,i)=>rise(b,240+i*65,12));continue}
    const w=parseFloat(el.style.width),h=parseFloat(el.style.height);
    if(el.matches('.backdrop')){
      animate(el,[{opacity:0,transform:'translate3d(18px,0,0)'},{opacity:el.style.opacity,transform:'none'}],1340);
    }else if(el.matches('.piece')){
      const j=card++,delay=lag(j)*.8;
      if(el.matches('.flush')){
        // Clip the moving column to its own slot. Numbers settle independently.
        const d=130*j, front=$('.front',el);
        animate(front,[{transform:'translate3d(0,101%,0)'},{transform:'translate3d(0,0,0)'}],980,d,'cubic-bezier(.19,.71,.26,1)');
        all('.txt',front).forEach((t,i)=>rise(t,d+415+i*72,24));
        for(const v of all('.vector',front))glide(v,d+265,0,36,.89,890);
        continue;
      }
      all('.txt',el).forEach((t,i)=>rise(t,delay+180+i*85,15))
      if(el.matches('.tile')){
        const d=(parseInt(el.style.left)+parseInt(el.style.top))/180;
        animate(el,[{opacity:.3},{opacity:1}],750,d*29,sweep);
      }else if(social){
        const sweepX=k==='social1'||k==='socialWall';
        glide(el,delay,sweepX?32:0,sweepX?0:30,1,890);
      }else if(['cards','mobile','store','10','detail','9','mail'].includes(k)){
        glide(el,delay,0,42,1,930);
      }else if(['outdoor','way','invert','series','6'].includes(k)){
        glide(el,delay,0,0,1,760,.24);
      }else glide(el,delay,18,0,.99,870);
    }else if(el.matches('.collection')){
      glide($('.art',el),0,0,0,.99,940,.5);
      glide($('.caption',el),80,46,0,1,940);
      all('.caption .info>*',el).forEach((t,i)=>rise(t,110+i*90,17));
    }else if(el.matches('.txt')){
      const lines=all('.line',el);
      if(lines.length){
        for(const l of lines){
          const delay=60+lag(headline++);
          glide(l,delay,num%3===1?-28:0,num%3===1?0:26,1,860);
        }
      }else rise(el,80+lag(small++)*.6,14);
    }else if(el.matches('.shot')){
      const delay=lag(visual++);
      animate(el,[{opacity:.48},{opacity:1}],880,delay,sweep);
      if(k!=='hero')animate(el.firstChild,[{transform:'scale(1.055)'},{transform:'scale(1)'}],1450,delay,sweep);
    }else if(el.matches('.vector')){
      if(k==='cloud3'){
        const j=visual++;
        glide(el,36*j,-82,42,.90,1380);
      }else if(k==='colour' && id==='01'){
        animate(el,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],1140,30,sweep);
      }else glide(el,lag(visual++),0,13,.975,850);
    }else if(w<4||h<4){
      el.style.transformOrigin='left top';
      animate(el,[{transform:w<4?'scaleY(.1)':'scaleX(.1)'},{transform:'scale(1)'}],840,lag(line++),sweep);
    }
  }
}
// Sections stay in document flow. The browser owns scrolling and each scene enters once.
const items=scenes.map((s,num)=>{
  prepare(s);
  if(!reduced.matches)s.classList.add('waiting');
  return {s,num,a:$('article',s),k:s.dataset.scene,video:$('video',s)};
});
let height=0,top=0,view=0,current=-1,scheduled=false,total=1,origin=0,goal=null;
function layout(){
  top=nav.offsetHeight;view=innerHeight;
  const rect=scenes[0].getBoundingClientRect();
  height=rect.height;origin=rect.top+scrollY-top;
  total=Math.max(1,document.documentElement.scrollHeight-view);
  const transform='scale('+rect.width/1440+')';
  for(const {a} of items)if(a.style.transform!==transform)a.style.transform=transform;
  paint();
}
function paint(){
  scheduled=false;
  const y=scrollY;
  const index=Math.max(0,Math.min(items.length-1,Math.floor((y-origin+Math.min((view-top)*.48,height*.48))/height)));
  if(index!==current){
    current=index;position.textContent=pad(index+1)+' / '+items.length;
    part.textContent=items[index].s.getAttribute('aria-label');
    for(const n of [position,part]){n.getAnimations().forEach(a=>a.cancel());rise(n,0,4)}
    $('.tour').hash='s'+(index+1);
  }
  bar.style.transform='scaleX('+clamp(y/total)+')';
}
function seek(dir){
  goal=Math.max(0,Math.min(items.length-1,(goal??current)+dir));
  const y=origin+goal*height;
  if(Math.abs(scrollY-y)<1){goal=null;return}
  window.scrollTo({top:y,behavior:reduced.matches?'instant':'smooth'});
}
$('#prevScene').onclick=()=>seek(-1);$('#nextScene').onclick=()=>seek(1);
document.addEventListener('keydown',e=>{
  if(e.target.matches('video,input,textarea')||e.metaKey||e.altKey||e.ctrlKey)return;
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek(e.key==='ArrowRight'?1:-1)}
});
for(const type of ['wheel','touchstart','scrollend'])window.addEventListener(type,()=>goal=null,{passive:true});
window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(paint)}},{passive:true});
window.addEventListener('resize',layout);
window.addEventListener('pageshow',paint);
layout();
const bySection=new Map(items.map(item=>[item.s,item]));
const incoming=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting,intersectionRatio} of entries){
    if(!isIntersecting||intersectionRatio<.055)continue;
    target.classList.remove('waiting');
    incoming.unobserve(target);
    enter(bySection.get(target));
  }
},{threshold:[0,.055]});
reduced.addEventListener('change',()=>{if(reduced.matches)for(const {s} of items)s.classList.remove('waiting')});
document.addEventListener('booklang',()=>{
 for(const it of items){
   if(it.s.classList.contains('waiting'))continue;
   let r=it.s.getBoundingClientRect();
   if(r.bottom>top&&r.top<innerHeight)all('.txt,.info>*',it.a).forEach((n,j)=>rise(n,lag(j)*.6,10));
 }
});
const playback=new IntersectionObserver(entries=>{
  for(const {target:v,isIntersecting,intersectionRatio} of entries){
    if(!isIntersecting||intersectionRatio<.1)v.pause();
    else if(!reduced.matches&&intersectionRatio>=.25)v.play().catch(()=>{});
  }
},{threshold:[0,.1,.25]});
for(const item of items){
 incoming.observe(item.s);
 if(item.video)playback.observe(item.video);
}
reduced.addEventListener('change',()=>{if(reduced.matches)all('video').forEach(v=>v.pause())});
const film=$('video[aria-label="film"]'),btn=$('#listen');
document.addEventListener('booklang',()=>{
 part.textContent=items[current].s.getAttribute('aria-label');
 film.onvolumechange();
});
btn.onclick=()=>{film.muted=!film.muted;if(!film.muted){film.currentTime=0;film.play().catch(()=>{})}};
film.onvolumechange=()=>{btn.lastElementChild.textContent=localized()?(film.muted?'Увімкнути звук':'Вимкнути звук'):(film.muted?'Ton an · DE':'Ton aus');btn.classList.toggle('audible',!film.muted)};film.onvolumechange();
})();
