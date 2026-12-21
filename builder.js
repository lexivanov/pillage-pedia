let state, origin, preview=false, undo;
const unitIcons={chief:'crown',warrior:'helmet',berserk:'swords',healer:'heart',cart:'chest',huscarl:'shield',cat:'horse',bek:'bow'};
const unitTips={chief:'3 здоровья · 2 атаки · до 2 талантов',warrior:'1 здоровье · 1 атака',berserk:'2 здоровья · отменяет защиту цели',huscarl:'Датский топор, меч и доспехи',cart:'Даёт второй бросок дротика',healer:'Отменяет ранение на 5+',cat:'Тяжёлый всадник · конь в ПБ',bek:'Меняет оружие во время схватки'};
const options=(items,value)=>Object.entries(items).map(([k,v])=>`<option value="${k}" ${k==value?'selected':''}>${v}</option>`).join('');
function scenarioNote(s){
 const m=mission(s);
 if(m.hint)return `${m.turns} ходов · ${Array.isArray(m.hint)?m.hint[s.role]:m.hint}`;
 const defend=s.role===1;
 return ['Выберите любой бюджет в золотых монетах. Средняя партия — 500 зм.',
 'Одинаковый бюджет обеих армий. Побеждает сторона, нанёсшая больше потерь за 8 ходов.',
 defend?'Разместите четверть фигур в пределах 6″ от центра деревни.':'Захватите не менее 10 единиц добычи за 10 ходов.',
 defend?'Даны защищают церковь 8 ходов. Проверок боевого духа нет.':'Англосаксы должны поджечь церковь за 8 ходов. В начале выставьте половину армии.',
 defend?'Бретонцы защищают монастырь. Фракцию можно заменить.':'Доставьте 5 единиц добычи на драккары. На борту только пешие, минимум трое на корабль. Фракцию можно заменить.',
 defend?'Три священника добавлены сверх бюджета. У одного из них реликвия.':'До половины фигур можно спрятать в засаде в лесу.'][s.scenario];
}
const draftKey=s=>'rows.'+s.f+'.'+s.scenario+'.'+s.role;
function saveDraft(){
 storage.set('state',state);
 storage.set(draftKey(state),state.rows);
}
function switchDraft(k,v,render=true){
 const s=state;
 saveDraft();
 changeScenario(s,k,v);
 s.rows=storage.get(draftKey(s),[]);
 origin=s.f;undo=null;preview=false;
 if(render)renderBuilder();
}
function renderBuilder(){
 state??=storage.get('state',defaultState());
 const s=state;
 origin??=s.f;
 saveDraft();
 $('#builder').innerHTML=`<div class="filters paper">
 <label>Сценарий<select id="scenario">${scenarioOptions(s)}</select></label>
 ${s.scenario>=2?`<label>Сторона<select id="role">${options(sidesFor(s),s.role)}</select></label>`:''}
 <label>Фракция<select id="faction" ${Object.keys(factionOptions(s)).length===1?'disabled':''}>${options(factionOptions(s),s.f)}</select></label>
 <label>Бюджет, зм<input id="budget" type="number" inputmode="numeric" min="1" step="1" value="${s.budget}"></label>
 <button class="button primary" id="generate">${icon('wand')}Автосборка</button></div>
 <div class="filebar between"><div class="hint">${icon('info')}<div>${scenarioNote(s)} <a href="#${s.scenario?'scenario'+s.scenario:'limits'}">Правила</a></div></div>
 <div class="fileactions row">
   <button class="button" id="importRoster">${icon('upload')}Импорт .txt</button>
   <button class="button" id="exportRoster">${icon('download')}Экспорт .txt</button>
   <input id="rosterFile" type="file" accept=".txt,text/plain" hidden>
 </div></div>
 <div class="shifter"><button id="choose">Набор бойцов</button><button id="view"></button></div>
 <div class="columns"><div id="catalog"><div class="title"><h2>Выбор бойцов</h2><span class="line"></span></div>
 <div class="small">${traits[listKey(s.f)]} <a href="#${listKey(s.f)}">О фракции</a></div>
 ${s.f==='byz'?`<label>Откуда нанять<select id="origin">${options(Object.fromEntries(Object.entries(armyNames).filter(([k])=>k!=='free')),origin)}</select></label>`:''}
 ${Object.keys(units).filter(u=>scenarioAllows(s,u)&&armyProfile(origin)[u]&&(s.f===origin||!['chief','cart'].includes(u))).map(u=>{
  const price=cost(newUnit(origin,u))+(conanDefence(s)&&u==="chief"?prices(s.f,"warrior").base:0);
  return `<button class="paper unit" data-unit="${u}"><span class="emblem">${icon(unitIcons[u])}</span><span><b>${units[u]}</b><small>${unitHint(s,u)}</small></span><strong>${price} зм</strong><span class="add">${icon('plus')}</span></button>`;
 }).join('')}
 <p class="small">Цены включают обязательное снаряжение. Выберите бойца, чтобы настроить экипировку.</p></div>
 <div id="preview" class="paper"></div></div>`;
 $('#importRoster').onclick=()=>$('#rosterFile').click();
 $('#exportRoster').onclick=()=>downloadRoster(s);
 $('#rosterFile').onchange=e=>{
  const file=e.target.files[0];
  e.target.value='';
  importRoster(file);
 };
 $('#scenario').onchange=e=>switchDraft('scenario',+e.target.value);
 if($('#role'))$('#role').onchange=e=>switchDraft('role',+e.target.value);
 $('#faction').onchange=e=>switchDraft('f',e.target.value);
 if($('#origin'))$('#origin').onchange=e=>{origin=e.target.value;renderBuilder()};
 $('#budget').oninput=e=>{
  const v=e.target.valueAsNumber;
  if(Number.isSafeInteger(v)&&v>0){s.budget=v;saveDraft();renderPreview()}
 };
 $('#budget').onchange=e=>{e.target.value=s.budget};
 $('#generate').onclick=()=>{
  const rows=generate(s);
  if(!rows)return notify('Недостаточно золота для обязательного состава. Нужно хотя бы '+minimumBudget(s)+' зм.');
  replaceRows(rows);showPreview(true);notify('Отряд собран');
 };
 $('#catalog').onclick=e=>{const b=e.target.closest('[data-unit]');if(b)editUnit(newUnit(origin,b.dataset.unit))};
 $('#choose').onclick=()=>showPreview(false);
 $('#view').onclick=()=>showPreview(true);
 renderPreview();
}
function showPreview(v){
 preview=v;
 $('.columns').classList.toggle('view',v);
 $('#view').classList.toggle('chosen',v);
 $('#choose').classList.toggle('chosen',!v);
 if(matchMedia('(max-width: 760px)').matches&&$('.shifter').getBoundingClientRect().top<=12)$('.columns').scrollIntoView();
}
function replaceRows(rows){
 const previous=state.rows;
 undo=()=>{state.rows=previous};
 state.rows=rows;saveDraft();renderPreview();
}
function unitName(r){return units[r.u]+(r.f===state.f?'':' · '+armyNames[r.f])}
function renderPreview(){
 const s=state,a=assess(s),remainder=s.budget-a.total;
 const lines=s.rows.map((r,i)=>`<div class="entry">
 <div class="between"><b>${unitName(r)}</b><strong>${cost(r,a.handlers)*r.qty} зм</strong></div>
 <div class="small">${description(r)}</div>
 <div class="between"><div class="row counter">${btn('minus','Уменьшить',`data-minus="${i}" ${r.qty===1?'disabled':''}`)}${r.qty}${btn('plus','Увеличить',`data-plus="${i}"`)}${r.qty>1?`<small>× ${cost(r,a.handlers)} зм</small>`:''}</div>
 <div class="actions">${btn('edit','Изменить',`data-edit="${i}"`)}${btn('trash','Удалить',`data-remove="${i}"`)}</div></div></div>`).join('');
 $('#view').textContent=`Ростер · ${a.total} / ${s.budget}`;
 $('#preview').innerHTML=`<div class="between"><h3>Мой отряд</h3><div class="actions">${undo?'<button class="small" id="undo">Отменить</button>':''}${btn('copy','Скопировать ростер','id="copyList"') }${btn('trash','Очистить ростер','id="clearList"')}</div></div>
 <div class="between cost"><strong>${icon('coins')} ${a.total} / ${s.budget} зм</strong><span class="${remainder<0?'danger':''}">${remainder>=0?'Осталось':'Сверх лимита'} ${Math.abs(remainder)} зм</span></div>
 <div class="bar"><div style="width:${Math.min(100,a.total/s.budget*100)}%"></div></div>
 <div class="stats"><span>Бойцы <b>${a.n}</b></span><span>Стрелки <b>${a.shooters} / ${a.maxShot}</b></span><span>Конница <b>${a.cav} / ${a.maxCav}</b></span>${s.f==='byz'?`<span>Наёмники <b>${a.merc} / ${Math.floor(a.n/2)}</b></span>`:''}</div>
 ${lines?`<div class="validation ${a.valid?'':'danger'}">${icon(a.valid?'check':'info')}<div>${a.valid?'Состав соответствует ограничениям':[...a.errors,...a.warnings].join('<br>')}</div></div>`:`<div class="empty">${icon('shield')}<h3>Отряд пока пуст</h3>Начните с вождя или используйте автосборку.</div>`}
 ${priests(s)?'<div class="entry"><b>3 × Священник · 0 зм</b><div class="small">По сценарию · ББ, импровизированное оружие</div></div>':''}
 ${missionExtras(s,a).map(line=>`<div class="entry small">${line}</div>`).join('')}
 ${lines}
 <div class="small footnote">Черновик сохраняется в этом браузере отдельно для каждой фракции, стороны и сценария.</div>`;
 showPreview(preview);
 $('#preview').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='clearList'){if(s.rows.length)replaceRows([]);return}
  if(b.id==='undo'){undo();undo=null;renderBuilder();return}
  if(b.id==='copyList')return copyText([armyNames[s.f]+' · '+a.total+' / '+s.budget+' зм',scenarios[s.scenario]+(s.scenario>=2?' · '+sidesFor(s)[s.role]:''),...s.rows.map(r=>`${r.qty} × ${unitName(r)} — ${cost(r,a.handlers)*r.qty} зм. ${description(r)}`),priests(s)?'3 × Священник · 0 зм':'',...missionExtras(s,a),...a.errors,...a.warnings].filter(Boolean).join('\n'));
  const [action,i]=Object.entries(b.dataset)[0],rows=structuredClone(s.rows);
  if(action==='edit')return editUnit(rows[i],+i);
  if(action==='remove')rows.splice(+i,1);
  else rows[i].qty+=action==='plus'?1:-1;
  const next=assess({...s,rows});
  if(action==='plus'&&next.errors.length)return notify(next.errors[0]);
  replaceRows(rows);
 };
}
function editUnit(r,index=-1){
 const modal=$('#modal'),p=listPrices(state,r.f,r.u),required=mandatory[r.u]||[];
 const gear=r.gear;
 const remaining=state.rows.filter((_,i)=>i!==index);
 const chosenSkills=remaining.flatMap(x=>x.skills);
 function field(label,keys,radio=false){
  keys=keys.filter(k=>k in p&&!required.includes(k));
  if(!keys.length)return '';
  if(radio)keys.unshift('none');
  return `<fieldset><legend>${label}</legend>${keys.map(k=>`<label><input type="${radio?'radio':'checkbox'}" name="${radio?label:k}" data-gear="${k}" ${gear.includes(k)||k==='none'&&!keys.some(x=>gear.includes(x))?'checked':''}>
  ${k==='none'?(label==='Оружие ближнего боя'?'Импровизированное оружие':'Без оружия дальнего боя'):gearName(r.f,k)}
  <small>${p[k]||0} зм</small></label>`).join('')}</fieldset>`;
 }
 const multi=specialBow(r);
 const ref=r.u==='warrior'?'weapons':r.u;
 modal.innerHTML=`<div class="dialogtitle between"><h3>${unitName(r)}</h3>${btn('x','Закрыть','id="close"')}</div>
 <div class="config"><div class="small">Базовая стоимость · ${p.base} зм　<a href="#${ref}">Правила</a></div>
 ${required.length?`<p class="notice">Обязательно · ${required.map(k=>gearName(r.f,k)+' (+'+p[k]+')').join(', ')}</p>`:''}
 ${r.u==='healer'?'<p>Без брони, импровизированное оружие.</p>':''}
 ${r.u==='cart'?'<p>Одна повозка на армию. Не учитывается при расчёте долей войск.</p>':''}
 ${multi?'<p>Бёк может сочетать копьё, саблю и составной лук.</p>':''}
 ${field('Защита',['armour','shield'])}
 ${field('Оружие ближнего боя',meleeKeys,!multi)}
 ${field('Оружие дальнего боя',rangedKeys,true)}
 ${field('Особое снаряжение',['horse','flag','horn','dogs'])}
 ${r.u==='chief'&&!mission(state).fields?`<details><summary>Таланты вождя <span id="nSkills"></span></summary>
 <div class="small skill-help">Наведите на талант или удерживайте его, чтобы увидеть эффект.</div>
 <div role="tooltip" id="skillTip" hidden><strong></strong><span></span></div>
 ${talentGroups(r.f).filter(g=>g.ids.length).map(g=>`<fieldset><legend>${g.title}</legend>${g.ids.map(i=>`<label class="skill"><input type="checkbox" aria-describedby="skillTip" data-skill="${i}" ${r.skills.includes(i)?'checked':''} ${chosenSkills.includes(i)?'disabled':''}>${talents[i].name}<small>${talents[i].cost} зм${i===1?' за свору':''}</small></label>`).join('')}</fieldset>`).join('')}<a href="#talents">Описание талантов</a></details>`:''}
 </div>
 <div class="dialogfoot"><div id="error" aria-live="polite"></div><div class="between"><label class="row">Кол-во <input id="qty" type="number" min="1" step="1" value="${r.qty}"></label><button id="apply" class="button primary"></button></div></div>`;
 function refresh(){
  const rows=state.rows.slice(); rows[index<0?rows.length:index]=r;
  const a=assess({...state,rows});
  if($('#nSkills'))$('#nSkills').textContent='· '+r.skills.length+' / 2';
  const double=conanDouble({...state,rows});
  const warning=double&&r===rows.find(x=>x.u==='chief')?`В отряд также войдёт двойник за ${cost(double)} зм.`:gear.includes('horse')&&hasRange(r)&&!gear.includes('darts')&&!gear.includes('composite')?'Стрелять можно только после спешивания.':'';
  const err=!Number.isSafeInteger(r.qty)||r.qty<1?'Введите целое количество от 1.':r.skills.length>2?'Максимум два таланта.':aboard(state)&&gear.includes('horse')?'На борт нельзя взять коня.':a.errors[0];
  $('#error').textContent=err||warning||'';
  $('#apply').disabled=!!err;
  $('#apply').textContent=(index===-1?'Добавить':'Сохранить')+' · '+(r.qty||0)*cost(r,a.handlers)+' зм';
 }
 modal.oninput=e=>{
  const el=e.target,k=el.dataset.gear;
  if(k){
   if(el.type==='radio'){
    const group=el.name==='Оружие ближнего боя'?meleeKeys:rangedKeys;
    for(let i=gear.length-1;i>=0;i--)if(group.includes(gear[i]))gear.splice(i,1);
   }
   if(k!=='none'){if(el.checked)gear.push(k);else gear.splice(gear.indexOf(k),1)}
  }
  if(el.dataset.skill)r.skills=Array.from(modal.querySelectorAll('[data-skill]:checked'),x=>+x.dataset.skill);
  if(el.id==='qty')r.qty=+el.value;
  refresh();
 };
 $('#close').onclick=()=>modal.close();
 $('#apply').onclick=()=>{
  const rows=state.rows.slice();rows[index<0?rows.length:index]=r;
  replaceRows(rows);modal.close();
  notify(index<0?'Боец добавлен':'Изменения сохранены');
 };
 if($('#skillTip'))bindTalentTips(modal);
 refresh();modal.showModal();
}
