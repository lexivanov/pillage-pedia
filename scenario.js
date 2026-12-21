// Ограничения применяются к конкретной стороне, в том числе при импорте и автосборке.
const mission = s => scenarioBook[s.scenario] || {};
const roles = ['Нападающий','Защитник'];
const sidesFor = s => mission(s).sides || roles;
const noCavalry = s => aboard(s) || mission(s).noHorse?.[s.role] || mission(s).fields || mission(s).market;
const convoyRaid = s => mission(s).cavalryRaid && !s.role;
const conanDefence = s => mission(s).conan && s.role === 1;

function factionOptions(s) {
 const m=mission(s);
 const choices=m.allowed?.[s.role] || (s.scenario===3 ? [['sax'],['vik']][s.role] : Object.keys(armyNames));
 const names={};
 for(const f of choices){
  if(convoyRaid(s) && !armyProfile(f).warrior.horse) continue;
  names[f]=m.sacrifice && f==='cel' ? (s.role?'Скотты':'Ирландцы') : armyNames[f];
 }
 return names;
}

function scenarioAllows(s,u) {
 const m=mission(s);
 if(m.fields||m.market)return ['warrior','chief'].includes(u);
 return u!=='cat'||!noCavalry(s);
}

function listPrices(s,f,u) {
 const p=prices(f,u),m=mission(s);
 if(noCavalry(s))delete p.horse;
 if(m.fields)for(const k of ['flag','horn','dogs','armour','crossbow'])delete p[k];
 if(m.market)for(const k of Object.keys(p))if(!['base','knife','shield','spear'].includes(k))delete p[k];
 if(m.knight&&s.role){delete p.armour;delete p.hand}
 if(conanDefence(s)&&u==='chief'){delete p.flag;delete p.horn}
 return p;
}

function conanDouble(s){
 if(!conanDefence(s))return null;
 const chief=s.rows.find(r=>r.u==='chief');
 if(!chief)return null;
 return {...newUnit(s.f,'warrior'),gear:[...chief.gear]};
}

function missionExtras(s,a){
 const m=mission(s);
 const lines=[];
 if(m.ladders&&!s.role)lines.push('Доступно штурмовых лестниц — '+Math.floor(a.n/5));
 if(m.conan){
  const double=conanDouble(s);
  if(double)lines.push('Двойник Конана · '+cost(double)+' зм · '+description(double));
  if(!s.role)lines.push('Вильгельм · 4 очка здоровья');
 }
 if(s.role){
  if(m.captives)lines.push('Пленники конвоя · '+Math.floor(a.n/3)+' (один на троих бойцов)');
  if(m.sacrifice)lines.push('Свинья Ванда · ЧБ, 2 очка здоровья, движение 6″');
  if(m.knight)lines.push('Белый рыцарь · ПБ, 4 очка здоровья, конь и ручное оружие');
  if(m.market)lines.push('4 торговца · ББ, по 1 очку здоровья, без снаряжения');
  if(s.scenario===14)lines.push('Отец и мать девушки · 2 мирных жителя');
  if(s.scenario===10)lines.push('4 мирных жителя');
 }
 return lines;
}

function changeScenario(s,k,value) {
 s[k]=value;
 if(k==='scenario' && s.scenario<2)s.role=0;
 const m=mission(s);
 if(k==='scenario'||(k==='role'&&m.budgets)){
  s.budget=m.budgets?.[s.role] ?? [500,500,600,600,600,500][s.scenario];
 }
 if(k!=='f'){
  const preferred=s.scenario===4 ? ['vik','bre'] : m.preferred;
  s.f=preferred?.[s.role]||s.f;
 }
 const choices=factionOptions(s);
 if(!choices[s.f])s.f=Object.keys(choices)[0];
}

function scenarioOptions(s){
 const book=scenarios.slice(0,6);
 const extra=Object.fromEntries(compendium.map((m,i)=>[i+6,(i+1)+'. '+m.title]));
 return `<optgroup label="Основная книга">${options(book,s.scenario)}</optgroup><optgroup label="Компендиум">${options(extra,s.scenario)}</optgroup>`;
}

function unitHint(s,u){
 if(u!=='chief')return unitTips[u];
 if(mission(s).fields)return '3 здоровья · 2 атаки · без талантов';
 if(mission(s).conan)return s.role?'Конан и двойник · стоимость за двоих':'Вильгельм · 4 здоровья · 2 атаки';
 return unitTips.chief;
}

function startingWarriors(s){
 if(convoyRaid(s))return s.f==='mag'?2:8;
 if(aboard(s)||mission(s).entourage)return 2;
 if(mission(s).haul&&s.role)return 5;
 return 0;
}
function minimumBudget(s){
 const p=armyProfile(s.f);
 return p.chief.base+p.warrior.base*(startingWarriors(s)+(conanDefence(s)?1:0))+
  (convoyRaid(s)?p.chief.horse+2*p.warrior.horse:0);
}
