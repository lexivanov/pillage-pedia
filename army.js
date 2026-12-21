const units={chief:'Вождь',warrior:'Воин',berserk:'Берсерк',huscarl:'Хускарл',healer:'Лекарь',cart:'Повозка снабжения',bek:'Бёк',cat:'Катафракт'};
const equipment={armour:'Доспехи',shield:'Щит',knife:'Импровизированное оружие',spear:'Копьё',hand:'Ручное оружие',pair:'Два ручных оружия',axe:'Датский топор',pike:'Пика',sling:'Праща',darts:'Дротики',bow:'Лук',composite:'Составной лук',crossbow:'Арбалет',horse:'Конь',flag:'Знамя',horn:'Боевой рог',dogs:'Боевые псы'};
const meleeKeys=['spear','hand','pair','axe','pike'], rangedKeys=['sling','darts','bow','composite','crossbow'];
const mandatory={huscarl:['axe','hand','armour'],cat:['shield','armour','spear','hand','horse']};
const gearName=(f,k)=>f==='mag'&&k==='hand'?'Сабля':equipment[k];
const armyNames=Object.fromEntries(Object.entries(factions).map(([k,v])=>[k,v.name]));
armyNames.cel='Ирландцы и скотты';
armyNames.pict='Пикты';
const listKey=f=>f==='pict'?'cel':f;
const armyProfile=f=>factions[listKey(f)].profiles;
function prices(f,u){
 const p={...armyProfile(f)[u]};
 if(f==='cel') delete p.crossbow;
 return p;
}
const talents=[];
for(const page of [92,93,94,'t2','t4','t6']){
 let talent;
 for(const s of pages[page]){
  const m=s.match(/^#+(.+?) – (\d+) зм.*? – (.+)$/);
  if(m){
   talent={name:m[1],cost:+m[2],scope:m[3],page,body:[s]};
   talents.push(talent);
  }else if(talent && s) talent.body.push(s);
 }
}
function availableTalents(f){
 const key=listKey(f);
 const permitted={cel:[1,8],bre:[8,10],wal:[9],vik:[13],sax:[15,17,19],nor:[15,17,20],fra:[17],rus:[22],mag:[23],byz:[24]};
 return talents.map((_,i)=>i).filter(i=>[0,2,3,4,5,7,11,12,14,16,18,21].includes(i)||
  (i===6&&!['nor','fra'].includes(f))||permitted[key]?.includes(i));
}
// Порядок отображения не меняет индексы талантов в сохранённых отрядах.
function talentGroups(f){
 const ids=availableTalents(f);
 const common=i=>talents[i].scope.startsWith('Все фракции');
 return [
  {title:'Фракционные таланты',ids:ids.filter(i=>!common(i))},
  {title:'Общие таланты',ids:ids.filter(common)}
 ];
}
const defaultState=()=>({f:'vik',budget:500,scenario:0,role:0,rows:[]});
const newUnit=(f,u)=>({f,u,gear:[...(mandatory[u]||[])],skills:[],qty:1});
const hasRange=r=>r.gear.some(k=>rangedKeys.includes(k));
const priests=s=>s.scenario===5&&s.role===1?3:0;
const aboard=s=>s.scenario===4&&s.role===0;
const specialBow=r=>r.f==='mag'&&['chief','bek'].includes(r.u);
const dogs=rows=>rows.reduce((sum,r)=>sum+(r.gear.includes('dogs')?r.qty:0),0);
function cost(r,handlers=0){
 const p=prices(r.f,r.u);
 return p.base+r.gear.reduce((n,k)=>n+p[k],0)+r.skills.reduce((n,i)=>n+talents[i].cost*(i===1?handlers:1),0);
}
function description(r){
 const items=r.gear.map(k=>gearName(r.f,k));
 if(r.u!=='cart'&&!r.gear.some(k=>meleeKeys.includes(k)))items.unshift(equipment.knife);
 return [...items,...r.skills.map(i=>talents[i].name)].join(', ');
}
function gearError(r){
 const g=k=>r.gear.includes(k), multi=specialBow(r);
 if(hasRange(r)&&(g('axe')||g('pair')||g('pike')||g('spear')&&!(multi&&g('composite'))))return 'Стрелок может взять только базовое оружие ближнего боя. Исключение — Бёк с составным луком.';
 if(g('pair')&&g('shield'))return 'Для двух ручных оружий нужны обе руки. Снимите щит.';
 if((g('flag')||g('horn'))&&(g('axe')||hasRange(r)))return 'Для знамени или рога нужно убрать датский топор и оружие дальнего боя.';
 if(g('dogs')&&(g('armour')||g('shield')||g('axe')||hasRange(r)))return 'Хозяину своры нужны ББ и импровизированное оружие, копьё или ручное оружие.';
 return '';
}
function assess(s){
 const {f,rows}=s, handlers=dogs(rows);
 let n=0,cav=0,shooters=0,merc=0,chiefs=0,flags=0,horns=0,carts=0,total=0;
 const skills=new Set(),errors=[],warnings=[];
 const m=mission(s), double=conanDouble(s);
 for(const r of double?[...rows,double]:rows){
  const q=r.qty;
  if(scenarioBook[s.scenario]){
   const available=listPrices(s,r.f,r.u);
   if(!scenarioAllows(s,r.u))errors.push('Этот профиль недоступен в сценарии.');
   if(r.gear.some(k=>!(k in available)))errors.push('Снаряжение недоступно в этом сценарии.');
   if(m.fields&&r.skills.length)errors.push('В ссоре на полях нет талантов.');
  }
  total+=cost(r,handlers)*q;
  if(r.u==='cart'){carts+=q;continue}
  n+=q;
  if(r.f!==f)merc+=q;
  if(r.u==='chief')chiefs+=q;
  if(r.gear.includes('horse'))cav+=q;
  else if(hasRange(r))shooters+=q;
  if(r.gear.includes('flag'))flags+=q;
  if(r.gear.includes('horn'))horns+=q;
  for(const i of r.skills){
   if(skills.has(i)||q>1)errors.push('Каждый талант можно выбрать лишь один раз на армию.');
   skills.add(i);
  }
  const err=gearError(r);
  if(err)errors.push(err);
 }
 const maxChiefs=Math.max(1,Math.floor(n/20));
 const maxCav=noCavalry(s)?0:f==='mag'?n:Math.ceil(n/4);
 const maxShot=f==='mag'?n:Math.ceil(n/(f==='wal'?2:4));
 if(total>s.budget)errors.push(`Бюджет превышен на ${total-s.budget} зм.`);
 if(!chiefs)warnings.push('Добавьте вождя.');
 if(chiefs>maxChiefs)warnings.push(`Вождей: ${chiefs} из ${maxChiefs}. По одному на каждые полные 20 бойцов, минимум один.`);
 if(cav>maxCav)warnings.push(aboard(s)?'На драккарах нет места для кавалерии.':`Всадников: ${cav} из ${maxCav}.`);
 if(aboard(s)&&n-cav<3)warnings.push('Для управления драккаром нужны хотя бы 3 пешие фигуры.');
 if(shooters>maxShot)warnings.push(`Пеших стрелков: ${shooters} из ${maxShot}.`);
 if(convoyRaid(s)&&cav<3)warnings.push('В засаде на обоз нужны минимум 3 всадника.');
 if(m.entourage&&rows.filter(r=>r.u==='warrior').reduce((num,r)=>num+r.qty,0)<2)warnings.push('У стола должны быть вождь и два воина.');
 if(m.haul&&s.role&&n<6)warnings.push('Для волока драккара нужно 6 фигур.');
 if(merc>n/2)warnings.push('Наёмники могут составлять до 50% войска.');
 if(flags>1||horns>1||carts>1)errors.push('В армии допустимо по одному знамени, боевому рогу и повозке.');
 if(skills.has(1)&&!handlers)warnings.push('Для дрессировщика добавьте хозяина своры.');
 return {total,n,chiefs,cav,shooters,merc,maxCav,maxShot,errors,warnings,handlers,valid:!errors.length&&!warnings.length};
}
// Набор из совместимых комплектов. Оставляем запас для минимального экипажа,
// остаток бюджета распределяем между обычными воинами и доступными улучшениями.
function generate(s){
 const rows=[],f=s.f;
 const left=()=>s.budget-assess({...s,rows}).total;
 function add(u,gear=[],reserve=0){
  const r=newUnit(f,u),p=listPrices(s,f,u);
  if(!p.base||gear.some(k=>!(k in p)))return false;
  r.gear.push(...gear);
  if(cost(r)>left()-reserve)return false;
  rows.push(r);
  const a=assess({...s,rows});
  if(a.cav>a.maxCav||a.shooters>a.maxShot){rows.pop();return false}
  return true;
 }
 if(!factionOptions(s)[f]||s.budget<minimumBudget(s))return null;
 const chief=newUnit(f,'chief'),p=listPrices(s,f,'chief');
 rows.push(chief);
 for(let i=0;i<startingWarriors(s);i++)rows.push(newUnit(f,'warrior'));
 if(convoyRaid(s))for(const r of rows.slice(0,3))r.gear.push('horse');
 const upgrades=['hand','shield','armour'];
 if(f==='mag')upgrades.push('horse','composite');
 for(const k of upgrades){
  if(p[k]==null||chief.gear.includes(k))continue;
  chief.gear.push(k);
  if(left()<0)chief.gear.pop();
 }
 const kit=[['spear','shield'],['hand','armour'],['bow'],['axe'],['horse','spear'],['composite'],['hand','shield'],['darts'],['spear'],['hand'],[]];
 if(f==='mag')kit.unshift(['horse','composite'],['horse','spear','shield'],['horse','hand']);
 const pool=Object.keys(armyProfile(f)).filter(u=>scenarioAllows(s,u)&&!['chief','warrior','cart'].includes(u));
 for(let i=0;left()>=10&&i<120;i++){
  if(i===3&&pool.some(u=>add(u)))continue;
  const roll=Math.floor(Math.random()*(f==='mag'?4:8));
  kit.slice(roll).some(g=>add('warrior',g));
 }
 // При больших бюджетах объединяем одинаковые фигуры в одну строку.
 if(left()>=10){const r=newUnit(f,'warrior');r.qty=Math.floor(left()/10);rows.push(r)}
 for(const r of rows){
  for(const k of ['armour','shield','horn','flag']){
   const price=listPrices(s,f,r.u)[k];
   if(!price||price*r.qty>left()||r.gear.includes(k))continue;
   r.gear.push(k);
   if(!assess({...s,rows}).valid)r.gear.pop();
  }
 }
 const grouped=[];
 for(const r of rows){
  const same=grouped.find(x=>x.u===r.u&&x.gear.join()===r.gear.join());
  if(same)same.qty+=r.qty;else grouped.push(r);
 }
 return assess({...s,rows:grouped}).valid?grouped:null;
}
