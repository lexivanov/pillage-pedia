const $=selector=>document.querySelector(selector);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const storage={
 get(k,fallback){try{return JSON.parse(localStorage.getItem('pillage.'+k))??fallback}catch{return fallback}},
 set(k,v){try{localStorage.setItem('pillage.'+k,JSON.stringify(v))}catch{notify('Браузер не разрешил сохранение на этом устройстве')}}
};
let toastTimer;
function notify(message){
 $('#toast').textContent=message;
 $('#toast').classList.add('show');
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);
}
async function copyText(t){
 try{await navigator.clipboard.writeText(t);notify('Скопировано')}catch{
  const field=document.createElement('textarea');
  document.body.append(field);field.value=t;field.select();
  const copied=document.execCommand('copy');field.remove();
  if(copied)notify('Скопировано');else prompt('Скопируйте текст',t);
 }
}
const btn=(image,title,attrs='')=>`<button type="button" class="square" title="${title}" aria-label="${title}" ${attrs}>${icon(image)}</button>`;
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const ruleAlias=id=>['talents1','talents2','talents3'].includes(id)?'talents':id;
let bookmarks=new Set(storage.get('saved',[]).map(ruleAlias));
let dark=storage.get('dark',false);
function setTheme(){
 document.documentElement.classList.toggle('dark',dark);
 $('#theme').innerHTML=icon(dark?'sun':'moon');
}
setTheme();
$('#theme').onclick=()=>{dark=!dark;storage.set('dark',dark);setTheme()};
const articles=$('#articles'),input=$('#query'),menu=$('#menu'),contents=$('#contents');
const norm=t=>t.toLowerCase().replaceAll('ё','е').replaceAll('‑','-');
const clean=t=>t.replace(/\[([\w-]+)\|([^\]]+)\]/g,'$2').replaceAll('|',' ');
function priceTable(id){
 const {profiles}=factions[id],us=Object.keys(profiles);
 const columns=['base',...Object.keys(equipment)].filter(k=>us.some(u=>k in profiles[u]));
 return ['#Цены в золотых монетах', '|Профиль|'+us.map(k=>units[k]).join('|'),
 ...columns.map(k=>'|'+(gearName(id,k)||'Базовая стоимость')+'|'+us.map(u=>profiles[u][k]??'—').join('|'))];
}
for(const r of Object.values(rules)){
 if(factions[r.id])r.body.push(...priceTable(r.id));
 r.search=norm([r.title,...r.body.map(clean),faq[r.id]?.[1]].join(' '));
}
function src(n){
 if(String(n).startsWith('s')){
  const num=n.slice(1);
  return `<a class="source" target="_blank" href="rules_source/Pillage_Ovtsy_i_Uli.pdf#page=${num}">Овцы и ульи · стр. ${num}</a>`;
 }
 if(String(n).startsWith('c')){
  const num=n.slice(1);
  return `<a class="source" target="_blank" title="Открыть оригинал на английском" href="rules_source/Pillage_Compendium_Scenarios_V1_3_EN.pdf#page=${num}">Компендиум · стр. ${num}</a>`;
 }
 const east=String(n).startsWith('e'),num=east?n.slice(1):n;
 return `<a class="source" target="_blank" title="Открыть страницу PDF" href="rules_source/Pillage_${east?'Vostok':'rus'}.pdf#page=${num}">${east?'Восток · ':''}стр. ${east?num:num-2}</a>`;
}
function related(id){return `<a href="#${id}">${rules[id].title}</a>`}
function inline(text){
 return esc(text).replace(/стр\. (\d+)/g,(match,n)=>{
  const item=Object.values(rules).find(r=>r.source===+n+2);
  return item?`<a href="#${item.id}">${match}</a>`:match;
 }).replace(/\[([\w-]+)\|([^\]]+)\]/g,'<a href="#$1">$2</a>');
}
function paragraphs(lines){
 let html='',table=false;
 for(let line of lines){
  if(line.startsWith('|')){
   const cell=table?'td':'th';
   if(!table)html+='<div class="table"><table>';
   html+='<tr>'+line.slice(1).split(/\|(?![^\[\]|]*\])/).map(x=>`<${cell}>${inline(x)}</${cell}>`).join('')+'</tr>';
   table=true;continue;
  }
  if(table){html+='</table></div>';table=false}
  if(line.startsWith('@')) html+=`<a href="assets/${line.slice(1)}" target="_blank"><img loading="lazy" class="map" src="assets/${line.slice(1)}" alt="Карта сценария"></a>`;
  else if(line.startsWith('#'))html+='<h4>'+inline(line.replace(/^#+/,''))+'</h4>';
  else if(/^\d\|/.test(line)){
   const [num,label,...rest]=line.split('|');const body=rest.join('|');
   html+=`<div class="step"><b>${num}</b><div><strong>${label}</strong> ${inline(body)}</div></div>`;
  }else html+=`<p class="${line.startsWith('•')?'bullet':''}">${inline(line)}</p>`;
 }
 return html+(table?'</table></div>':'');
}
function highlight(node,terms){
 if(!terms.length)return;
 const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
 const targets=[];
 while(walker.nextNode())targets.push(walker.currentNode);
 const re=new RegExp(terms.map(t=>t.replace(/[.*+?^$`{}()|[\]\\]/g,'\\$&').replaceAll('е','[её]')).join('|'),'gi');
 for(const t of targets){
  const parts=t.nodeValue.split(new RegExp('('+re.source+')','gi'));
  if(parts.length===1)continue;
  t.replaceWith(...parts.map((s,i)=>{if(i%2===0)return s;const el=document.createElement('mark');el.textContent=s;return el}));
 }
}
function card(r,open,terms,faqMode){
 const {id,title,body,source,links}=r,fix=faq[id];
 let snippet='';
 if(terms.length){
  const line=[fix?.[1],...body].filter(Boolean).map(clean).find(t=>terms.some(w=>norm(t).includes(w)));
  if(line){
   const i=Math.max(0,Math.min(...terms.map(w=>norm(line).indexOf(w)).filter(i=>i>=0))-55);
   snippet=`<div class="snippet">${i?'…':''}${esc(line.slice(i,i+190))}${line.length>i+190?'…':''}</div>`;
  }
 }
 const update=fix?`<div class="notice"><a target="_blank" href="rules_source/Pillage_FAQ_rus.pdf#page=${fix[0]}">FAQ 2026 · стр. ${fix[0]}</a> ${fix[1]}</div>`:'';
 return `<article id="rule-${id}" class="paper ${open?'open':''}">
 <div class="cardhead"><h3><button data-open="${id}" aria-expanded="${open}">${title}</button></h3>${src(source)}
 <div class="actions">${btn('link','Копировать ссылку',`data-copy="${id}"`)}${btn('bookmark','Закладка',`data-save="${id}" aria-pressed="${bookmarks.has(id)}"`)}${btn('down','Показать или скрыть правило',`data-open="${id}" aria-expanded="${open}"`)}</div></div>
 ${snippet}<div class="body">${update}${faqMode?`<a href="#${id}">К правилу «${title}» →</a>`:paragraphs(body)+`<div class="related">${icon('link')}${links.map(related).join('')}</div>`}</div></article>`;
}
const current=()=>ruleAlias(location.hash.slice(1))||'basics';
function groupFor(id){return rules[id]?.group||sections.find(g=>g.id===id)||sections[0]}
function renderReader(){
 const id=current(),g=groupFor(id),saved=id==='saved';
 const terms=norm(input.value.trim()).split(/\s+/).filter(Boolean);
 const search=terms.length>0,faqMode=!search&&id==='faq';
 $('#reset').hidden=!search;$('kbd').hidden=search;
 let list=search?Object.values(rules).filter(r=>terms.every(t=>r.search.includes(t))):
  saved?[...bookmarks].map(id=>rules[id]).filter(Boolean):faqMode?Object.keys(faq).map(id=>rules[id]):g.items;
 if(search)list.sort((a,b)=>Number(norm(b.title).includes(terms[0]))-Number(norm(a.title).includes(terms[0])));
 const title=search?'Результаты поиска':saved?'Закладки':faqMode?'Разъяснения и поправки':g.title;
 const side=[...sections,{id:'faq',icon:'info',title:'FAQ 2026'}];
 contents.innerHTML=side.map(s=>`<a class="${!search&&!saved&&(faqMode?s.id==='faq':s===g)?'active':''}" href="#${s.id}">${icon(s.icon)}${s.title}${icon('right')}</a>`).join('');
 const active=rules[id]||list[0];
 articles.innerHTML=`<div class="title"><h2>${title}${search?' · '+list.length:''}</h2><span class="line"></span>
 ${list.length?`<button id="expand">${icon('expand')}<span>Развернуть всё</span></button>`:''}</div>`+
 (list.length?list.map(r=>card(r,faqMode||(!search&&r===active),terms,faqMode)).join(''):
 `<div class="paper empty">${icon(saved?'bookmark':'search')}<h3>${saved?'Пока нет закладок':'Ничего не найдено'}</h3>${saved?'Нажмите на значок закладки рядом с заголовком правила.':'Попробуйте часть слова или другой запрос.'}</div>`);
 if(list.length){
  syncExpand();
  $('#expand').onclick=()=>{
   const open=!!articles.querySelector('article:not(.open)');
   articles.querySelectorAll('article').forEach(a=>toggle(a,open));
   syncExpand();
  };
  highlight(articles,terms);
  if(!search&&!saved&&!faqMode){
   const next=sections[sections.indexOf(g)+1];
   if(next)articles.insertAdjacentHTML('beforeend',`<a class="next" href="#${next.id}">${next.title} ${icon('arrow')}</a>`);
  }
 }
}
function syncExpand(){$('#expand span').textContent=articles.querySelector('article:not(.open)')?'Развернуть всё':'Свернуть всё'}
function toggle(a,open){
 a.classList.toggle('open',open);
 a.querySelectorAll('[data-open]').forEach(b=>b.setAttribute('aria-expanded',open));
}
articles.onclick=e=>{
 const b=e.target.closest('button'),a=e.target.closest('article');
 if(!a||e.target.closest('a'))return;
 if(b?.dataset.copy)return copyText(location.href.split('#')[0]+'#'+b.dataset.copy);
 if(b?.dataset.save){
  const id=b.dataset.save;
  if(bookmarks.has(id))bookmarks.delete(id);else bookmarks.add(id);
  storage.set('saved',[...bookmarks]);b.setAttribute('aria-pressed',bookmarks.has(id));
  notify(bookmarks.has(id)?'Добавлено в закладки':'Закладка удалена');
  if(current()==='saved')renderReader();return;
 }
 if(e.target.closest('.cardhead,.snippet')){
  toggle(a,!a.classList.contains('open'));syncExpand();
 }
};
function closeMenu(){menu.setAttribute('aria-expanded','false')}
menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
input.oninput=renderReader;
$('#reset').onclick=()=>{input.value='';renderReader();input.focus()};
document.addEventListener('keydown',e=>{
 if(current()==='builder'||$('#modal').open)return;
 if(e.key==='/'&&document.activeElement!==input){e.preventDefault();input.focus();input.select()}
 if(e.key==='Escape'&&document.activeElement===input)$('#reset').click();
});
function route(){
 $('#toast').classList.remove('show');
 const selected=current().match(/^build-(\d+)$/);
 if(selected && scenarioBook[selected[1]]){
  state??=storage.get('state',defaultState());
  if(state.scenario!==+selected[1])switchDraft('scenario',+selected[1],false);
  history.replaceState(null,'','#builder');
 }
 const id=current(),isBuilder=id==='builder';
 if($('#modal').open)$('#modal').close();
 document.body.classList.toggle('building',isBuilder);
 $('#builder').hidden=!isBuilder;$('#reader').hidden=isBuilder;
 $('#rulesTab').classList.toggle('selected',!isBuilder&&id!=='saved');
 $('#builderTab').classList.toggle('selected',isBuilder);
 $('#saved').classList.toggle('selected',id==='saved');
 $('h1').textContent=isBuilder?'Ростербилдер':'Правила игры';
 document.title='Pillagepedia — '+(isBuilder?'Ростербилдер':rules[id]?.title||'Правила игры');
 input.value='';closeMenu();
 if(isBuilder)renderBuilder();else renderReader();
 window.scrollTo(0,0);
 if(rules[id])$('#rule-'+id).scrollIntoView({block:'start'});
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(a&&a.hash===location.hash&&!e.ctrlKey&&!e.metaKey){e.preventDefault();route()}
});
window.addEventListener('hashchange',route);
route();
