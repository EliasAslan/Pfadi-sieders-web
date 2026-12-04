document.documentElement.classList.add('js');
const menuButton=document.querySelector('.menu'),menu=document.querySelector('#menu');
if(menuButton&&menu){
const closeMenu=()=>{menu.classList.remove('open');menuButton.setAttribute('aria-expanded','false');};
menuButton.addEventListener('click',()=>{const open=menu.classList.toggle('open');menuButton.setAttribute('aria-expanded',String(open));});
menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
document.addEventListener('click',e=>{if(menu.classList.contains('open')&&!menu.contains(e.target)&&!menuButton.contains(e.target))closeMenu();});
}
document.querySelectorAll('[data-map]').forEach(button=>button.addEventListener('click',()=>{const frame=document.querySelector(button.dataset.map);if(!frame)return;frame.src=frame.dataset.src;frame.hidden=false;button.remove();}));
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(button.dataset.copy);button.textContent='Kopiert';setTimeout(()=>button.textContent='Kopieren',1800);}catch(e){button.textContent='Bitte manuell kopieren';}}));
const gallery=document.querySelector('.gallery'),lightbox=document.querySelector('#lightbox');
if(gallery&&lightbox){
const figs=[...gallery.querySelectorAll('figure')],chips=[...document.querySelectorAll('[data-filter]')],countEl=document.querySelector('#gallery-count');
const fig=lightbox.querySelector('.lb-fig'),img=fig.querySelector('img'),title=lightbox.querySelector('.lb-title'),count=lightbox.querySelector('.lb-count'),orig=lightbox.querySelector('.lb-orig');
let cur=0,token=0,startX=0;
const visible=()=>figs.filter(f=>!f.hidden),srcOf=f=>{const i=f.querySelector('img');return i.dataset.full||i.currentSrc||i.src;},preload=f=>{if(f)new Image().src=srcOf(f);};
function show(i){const list=visible();cur=(i+list.length)%list.length;const f=list[cur],t=f.querySelector('img'),url=srcOf(f),my=++token;
fig.classList.add('loading');img.classList.remove('in');
const n=new Image();n.onload=n.onerror=()=>{if(my!==token)return;img.src=url;img.alt=t.alt;fig.classList.remove('loading');requestAnimationFrame(()=>img.classList.add('in'));};n.src=url;
title.textContent=f.dataset.title||t.alt;count.textContent=`${cur+1} / ${list.length}`;orig.href=url;
preload(list[(cur+1)%list.length]);preload(list[(cur-1+list.length)%list.length]);}
function applyFilter(k){figs.forEach(f=>{f.hidden=!(k==='alle'||(f.dataset.cat||'').split(' ').includes(k));});chips.forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.filter===k)));if(countEl)countEl.textContent=`${visible().length} Bilder`;}
chips.forEach(c=>c.addEventListener('click',()=>applyFilter(c.dataset.filter)));
figs.forEach(f=>f.querySelector('button').addEventListener('click',()=>{show(visible().indexOf(f));lightbox.showModal();}));
lightbox.querySelector('.lb-prev').addEventListener('click',()=>show(cur-1));
lightbox.querySelector('.lb-next').addEventListener('click',()=>show(cur+1));
lightbox.querySelector('.lb-close').addEventListener('click',()=>lightbox.close());
lightbox.addEventListener('click',e=>{if(!e.target.closest('img,button,a,.lb-bar'))lightbox.close();});
lightbox.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(cur-1);if(e.key==='ArrowRight')show(cur+1);});
lightbox.addEventListener('close',()=>{token++;img.removeAttribute('src');});
lightbox.addEventListener('touchstart',e=>{startX=e.changedTouches[0].screenX;},{passive:true});
lightbox.addEventListener('touchend',e=>{const d=e.changedTouches[0].screenX-startX;if(Math.abs(d)>45)show(d<0?cur+1:cur-1);},{passive:true});
}
const form=document.querySelector('[data-contact-form]');
if(form){const out=form.querySelector('[aria-live]');form.addEventListener('submit',async e=>{
e.preventDefault();
if(!form.checkValidity()){form.reportValidity();out.textContent='Bitte fülle alle Pflichtfelder korrekt aus.';return;}
if(/\[\[/.test(form.getAttribute('action')||'')){out.textContent='Das Formular ist noch nicht aktiv. Bitte schreib uns per E-Mail.';return;}
const btn=form.querySelector('button[type=submit]'),originalLabel=btn.textContent;
btn.disabled=true;form.setAttribute('aria-busy','true');out.classList.remove('success');out.textContent='Deine Nachricht wird gesendet …';btn.textContent='Wird gesendet …';
try{
const [response]=await Promise.all([
fetch(form.getAttribute('action'),{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}}),
new Promise(resolve=>setTimeout(resolve,700))
]);
if(!response.ok)throw new Error('Formular konnte nicht gesendet werden');
form.reset();out.classList.add('success');out.textContent='Danke! Wir haben deine Nachricht erhalten und melden uns bald.';
}catch{
out.textContent='Senden hat nicht geklappt. Bitte versuche es später erneut oder schreib uns per E-Mail.';
}finally{
btn.disabled=false;btn.textContent=originalLabel;form.removeAttribute('aria-busy');
}});}
const eventsEl=document.querySelector('#events');
const TZ='Europe/Zurich',HOUR=3600000,DAY=24*HOUR;
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const placeOf=e=>/\[\[/.test(e.place||'')?'Ort folgt':(e.place||'');
const validDate=e=>!Number.isNaN(new Date(e.date).getTime());
const timeRange=e=>{const m=String(e.description||'').match(/Zeit:\s*(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);return m?{label:`${m[1].padStart(2,'0')}:${m[2]}–${m[3].padStart(2,'0')}:${m[4]}`,minutes:(+m[3]*60+ +m[4])-(+m[1]*60+ +m[2])}:null;};
const eventStart=e=>new Date(e.date);
const eventEnd=e=>{const start=eventStart(e);if(e.allDay)return new Date(dayAfter(e.end||startDay(e))+'T00:00:00Z');const tr=timeRange(e);return new Date(start.getTime()+(tr&&tr.minutes>0?tr.minutes:120)*60000);};
const icsDate=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
const icsDay=(iso)=>iso.replace(/-/g,'');
const dayAfter=iso=>{const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);};
const startDay=e=>new Intl.DateTimeFormat('sv-SE',{timeZone:TZ}).format(eventStart(e));
const icsText=v=>String(v??'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const description=e=>`${e.stage}\n\n${String(e.description||'').trim()}`.trim();
function calendarWhen(e){if(e.allDay){const last=e.end||startDay(e);return{gcal:`${icsDay(startDay(e))}/${icsDay(dayAfter(last))}`,ics:[`DTSTART;VALUE=DATE:${icsDay(startDay(e))}`,`DTEND;VALUE=DATE:${icsDay(dayAfter(last))}`]};}const s=eventStart(e),en=eventEnd(e);return{gcal:`${icsDate(s)}/${icsDate(en)}`,ics:[`DTSTART:${icsDate(s)}`,`DTEND:${icsDate(en)}`]};}
function googleCalendarUrl(e){const params=new URLSearchParams({action:'TEMPLATE',text:e.title,dates:calendarWhen(e).gcal,location:placeOf(e),details:description(e)});return `https://calendar.google.com/calendar/render?${params}`;}
function vevent(e,uid){return['BEGIN:VEVENT',`UID:${uid}@pfadi-siders`,`DTSTAMP:${icsDate(new Date())}`,...calendarWhen(e).ics,`SUMMARY:${icsText(e.title)}`,`LOCATION:${icsText(placeOf(e))}`,`DESCRIPTION:${icsText(description(e))}`,'END:VEVENT'].join('\r\n');}
function calendarFile(events){const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pfadi Siders//DE','CALSCALE:GREGORIAN',...events.map((e,i)=>vevent(e,`${icsDate(eventStart(e))}-${i}`)),'END:VCALENDAR'].join('\r\n');return URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));}
const icsUrl=e=>calendarFile([e]);
const allEventsUrl=items=>calendarFile(items.filter(validDate));
if(eventsEl){
const fmt=(opts)=>new Intl.DateTimeFormat('de-CH',{timeZone:TZ,...opts});
const weekday=fmt({weekday:'short'}),dayNum=fmt({day:'numeric'}),monthLong=fmt({month:'long',year:'numeric'}),hm=fmt({hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const monthKey=e=>startDay(e).slice(0,7);
let allEventsData=[],eventFilter='alle';
const stageCat=e=>{const s=String(e.stage||'').toLowerCase();if(s.includes('rover'))return 'Rover';if(s.includes('wolf')||s.includes('bienli'))return 'Wölfe & Bienli';if(s.includes('pio'))return 'Pios';if(s.includes('pfadis'))return 'Pfadis';return 'Abteilung';};
const filtersEl=document.querySelector('#event-filters');
const render=(all,filter)=>{
const now=Date.now();
const items=all.filter(e=>(!validDate(e)||eventEnd(e).getTime()>=now)&&(filter==='alle'||stageCat(e)===filter)).sort((a,b)=>{const x=validDate(a)?eventStart(a).getTime():Infinity,y=validDate(b)?eventStart(b).getTime():Infinity;return x<y?-1:x>y?1:0;});
if(!items.length){eventsEl.innerHTML=`<p class="status">${filter==='alle'?'Aktuell sind keine Termine geplant. Schau bald wieder vorbei.':'Keine Termine in dieser Kategorie.'}</p>`;if(filter==='alle'){const btn=document.querySelector('[data-all-events]');if(btn)btn.hidden=true;}return;}
let html='',month='',open=false,nextDone=false;
items.forEach((e,i)=>{
if(!validDate(e)){if(open){html+='</ol></section>';open=false;month='';}html+=`<article class="event event-open"><div class="event-date"><span class="event-day">?</span></div><div class="event-body"><h3>${esc(e.title)}</h3><p class="event-meta"><span>${esc(placeOf(e))}</span><span class="event-stage">${esc(e.stage)}</span></p><p class="event-desc">${esc(e.description)}</p></div></article>`;return;}
const key=monthKey(e);
if(key!==month){if(open)html+='</ol></section>';month=key;open=true;html+=`<section class="agenda-month" aria-labelledby="m-${key}"><h2 class="agenda-month-title" id="m-${key}">${esc(monthLong.format(eventStart(e)))}</h2><ol class="agenda-list">`;}
const tr=timeRange(e);
const time=e.allDay?(e.end?`bis ${esc(new Intl.DateTimeFormat('de-CH',{timeZone:'UTC',day:'numeric',month:'long'}).format(new Date(e.end+'T00:00:00Z')))}`:'ganztägig'):(tr?`${tr.label} Uhr`:`${hm.format(eventStart(e))} Uhr`);
const desc=String(e.description||'').replace(/\s*Zeit:\s*\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}\.?/,'').trim();
const isNext=!nextDone;nextDone=true;
html+=`<li class="event${isNext?' event-next':''}"><div class="event-date"><span class="event-wd">${esc(weekday.format(eventStart(e)).replace('.',''))}</span><span class="event-day">${esc(dayNum.format(eventStart(e)))}</span></div><div class="event-body">${isNext?'<p class="event-flag">Nächster Anlass</p>':''}<h3>${esc(e.title)}</h3><p class="event-meta"><span>${time}</span><span>${esc(placeOf(e))}</span><span class="event-stage">${esc(e.stage)}</span></p>${desc?`<p class="event-desc">${esc(desc)}</p>`:''}<p class="event-actions"><a href="${googleCalendarUrl(e)}" target="_blank" rel="noopener">In Google Kalender eintragen</a><a href="${icsUrl(e)}" download="pfadi-${esc(startDay(e))}-${i+1}.ics">Kalenderdatei herunterladen</a></p></div></li>`;
});
if(open)html+='</ol></section>';
eventsEl.innerHTML=html;
if(filtersEl){const cats=[...new Set(all.map(stageCat))].sort();const list=['alle',...cats];filtersEl.hidden=false;filtersEl.innerHTML='';list.forEach(k=>{const b=document.createElement('button');b.type='button';b.className='chip';b.textContent=k==='alle'?'Alle Termine':k;b.setAttribute('aria-pressed',String(k===filter));b.addEventListener('click',()=>{eventFilter=k;render(allEventsData,k);});filtersEl.appendChild(b);});}
const btn=document.querySelector('[data-all-events]');if(btn)btn.href=allEventsUrl(all.filter(validDate));
};
fetch('data/events.json').then(r=>r.json()).then(all=>{allEventsData=all;render(all,eventFilter);}).catch(()=>{const fallback=document.querySelector('#events-data');if(fallback){allEventsData=JSON.parse(fallback.textContent);render(allEventsData,eventFilter);}else{eventsEl.innerHTML='<p class="status">Der Kalender konnte nicht geladen werden. Bitte später erneut versuchen.</p>';}});
}

// Page polish: active navigation, reading progress and quick return to top.
const currentFile=(location.pathname.split('/').pop()||'index.html').toLowerCase();
document.querySelectorAll('nav a[href]').forEach(link=>{
  const href=link.getAttribute('href').split('#')[0].toLowerCase();
  if(href===currentFile || (currentFile==='' && href==='index.html')) link.setAttribute('aria-current','page');
});
const backTop=document.createElement('button');
backTop.className='back-top';
backTop.type='button';
backTop.setAttribute('aria-label','Nach oben');
backTop.innerHTML='↑';
backTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
document.body.appendChild(backTop);
const toggleBackTop=()=>backTop.classList.toggle('visible',window.scrollY>500);
window.addEventListener('scroll',toggleBackTop,{passive:true});
toggleBackTop();
window.addEventListener('resize',()=>{if(window.innerWidth>800&&menu&&menuButton){menu.classList.remove('open');menuButton.setAttribute('aria-expanded','false');}});

// Homepage: show the next event from the calendar data.
const nextEl=document.querySelector('#next-event');
if(nextEl)fetch('data/events.json').then(r=>r.json()).then(all=>{
const e=all.filter(x=>validDate(x)&&eventEnd(x).getTime()>=Date.now()).sort((a,b)=>eventStart(a)-eventStart(b))[0];if(!e)return;
const d=new Intl.DateTimeFormat('de-CH',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'}).format(eventStart(e));
const tr=timeRange(e),t=e.allDay?'':', '+(tr?tr.label:new Intl.DateTimeFormat('de-CH',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(eventStart(e)))+' Uhr';
nextEl.innerHTML=`<strong>${esc(e.title)}</strong><br>${esc(d)}${t}, ${esc(placeOf(e))}`;}).catch(()=>{});
// Add ?todo to any page URL to highlight unfilled [[PLACEHOLDERS]].
if(/[?&]todo\b/.test(location.search)){const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),hits=[];
while(w.nextNode()){const n=w.currentNode;if(!n.parentElement.closest('script')&&/\[\[[^\]]+\]\]/.test(n.nodeValue))hits.push(n);}
hits.forEach(n=>{const s=document.createElement('span');s.innerHTML=esc(n.nodeValue).replace(/\[\[[^\]]+\]\]/g,m=>`<mark class="todo">${m}</mark>`);n.replaceWith(s);});}

// ===== v5: compact header, burger icon, scroll reveal, todo highlights =====
const siteHeader=document.querySelector('header');
const onHeaderScroll=()=>{if(siteHeader)siteHeader.classList.toggle('scrolled',window.scrollY>8);};
window.addEventListener('scroll',onHeaderScroll,{passive:true});onHeaderScroll();

if(menuButton){
  menuButton.innerHTML='<span></span><span></span><span></span>';
  menuButton.setAttribute('aria-label','Menü öffnen');
  new MutationObserver(()=>{
    const open=menu.classList.contains('open');
    document.documentElement.classList.toggle('menu-open',open);
    menuButton.setAttribute('aria-label',open?'Menü schliessen':'Menü öffnen');
  }).observe(menu,{attributes:true,attributeFilter:['class']});
}

// ?todo now also outlines styled "folgt" placeholders
if(/[?&]todo\b/.test(location.search)){
  document.querySelectorAll('[data-todo]').forEach(el=>{el.classList.add('todo');el.title=el.dataset.todo;});
}

/* Hero slideshow + small homepage polish */
(()=>{
const photo=document.querySelector('.hero-photo');
if(photo){
const slides=[...photo.querySelectorAll('.hero-image')],dots=[...photo.querySelectorAll('.hero-dots button')],cap=photo.querySelector('.hero-cap');
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,DUR=6500;let cur=0,timer=null;
photo.style.setProperty('--dur',DUR+'ms');
const show=i=>{cur=(i+slides.length)%slides.length;slides.forEach((s,k)=>s.classList.toggle('is-active',k===cur));
dots.forEach((d,k)=>{d.setAttribute('aria-current',String(k===cur));if(k===cur){d.style.animation='none';void d.offsetWidth;d.style.animation='';}});
if(cap)cap.textContent=slides[cur].dataset.cap||'';};
const stop=()=>{clearInterval(timer);timer=null;};
const start=()=>{if(reduce||timer)return;timer=setInterval(()=>show(cur+1),DUR);};
dots.forEach((d,k)=>d.addEventListener('click',()=>{show(k);stop();start();}));
photo.addEventListener('mouseenter',()=>{photo.classList.add('paused');stop();});
photo.addEventListener('mouseleave',()=>{photo.classList.remove('paused');start();});
photo.addEventListener('focusin',()=>{photo.classList.add('paused');stop();});
photo.addEventListener('focusout',()=>{photo.classList.remove('paused');start();});
document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
slides.slice(1).forEach(s=>{const i=new Image();i.src=s.src;});
start();
}
const targets=[...document.querySelectorAll('.pillar,.feature-photo,.list-lines p,.strip a')];
if(targets.length&&'IntersectionObserver' in window){
targets.forEach(t=>{const sib=[...t.parentElement.children].indexOf(t);t.style.setProperty('--i',sib%4);});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target);}}),{threshold:.15,rootMargin:'0px 0px -6% 0px'});
targets.forEach(t=>io.observe(t));
}else targets.forEach(t=>t.classList.add('in-view'));
const num=document.querySelector('[data-count]');
if(num&&'IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
const end=+num.dataset.count,from=end-60;num.textContent=from;
new IntersectionObserver((es,o)=>es.forEach(e=>{if(!e.isIntersecting)return;o.disconnect();const t0=performance.now();
const tick=t=>{const p=Math.min(1,(t-t0)/1400),v=Math.round(from+(end-from)*(1-Math.pow(1-p,3)));num.textContent=v;if(p<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);}),{threshold:.6}).observe(num);
}
})();

/* Header: hide while scrolling down, show again when scrolling up */
(()=>{
const h=document.querySelector('header');if(!h)return;
const m=document.querySelector('#menu');let last=window.scrollY,ticking=false;
const update=()=>{
  const y=Math.max(window.scrollY,0),d=y-last;
  const menuOpen=m&&m.classList.contains('open');
  if(y<90||menuOpen||h.contains(document.activeElement)){h.classList.remove('nav-hidden');}
  else if(d>6){h.classList.add('nav-hidden');}
  else if(d<-6){h.classList.remove('nav-hidden');}
  if(Math.abs(d)>6||y<90)last=y;ticking=false;
};
window.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update);}},{passive:true});
h.addEventListener('focusin',()=>h.classList.remove('nav-hidden'));
})();
