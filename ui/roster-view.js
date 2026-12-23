const unitIcons = {
  chief: 'crown',
  warrior: 'helmet',
  berserk: 'swords',
  healer: 'heart',
  cart: 'chest',
  huscarl: 'shield',
  cat: 'horse',
  bek: 'bow',
};
const unitTips = {
  chief: '3 здоровья · 2 атаки · до 2 талантов',
  warrior: '1 здоровье · 1 атака',
  berserk: '2 здоровья · отменяет защиту цели',
  huscarl: 'Датский топор, меч и доспехи',
  cart: 'Второй выстрел дротиком или ангоном',
  healer: 'Отменяет ранение на 5+',
  cat: 'Тяжёлый всадник · конь в ПБ',
  bek: 'Меняет оружие во время схватки',
};
const renderOptions = (items, value) =>
  Object.entries(items)
    .map(
      ([key, label]) =>
        `<option value="${key}" ${key === String(value) ? 'selected' : ''}>${label}</option>`
    )
    .join('');

function scenarioNote(roster) {
  const scenario = scenarioRules(roster);
  const hint = Array.isArray(scenario.hint) ? scenario.hint[roster.role] : scenario.hint;
  return scenario.turns ? `${scenario.turns} ходов · ${hint}` : hint;
}

function scenarioOptions(roster) {
  const book = scenarios.slice(0, baseScenarios.length);
  const extra = Object.fromEntries(
    compendium.map((scenario, index) => [
      index + baseScenarios.length,
      index + 1 + '. ' + scenario.title,
    ])
  );
  return `<optgroup label="Основная книга">${renderOptions(book, roster.scenario)}</optgroup><optgroup label="Компендиум">${renderOptions(extra, roster.scenario)}</optgroup>`;
}

function unitHint(roster, unit) {
  if (unit !== 'chief') return unitTips[unit];
  if (scenarioRules(roster).fields) return '3 здоровья · 2 атаки · без талантов';
  if (scenarioRules(roster).conan)
    return roster.role
      ? 'Конан и двойник · стоимость за двоих'
      : 'Вильгельм · 4 здоровья · 2 атаки';
  return unitTips.chief;
}

function unitName(row, faction) {
  return units[row.unit] + (row.faction === faction ? '' : ' · ' + factionNames[row.faction]);
}

function renderFactionOptions(choices, selected) {
  const medieval = {};
  const ancient = {};
  for (const [key, name] of Object.entries(choices)) {
    if (key === 'free') continue;
    if (romeFactions[key]) ancient[key] = name;
    else medieval[key] = key === 'pict' ? 'Пикты (основная книга)' : name;
  }

  function group(label, options) {
    if (!Object.keys(options).length) return '';
    return `<optgroup label="${label}">${renderOptions(options, selected)}</optgroup>`;
  }

  return (
    group('Раннее Средневековье', medieval) +
    group('Поздняя Античность · Падение Рима (III–VII вв.)', ancient) +
    (choices.free ? renderOptions({ free: choices.free }, selected) : '')
  );
}

function renderRosterFields(roster) {
  const factionsForSide = factionOptions(roster);
  const role =
    roster.scenario >= 2
      ? `<label class="role-field">Сторона
    <select id="role">${renderOptions(sidesFor(roster), roster.role)}</select></label>`
      : '';
  return `
   <label class="scenario-field">Сценарий<select id="scenario">${scenarioOptions(roster)}</select></label>
   ${role}
   <label class="faction-field">Фракция
    <select id="faction" ${Object.keys(factionsForSide).length === 1 ? 'disabled' : ''}>
     ${renderFactionOptions(factionsForSide, roster.faction)}
    </select>
   </label>
   <label class="budget-field">Бюджет, зм
    <input id="budget" type="number" inputmode="numeric" min="1" step="1" value="${roster.budget}">
   </label>
`;
}

function renderUnitCard(roster, origin, unit) {
  const doubleCost =
    needsConanDouble(roster) && unit === 'chief' ? basePrices(roster.faction, 'warrior').base : 0;
  const price = unitCost(createUnit(origin, unit)) + doubleCost;
  return `<button class="paper unit" data-unit="${unit}">
   <span class="emblem">${icon(unitIcons[unit])}</span>
   <span><b>${units[unit]}</b><small>${unitHint(roster, unit)}</small></span>
   <strong>${price} зм</strong><span class="add">${icon('plus')}</span>
 </button>`;
}

function renderCatalog(roster, origin) {
  const faction = factionProfileKey(origin);
  const origins = recruitmentOrigins(roster);
  const choices = Object.fromEntries(origins.map((id) => [id, factionNames[id]]));
  const originSelector =
    origins.length > 1
      ? `<label>Откуда нанять<select id="origin">${renderFactionOptions(choices, origin)}</select></label>`
      : '';
  const cards = Object.keys(units)
    .filter(
      (unit) =>
        allowsUnit(roster, unit) &&
        unitProfiles(origin)[unit] &&
        canHire(roster.faction, origin, unit)
    )
    .map((unit) => renderUnitCard(roster, origin, unit));
  return `<div id="catalog" class="unit-catalog">
   <div class="title"><h2>Выбор бойцов</h2><span class="line"></span></div>
   <div class="small">${traits[faction]} <a href="#${faction}">О фракции</a></div>
   ${originSelector}
   ${hasFederates(roster) ? '<p class="small">Федераты могут быть из одной фракции. Чтобы сменить союзника, уберите его бойцов из состава.</p>' : ''}
   ${cards.join('')}
   <p class="small">Цены включают обязательное снаряжение. Выберите бойца, чтобы настроить экипировку.</p>
 </div>`;
}

function renderBuilderLayout(roster, origin) {
  const ruleId = roster.scenario ? 'scenario' + roster.scenario : 'limits';
  return `<div class="roster-heading">
    <a href="#rosters" class="row back-link">${icon('arrow')}Все отряды</a>
    <label class="name-field">Название отряда
      <input id="editRosterName" class="name-input" type="text" required autocomplete="off"
        aria-describedby="saveStatus" value="${escapeHtml(roster.name)}">
    </label>
    <span class="small" id="saveStatus" role="status"></span>
  </div>
  <div class="filters paper">${renderRosterFields(roster)}</div>
  <div class="roster-changes notice between" hidden>
    <span></span><button id="undoSettings">Отменить</button>
  </div>
  <div class="file-bar between">
   <div class="hint">${icon('info')}<div>${scenarioNote(roster)} <a href="#${ruleId}">Правила</a></div></div>
   <div class="file-actions row">
    ${sheetLink(roster)}
    <button class="button" id="importRoster">${icon('upload')}Импорт .txt</button>
    <button class="button" id="exportRoster">${icon('download')}Экспорт .txt</button>

   </div>
  </div>
  <div class="roster-tabs"><button id="choose">Набор бойцов</button><button id="view"></button></div>
  <div class="roster-columns">
   ${renderCatalog(roster, origin)}
   <div id="preview" class="paper roster-preview"></div>
  </div>`;
}

function renderRosterEntry(row, index, faction, handlers) {
  const price = unitCost(row, handlers);
  const minusAttrs = `data-minus="${index}" ${row.quantity === 1 ? 'disabled' : ''}`;
  return `<div class="entry">
  <div class="between"><b>${unitName(row, faction)}</b><strong>${price * row.quantity} зм</strong></div>
  <div class="small">${describeUnit(row)}</div>
  <div class="between">
   <div class="row counter">
    ${iconButton('minus', 'Уменьшить', minusAttrs)}
    ${row.quantity}
    ${iconButton('plus', 'Увеличить', `data-plus="${index}"`)}
    ${row.quantity > 1 ? `<small>× ${price} зм</small>` : ''}
   </div>
   <div class="actions">
    ${iconButton('edit', 'Изменить', `data-edit="${index}"`)}
    ${iconButton('trash', 'Удалить', `data-remove="${index}"`)}
   </div>
  </div>
 </div>`;
}

function renderSummary(roster, summary) {
  const { total, fighters, shooters, maxShooters, cavalry, maxCavalry, mercenaries } = summary;
  const remainder = roster.budget - total;
  const percentage = Math.min(100, (total / roster.budget) * 100);
  return `<div class="between cost">
  <strong>${icon('coins')} ${total} / ${roster.budget} зм</strong>
  <span class="${remainder < 0 ? 'danger' : ''}">${remainder >= 0 ? 'Осталось' : 'Сверх лимита'} ${Math.abs(remainder)} зм</span>
 </div>
 <div class="bar"><div class="budget-fill" style="width:${percentage}%"></div></div>
 <div class="stats">
  <span>Бойцы <b>${fighters}</b></span>
  <span>Стрелки <b>${shooters} / ${maxShooters}</b></span>
  <span>Конница <b>${cavalry} / ${maxCavalry}</b></span>
  ${roster.faction === 'oldpict' || summary.mailCount ? `<span>Кольчуги <b>${summary.mailCount} / ${summary.chiefs * 2}</b></span>` : ''}
  ${hasFederates(roster) ? `<span>Федераты <b>${mercenaries}</b></span>` : ''}
  ${roster.faction === 'byz' ? `<span>Наёмники <b>${mercenaries} / ${Math.floor(fighters / 2)}</b></span>` : ''}
 </div>`;
}

function renderValidation(summary) {
  if (!summary.valid) {
    const messages = [...summary.errors, ...summary.warnings];
    return `<div class="validation danger">${icon('info')}<div>${messages.join('<br>')}</div></div>`;
  }
  return `<div class="validation">${icon('check')}<div>Состав соответствует ограничениям</div></div>`;
}

function renderRosterPreview(roster, summary, canUndo) {
  const entries = roster.rows.map((row, index) =>
    renderRosterEntry(row, index, roster.faction, summary.handlers)
  );
  const firstStep =
    roster.faction === 'oldsax'
      ? 'Выберите бойцов. Вождь для саксов необязателен.'
      : 'Выберите вождя и настройте его снаряжение.';
  const empty = `<div class="empty">${icon('shield')}<h3>Отряд пока пуст</h3>${firstStep}</div>`;
  const priests = priestCount(roster)
    ? `<div class="entry"><b>3 × Священник · 0 зм</b>
  <div class="small">По сценарию · ББ, импровизированное оружие</div></div>`
    : '';
  const extras = rosterExtras(roster, summary).map(
    (line) => `<div class="entry small">${line}</div>`
  );
  return `<div class="between">
   <h3>Состав отряда</h3>
   <div class="actions">
    ${canUndo ? '<button class="small" id="undo">Отменить</button>' : ''}
    ${iconButton('copy', 'Скопировать ростер', 'id="copyList"')}
    ${iconButton('trash', 'Очистить ростер', 'id="clearList"')}
   </div>
  </div>
  ${renderSummary(roster, summary)}
  ${entries.length ? renderValidation(summary) : empty}
  ${priests}
  ${extras.join('')}
  ${entries.join('')}
  <div class="small footnote">Изменения сохраняются автоматически в этом браузере.</div>`;
}

function clipboardRoster(roster) {
  const summary = assessRoster(roster);
  const side = roster.scenario >= 2 ? ' · ' + sidesFor(roster)[roster.role] : '';
  const entries = roster.rows.map((row) => {
    const price = unitCost(row, summary.handlers) * row.quantity;
    return `${row.quantity} × ${unitName(row, roster.faction)} — ${price} зм. ${describeUnit(row)}`;
  });
  return [
    roster.name,
    `${factionNames[roster.faction]} · ${summary.total} / ${roster.budget} зм`,
    scenarios[roster.scenario] + side,
    ...entries,
    priestCount(roster) ? '3 × Священник · 0 зм' : '',
    ...rosterExtras(roster, summary),
    ...summary.errors,
    ...summary.warnings,
  ]
    .filter(Boolean)
    .join('\n');
}
