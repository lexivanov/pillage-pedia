// Ошибки блокируют добавление бойца. Предупреждения допустимы, пока отряд не собран.
// Генератор возвращает только составы без ошибок и предупреждений.

function assessRoster(roster) {
  const { faction, rows } = roster,
    handlers = countDogHandlers(rows);
  let fighters = 0,
    cavalry = 0,
    shooters = 0,
    mercenaries = 0,
    chiefs = 0,
    flags = 0,
    horns = 0,
    carts = 0,
    total = 0;
  const skills = new Set(),
    errors = [],
    warnings = [];
  const scenario = scenarioRules(roster),
    double = conanDouble(roster);
  for (const row of double ? [...rows, double] : rows) {
    const quantity = row.quantity;
    if (scenarioBook[roster.scenario]) {
      const available = availablePrices(roster, row.faction, row.unit);
      if (!allowsUnit(roster, row.unit)) errors.push('Этот профиль недоступен в сценарии.');
      if (row.gear.some((key) => !(key in available)))
        errors.push('Снаряжение недоступно в этом сценарии.');
      if (scenario.fields && row.skills.length) errors.push('В ссоре на полях нет талантов.');
    }
    total += unitCost(row, handlers) * quantity;
    // Повозка оплачивается, но не входит в численность войска по FAQ.
    if (row.unit === 'cart') {
      carts += quantity;
      continue;
    }
    fighters += quantity;
    if (row.faction !== faction) mercenaries += quantity;
    if (row.unit === 'chief') chiefs += quantity;
    if (row.gear.includes('horse')) cavalry += quantity;
    else if (hasRangedWeapon(row)) shooters += quantity;
    if (row.gear.includes('flag')) flags += quantity;
    if (row.gear.includes('horn')) horns += quantity;
    for (const talentId of row.skills) {
      if (skills.has(talentId) || quantity > 1)
        errors.push('Каждый талант можно выбрать лишь один раз на армию.');
      skills.add(talentId);
    }
    const problem = equipmentError(row);
    if (problem) errors.push(problem);
  }
  const maxChiefs = Math.max(1, Math.floor(fighters / 20));
  const maxCavalry = forbidsCavalry(roster)
    ? 0
    : faction === 'mag'
      ? fighters
      : Math.ceil(fighters / 4);
  const maxShooters =
    faction === 'mag' ? fighters : Math.ceil(fighters / (faction === 'wal' ? 2 : 4));
  if (total > roster.budget) errors.push(`Бюджет превышен на ${total - roster.budget} зм.`);
  if (!chiefs) warnings.push('Добавьте вождя.');
  if (chiefs > maxChiefs)
    warnings.push(
      `Вождей: ${chiefs} из ${maxChiefs}. По одному на каждые полные 20 бойцов, минимум один.`
    );
  if (cavalry > maxCavalry)
    warnings.push(
      isBoardingShip(roster)
        ? 'На драккарах нет места для кавалерии.'
        : `Всадников: ${cavalry} из ${maxCavalry}.`
    );
  if (isBoardingShip(roster) && fighters - cavalry < 3)
    warnings.push('Для управления драккаром нужны хотя бы 3 пешие фигуры.');
  if (shooters > maxShooters) warnings.push(`Пеших стрелков: ${shooters} из ${maxShooters}.`);
  if (isConvoyAmbush(roster) && cavalry < 3)
    warnings.push('В засаде на обоз нужны минимум 3 всадника.');
  if (
    scenario.entourage &&
    rows.filter((row) => row.unit === 'warrior').reduce((count, row) => count + row.quantity, 0) < 2
  )
    warnings.push('У стола должны быть вождь и два воина.');
  if (scenario.haul && roster.role && fighters < 6)
    warnings.push('Для волока драккара нужно 6 фигур.');
  if (mercenaries > fighters / 2) warnings.push('Наёмники могут составлять до 50% войска.');
  if (flags > 1 || horns > 1 || carts > 1)
    errors.push('В армии допустимо по одному знамени, боевому рогу и повозке.');
  if (skills.has(DOG_TRAINER_ID) && !handlers)
    warnings.push('Для дрессировщика добавьте хозяина своры.');
  return {
    total,
    fighters,
    chiefs,
    cavalry,
    shooters,
    mercenaries,
    maxCavalry,
    maxShooters,
    errors,
    warnings,
    handlers,
    valid: !errors.length && !warnings.length,
  };
}

function unitInputError(roster, row) {
  if (!Number.isSafeInteger(row.quantity) || row.quantity < 1)
    return 'Введите целое количество от 1.';
  if (row.skills.length > 2) return 'Максимум два таланта.';
  if (isBoardingShip(roster) && row.gear.includes('horse')) return 'На борт нельзя взять коня.';
  return '';
}
