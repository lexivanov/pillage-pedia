// Таблицы основной книги, стр. 26, 44, 49. Столбцы попадания — ББ, ЧБ, ПБ.
// Выстрелы — с места, после движения до половины включительно, свыше половины.
const armourClasses = ['ББ', 'ЧБ', 'ПБ'];
const footMovement = [8, 7, 6];
const mountedMovement = [14, 14, 12];
const weaponTable = {
  bare: { hits: [8, 9, 9] },
  knife: { hits: [5, 6, 6] },
  spear: { hits: [4, 5, 5] },
  hand: { hits: [3, 4, 4] },
  axe: { hits: [2, 3, 3], piercing: true },
  sling: { hits: [6, 6, 6], range: 15, shots: [2, 1, 1] },
  darts: { hits: [4, 5, 5], range: 6, shots: [1, 1, 1] },
  bow: { hits: [4, 5, 5], range: 20, shots: [2, 1, 0] },
  crossbow: { hits: [3, 4, 4], range: 20, shots: [1, 0, 0], piercing: true },
};
// «Восток», стр. 2, 4, 6. Для пики нет своей строки, допущение указано и в интерфейсе.
weaponTable.pair = weaponTable.hand;
weaponTable.composite = { ...weaponTable.bow, range: 30 };
weaponTable.pike = { ...weaponTable.spear, piercing: true };

function modifier(label, delta) {
  return { label, delta };
}
function talentModifier(id, delta) {
  return modifier(talents[id].name, delta);
}
function combatStat(base, ...changes) {
  const modifiers = changes.filter(Boolean);
  const value = modifiers.reduce((sum, change) => sum + change.delta, base);
  return { base, modifiers, value };
}
// Меняется порог. Например, штраф −1 к броску повышает порог на 1.
function rollTarget(base, ...changes) {
  const target = combatStat(base, ...changes);
  target.value = Math.min(9, Math.max(2, target.value));
  return target;
}

function armyEffects(roster) {
  const skills = new Set(roster.rows.flatMap((row) => row.skills));
  return {
    skills,
    cart: roster.rows.some((row) => row.unit === 'cart'),
    initiative: combatStat(0, skills.has(18) && talentModifier(18, 1)),
    wallSize: combatStat(5, skills.has(16) && talentModifier(16, -1)),
    dogs: combatStat(3, skills.has(DOG_TRAINER_ID) && talentModifier(DOG_TRAINER_ID, 1)),
    william: Boolean(scenarioRules(roster).conan && !roster.role),
  };
}

function weaponProfile(key, row, army, options = {}) {
  const mounted = row.gear.includes('horse') && !options.dismounted;
  const weapon = weaponTable[key];
  const mountedAxe = key === 'axe' && mounted;
  const sabre = key === 'hand' && row.faction === 'mag';
  const hits = weapon.hits.map((base, index) =>
    rollTarget(
      base,
      mountedAxe && modifier('Верхом как одноручное оружие', weaponTable.hand.hits[index] - base),
      sabre &&
        (index === 2 || (index === 1 && !options.shieldOnly)) &&
        modifier('Сабля против доспехов', 1),
      options.cavalry && key !== 'spear' && modifier('Цель верхом', weapon.range ? -1 : 1),
      options.vikings && row.skills.includes(17) && talentModifier(17, -1),
      options.support && !weapon.range && modifier('Вражеская поддержка копьём', 1)
    )
  );
  const piercing = weapon.piercing && !mountedAxe;
  const enemyDefence =
    row.unit === 'berserk'
      ? null
      : armourClasses.map((_, level) =>
          rollTarget(6 - level, piercing && modifier(equipmentName(row.faction, key), 1))
        );
  const result = {
    key,
    hits,
    sabre,
    mountedAxe,
    enemyDefence,
    shieldOnly: options.shieldOnly,
    name: key === 'bare' ? 'Голые руки' : equipmentName(row.faction, key),
  };
  if (!weapon.range) return result;
  const supplied = key === 'darts' && army.cart;
  return {
    ...result,
    range: combatStat(weapon.range, army.skills.has(7) && talentModifier(7, 2)),
    shots: weapon.shots.map((base) =>
      combatStat(base, supplied && modifier('Активная повозка снабжения', 1))
    ),
    supplied,
    blocked: mounted && !['darts', 'composite'].includes(key),
  };
}

function armourLevel(row, useShield = true) {
  if (row.unit === 'knight') return 2;
  return Number(row.gear.includes('armour')) + Number(useShield && row.gear.includes('shield'));
}

// В таблице уже учтена броня. Показываем разницу с ББ как один штраф за класс.
function armourMovementModifier(row, distances) {
  const level = armourLevel(row);
  const delta = distances[level] - distances[0];
  if (!delta) return null;

  let source = 'Доспехи и щит (ПБ)';
  if (row.unit === 'knight') source = 'Полная броня рыцаря (ПБ)';
  else if (level === 1) source = row.gear.includes('armour') ? 'Доспехи (ЧБ)' : 'Щит (ЧБ)';
  return modifier(source, delta);
}

function combatProfile(row, army, options = {}) {
  const has = (key) => row.gear.includes(key);
  const chief = row.unit === 'chief';
  const berserk = row.unit === 'berserk';
  const mushrooms = berserk && options.mushrooms;
  const mounted = has('horse') && !options.dismounted;
  const hungarianFoot = row.faction === 'mag' && !mounted;
  const footPenalty = hungarianFoot && modifier('Пеший мадьяр', 1);
  const { skills } = army;
  const retreatTalent = mounted ? 10 : 8;
  const distances = mounted ? mountedMovement : footMovement;
  const movement = combatStat(
    distances[0],
    armourMovementModifier(row, distances),
    hungarianFoot && modifier('Пеший мадьяр', -1)
  );
  const charge = combatStat(
    movement.base,
    ...movement.modifiers,
    skills.has(11) && talentModifier(11, 1)
  );
  const health = combatStat(
    row.unit === 'knight' ? 4 : chief ? 3 : berserk ? 2 : 1,
    chief && army.william && modifier('Вильгельм Бастард', 1),
    chief && row.skills.includes(2) && talentModifier(2, 1)
  );
  const attacks = combatStat(
    chief ? 2 : 1,
    has('pair') && modifier(equipment.pair, 1),
    mushrooms && modifier('Галлюциногенные грибы', 1)
  );
  const morale = chief || mushrooms || has('flag') ? null : rollTarget(2, footPenalty);
  const retreat = rollTarget(4, skills.has(retreatTalent) && talentModifier(retreatTalent, -1));
  const fire = [6, 4].map((base) => rollTarget(base, skills.has(21) && talentModifier(21, -1)));
  const horseArmour = combatStat(
    0,
    row.unit === 'cat' ? modifier('Конь катафракта', 2) : skills.has(20) && talentModifier(20, 1)
  );
  const horseDefence = rollTarget(
    6,
    ...horseArmour.modifiers.map(({ label, delta }) => modifier(label, -delta))
  );

  function defence(useShield, melee, raised = false) {
    const level = armourLevel(row, useShield);
    const target = rollTarget(
      6 - level,
      ...['flag', 'pike', 'pair'].filter(has).map((key) => modifier(equipment[key], 1)),
      melee && footPenalty,
      melee && options.outnumbered && modifier('Против нескольких врагов', 1),
      raised && modifier('Поднятый щит', -1)
    );
    return { level, target };
  }
  const weapons = row.gear.filter((key) => meleeWeapons.includes(key));
  if (!weapons.length) weapons.push(row.unit === 'merchant' ? 'bare' : 'knife');
  const melee = weapons.map((key) => ({
    ...weaponProfile(key, row, army, options),
    defence: defence(key !== 'axe', true),
  }));
  const ranged = row.gear
    .filter((key) => rangedWeapons.includes(key))
    .map((key) => weaponProfile(key, row, army, options));
  return {
    mounted,
    mushrooms,
    obstacle: rollTarget(4, skills.has(3) && talentModifier(3, -1)),
    health,
    attacks,
    movement,
    charge,
    morale,
    retreat,
    fire,
    horseArmour,
    horseDefence,
    melee,
    ranged,
    shootingDefence: defence(!ranged.length, false),
    raisedShield: !mounted && has('shield') ? defence(true, true, true) : null,
    afterShot: defence(false, true),
  };
}
