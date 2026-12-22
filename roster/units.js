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
  hand: 'Одноручное оружие',
  pair: 'Два одноручных оружия',
  axe: 'Датский топор',
  pike: 'Пика',
  sling: 'Праща',
  darts: 'Дротики',
  bow: 'Лук',
  composite: 'Составной лук',
  crossbow: 'Арбалет',
  horse: 'Конь',
  flag: 'Знамя',
  horn: 'Боевой рог',
  dogs: 'Боевые псы',
};
const meleeWeapons = ['spear', 'hand', 'pair', 'axe', 'pike'],
  rangedWeapons = ['sling', 'darts', 'bow', 'composite', 'crossbow'];
const requiredEquipment = {
  huscarl: ['axe', 'hand', 'armour'],
  cat: ['shield', 'armour', 'spear', 'hand', 'horse'],
};
const equipmentName = (faction, key) =>
  faction === 'mag' && key === 'hand' ? 'Сабля' : equipment[key];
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
  gear: [...(requiredEquipment[unit] || [])],
  skills: [],
  quantity: 1,
});
const hasRangedWeapon = (row) => row.gear.some((key) => rangedWeapons.includes(key));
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
  if (
    hasRangedWeapon(row) &&
    (has('axe') ||
      has('pair') ||
      has('pike') ||
      (has('spear') && !(allowsCombination && has('composite'))))
  )
    return 'Стрелок может взять только базовое оружие ближнего боя. Исключение — Бёк с составным луком.';
  if (has('pair') && has('shield')) return 'Чтобы сражаться двумя одноручными оружиями, нужны обе руки. Снимите щит.';
  if ((has('flag') || has('horn')) && (has('axe') || hasRangedWeapon(row)))
    return 'Для знамени или рога нужно убрать датский топор и оружие дальнего боя.';
  if (has('dogs') && (has('armour') || has('shield') || has('axe') || hasRangedWeapon(row)))
    return 'Хозяину своры нужны ББ и импровизированное оружие, копьё или одноручное оружие.';
  return '';
}

function canHire(faction, origin, unit) {
  return (
    origin === faction ||
    (faction === 'byz' && origin !== 'free' && !['chief', 'cart'].includes(unit))
  );
}
