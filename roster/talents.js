const DOG_TRAINER_ID = 1;
const talents = [];
for (const page of [92, 93, 94, 't2', 't4', 't6']) {
  let talent;
  for (const line of pages[page]) {
    const match = line.match(/^#+(.+?) – (\d+) зм.*? – (.+)$/);
    if (match) {
      talent = { name: match[1], cost: +match[2], scope: match[3], page, body: [line] };
      talents.push(talent);
    } else if (talent && line) talent.body.push(line);
  }
}

// Таланты с ограничениями по фракции. Номера — позиции заголовков в книге с нуля.
const factionTalents = {
  cel: [DOG_TRAINER_ID, 8],
  bre: [8, 10],
  wal: [9],
  vik: [13],
  sax: [15, 17, 19],
  nor: [15, 17, 20],
  fra: [17],
  rus: [22],
  mag: [23],
  byz: [24],
};
const romeTalentIds = {};
for (const { key, name, cost, page, factions: origins, effect } of romeTalents) {
  const id = talents.length;
  romeTalentIds[key] = id;
  const scope = origins.map((origin) => factions[origin].name).join(', ');
  talents.push({
    name,
    cost,
    scope,
    page: 'r' + page,
    body: ['#' + name + ' – ' + cost + ' зм – ' + scope, effect],
  });
  for (const origin of origins) (factionTalents[origin] ??= []).push(id);
}
const PROVOCATIONS_ID = 6;
const isCommonTalent = (talentId) => talents[talentId].scope.startsWith('Все фракции');

function availableTalents(faction) {
  const specific = factionTalents[factionProfileKey(faction)] ?? [];
  return Array.from(talents.keys()).filter((talentId) => {
    if (talentId === PROVOCATIONS_ID) return !['nor', 'fra'].includes(faction);
    return isCommonTalent(talentId) || specific.includes(talentId);
  });
}

// Порядок отображения не меняет индексы талантов в сохранённых отрядах.

function talentGroups(faction) {
  const ids = availableTalents(faction);
  return [
    { title: 'Фракционные таланты', ids: ids.filter((talentId) => !isCommonTalent(talentId)) },
    { title: 'Общие таланты', ids: ids.filter(isCommonTalent) },
  ];
}
