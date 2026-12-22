const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  createRosterStore,
  compatibleRows,
  talents,
  talentEffects,
  factionNames,
  createUnit,
  createRoster,
  rosterText,
  parseRoster,
  generateRoster,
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
  minimumBudget,
  availablePrices,
  scenarioExtras,
} = require('./load-app.cjs');

function roundtrip(roster) {
  const text = rosterText(roster);
  assert.deepEqual(parseRoster('\uFEFF' + text), roster);
  assert.deepEqual(parseRoster(text.replaceAll('\r', '')), roster);
}

test('У всех талантов есть подсказки и все они переносятся через TXT', () => {
  for (const [talentId, talent] of talents.entries()) {
    assert.ok(talentEffects[talent.name], talent.name);
    const faction = Object.keys(factionNames).find((key) =>
      availableTalents(key).includes(talentId)
    );
    const chief = createUnit(faction, 'chief');
    chief.skills = [talentId];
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
        roundtrip({ ...roster, rows: generateRoster(roster) });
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
        for (const budget of [roster.budget, minimumBudget({ ...roster, faction })]) {
          const army = { ...roster, faction, budget };
          army.rows = generateRoster(army);
          assert.ok(army.rows, entry.title + ' / ' + faction + ' / ' + role + ' / ' + budget);
          assert.ok(assessRoster(army).valid);
          roundtrip(army);
        }
      }
    }
  }
});

test('Запреты сценариев, пороги численности и цена двойника', () => {
  const roster = createRoster();
  changeRosterSetting(roster, 'scenario', 9);
  assert.ok(!factionOptions(roster).vik);
  assert.ok(assessRoster({ ...roster, rows: generateRoster(roster) }).cavalry >= 3);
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
