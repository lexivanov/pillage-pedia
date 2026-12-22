// Набор из совместимых комплектов. Оставляем запас для минимального экипажа,
// остаток бюджета распределяем между обычными воинами и доступными улучшениями.

function generateRoster(roster, random = Math.random) {
  const rows = [],
    faction = roster.faction;
  const remainingBudget = () => roster.budget - assessRoster({ ...roster, rows }).total;
  function tryAddUnit(unit, gear = []) {
    const row = createUnit(faction, unit),
      prices = availablePrices(roster, faction, unit);
    if (!prices.base || gear.some((key) => !(key in prices))) return false;
    row.gear.push(...gear);
    if (unitCost(row) > remainingBudget()) return false;
    rows.push(row);
    const summary = assessRoster({ ...roster, rows });
    if (summary.cavalry > summary.maxCavalry || summary.shooters > summary.maxShooters) {
      rows.pop();
      return false;
    }
    return true;
  }
  if (!factionOptions(roster)[faction] || roster.budget < minimumBudget(roster)) return null;
  // Обязательное ядро отряда. Золото на двойника Конана учтено в assessRoster.
  const chief = createUnit(faction, 'chief'),
    prices = availablePrices(roster, faction, 'chief');
  rows.push(chief);
  for (let i = 0; i < minimumWarriors(roster); i++) rows.push(createUnit(faction, 'warrior'));
  if (isConvoyAmbush(roster)) for (const row of rows.slice(0, 3)) row.gear.push('horse');
  const upgrades = ['hand', 'shield', 'armour'];
  if (faction === 'mag') upgrades.push('horse', 'composite');
  for (const key of upgrades) {
    if (prices[key] == null || chief.gear.includes(key)) continue;
    chief.gear.push(key);
    if (remainingBudget() < 0) chief.gear.pop();
  }
  const equipmentSets = [
    ['spear', 'shield'],
    ['hand', 'armour'],
    ['bow'],
    ['axe'],
    ['horse', 'spear'],
    ['composite'],
    ['hand', 'shield'],
    ['darts'],
    ['spear'],
    ['hand'],
    [],
  ];
  if (faction === 'mag')
    equipmentSets.unshift(['horse', 'composite'], ['horse', 'spear', 'shield'], ['horse', 'hand']);
  const specialists = Object.keys(unitProfiles(faction)).filter(
    (unit) => allowsUnit(roster, unit) && !['chief', 'warrior', 'cart'].includes(unit)
  );
  // Ограничиваем число случайных подборов. Оставшихся воинов добавляем одной строкой.
  const maxAttempts = 120;
  const warriorPrice = unitProfiles(faction).warrior.base;
  for (let attempt = 0; attempt < maxAttempts && remainingBudget() >= warriorPrice; attempt++) {
    if (attempt === 3 && specialists.some((unit) => tryAddUnit(unit))) continue;
    const startIndex = Math.floor(random() * (faction === 'mag' ? 4 : 8));
    equipmentSets.slice(startIndex).some((gear) => tryAddUnit('warrior', gear));
  }
  if (remainingBudget() >= warriorPrice) {
    const row = createUnit(faction, 'warrior');
    row.quantity = Math.floor(remainingBudget() / warriorPrice);
    rows.push(row);
  }
  // Оставшееся золото тратим только на улучшения, разрешённые правилами.
  for (const row of rows) {
    const available = availablePrices(roster, faction, row.unit);
    for (const key of ['armour', 'shield', 'horn', 'flag']) {
      const price = available[key];
      if (!price || price * row.quantity > remainingBudget() || row.gear.includes(key)) continue;
      row.gear.push(key);
      if (!assessRoster({ ...roster, rows }).valid) row.gear.pop();
    }
  }
  const grouped = groupGeneratedUnits(rows);
  return assessRoster({ ...roster, rows: grouped }).valid ? grouped : null;
}

// Автосборка создаёт бойцов одной фракции без талантов.

function groupGeneratedUnits(rows) {
  const grouped = [];
  for (const row of rows) {
    const same = grouped.find(
      (candidate) => candidate.unit === row.unit && candidate.gear.join() === row.gear.join()
    );
    if (same) same.quantity += row.quantity;
    else grouped.push(row);
  }
  return grouped;
}
