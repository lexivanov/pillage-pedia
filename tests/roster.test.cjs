const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  romeTalentIds,
  romeFactions,
  recruitmentOrigins,
  unitCost,
  combatProfile,
  weaponProfile,
  armyEffects,
  pages,
  createRosterStore,
  compatibleRows,
  talents,
  talentEffects,
  factionNames,
  createUnit,
  createRoster,
  rosterText,
  parseRoster,
  availableTalents,
  unitProfiles,
  talentGroups,
  rules,
  sections,
  compendium,
  scenarioBook,
  scenarios,
  factionOptions,
  changeRosterSetting,
  assessRoster,
  availablePrices,
  scenarioExtras,
} = require('./load-app.cjs');

function roundtrip(roster) {
  const text = rosterText(roster);
  assert.deepEqual(parseRoster('\uFEFF' + text), roster);
  assert.deepEqual(parseRoster(text.replaceAll('\r', '')), roster);
}

function infantry(faction) {
  return [createUnit(faction, 'chief'), { ...createUnit(faction, 'warrior'), quantity: 6 }];
}

function convoyRaiders(faction) {
  return [
    ...infantry(faction),
    { ...createUnit(faction, 'warrior'), gear: ['horse'], quantity: 3 },
  ];
}

test('У всех талантов есть подсказки и все они переносятся через TXT', () => {
  for (const [talentId, talent] of talents.entries()) {
    assert.ok(talentEffects[talent.name], talent.name);
    const faction = Object.keys(factionNames).find((key) =>
      availableTalents(key).includes(talentId)
    );
    const chief = createUnit(faction, 'chief');
    chief.skills = [talentId];
    if (talentId === romeTalentIds.magicSword) chief.gear.push('hand');
    roundtrip({ ...createRoster(), faction, rows: [chief] });
  }
});

test('Профили, сценарии и бюджеты', () => {
  for (const faction in factionNames) {
    for (const unit in unitProfiles(faction))
      roundtrip({ ...createRoster(), faction, rows: [createUnit(faction, unit)] });
    for (let scenario = 0; scenario <= 5; scenario++) {
      for (let role = 0; role <= (scenario < 2 ? 0 : 1); role++) {
        if (scenario === 3 && faction !== ['sax', 'vik'][role]) continue;
        const roster = { faction, scenario, role, budget: 637 };
        roundtrip({ ...roster, rows: infantry(faction) });
      }
    }
  }
});

test('Наёмники, бесплатные дротики и неоконченный ростер', () => {
  roundtrip(createRoster());
  const roster = {
    ...createRoster(),
    scenario: 5,
    role: 1,
    faction: 'byz',
    budget: 10,
    rows: [
      { ...createUnit('byz', 'chief'), skills: [24, 5] },
      { ...createUnit('mag', 'bek'), gear: ['spear', 'hand', 'horse', 'composite'] },
      { ...createUnit('pict', 'warrior'), gear: ['darts'], quantity: 3 },
      { ...createUnit('rus', 'berserk'), gear: ['pair'] },
    ],
  };
  roundtrip(roster);
  for (const [original, replacement] of [
    ['Бёк', 'Вождь'],
    ['Дротики', 'Щит, Щит'],
    ['Подкуп', 'Взор Одина'],
    ['3 ×', '-3 ×'],
    ['[Пикты]', '[???]'],
    ['Дротики', 'Абракадабра'],
    ['Дротики', 'Копьё, Дротики'],
  ]) {
    assert.throws(() => parseRoster(rosterText(roster).replace(original, replacement)), original);
  }
  assert.throws(() => parseRoster('Не ростер'));
});

test('Порядок и доступность талантов в книге и разделе «Мои отряды»', () => {
  const group = sections.find((section) => section.id === 'leaderSkills');
  assert.equal(group.items.at(-1).id, 'commonTalents');
  for (const faction of Object.keys(factionNames)) {
    const [specific, common] = talentGroups(faction);
    const key = faction === 'pict' ? 'cel' : faction;
    assert.equal(specific.ids.length === 0, faction === 'free');
    for (const talentId of specific.ids)
      assert.ok(rules['talents-' + key].body.includes(talents[talentId].body[0]));
    for (const talentId of common.ids)
      assert.ok(rules.commonTalents.body.includes(talents[talentId].body[0]));
    assert.equal(common.ids.includes(6), !['fra', 'nor'].includes(faction));
  }
});

test('Компендиум — все карты, ссылки, стороны, фракции и перенос через TXT', () => {
  assert.equal(compendium.length, 20);
  assert.equal(scenarios.length, 26);
  for (const key of Object.keys(scenarioBook)) {
    const id = Number(key),
      entry = scenarioBook[id],
      article = rules['scenario' + id];
    assert.equal(article.source, 'c' + (id === 25 ? 42 : (id - 5) * 2));
    const mapPath = article.body.find((line) => line.startsWith('@'));
    assert.ok(fs.existsSync(path.join(__dirname, '../assets', mapPath.slice(1))));
    for (const target of article.links) assert.ok(rules[target], target);
    const roster = createRoster();
    changeRosterSetting(roster, 'scenario', id);
    for (const role of [0, 1]) {
      changeRosterSetting(roster, 'role', role);
      assert.ok(factionOptions(roster)[roster.faction]);
      assert.equal(roster.budget, entry.budgets[role]);
      for (const faction of Object.keys(factionOptions(roster))) {
        const rows = entry.cavalryRaid && role === 0 ? convoyRaiders(faction) : infantry(faction);
        const army = { ...roster, faction, rows };
        const summary = assessRoster(army);
        assert.ok(summary.valid, entry.title + ' / ' + faction + ' / ' + role);
        roundtrip(army);
        roundtrip({ ...army, budget: summary.total });
        assert.ok(!assessRoster({ ...army, budget: summary.total - 1 }).valid);
      }
    }
  }
});

test('Запреты сценариев, пороги численности и цена двойника', () => {
  const roster = createRoster();
  changeRosterSetting(roster, 'scenario', 9);
  assert.ok(!factionOptions(roster).vik);
  const raiders = convoyRaiders(roster.faction);
  assert.ok(assessRoster({ ...roster, rows: raiders }).valid);
  raiders.at(-1).quantity = 2;
  assert.ok(!assessRoster({ ...roster, rows: raiders }).valid);
  changeRosterSetting(roster, 'scenario', 7);
  changeRosterSetting(roster, 'role', 1);
  assert.equal(roster.budget, 800);
  assert.ok(!('horse' in availablePrices(roster, 'mag', 'warrior')));
  changeRosterSetting(roster, 'scenario', 18);
  assert.equal(roster.faction, 'free');
  assert.ok(!('armour' in availablePrices(roster, roster.faction, 'warrior')));
  assert.throws(() =>
    parseRoster(rosterText({ ...roster, rows: [{ ...createUnit('free', 'chief'), skills: [0] }] }))
  );
  changeRosterSetting(roster, 'scenario', 24);
  assert.deepEqual(Object.keys(availablePrices(roster, roster.faction, 'chief')).sort(), [
    'base',
    'knife',
    'shield',
    'spear',
  ]);
  changeRosterSetting(roster, 'scenario', 25);
  const army = { ...roster, rows: [{ ...createUnit('bre', 'chief'), gear: ['shield'] }] };
  assert.equal(assessRoster(army).total, 50);
  assert.equal(assessRoster(army).fighters, 2);
  assert.match(scenarioExtras(army, assessRoster(army))[0], /Двойник/);
  roundtrip(army);
});

test('Прежний TXT v1 сохраняет сценарий, названия и стоимость', () => {
  const original = [
    'Pillagepedia · Ростер v1',
    'Фракция: Викинги',
    'Сценарий: Свободная игра',
    'Сторона: —',
    'Бюджет: 500 зм',
    '',
    '1 × Вождь | Импровизированное оружие, Король Засад | 80 зм',
    '',
    'Итого: 80 зм',
    '',
  ].join('\r\n');
  const roster = parseRoster(original);
  assert.deepEqual(roster.rows[0].skills, [5]);
  assert.equal(rosterText(roster), original);
});

test('Локальные ресурсы и ссылки из статей существуют', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const [, file] of html.matchAll(/(?:href|src)="([^"#:]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
  const targets = new Set([
    ...Object.keys(rules),
    ...sections.map((section) => section.id),
    'rosters',
  ]);
  for (const faction of Object.keys(factionNames)) targets.add('recruit-' + faction);
  for (const id of Object.keys(scenarioBook)) targets.add('build-' + id);
  for (const article of Object.values(rules)) {
    const links = Array.from(
      article.body.join('\n').matchAll(/\[([\w-]+)\|/g),
      (match) => match[1]
    );
    for (const target of [...article.links, ...links]) {
      assert.ok(targets.has(target), article.id + ' → ' + target);
    }
  }
});

test('Каталог требует непустое уникальное имя для создания и переименования', () => {
  const storage = new Map();
  const store = createRosterStore(storage);
  assert.throws(() => store.add(createRoster(), '  '), /название/);
  const first = store.add(createRoster(), '  Северные   волки ');
  assert.equal(first.name, 'Северные волки');
  const second = store.add(createRoster(), 'Другой отряд');
  assert.notEqual(first.id, second.id);
  assert.throws(
    () => store.add({ ...createRoster(), faction: 'byz' }, 'северные Волки'),
    /уже есть/
  );
  assert.throws(() => store.update({ ...second, name: 'Северные волки' }), /уже есть/);
  assert.throws(() => store.update({ ...second, name: ' ' }), /название/);
  const updated = store.update({ ...first, name: 'ВОЛКИ', budget: 750 });
  const reloaded = createRosterStore(storage);
  assert.deepEqual(reloaded.get(first.id), updated);
  assert.deepEqual(reloaded.get(second.id), second);
  assert.equal(reloaded.list().length, 2);
});

test('Повторные копии не разделяют строки, снаряжение и таланты с оригиналом', () => {
  const store = createRosterStore(new Map());
  const original = store.add(
    {
      ...createRoster(),
      rows: [
        { ...createUnit('vik', 'chief'), gear: ['shield'], skills: [5] },
        { ...createUnit('vik', 'warrior'), quantity: 3 },
      ],
    },
    'Варяг'
  );
  const copy = store.duplicate(original.id);
  const another = store.duplicate(original.id);
  assert.equal(copy.name, 'Варяг (Копия)');
  assert.equal(another.name, 'Варяг (Копия 2)');
  assert.deepEqual(copy.rows, original.rows);
  copy.rows[0].gear.push('hand');
  copy.rows[0].skills.pop();
  copy.rows[1].quantity = 1;
  store.update(copy);
  assert.deepEqual(store.get(original.id), original);
  assert.deepEqual(store.get(another.id).rows, original.rows);
  original.rows.length = 0;
  store.update(original);
  assert.equal(store.get(copy.id).rows.length, 2);
  store.remove(original.id);
  assert.throws(() => store.update(original), /удалён/);
  assert.deepEqual(store.get(copy.id), copy);
  assert.notEqual(store.add(createRoster(), 'Варяг').id, original.id);
});

test('Экспорт переносит название, импорт требует уникального имени и нового ID', () => {
  const store = createRosterStore(new Map());
  const original = store.add(createRoster(), 'Лев & щит');
  const imported = parseRoster(rosterText(original));
  assert.equal(imported.name, original.name);
  assert.equal(imported.id, undefined);
  assert.throws(() => store.add(imported, imported.name), /уже есть/);
  const another = store.add(imported, 'Из файла');
  assert.notEqual(another.id, original.id);
  assert.deepEqual(store.get(original.id), original);
});

test('Старые черновики получают имя по выбору игрока и переносятся только один раз', () => {
  const rows = [{ f: 'vik', u: 'chief', qty: 1, gear: ['shield'], skills: [5] }];
  const storage = new Map([
    ['state', { f: 'vik', scenario: 0, role: 0, budget: 720, rows }],
    ['rows.vik.0.0', rows],
    ['rows.vik.2.1', rows],
    ['rows.vik.1.0', []],
  ]);
  const store = createRosterStore(storage);
  const drafts = store.pendingDrafts();
  assert.equal(drafts.length, 2);
  const { key, roster } = drafts.find((draft) => draft.roster.scenario === 0);
  assert.equal(roster.budget, 720);
  assert.deepEqual(roster.rows[0], {
    ...createUnit('vik', 'chief'),
    gear: ['shield'],
    skills: [5],
  });
  assert.throws(() => store.add(roster, '', key));
  assert.equal(store.pendingDrafts().length, 2);
  const named = store.add(roster, 'Старая гвардия', key);
  store.remove(named.id);
  assert.equal(createRosterStore(storage).pendingDrafts().length, 1);
  assert.deepEqual(storage.get(key), rows);
});

test('При переполнении хранилища каталог не сообщает об успешном сохранении', () => {
  const storage = new Map();
  const store = createRosterStore(storage);
  const saved = store.add(createRoster(), 'Первый');
  storage.set = () => false;
  assert.throws(() => store.update({ ...saved, budget: 200 }), /сохранить/);
  assert.deepEqual(store.get(saved.id), saved);
});

test('При смене сценария остаются совместимые бойцы, даже если бюджет стал меньше', () => {
  const foot = createUnit('bre', 'chief');
  const rider = { ...createUnit('bre', 'warrior'), gear: ['horse'] };
  const original = { ...createRoster(), faction: 'bre', rows: [foot, rider] };
  const next = { ...original, scenario: 4, role: 0, budget: 5 };
  assert.deepEqual(compatibleRows(original, next), [foot]);
  assert.deepEqual(compatibleRows(original, { ...next, faction: 'vik' }), []);
  assert.deepEqual(original.rows, [foot, rider]);
});

const statValues = (stats) => stats.map((stat) => stat.value);

test('Базовые попадания и дальности соответствуют таблицам книги', () => {
  const row = createUnit('vik', 'warrior');
  const army = armyEffects(createRoster());
  for (const [page, keys] of [
    [51, ['bare', 'knife', 'spear', 'hand', 'axe']],
    [46, ['sling', 'darts', 'bow', 'crossbow']],
  ]) {
    const rows = pages[page].filter((line) => line.startsWith('|')).slice(1, -1);
    assert.equal(rows.length, keys.length);
    keys.forEach((key, index) => {
      const columns = rows[index].split('|');
      const weapon = weaponProfile(key, row, army);
      assert.deepEqual(
        statValues(weapon.hits),
        columns.slice(-3).map((value) => parseInt(value, 10))
      );
      if (weapon.range) assert.equal(weapon.range.value, parseInt(columns[2], 10));
    });
  }
});

test('Личный талант, бонус сценария и общая дальность применяются к нужным бойцам', () => {
  const chief = { ...createUnit('nor', 'chief'), skills: [2, 7] };
  const archer = { ...createUnit('nor', 'warrior'), gear: ['shield', 'armour', 'hand', 'bow'] };
  const roster = { ...createRoster(), faction: 'nor', scenario: 25, rows: [chief, archer] };
  const army = armyEffects(roster);
  const { health } = combatProfile(chief, army);
  assert.equal(health.base, 3);
  assert.equal(health.value, 5);
  assert.deepEqual(
    health.modifiers.map((change) => change.label),
    ['Вильгельм Бастард', 'Природная Сила']
  );
  const profile = combatProfile(archer, army);
  assert.equal(profile.health.value, 1);
  assert.equal(profile.ranged[0].range.value, 22);
  assert.deepEqual(statValues(profile.ranged[0].shots), [2, 1, 0]);
  assert.equal(profile.melee[0].defence.target.value, 4);
  assert.equal(profile.shootingDefence.target.value, 5);
  assert.equal(profile.raisedShield.target.value, 3);
  assert.equal(profile.afterShot.target.value, 5);
});

test('Русы с двумя клинками, грибы и численный перевес не меняют сохранённый состав', () => {
  const chief = { ...createUnit('rus', 'chief'), gear: ['pair', 'flag'] };
  const berserk = { ...createUnit('rus', 'berserk'), gear: ['pair'] };
  const roster = { ...createRoster(), faction: 'rus', rows: [chief, berserk] };
  const original = structuredClone(roster);
  const army = armyEffects(roster);
  const profile = combatProfile(chief, army, { outnumbered: true });
  assert.equal(profile.attacks.value, 3);
  assert.equal(profile.melee[0].defence.target.value, 9);
  assert.equal(profile.shootingDefence.target.value, 8);
  assert.equal(combatProfile(berserk, army).attacks.value, 2);
  const frenzy = combatProfile(berserk, army, { mushrooms: true });
  assert.equal(frenzy.attacks.value, 3);
  assert.equal(frenzy.morale, null);
  assert.equal(frenzy.melee[0].enemyDefence, null);
  assert.deepEqual(original, roster);
});

test('Движение и рывок показывают штраф за класс брони относительно ББ', () => {
  const army = armyEffects(createRoster());
  const warrior = createUnit('nor', 'warrior');
  for (const [gear, foot, mounted] of [
    [[], 8, 14],
    [['armour'], 7, 14],
    [['shield'], 7, 14],
    [['armour', 'shield'], 6, 12],
  ]) {
    const rider = { ...warrior, gear: [...gear, 'horse'] };
    for (const [dismounted, base, distance] of [
      [false, 14, mounted],
      [true, 8, foot],
    ]) {
      const { movement, charge } = combatProfile(rider, army, { dismounted });
      assert.equal(movement.base, base);
      assert.equal(movement.value, distance);
      assert.deepEqual(
        movement.modifiers.map((change) => change.delta),
        distance === base ? [] : [distance - base]
      );
      assert.deepEqual(charge, movement);
    }
  }
});

test('Штраф за доспехи складывается со штрафом пешего мадьяра и бонусом рывка', () => {
  const chief = { ...createUnit('mag', 'chief'), skills: [11], gear: ['armour'] };
  const { movement, charge } = combatProfile(
    chief,
    armyEffects({ ...createRoster(), rows: [chief] })
  );
  assert.equal(movement.value, 6);
  assert.equal(charge.value, 7);
  assert.deepEqual(charge.modifiers, [
    { label: 'Доспехи (ЧБ)', delta: -1 },
    { label: 'Пеший мадьяр', delta: -1 },
    { label: 'Угощение Медовухой', delta: 1 },
  ]);
});

test('Датский топор, щит, бронированные кони и спешивание', () => {
  const army = armyEffects({
    ...createRoster(),
    rows: [{ ...createUnit('nor', 'chief'), skills: [20] }],
  });
  const warrior = { ...createUnit('nor', 'warrior'), gear: ['horse', 'axe', 'shield', 'armour'] };
  const rider = combatProfile(warrior, army);
  assert.equal(rider.movement.value, 12);
  assert.equal(rider.horseDefence.value, 5);
  assert.equal(rider.melee[0].defence.target.value, 5);
  assert.equal(rider.shootingDefence.target.value, 4);
  assert.equal(rider.raisedShield, null);
  assert.deepEqual(statValues(rider.melee[0].hits), [3, 4, 4]);
  assert.deepEqual(statValues(rider.melee[0].enemyDefence), [6, 5, 4]);
  const foot = combatProfile(warrior, army, { dismounted: true });
  assert.equal(foot.raisedShield.target.value, 3);
  assert.deepEqual(statValues(foot.melee[0].hits), [2, 3, 3]);
  assert.deepEqual(statValues(foot.melee[0].enemyDefence), [7, 6, 5]);
  const cat = combatProfile(createUnit('byz', 'cat'), armyEffects(createRoster()));
  assert.equal(cat.horseDefence.value, 4);
  assert.equal(cat.melee.length, 2);
});

test('Сабля, мадьярская пехота и суммирование бонусов без потери источников', () => {
  const row = { ...createUnit('mag', 'bek'), gear: ['hand', 'spear', 'composite', 'horse'] };
  const army = armyEffects({
    ...createRoster(),
    rows: [{ ...createUnit('mag', 'chief'), skills: [11, 7] }],
  });
  const rider = combatProfile(row, army);
  assert.deepEqual(statValues(rider.melee[0].hits), [3, 5, 5]);
  assert.equal(rider.ranged[0].range.value, 32);
  assert.equal(rider.ranged[0].blocked, false);
  const foot = combatProfile(row, army, { dismounted: true, shieldOnly: true, cavalry: true });
  assert.deepEqual(statValues(foot.melee[0].hits), [4, 5, 6]);
  assert.deepEqual(statValues(foot.melee[1].hits), [4, 5, 5]);
  assert.deepEqual(statValues(foot.ranged[0].hits), [3, 4, 4]);
  assert.equal(foot.movement.value, 7);
  assert.equal(foot.charge.value, 8);
  assert.equal(foot.charge.modifiers.length, 2);
  assert.equal(foot.melee[0].defence.target.value, 7);
  assert.equal(foot.shootingDefence.target.value, 6);
  assert.equal(foot.morale.value, 3);
});

test('Дротики со снабжением, пика и поправки талантов к броскам', () => {
  const row = { ...createUnit('byz', 'warrior'), gear: ['pike'] };
  const army = armyEffects({
    ...createRoster(),
    rows: [createUnit('fra', 'cart'), { ...createUnit('bre', 'chief'), skills: [8, 21] }],
  });
  const pike = combatProfile(row, army);
  assert.equal(pike.shootingDefence.target.value, 7);
  assert.equal(pike.melee[0].defence.target.value, 7);
  assert.deepEqual(statValues(pike.melee[0].enemyDefence), [7, 6, 5]);
  assert.equal(pike.retreat.value, 3);
  assert.deepEqual(statValues(pike.fire), [5, 3]);
  assert.deepEqual(statValues(weaponProfile('darts', row, army).shots), [2, 2, 2]);
  assert.deepEqual(
    statValues(weaponProfile('darts', row, armyEffects(createRoster())).shots),
    [1, 1, 1]
  );
});

test('Прежние TXT открываются и экспортируются с актуальными названиями оружия', () => {
  const roster = {
    ...createRoster(),
    faction: 'rus',
    rows: [
      { ...createUnit('rus', 'chief'), gear: ['pair'] },
      { ...createUnit('rus', 'warrior'), gear: ['hand'] },
    ],
  };
  const text = rosterText(roster);
  assert.match(text, /Два одноручных оружия/);
  assert.match(text, /Одноручное оружие/);
  const old = text.replaceAll('одноруч', 'руч').replaceAll('Одноруч', 'Руч');
  assert.deepEqual(parseRoster(old), roster);
});

test('Падение Рима — семь отдельных списков, ссылки на PDF и совместимость талантов', () => {
  assert.equal(Object.keys(romeFactions).length, 7);
  assert.equal(Object.keys(romeTalentIds).length, 14);
  assert.equal(talents[24].name, 'Подкуп');
  assert.equal(talents[25].name, 'Скрамасакс');
  assert.ok(fs.existsSync(path.join(__dirname, '../rules_source/Pillage_Padenie_Rima.pdf')));
  for (const [id, definition] of Object.entries(romeFactions)) {
    assert.equal(rules[id].end, 'r' + definition.page);
    assert.ok(rules[id].body.join(' ').includes('[recruit-' + id + '|'));
    assert.ok(availableTalents(id).includes(2));
    assert.ok(!availableTalents('sax').some((skill) => skill >= 25));
    for (const profile of Object.keys(definition.profiles)) {
      const row = createUnit(id, profile);
      assert.ok(Number.isFinite(unitCost(row)));
    }
  }
  assert.ok(!availableTalents('pict').includes(romeTalentIds.cry));
  assert.ok(availableTalents('oldpict').includes(romeTalentIds.cry));
});

function lateRoster(faction, ...rows) {
  return { ...createRoster(), faction, rows };
}
function equipped(faction, unit, gear, skills = []) {
  return { ...createUnit(faction, unit), gear, skills };
}

test('Катафракты Рима, аланов и Византии сохраняют разные комплекты', () => {
  for (const [faction, price] of [
    ['rom', 90],
    ['hun', 110],
  ]) {
    const cat = createUnit(faction, 'cat');
    assert.equal(unitCost(cat), price);
    assert.deepEqual(cat.gear, ['armour', 'kontos', 'hand', 'horse']);
    const roster = lateRoster(faction, cat);
    const army = armyEffects(roster);
    const mounted = combatProfile(cat, army);
    assert.equal(mounted.horseDefence.value, 4);
    assert.equal(mounted.melee[0].defence.target.value, 5);
    assert.deepEqual(statValues(mounted.melee[0].enemyDefence), [7, 6, 5]);
    assert.deepEqual(
      combatProfile(cat, army, { dismounted: true }).melee.map((w) => w.key),
      ['hand']
    );
    roundtrip(roster);
    assert.throws(() => parseRoster(rosterText(roster).replace('Контос, ', '')), /обязательное/);
  }
  assert.deepEqual(createUnit('byz', 'cat').gear, ['shield', 'armour', 'spear', 'hand', 'horse']);
});

test('Гаста — одно оружие для двух фаз, снабжение работает только для дротиков и ангонов', () => {
  const row = equipped('vis', 'warrior', ['hasta']);
  const roster = lateRoster('vis', createUnit('vis', 'chief'), row, createUnit('vis', 'cart'));
  const army = armyEffects(roster);
  assert.equal(assessRoster(roster).shooters, 1);
  const profile = combatProfile(row, army);
  assert.deepEqual(statValues(profile.melee[0].hits), [4, 5, 5]);
  assert.deepEqual(statValues(profile.ranged[0].shots), [1, 1, 1]);
  assert.equal(profile.ranged[0].range.value, 6);
  roundtrip(roster);
  row.gear.push('bow');
  assert.match(assessRoster(roster).errors.join(' '), /Гаста/);
  assert.throws(() => parseRoster(rosterText(roster)));
  row.gear = ['angon'];
  assert.deepEqual(statValues(combatProfile(row, army).ranged[0].shots), [2, 2, 2]);
  assert.deepEqual(statValues(combatProfile(row, army).ranged[0].hits), [4, 5, 4]);
  assert.deepEqual(
    statValues(combatProfile(row, army, { shieldOnly: true }).ranged[0].hits),
    [4, 4, 4]
  );
  row.gear.push('spear');
  assert.ok(assessRoster(roster).errors.length);
});

test('Особые атаки франциской и плюмбатой не дают обычных выстрелов', () => {
  const thrower = equipped('mer', 'warrior', ['spear', 'francisca']);
  const roster = lateRoster('mer', createUnit('mer', 'chief'), thrower);
  const army = armyEffects(roster);
  assert.ok(assessRoster(roster).valid);
  roundtrip(roster);
  const axe = combatProfile(thrower, army).ranged[0];
  assert.equal(axe.shots, undefined);
  assert.equal(axe.timing, 'Перед рывком');
  assert.deepEqual(statValues(axe.enemyDefence), [7, 6, 5]);
  const dart = weaponProfile('plumbata', createUnit('rom', 'warrior'), army);
  assert.equal(dart.shots, undefined);
  assert.equal(dart.noRangePenalty, true);
  assert.deepEqual(statValues(dart.hits), [5, 6, 6]);
});

test('Римский вождь с федератами даёт одну союзную фракцию без византийского лимита', () => {
  const chief = equipped('rom', 'chief', [], [romeTalentIds.federates]);
  const ally = { ...createUnit('hun', 'warrior'), quantity: 3 };
  const army = lateRoster('rom', ally, chief);
  assert.ok(assessRoster(army).valid);
  assert.deepEqual(recruitmentOrigins(army), ['rom', 'hun']);
  roundtrip(army);
  for (const rows of [
    [ally, createUnit('rom', 'chief')],
    [chief, ally, createUnit('mer', 'warrior')],
    [chief, createUnit('hun', 'chief')],
  ]) {
    const invalid = lateRoster('rom', ...rows);
    assert.ok(!assessRoster(invalid).valid);
    assert.throws(() => parseRoster(rosterText(invalid)));
  }
});

test('Саксам поздней Античности доступен отряд без вождя. Щит и волшебный меч проверяются отдельно', () => {
  const row = equipped('oldsax', 'warrior', ['shield', 'spear']);
  const army = lateRoster('oldsax', row);
  assert.ok(assessRoster(army).valid);
  assert.ok(!assessRoster(lateRoster('oldsax')).valid);
  assert.ok(!assessRoster(lateRoster('sax', createUnit('sax', 'warrior'))).valid);
  assert.match(rosterText(army), /По фракции: Деревянный идол/);
  roundtrip(army);
  roundtrip({ ...army, scenario: 5, role: 1 });
  const chief = equipped(
    'oldsax',
    'chief',
    [],
    [romeTalentIds.magicSword, romeTalentIds.shieldBash]
  );
  army.rows.push(chief);
  assert.ok(assessRoster(army).errors.length);
  chief.gear.push('hand');
  assert.equal(unitCost(chief), 160);
  const stats = combatProfile(row, armyEffects(army), { marsh: true });
  assert.deepEqual(statValues(stats.shieldBash.hits), [5, 6, 6]);
  assert.equal(stats.melee[0].defence.target.value, 4);
  assert.equal(stats.shootingDefence.target.value, 5);
  roundtrip(army);
});

test('Кольчуги и клич пиктов не меняют раннесредневековый профиль', () => {
  const chief = equipped('oldpict', 'chief', ['armour'], [romeTalentIds.cry]);
  const row = { ...equipped('oldpict', 'warrior', ['armour']), quantity: 2 };
  const army = lateRoster('oldpict', chief, row);
  assert.equal(assessRoster(army).total, 120);
  assert.equal(assessRoster(army).mailCount, 2);
  assert.ok(assessRoster(army).valid);
  roundtrip(army);
  row.quantity++;
  assert.ok(!assessRoster(army).valid);
  const profile = combatProfile(row, armyEffects(army), { cry: true });
  assert.equal(profile.melee[0].defence.target.value, 6);
  assert.equal(profile.shootingDefence.target.value, 5);
  assert.deepEqual(statValues(profile.melee[0].hits), [4, 5, 5]);
  assert.ok(weaponProfile('darts', row, armyEffects(army)).noRangePenalty);
  assert.ok(
    !weaponProfile('darts', createUnit('pict', 'warrior'), armyEffects(army)).noRangePenalty
  );
});

test('Стрельба с коня, степная подвижность и лимит пеших стрелков', () => {
  const chief = equipped('hun', 'chief', ['horse', 'composite'], [romeTalentIds.steppe]);
  const rider = equipped('hun', 'warrior', ['horse', 'sling']);
  const army = lateRoster('hun', chief, rider);
  assert.ok(assessRoster(army).valid);
  assert.equal(assessRoster(army).maxShooters, 1);
  const effects = armyEffects(army);
  assert.equal(combatProfile(chief, effects).charge.value, 16);
  assert.equal(combatProfile(chief, effects, { dismounted: true }).movement.value, 8);
  assert.equal(combatProfile(chief, effects).ranged[0].noRangePenalty, true);
  assert.equal(combatProfile(rider, effects).ranged[0].blocked, false);
  assert.equal(weaponProfile('bow', equipped('rom', 'warrior', ['horse']), effects).blocked, false);
  assert.equal(weaponProfile('bow', equipped('vis', 'warrior', ['horse']), effects).blocked, true);
  assert.ok(!weaponProfile('composite', createUnit('mag', 'warrior'), effects).noRangePenalty);
  roundtrip(army);
});

test('Лимиты федератов действуют только на союзников и учитывают смену сценария', () => {
  const chief = equipped('rom', 'chief', ['horse'], [romeTalentIds.federates]);
  const riders = { ...equipped('hun', 'warrior', ['horse']), quantity: 4 };
  const infantry = createUnit('rom', 'warrior');
  const army = lateRoster('rom', chief, riders, infantry);
  assert.ok(assessRoster(army).valid);
  assert.equal(assessRoster(army).cavalry, 5);
  const romanRiders = { ...equipped('rom', 'warrior', ['horse']), quantity: 3 };
  assert.ok(!assessRoster({ ...army, budget: 1000, rows: [...army.rows, romanRiders] }).valid);
  const ally = createUnit('hun', 'warrior');
  army.rows.push(ally);
  const feast = { ...army, scenario: 7, role: 1 };
  assert.deepEqual(compatibleRows(army, feast), [infantry]);
  chief.gear = [];
  assert.deepEqual(compatibleRows(army, feast), [chief, infantry, ally]);
});
