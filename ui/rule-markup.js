const normalizeText = (text) => text.toLowerCase().replaceAll('ё', 'е').replaceAll('‑', '-');
const plainText = (text) => text.replace(/\[([\w-]+)\|([^\]]+)\]/g, '$2').replaceAll('|', ' ');

function priceTable(id) {
  const { profiles } = factions[id],
    profileIds = Object.keys(profiles);
  const columns = ['base', ...Object.keys(equipment)].filter((key) =>
    profileIds.some((unit) => key in profiles[unit])
  );
  return [
    '#Цены в золотых монетах',
    ...(id === 'oldpict'
      ? ['Кольчуга за 0 зм доступна только по правилу «Расхитители каструмов».']
      : []),
    ...(id === 'hun' ? ['Лассо бесплатно для воина и вождя верхом.'] : []),
    '|Профиль|' + profileIds.map((key) => units[key]).join('|'),
    ...columns.map(
      (key) =>
        '|' +
        (equipmentName(id, key) || 'Базовая стоимость') +
        '|' +
        profileIds.map((unit) => profiles[unit][key] ?? '—').join('|')
    ),
  ];
}
// Строим индекс один раз после загрузки всех источников.
for (const article of Object.values(rules)) {
  if (factions[article.id]) article.body.push(...priceTable(article.id));
  article.search = normalizeText(
    [article.title, ...article.body.map(plainText), faq[article.id]?.[1]].join(' ')
  );
}
// Номера страниц в адресах PDF считаются с обложки. Только в основной книге
// печатная нумерация начинается с третьего листа.
const ruleSources = {
  core: { file: 'Pillage_rus.pdf', label: '' },
  r: { file: 'Pillage_Padenie_Rima.pdf', label: 'Падение Рима · ' },
  e: { file: 'Pillage_Vostok.pdf', label: 'Восток · ' },
  s: { file: 'Pillage_Ovtsy_i_Uli.pdf', label: 'Овцы и ульи · ' },
  c: { file: 'Pillage_Compendium_Scenarios_V1_3_EN.pdf', label: 'Компендиум · ' },
};

function sourceLink(source) {
  const core = typeof source === 'number';
  const { file, label } = core ? ruleSources.core : ruleSources[source[0]];
  const page = core ? source : source.slice(1);
  const title = source[0] === 'c' ? 'Открыть оригинал на английском' : 'Открыть страницу PDF';
  return `<a class="source" target="_blank" title="${title}" href="rules_source/${file}#page=${page}">${label}стр. ${core ? page - 2 : page}</a>`;
}

function relatedLink(id) {
  return `<a href="#${id}">${rules[id].title}</a>`;
}

function renderInline(text) {
  return escapeHtml(text)
    .replace(/стр\. (\d+)/g, (match, page) => {
      const item = Object.values(rules).find((article) => article.source === +page + 2);
      return item ? `<a href="#${item.id}">${match}</a>` : match;
    })
    .replace(/\[([\w-]+)\|([^\]]+)\]/g, '<a href="#$1">$2</a>');
}

function renderParagraphs(lines) {
  let html = '',
    inTable = false;
  for (const line of lines) {
    if (line.startsWith('|')) {
      // Знак | внутри [id|подпись] не разделяет ячейки.
      const cell = inTable ? 'td' : 'th';
      if (!inTable) html += '<div class="table"><table>';
      html +=
        '<tr>' +
        line
          .slice(1)
          .split(/\|(?![^\[\]|]*\])/)
          .map((cellText) => `<${cell}>${renderInline(cellText)}</${cell}>`)
          .join('') +
        '</tr>';
      inTable = true;
      continue;
    }
    if (inTable) {
      html += '</table></div>';
      inTable = false;
    }
    if (line.startsWith('@'))
      html += `<a href="assets/${line.slice(1)}" target="_blank"><img loading="lazy" class="map" src="assets/${line.slice(1)}" alt="Карта сценария"></a>`;
    else if (line.startsWith('#')) html += '<h4>' + renderInline(line.replace(/^#+/, '')) + '</h4>';
    else if (/^\d\|/.test(line)) {
      const [number, label, ...rest] = line.split('|');
      const body = rest.join('|');
      html += `<div class="step"><b>${number}</b><div><strong>${label}</strong> ${renderInline(body)}</div></div>`;
    } else html += `<p class="${line.startsWith('•') ? 'bullet' : ''}">${renderInline(line)}</p>`;
  }
  return html + (inTable ? '</table></div>' : '');
}

function highlightMatches(node, terms) {
  if (!terms.length) return;
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const targets = [];
  while (walker.nextNode()) targets.push(walker.currentNode);
  const alternatives = terms
    .map((text) => text.replace(/[.*+?^$`{}()|[\]\\]/g, '\\$&').replaceAll('е', '[её]'))
    .join('|');
  const pattern = new RegExp('(' + alternatives + ')', 'gi');
  for (const text of targets) {
    const parts = text.nodeValue.split(pattern);
    if (parts.length === 1) continue;
    text.replaceWith(
      ...parts.map((fragment, index) => {
        if (index % 2 === 0) return fragment;
        const mark = document.createElement('mark');
        mark.textContent = fragment;
        return mark;
      })
    );
  }
}
