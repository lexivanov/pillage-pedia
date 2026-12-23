const units = {
  chief: 'Вождь',
  warrior: 'Воин',
  berserk: 'Берсерк',
  huscarl: 'Хускарл',
  healer: 'Лекарь',
  cart: 'Повозка снабжения',
  bek: 'Бёк',
  cat: 'Катафракт',
};
const equipment = {
  armour: 'Доспехи',
  shield: 'Щит',
  knife: 'Импровизированное оружие',
  spear: 'Копьё',
  hasta: 'Гаста',
  kontos: 'Контос',
  hand: 'Одноручное оружие',
  pair: 'Два одноручных оружия',
  axe: 'Датский топор',
  pike: 'Пика',
  sling: 'Праща',
  darts: 'Дротики',
  angon: 'Ангон',
  francisca: 'Франциска',
  plumbata: 'Плюмбата',
  bow: 'Лук',
  composite: 'Составной лук',
  crossbow: 'Арбалет',
  horse: 'Конь',
  flag: 'Знамя',
  horn: 'Боевой рог',
  dogs: 'Боевые псы',
};
const meleeWeapons = ['spear', 'hasta', 'kontos', 'hand', 'pair', 'axe', 'pike'],
  rangedWeapons = [
    'sling',
    'darts',
    'angon',
    'francisca',
    'plumbata',
    'bow',
    'composite',
    'crossbow',
  ];
function requiredGear(faction, unit) {
  if (unit === 'huscarl') return ['axe', 'hand', 'armour'];
  if (unit !== 'cat') return [];
  return faction === 'byz'
    ? ['shield', 'armour', 'spear', 'hand', 'horse']
    : ['armour', 'kontos', 'hand', 'horse'];
}
function equipmentName(faction, key) {
  if (faction === 'mag' && key === 'hand') return 'Сабля';
  if (faction === 'oldpict' && key === 'armour') return 'Кольчуга';
  return equipment[key];
}
const factionNames = Object.fromEntries(
  Object.entries(factions).map(([key, definition]) => [key, definition.name])
);
factionNames.cel = 'Ирландцы и скотты';
factionNames.pict = 'Пикты';
const factionProfileKey = (faction) => (faction === 'pict' ? 'cel' : faction);
const unitProfiles = (faction) => factions[factionProfileKey(faction)].profiles;

function basePrices(faction, unit) {
  const prices = { ...unitProfiles(faction)[unit] };
  if (faction === 'cel') delete prices.crossbow;
  return prices;
}
// В ростере faction задаёт основную армию, в строке — происхождение бойца.
// role — сторона сценария, skills — номера талантов, gear — ключи снаряжения.
const createRoster = () => ({ faction: 'vik', budget: 500, scenario: 0, role: 0, rows: [] });
const createUnit = (faction, unit) => ({
  faction,
  unit,
  gear: requiredGear(faction, unit),
  skills: [],
  quantity: 1,
});
// Гаста выбирается один раз как копьё, но учитывается и в лимите стрелков.
const hasRangedWeapon = (row) =>
  row.gear.some((key) => key === 'hasta' || rangedWeapons.includes(key));
function canShootMounted(faction, key) {
  if (['darts', 'angon', 'hasta', 'composite'].includes(key)) return true;
  return (faction === 'rom' && key === 'bow') || (faction === 'hun' && key === 'sling');
}
const hasLasso = (row) =>
  row.faction === 'hun' && ['chief', 'warrior'].includes(row.unit) && row.gear.includes('horse');
const canCombineWeapons = (row) => row.faction === 'mag' && ['chief', 'bek'].includes(row.unit);
const countDogHandlers = (rows) =>
  rows.reduce((sum, row) => sum + (row.gear.includes('dogs') ? row.quantity : 0), 0);
// Стоимость одной фигуры. Только «Дрессировщик Собак» оплачивается за каждую свору.

function unitCost(row, handlers = 0) {
  const prices = basePrices(row.faction, row.unit);
  return (
    prices.base +
    row.gear.reduce((sum, key) => sum + prices[key], 0) +
    row.skills.reduce(
      (sum, talentId) =>
        sum + talents[talentId].cost * (talentId === DOG_TRAINER_ID ? handlers : 1),
      0
    )
  );
}

function describeUnit(row) {
  const items = row.gear.map((key) => equipmentName(row.faction, key));
  if (row.unit !== 'cart' && !row.gear.some((key) => meleeWeapons.includes(key)))
    items.unshift(equipment.knife);
  return [...items, ...row.skills.map((talentId) => talents[talentId].name)].join(', ');
}

function equipmentError(row) {
  const has = (key) => row.gear.includes(key),
    allowsCombination = canCombineWeapons(row);
  if (row.skills.includes(romeTalentIds.magicSword) && !has('hand'))
    return 'Для таланта «Волшебный Меч» купите вождю одноручное оружие.';
  if (has('hasta') && row.gear.some((key) => rangedWeapons.includes(key)))
    return 'Гаста уже служит метательным оружием. Уберите другое оружие дальнего боя.';
  if (
    hasRangedWeapon(row) &&
    !has('francisca') &&
    (has('axe') ||
      has('pair') ||
      has('pike') ||
      (has('spear') && !(allowsCombination && has('composite'))))
  )
    return 'Стрелок может взять только базовое оружие ближнего боя. Исключение — Бёк с составным луком.';
  if (has('pair') && has('shield'))
    return 'Чтобы сражаться двумя одноручными оружиями, нужны обе руки. Снимите щит.';
  if ((has('flag') || has('horn')) && (has('axe') || hasRangedWeapon(row)))
    return 'Для знамени или рога нужно убрать датский топор и оружие дальнего боя.';
  if (has('dogs') && (has('armour') || has('shield') || has('axe') || hasRangedWeapon(row)))
    return 'Хозяину своры нужны ББ и импровизированное оружие, копьё или одноручное оружие.';
  return '';
}

function canHire(faction, origin, unit) {
  return (
    origin === faction ||
    (faction === 'rom' && origin !== 'free' && unit !== 'chief') ||
    (faction === 'byz' && origin !== 'free' && !['chief', 'cart'].includes(unit))
  );
}

// При импорте порядок строк произволен. Проверяем талант и число союзников по всему составу.
function federateOrigin(roster) {
  return roster.rows.find((row) => row.faction !== roster.faction)?.faction;
}
function hasFederates(roster) {
  return (
    roster.faction === 'rom' &&
    roster.rows.some((row) => row.unit === 'chief' && row.skills.includes(romeTalentIds.federates))
  );
}
function recruitmentOrigins(roster) {
  const { faction } = roster;
  if (faction === 'byz') return Object.keys(factionNames).filter((key) => key !== 'free');
  if (!hasFederates(roster)) return [faction];
  const ally = federateOrigin(roster);
  return ally ? [faction, ally] : Object.keys(factionNames).filter((key) => key !== 'free');
}
