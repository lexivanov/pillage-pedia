const rosterHeader = 'Pillagepedia · Ростер v1';
const priestLine = 'По сценарию: 3 × Священник · ББ, импровизированное оружие · 0 зм';

function rosterText(roster) {
  const summary = assessRoster(roster);
  const lines = [
    rosterHeader,
    ...(roster.name ? ['Название: ' + roster.name] : []),
    'Фракция: ' + factionNames[roster.faction],
    'Сценарий: ' + scenarios[roster.scenario],
    'Сторона: ' + (roster.scenario >= 2 ? sidesFor(roster)[roster.role] : '—'),
    `Бюджет: ${roster.budget} зм`,
    '',
  ];
  for (const row of roster.rows) {
    const name =
      units[row.unit] + (row.faction === roster.faction ? '' : ` [${factionNames[row.faction]}]`);
    lines.push(
      `${row.quantity} × ${name} | ${describeUnit(row) || '—'} | ${unitCost(row, summary.handlers) * row.quantity} зм`
    );
  }
  if (priestCount(roster)) lines.push(priestLine);
  for (const line of scenarioExtras(roster, summary)) lines.push('По сценарию: ' + line);
  for (const line of factionExtras(roster)) lines.push('По фракции: ' + line);
  lines.push('', `Итого: ${summary.total} зм`, '');
  return lines.join('\r\n');
}

function requireField(ok, message) {
  if (!ok) throw new Error(message);
}
const sameName = (name, other) => name.toLowerCase() === other.toLowerCase();
const findKeyByName = (dictionary, name) =>
  Object.keys(dictionary).find((key) => sameName(dictionary[key], name));

function parseRoster(text) {
  const lines = text
    .trim()
    .split(/\r\n?|\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  let position = 0;
  function field(key) {
    const prefix = key + ':';
    const line = lines[position++];
    requireField(line?.startsWith(prefix), `Не найдено поле «${key}».`);
    return line.slice(prefix.length).trim();
  }
  requireField(
    lines[position++] === rosterHeader,
    'Выберите текстовый ростер, экспортированный из Pillagepedia.'
  );
  const name = lines[position]?.startsWith('Название:') ? field('Название') : '';
  const faction = findKeyByName(factionNames, field('Фракция'));
  requireField(faction, 'Неизвестная фракция.');
  const scenario = scenarios.indexOf(field('Сценарий'));
  requireField(scenario >= 0, 'Неизвестный сценарий.');
  const side = field('Сторона');
  const role = scenario < 2 && side === '—' ? 0 : sidesFor({ scenario }).indexOf(side);
  requireField(role >= 0 && (scenario >= 2 || side === '—'), 'Неверная сторона сценария.');
  const budget = Number(field('Бюджет').match(/^(\d+)\s*зм$/)?.[1]);
  requireField(Number.isSafeInteger(budget) && budget > 0, 'Проверьте бюджет ростера.');
  const roster = { faction, scenario, role, budget, rows: [] };
  if (name) roster.name = name;
  requireField(factionOptions(roster)[faction], 'Эта фракция недоступна для выбранной стороны.');

  // Цены служат для чтения. После ручных правок рассчитываем их по базе правил.
  requireField(
    /^Итого:\s*\d+\s*зм$/.test(lines.pop()),
    'Нет итоговой строки. Проверьте, что файл записан целиком.'
  );
  // Дополнительные фигуры и предметы пересчитываются по составу отряда.
  if (lines.at(-1) === 'По фракции: ' + saxonIdol) lines.pop();
  if (scenarioBook[scenario]) while (lines.at(-1)?.startsWith('По сценарию: ')) lines.pop();
  if (priestCount(roster) && lines.at(-1) === priestLine) lines.pop();
  for (const line of lines.slice(position)) {
    roster.rows.push(parseRosterRow(line, roster));
  }
  const summary = assessRoster(roster);
  requireField(Number.isSafeInteger(summary.total), 'Слишком большая стоимость отряда.');
  // Бюджет в черновике можно понизить вручную, поэтому сохраняем и такие ростеры.
  const problems = assessRoster({
    ...roster,
    budget: Math.max(roster.budget, summary.total),
  }).errors;
  requireField(!problems.length, problems[0]);
  return roster;
}

// Строка имеет вид «количество × профиль [фракция] | предметы и таланты | стоимость».

function parseRosterRow(line, roster) {
  const { faction } = roster;
  const number = roster.rows.length + 1;
  const check = (ok, reason) => requireField(ok, `Боец №${number}. ${reason}`);
  const parts = line.split('|').map((part) => part.trim());
  const match = parts[0].match(/^(\d+)\s*[×xх]\s*([^\[\]]+?)(?:\s*\[([^\]]+)\])?$/i);
  check(match && parts.length === 3 && /^\d+\s*зм$/.test(parts[2]), 'Проверьте формат строки.');
  const quantity = Number(match[1]);
  check(Number.isSafeInteger(quantity) && quantity > 0, 'Неверное количество.');
  const unit = findKeyByName(units, match[2].trim());
  const unitFaction = match[3] ? findKeyByName(factionNames, match[3].trim()) : faction;
  check(unitFaction && unit && unitProfiles(unitFaction)[unit], 'Нет такого профиля во фракции.');
  check(canHire(faction, unitFaction, unit), 'Недоступный наёмник.');
  const row = { faction: unitFaction, unit, quantity, gear: [], skills: [] };
  parseEquipment(parts[1], roster, row, check);
  return row;
}

function parseEquipment(description, roster, row, check) {
  const { unit, faction: unitFaction } = row;
  const prices = availablePrices(roster, unitFaction, unit);
  const items = description === '—' ? [] : description.split(',').map((part) => part.trim());
  let hasKnife = false;
  for (const original of items) {
    // В старых TXT нет приставки «одно» у двух названий оружия.
    const item = original.replace(/^(два )?(ручн(?:ое|ых) оружи[ея])$/i, '$1одно$2');
    const key = Object.keys(equipment).find(
      (key) => key in prices && sameName(equipmentName(unitFaction, key), item)
    );
    if (key === 'knife') {
      check(!hasKnife, 'Оружие повторяется.');
      hasKnife = true;
    } else if (key) {
      check(!row.gear.includes(key), 'Снаряжение повторяется.');
      row.gear.push(key);
    } else {
      const talentId = talents.findIndex((talent) => sameName(talent.name, item));
      check(
        unit === 'chief' && availableTalents(unitFaction).includes(talentId),
        'Неизвестное или недоступное снаряжение либо талант.'
      );
      row.skills.push(talentId);
    }
  }
  check(row.skills.length <= 2, 'Допустимо не более двух талантов.');
  check(
    requiredGear(unitFaction, unit).every((key) => row.gear.includes(key)),
    'Отсутствует обязательное снаряжение.'
  );
  const melee = row.gear.filter((key) => meleeWeapons.includes(key)).length;
  check(!hasKnife || !melee, 'Указано лишнее импровизированное оружие.');
  check(
    melee <= 1 || requiredGear(unitFaction, unit).length || canCombineWeapons(row),
    'Несколько видов оружия ближнего боя.'
  );
  check(
    row.gear.filter((key) => rangedWeapons.includes(key)).length <= 1,
    'Несколько видов оружия дальнего боя.'
  );
  check(!isBoardingShip(roster) || !row.gear.includes('horse'), 'На борт нельзя взять коня.');
}
