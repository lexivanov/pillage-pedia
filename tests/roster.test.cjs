const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const scripts = ['data/pages','data/factions','army','data/rules','data/compendium','scenario','talent-tips','roster-file','builder']
  .map(file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8'));
const {talents,talentEffects,armyNames,newUnit,defaultState,rosterText,parseRoster,generate,availableTalents,armyProfile,talentGroups,rules,sections,compendium,scenarioBook,scenarios,factionOptions,changeScenario,assess,minimumBudget,listPrices,missionExtras} =
  new Function(scripts.join('\n')+'\nreturn {talents,talentEffects,armyNames,newUnit,defaultState,rosterText,parseRoster,generate,availableTalents,armyProfile,talentGroups,rules,sections,compendium,scenarioBook,scenarios,factionOptions,changeScenario,assess,minimumBudget,listPrices,missionExtras}')();

function roundtrip(s) {
  const text=rosterText(s);
  assert.deepEqual(parseRoster('\uFEFF'+text),s);
  assert.deepEqual(parseRoster(text.replaceAll('\r','')),s);
}

test('У всех талантов есть подсказки и все они переносятся через TXT',()=>{
  for(const [i,t] of talents.entries()){
    assert.ok(talentEffects[t.name],t.name);
    const f=Object.keys(armyNames).find(k=>availableTalents(k).includes(i));
    const chief=newUnit(f,'chief');
    chief.skills=[i];
    roundtrip({...defaultState(),f,rows:[chief]});
  }
});

test('Профили, сценарии и бюджеты',()=>{
  for (const f in armyNames){
    for (const u in armyProfile(f)) roundtrip({...defaultState(),f,rows:[newUnit(f,u)]});
    for(let scenario=0;scenario<=5;scenario++){
      for(let role=0;role<=(scenario<2?0:1);role++){
        if(scenario===3&&f!==['sax','vik'][role])continue;
        const s={f,scenario,role,budget:637};
        roundtrip({...s,rows:generate(s)});
      }
    }
  }
});

test('Наёмники, бесплатные дротики и неоконченный ростер',()=>{
  roundtrip(defaultState());
  const s={...defaultState(),scenario:5,role:1,f:'byz',budget:10,rows:[
    {...newUnit('byz','chief'),skills:[24,5]},
    {...newUnit('mag','bek'),gear:['spear','hand','horse','composite']},
    {...newUnit('pict','warrior'),gear:['darts'],qty:3},
    {...newUnit('rus','berserk'),gear:['pair']}
  ]};
  roundtrip(s);
  for(const [from,to] of [['Бёк','Вождь'],['Дротики','Щит, Щит'],['Подкуп','Взор Одина'],['3 ×','-3 ×'],['[Пикты]','[???]'],['Дротики','Абракадабра'],['Дротики','Копьё, Дротики']]){
    assert.throws(()=>parseRoster(rosterText(s).replace(from,to)),from);
  }
  assert.throws(()=>parseRoster('Не ростер'));
});

test('Порядок и доступность талантов в книге и ростербилдере',()=>{
  const group=sections.find(s=>s.id==='leaderSkills');
  assert.equal(group.items.at(-1).id,'commonTalents');
  for(const f of Object.keys(armyNames)){
    const [specific,common]=talentGroups(f);
    const key=f==='pict'?'cel':f;
    assert.equal(specific.ids.length===0,f==='free');
    for(const i of specific.ids) assert.ok(rules['talents-'+key].body.includes(talents[i].body[0]));
    for(const i of common.ids) assert.ok(rules.commonTalents.body.includes(talents[i].body[0]));
    assert.equal(common.ids.includes(6),!['fra','nor'].includes(f));
  }
});

test('Компендиум — все карты, ссылки, стороны, фракции и перенос через TXT',()=>{
  assert.equal(compendium.length,20);
  assert.equal(scenarios.length,26);
  for(const key of Object.keys(scenarioBook)){
    const id=Number(key), entry=scenarioBook[id], card=rules['scenario'+id];
    assert.equal(card.source,'c'+(id===25?42:(id-5)*2));
    const map=card.body.find(t=>t.startsWith('@'));
    assert.ok(fs.existsSync(path.join(__dirname,'../assets',map.slice(1))));
    for(const target of card.links)assert.ok(rules[target],target);
    const s=defaultState();
    changeScenario(s,'scenario',id);
    for(const role of [0,1]){
      changeScenario(s,'role',role);
      assert.ok(factionOptions(s)[s.f]);
      assert.equal(s.budget,entry.budgets[role]);
      for(const f of Object.keys(factionOptions(s))){
        for(const budget of [s.budget,minimumBudget({...s,f})]){
          const army={...s,f,budget};
          army.rows=generate(army);
          assert.ok(army.rows,entry.title+' / '+f+' / '+role+' / '+budget);
          assert.ok(assess(army).valid);
          roundtrip(army);
        }
      }
    }
  }
});

test('Запреты сценариев, пороги численности и цена двойника',()=>{
  const s=defaultState();
  changeScenario(s,'scenario',9);
  assert.ok(!factionOptions(s).vik);
  assert.ok(assess({...s,rows:generate(s)}).cav>=3);
  changeScenario(s,'scenario',7);
  changeScenario(s,'role',1);
  assert.equal(s.budget,800);
  assert.ok(!('horse' in listPrices(s,'mag','warrior')));
  changeScenario(s,'scenario',18);
  assert.equal(s.f,'free');
  assert.ok(!('armour' in listPrices(s,s.f,'warrior')));
  assert.throws(()=>parseRoster(rosterText({...s,rows:[{...newUnit('free','chief'),skills:[0]}]})));
  changeScenario(s,'scenario',24);
  assert.deepEqual(Object.keys(listPrices(s,s.f,'chief')).sort(),['base','knife','shield','spear']);
  changeScenario(s,'scenario',25);
  const army={...s,rows:[{...newUnit('bre','chief'),gear:['shield']}]};
  assert.equal(assess(army).total,50);
  assert.equal(assess(army).n,2);
  assert.match(missionExtras(army,assess(army))[0],/Двойник/);
  roundtrip(army);
});
