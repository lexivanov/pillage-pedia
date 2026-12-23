// role задаёт индекс стороны (0 или 1) для бюджетов, фракций и ограничений.
const scenarioRules = ({ scenario }) => scenarioBook[scenario] ?? baseScenarios[scenario];
const priestCount = (roster) => (roster.role === 1 ? (scenarioRules(roster).priests ?? 0) : 0);
const isBoardingShip = (roster) => scenarioRules(roster).boarding && roster.role === 0;
const defaultSides = ['Нападающий', 'Защитник'];
const sidesFor = (roster) => scenarioRules(roster).sides || defaultSides;
const forbidsCavalry = (roster) =>
  isBoardingShip(roster) ||
  scenarioRules(roster).noHorse?.[roster.role] ||
  scenarioRules(roster).fields ||
  scenarioRules(roster).market;
const isConvoyAmbush = (roster) => scenarioRules(roster).cavalryRaid && !roster.role;
const needsConanDouble = (roster) => scenarioRules(roster).conan && roster.role === 1;

function factionOptions(roster) {
  const scenario = scenarioRules(roster);
  const choices = scenario.allowed?.[roster.role] ?? Object.keys(factionNames);
  const names = {};
  for (const faction of choices) {
    if (isConvoyAmbush(roster) && !unitProfiles(faction).warrior.horse) continue;
    names[faction] = factionNames[faction];
    if (scenario.sacrifice && faction === 'cel') {
      names[faction] = roster.role === 1 ? 'Скотты' : 'Ирландцы';
    }
  }
  return names;
}

function allowsUnit(roster, unit) {
  const scenario = scenarioRules(roster);
  if (scenario.fields || scenario.market) return ['warrior', 'chief'].includes(unit);
  return unit !== 'cat' || !forbidsCavalry(roster);
}

function availablePrices(roster, faction, unit) {
  const prices = basePrices(faction, unit),
    scenario = scenarioRules(roster);
  if (forbidsCavalry(roster)) delete prices.horse;
  if (scenario.fields)
    for (const key of ['flag', 'horn', 'dogs', 'armour', 'crossbow']) delete prices[key];
  if (scenario.market)
    for (const key of Object.keys(prices))
      if (!['base', 'knife', 'shield', 'spear'].includes(key)) delete prices[key];
  if (scenario.knight && roster.role) {
    delete prices.armour;
    delete prices.hand;
  }
  if (needsConanDouble(roster) && unit === 'chief') {
    delete prices.flag;
    delete prices.horn;
  }
  return prices;
}

function conanDouble(roster) {
  if (!needsConanDouble(roster)) return null;
  const chief = roster.rows.find((row) => row.unit === 'chief');
  if (!chief) return null;
  return { ...createUnit(roster.faction, 'warrior'), gear: [...chief.gear] };
}

const saxonIdol =
  'Деревянный идол · ПБ, 2 ОЗ. Поставьте вне обеих зон развёртывания. При уничтожении или возгорании проверьте дух саксов в конце хода.';

function factionExtras(roster) {
  return roster.faction === 'oldsax' || roster.rows.some((row) => row.faction === 'oldsax')
    ? [saxonIdol]
    : [];
}

function rosterExtras(roster, summary) {
  return [...factionExtras(roster), ...scenarioExtras(roster, summary)];
}

function scenarioExtras(roster, summary) {
  const scenario = scenarioRules(roster);
  const lines = [];
  if (scenario.ladders && !roster.role)
    lines.push('Доступно штурмовых лестниц — ' + Math.floor(summary.fighters / 5));
  if (scenario.conan) {
    const double = conanDouble(roster);
    if (double)
      lines.push('Двойник Конана · ' + unitCost(double) + ' зм · ' + describeUnit(double));
    if (!roster.role) lines.push('Вильгельм · 4 очка здоровья');
  }
  if (roster.role) {
    if (scenario.captives)
      lines.push(
        'Пленники конвоя · ' + Math.floor(summary.fighters / 3) + ' (один на троих бойцов)'
      );
    if (scenario.sacrifice) lines.push('Свинья Ванда · ЧБ, 2 очка здоровья, движение 6″');
    if (scenario.knight) lines.push('Белый рыцарь · ПБ, 4 очка здоровья, конь и одноручное оружие');
    if (scenario.market) lines.push('4 торговца · ББ, по 1 очку здоровья, без снаряжения');
    if (scenario.defenderExtras) lines.push(scenario.defenderExtras);
  }
  return lines;
}

function changeRosterSetting(roster, key, value) {
  roster[key] = value;
  if (key === 'scenario' && roster.scenario < 2) roster.role = 0;
  const scenario = scenarioRules(roster);
  if (key === 'scenario' || (key === 'role' && scenario.budgets)) {
    roster.budget = scenario.budgets?.[roster.role] ?? scenario.budget;
  }
  if (key !== 'faction') {
    roster.faction = scenario.preferred?.[roster.role] || roster.faction;
  }
  const choices = factionOptions(roster);
  if (!choices[roster.faction]) roster.faction = Object.keys(choices)[0];
}

// Совместимых бойцов оставляем даже при превышении нового бюджета.
// Смена основной фракции начинает набор заново, в том числе для наёмников.
function compatibleRows(previous, next) {
  if (previous.faction !== next.faction) return [];
  const rows = previous.rows.filter((row) => {
    if (!allowsUnit(next, row.unit)) return false;
    if (scenarioRules(next).fields && row.skills.length) return false;
    const available = availablePrices(next, row.faction, row.unit);
    return row.gear.every((key) => key in available);
  });
  // Сценарий может исключить вождя, который разрешал набирать союзников.
  if (next.faction === 'rom' && !hasFederates({ ...next, rows }))
    return rows.filter((row) => row.faction === 'rom');
  return rows;
}
