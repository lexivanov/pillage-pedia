// Страницы в pages.js соответствуют номерам листов PDF. В книге нумерация начинается с третьего листа.
const sections = [],
  rules = {};

function section(id, title, icon) {
  sections.push({ id, title, icon, items: [] });
}

function rule(id, title, source, links, body, end = source) {
  const group = sections.at(-1);
  const item = {
    id,
    title,
    source,
    end,
    links: links.split(' '),
    body: body.filter(Boolean),
    group,
  };
  group.items.push(item);
  rules[id] = item;
  return item;
}

const pageLines = (pageNumber, start = 0, end) => pages[pageNumber].slice(start, end);

section('basics', 'Основы игры', 'book');
rule('setup', 'Подготовка к игре', 19, 'supplies army turn', [
  'Перед началом партии выберите сценарий и договоритесь, сколько золота каждая сторона потратит на войско.',
  '1|Выберите сценарий.|В разделе [scenariosIntro|«Сценарии»] описаны цели, состав армий и начальная расстановка. Можно придумать свой сценарий.',
  '2|Наберите войска.|Выберите [types|фракцию] и соберите отряд в пределах бюджета. Стоимость бойцов и снаряжения указана в [army|правилах набора армии].',
  '3|Расставьте фигуры.|Следуйте схеме развёртывания. Обычно первым выставляет войска игрок, выигравший [initiative|инициативу].',
  '4|Начните сражение.|Разыграйте все пять фаз [turn|игрового хода] по порядку.',
  '5|Определите победителя.|Когда выполнено условие завершения сценария, сравните результаты сторон. В [scenario1|генеральном сражении] побеждает тот, кто нанёс больше потерь.',
]);
rule(
  'supplies',
  'Игровые принадлежности',
  16,
  'figures dice battle',
  [...pages[16], ...pages[17]],
  17
);
rule('figures', 'Фигуры и снаряжение', 20, 'armour types chief', [
  ...pageLines(20, 0, 10),
  ...pageLines(20, 15),
]);
rule(
  'health',
  'Очки здоровья, атаки и потери',
  20,
  'hit morale chief',
  [...pageLines(20, 10, 15), ...pageLines(21, 0, 5)],
  21
);
rule('distance', 'Измерение расстояний', 21, 'sight charge', pageLines(21, 6));
rule('sight', 'Линия видимости и сектор обзора', 22, 'shoot charge buildings', pageLines(22, 1));
rule('dice', 'Броски кубиков и перебросы', 23, 'hit initiative', pageLines(23, 1));
rule('types', 'Типы войск и фракции', 24, 'army cavalry vik', pageLines(24, 1));

section('round', 'Игровой ход', 'hour');
rule('turn', 'Последовательность фаз', 26, 'initiative move shoot melee fire', pageLines(26, 1));
rule('initiative', 'Фаза инициативы', 27, 'turn multi melee', pages[27]);
rule('multi', 'Игра с несколькими сторонами', 105, 'initiative crowd', pageLines(105, 1));

section('movement', 'Движение', 'boot');
rule(
  'move',
  'Фаза движения',
  28,
  'armour terrain charge',
  [...pageLines(28, 0, 4), ...pageLines(29, 1)],
  29
);
rule('armour', 'Класс брони и дальность движения', 28, 'hit cavalry', pageLines(28, 5));
rule(
  'terrain',
  'Местность и трудные участки',
  30,
  'obstacles weather',
  [...pageLines(30, 1), ...pages[31]],
  31
);
rule(
  'obstacles',
  'Препятствия, узкие проходы и дороги',
  32,
  'terrain charge cavalry',
  [...pageLines(32, 1), ...pages[33]],
  33
);
rule(
  'charge',
  'Рывок',
  34,
  'react sight melee',
  [...pageLines(34, 1, 6), ...pageLines(34, 7), ...pages[35]],
  35
);
rule(
  'react',
  'Реакции на рывок',
  36,
  'charge shoot carry',
  [...pageLines(36, 1), ...pages[37]],
  37
);
rule(
  'climb',
  'Прыжки, лазание и плавание',
  38,
  'obstacles ships',
  [...pageLines(38, 1), ...pages[39]],
  39
);

section('ranged', 'Стрельба', 'bow');
rule(
  'shoot',
  'Фаза стрельбы',
  44,
  'shootTable shootingMove sight',
  [...pageLines(44, 0, 13), ...pageLines(44, 16), ...pages[45], ...pageLines(46, 0, 6)],
  46
);
rule(
  'shootTable',
  'Дальность и попадания при стрельбе',
  46,
  'hit shoot shootingMove',
  pageLines(46, 7)
);
rule('shootingMove', 'Движение и стрельба', 47, 'shoot horseBow cart', pageLines(47, 1, 11));
rule('volley', 'Залповый огонь', 47, 'shoot horseBow', pageLines(47, 12));
rule('shootSpecial', 'Стрельба в бою и с высоты', 48, 'shoot melee weapons', pageLines(48, 1));

section('combat', 'Ближний бой', 'swords');
rule(
  'melee',
  'Порядок ближнего боя',
  50,
  'meleeTable hit crowd',
  [...pageLines(50, 0, 9), ...pageLines(51, 1, 14)],
  51
);
rule('meleeTable', 'Попадания в ближнем бою', 51, 'axe spear hit', pageLines(51, 14));
rule('hit', 'Броски на попадание и защиту', 42, 'dice meleeTable shootTable', pages[42]);
rule('weapons', 'Оружие ближнего боя', 50, 'axe spear shootSpecial', pageLines(50, 10));
rule('axe', 'Датские топоры и поднятие щитов', 52, 'huscarl wall rus', pageLines(52, 1));
rule('spear', 'Копья и поддержка', 53, 'wall byz', pageLines(53, 1));
rule('slope', 'Оборона препятствий и бой на склоне', 54, 'obstacles push', pageLines(54, 1));
rule('push', 'Отбрасывание противника', 55, 'crowd armour', pageLines(55, 1));
rule(
  'crowd',
  'Бой с несколькими противниками',
  56,
  'charge spear push',
  [...pageLines(56, 1), ...pages[57]],
  57
);

section('mounted', 'Кавалерия', 'horse');
rule('cavalry', 'Движение и рывок кавалерии', 58, 'armour obstacles charge', pages[58]);
rule('horseBow', 'Кавалерия и стрельба', 59, 'shoot mag byz', pageLines(59, 1));
rule(
  'horseFight',
  'Ближний бой и спешивание',
  60,
  'spear axe cavalry',
  [...pageLines(60, 1), ...pages[61]],
  61
);

section('flame', 'Огонь', 'fire');
rule('fire', 'Фаза огня и поджог', 62, 'torch spread', pages[62]);
rule('torch', 'Факелы', 63, 'fire cavalry', pageLines(63, 1));
rule(
  'spread',
  'Распространение огня и урон',
  64,
  'fire buildings',
  [...pageLines(64, 1), ...pages[65]],
  65
);

section('advanced', 'Особые правила', 'shield');
rule('morale', 'Боевой дух', 67, 'chief flag berserk', pages[67]);
rule('wall', 'Стена щитов', 84, 'spear axe rus', [...pages[84], ...pages[85]], 85);
rule(
  'ships',
  'Корабли и морские сражения',
  86,
  'climb scenario4',
  [...pages[86], ...pages[87]],
  87
);
rule('weather', 'Погода', 88, 'terrain shootTable types', pages[88]);

section('loot', 'Грабёж и постройки', 'chest');
rule('plunder', 'Добыча и её сбор', 68, 'searchLoot carry prisoners', pages[68]);
rule('searchLoot', 'Поиск добычи', 69, 'plunder buildings', pageLines(69, 1));
rule('carry', 'Перенос и передача добычи', 70, 'plunder react', pageLines(70, 1));
rule('prisoners', 'Пленники и стоимость добычи', 71, 'carry scenario4', pageLines(71, 1));
rule(
  'buildings',
  'Вход, выход и бой в постройке',
  72,
  'inside specialBuildings',
  [...pages[72], ...pages[73]],
  73
);
rule('inside', 'Перемещение и стрельба в постройке', 74, 'buildings sight', pageLines(74, 1));
rule(
  'specialBuildings',
  'Особые постройки',
  75,
  'buildings fire',
  [...pages[75], ...pages[76]],
  76
);

section('characters', 'Особые персонажи', 'crown');
rule('chief', 'Вождь', 77, 'talents army morale', pages[77]);
rule('berserk', 'Берсерк', 78, 'morale vik rus', pageLines(78, 1));
rule('huscarl', 'Хускарл', 79, 'axe sax', pageLines(79, 1, 11));
rule('healer', 'Лекарь', 79, 'health hit', pageLines(79, 12));
rule('cart', 'Повозка снабжения', 80, 'shootingMove army', pageLines(80, 1));
rule('bek', 'Бёк', 'e4', 'mag horseBow', pageLines('e4', 18));
rule('cat', 'Катафракт Византии', 'e6', 'byz horseFight', pageLines('e6', 14));

section('gear', 'Особое снаряжение', 'flag');
rule('flag', 'Знамя', 81, 'horn morale dice', pageLines(81, 0, 10));
rule('horn', 'Боевой рог', 81, 'flag move', pageLines(81, 11));
rule(
  'dogs',
  'Боевые псы и хозяин своры',
  82,
  'talents spear cel',
  [...pageLines(82, 1), ...pages[83]],
  83
);

section('recruit', 'Набор армии', 'users');
rule(
  'army',
  'Формирование и стоимость армии',
  90,
  'limits talents types',
  [...pageLines(90, 1), ...pageLines(91, 0, 8), '[rosters|Открыть раздел «Мои отряды»]'],
  91
);
rule('limits', 'Ограничения при наборе', 91, 'chief cart wal mag', pageLines(91, 9));

section('leaderSkills', 'Таланты вождя', 'crown');
const talentFactions = Object.keys(factions).filter((faction) => faction !== 'free');
const talentArticleId = (faction) => 'talents-' + faction;
rule('talents', 'Выбор талантов', 92, 'chief army', [
  ...pageLines(92, 0, 2),
  '#Фракционные таланты',
  talentFactions
    .map((faction) => `[${talentArticleId(faction)}|${factions[faction].name}]`)
    .join(' · '),
  '[commonTalents|Общие таланты]',
]);
for (const faction of talentFactions) {
  const ids = talentGroups(faction)[0].ids;
  const source = romeFactions[faction] ? 'r' + (factions[faction].page - 1) : talents[ids[0]].page;
  rule(
    talentArticleId(faction),
    factions[faction].name,
    typeof source === 'number' ? source : source.replace('t', 'e'),
    faction + ' commonTalents chief' + (romeFactions[faction] ? ' romeTalents' : ''),
    ids.flatMap((index) => talents[index].body)
  );
}
rule(
  'commonTalents',
  'Общие таланты',
  92,
  'talents chief',
  talentGroups('free')[1].ids.flatMap((index) => talents[index].body),
  94
);

section('armies', 'Фракции', 'helmet');
const traits = {
  vik: 'Викинги (скандинавы) игнорируют все штрафы к боевому духу. Их боевой дух можно сломить только при выпадении 1.',
  sax: 'Англосаксы игнорируют туман, кроме снижения дальности стрельбы из луков.',
  nor: 'Нормандцы игнорируют эффекты проливного дождя.',
  cel: 'Ирландцы, скотты и пикты игнорируют сильный ветер и не могут формировать стену щитов. Только пиктам доступен арбалет.',
  fra: 'Франки Каролингов могут нанимать конных воинов, арбалетчиков и повозку снабжения.',
  bre: 'Бретонцы игнорируют сильный ветер и проливной дождь, но не могут формировать стену щитов.',
  wal: 'Валлийцы игнорируют проливной дождь и сильный ветер. Доля пеших стрелков повышена до 50%.',
  free: 'Универсальные цены применяют по соглашению игроков, если они играют без системы фракций. Это отдельный способ собрать войско.',
  rus: 'Русь и варяги невосприимчивы к эффектам снега.',
  mag: 'Мадьяры заменяют одноручное оружие саблями, а обычный лук — составным.',
  byz: 'Византийцы могут набирать до половины армии из других фракций. Их вождь всегда византиец.',
};
for (const [id, definition] of Object.entries(factions)) {
  if (romeFactions[id]) {
    const { name, page, trait, history, rules: special, links } = definition;
    traits[id] = trait;
    rule(
      id,
      name,
      'r' + (page - 1),
      'romeIntro ' + talentArticleId(id) + ' ' + links,
      [trait, history, ...special, '[recruit-' + id + '|Собрать отряд этой фракции]'],
      'r' + page
    );
    continue;
  }
  const isEastern = definition.page < 10,
    sourcePage = isEastern ? 'e' + (definition.page - 1) : definition.page;
  const text = isEastern ? [...pages[sourcePage], ...pages['t' + (definition.page - 1)]] : [];
  rule(
    id,
    definition.name,
    sourcePage,
    'limits ' + (id === 'free' ? 'commonTalents' : talentArticleId(id)) + ' weather',
    [traits[id], ...text, `[recruit-${id}|Собрать отряд этой фракции]`],
    isEastern ? 'e' + definition.page : sourcePage
  );
}

section('sheep-hives', 'Овцы и ульи', 'hive');
rule('sheep', 'Отары овец', 's1', 'scenario12 move terrain hives', [
  'Испуганные боем овцы хаотично перемещаются по полю. Для каждой отары возьмите готовую модель или сделайте свою на овальной подставке примерно 4″ × 5″.',
  '#Движение отары',
  'В начале своей [move|фазы движения], прежде чем передвигать свои фигуры, переместите каждую отару на столе. Для каждой отдельно бросьте 1d6 и кубик разброса.',
  '• Стрелка указывает направление движения. Переместите отару на столько дюймов, сколько выпало на 1d6.',
  '• Если выпал символ «попадания», выберите направление сами. Расстояние по-прежнему определяет 1d6.',
  '#Препятствия и край стола',
  'Отара останавливается при касании [obstacles|препятствия]. Обычные фигуры её не останавливают. Отара может заходить в труднопроходимую местность и двигаться по ней без штрафов.',
  '[dogs|Боевые псы] останавливают отару как препятствие. На самих псов эффекты отары не действуют.',
  'Как только отара касается края стола, уберите её из игры.',
  '#Контакт с отарой',
  'Фигура в контакте с отарой или внутри неё сразу получает 1d6 атак [meleeTable|«голыми руками»]. Против этих атак разрешены [hit|броски на защиту].',
  'Если фигура полностью или частично внутри отары, она может двигаться только кратчайшим путём наружу. Остановите её в контакте с внешним краем отары. На этом фаза движения для этой фигуры завершается.',
  'Фигура внутри отары не может объявлять [charge|рывок]. Объявлять рывок на неё тоже нельзя. При [shoot|стрельбе] через отару она считается препятствием.',
  '#Кавалерия',
  'Если кавалерийская фигура находится внутри отары, все попадания от овец получает конь. Если всадник лишился коня, разыграйте [horseFight|падение] по обычным правилам. В свою следующую фазу движения всадник может выйти из отары через ближайший край.',
  '#Добыча',
  'Отару нельзя взять под контроль. Она не считается [plunder|добычей], если сценарий не указывает иное.',
]);
rule('hives', 'Ульи и разозлённые пчёлы', 's2', 'scenario13 shoot melee sheep', [
  'По желанию игроков это правило действует для каждого улья на столе.',
  '1|Атакуйте улей.|Фигура может выстрелить в улей или ударить его в ближнем бою. Попадание автоматическое.',
  '2|Проверьте всех в пределах 6″.|При каждом попадании сразу бросьте 1d6 за каждую фигуру, которая хотя бы частично находится в пределах 6″ от улья. Проверку проходят и участники ближнего боя.',
  '3|Разыграйте результат.|На 1 или 2 фигура убегает с поля боя, преследуемая роем.',
  'После всех проверок пчёлы успокаиваются до следующего попадания в улей.',
]);

section('games', 'Сценарии', 'map');
rule('scenariosIntro', 'Как устроен сценарий', 107, 'battle army setup', pageLines(107, 1));
rule('battle', 'Бюджет, размер поля и развёртывание', 106, 'army initiative', pages[106]);

// Индекс сценария входит в ссылку и сохранённый отряд. 0 — свободная игра.
const baseScenarios = [
  {
    title: 'Свободная игра',
    budget: 500,
    hint: 'Выберите любой бюджет в золотых монетах. Средняя партия — 500 зм.',
  },
  {
    title: 'Генеральное сражение',
    budget: 500,
    links: 'battle morale',
    hint: 'Одинаковый бюджет обеих армий. Побеждает сторона, нанёсшая больше потерь за 8 ходов.',
  },
  {
    title: 'Грабёж!',
    budget: 600,
    links: 'plunder fire',
    hint: [
      'Разместите четверть фигур в пределах 6″ от центра деревни.',
      'Захватите не менее 10 единиц добычи за 10 ходов.',
    ],
  },
  {
    title: 'Резня в день святого Брайса',
    budget: 600,
    links: 'fire buildings',
    allowed: [['sax'], ['vik']],
    hint: [
      'Даны защищают церковь 8 ходов. Проверок боевого духа нет.',
      'Англосаксы должны поджечь церковь за 8 ходов. В начале выставьте половину армии.',
    ],
  },
  {
    title: 'Высадка',
    budget: 600,
    links: 'ships prisoners',
    preferred: ['vik', 'bre'],
    boarding: true,
    hint: [
      'Бретонцы защищают монастырь. Фракцию можно заменить.',
      'Доставьте 5 единиц добычи на драккары. На борту только пешие, минимум трое на корабль. Фракцию можно заменить.',
    ],
  },
  {
    title: 'Паломничество',
    budget: 500,
    links: 'plunder terrain',
    priests: 3,
    hint: [
      'Три священника добавлены сверх бюджета. У одного из них реликвия.',
      'До половины фигур можно спрятать в засаде в лесу.',
    ],
  },
];

const scenarios = baseScenarios.map((entry) => entry.title);
for (let index = 1; index < baseScenarios.length; index++) {
  const pageNumber = 106 + index * 2;
  const { title, links } = baseScenarios[index];
  rule(
    'scenario' + index,
    index + '. ' + title,
    pageNumber,
    links,
    [...pages[pageNumber], ...pages[pageNumber + 1]],
    pageNumber + 1
  );
}
