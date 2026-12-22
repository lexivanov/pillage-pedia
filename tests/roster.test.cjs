const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const {
  createDraftStore,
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

test('Порядок и доступность талантов в книге и ростербилдере', () => {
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

test('Старые черновики читаются и записываются без смены ключей и полей', () => {
  const saved = {
    f: 'vik',
    budget: 500,
    scenario: 0,
    role: 0,
    rows: [{ f: 'vik', u: 'chief', qty: 1, gear: [], skills: [5] }],
  };
  const storage = new Map([['state', structuredClone(saved)]]);
  const drafts = createDraftStore(storage);
  const roster = drafts.current();

  assert.deepEqual(roster, {
    ...createRoster(),
    rows: [{ ...createUnit('vik', 'chief'), skills: [5] }],
  });
  const other = drafts.switchTo(roster, 'faction', 'sax');
  assert.deepEqual(other.rows, []);
  assert.deepEqual(storage.get('state'), saved);
  assert.deepEqual(storage.get('rows.vik.0.0'), saved.rows);
  assert.deepEqual(drafts.switchTo(other, 'faction', 'vik'), roster);
});

test('Отмена импорта возвращает текущий отряд и черновик другой стороны', () => {
  const drafts = createDraftStore(new Map());
  const other = { ...createRoster(), scenario: 2, role: 1, rows: [createUnit('vik', 'warrior')] };
  drafts.save(other);
  const original = drafts.switchTo(other, 'role', 0);
  original.rows.push(createUnit('vik', 'chief'));
  drafts.save(original);

  const imported = { ...other, rows: [createUnit('vik', 'healer')] };
  const undo = drafts.importDraft(original, imported);
  assert.deepEqual(drafts.current(), imported);
  assert.deepEqual(undo(), original);
  assert.deepEqual(drafts.current(), original);
  assert.deepEqual(drafts.switchTo(original, 'role', 1), other);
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
    'builder',
  ]);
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
