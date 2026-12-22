// Редактор меняет только копию строки. Отмена или переход к правилу оставляет отряд как был.

function equipmentFields(row, prices) {
  const multiple = canCombineWeapons(row);
  const required = requiredEquipment[row.unit] || [];
  const groups = [
    { label: 'Защита', keys: ['armour', 'shield'] },
    { label: 'Оружие ближнего боя', keys: meleeWeapons, radio: !multiple, empty: equipment.knife },
    {
      label: 'Оружие дальнего боя',
      keys: rangedWeapons,
      radio: true,
      empty: 'Без оружия дальнего боя',
    },
    { label: 'Особое снаряжение', keys: ['horse', 'flag', 'horn', 'dogs'] },
  ];

  return groups
    .map(({ label, keys, radio, empty }) => {
      const available = keys.filter((key) => key in prices && !required.includes(key));
      if (!available.length) return '';
      const hasSelection = available.some((key) => row.gear.includes(key));
      if (radio) available.unshift('none');
      const inputs = available.map((key) => {
        const checked = key === 'none' ? !hasSelection : row.gear.includes(key);
        const name = key === 'none' ? empty : equipmentName(row.faction, key);
        return `<label>
    <input type="${radio ? 'radio' : 'checkbox'}" name="${radio ? label : key}"
      data-gear="${key}" ${checked ? 'checked' : ''}>
    ${name}<small>${prices[key] || 0} зм</small>
   </label>`;
      });
      return `<fieldset><legend>${label}</legend>${inputs.join('')}</fieldset>`;
    })
    .join('');
}

function talentFields(row, chosenSkills) {
  function option(talentId) {
    const talent = talents[talentId];
    const suffix = talentId === DOG_TRAINER_ID ? ' за свору' : '';
    return `<label class="skill">
    <input type="checkbox" aria-describedby="skillTip" data-skill="${talentId}"
      ${row.skills.includes(talentId) ? 'checked' : ''} ${chosenSkills.has(talentId) ? 'disabled' : ''}>
    ${talent.name}<small>${talent.cost} зм${suffix}</small>
   </label>`;
  }
  const groups = talentGroups(row.faction)
    .filter((group) => group.ids.length)
    .map(
      (group) =>
        `<fieldset><legend>${group.title}</legend>${group.ids.map(option).join('')}</fieldset>`
    );
  return `<details>
   <summary>Таланты вождя <span id="nSkills"></span></summary>
   <div class="small skill-help">Наведите на талант или удерживайте его, чтобы увидеть эффект.</div>
   <div role="tooltip" id="skillTip" class="talent-tooltip" hidden><strong></strong><span></span></div>
   ${groups.join('')}
   <a href="#talents">Описание талантов</a>
 </details>`;
}

function editorContent(roster, row, index) {
  const prices = availablePrices(roster, row.faction, row.unit);
  const required = (requiredEquipment[row.unit] || []).map(
    (key) => `${equipmentName(row.faction, key)} (+${prices[key]})`
  );
  const ruleId = row.unit === 'warrior' ? 'weapons' : row.unit;
  const chosenSkills = new Set(
    roster.rows.filter((_, position) => position !== index).flatMap((other) => other.skills)
  );
  const showTalents = row.unit === 'chief' && !scenarioRules(roster).fields;
  return `<div class="dialog-header between">
   <h3>${unitName(row, roster.faction)}</h3>${iconButton('x', 'Закрыть', 'id="close"')}
  </div>
  <div class="config">
   <div class="small">Базовая стоимость · ${prices.base} зм　<a href="#${ruleId}">Правила</a></div>
   ${required.length ? `<p class="notice">Обязательно · ${required.join(', ')}</p>` : ''}
   ${row.unit === 'healer' ? '<p>Без брони, импровизированное оружие.</p>' : ''}
   ${row.unit === 'cart' ? '<p>Одна повозка на армию. Не учитывается при расчёте долей войск.</p>' : ''}
   ${canCombineWeapons(row) ? '<p>Бёк может сочетать копьё, саблю и составной лук.</p>' : ''}
   ${equipmentFields(row, prices)}
   ${showTalents ? talentFields(row, chosenSkills) : ''}
  </div>
  <div class="dialog-footer">
   <div id="error" class="editor-message" aria-live="polite"></div>
   <div class="between">
    <label class="row">Кол-во <input id="qty" class="unit-quantity" type="number" min="1" step="1" value="${row.quantity}"></label>
    <button id="apply" class="button primary"></button>
   </div>
  </div>`;
}

function editorHint(roster, row) {
  const double = conanDouble(roster);
  if (double && row === roster.rows.find((other) => other.unit === 'chief'))
    return `В отряд также войдёт двойник за ${unitCost(double)} зм.`;
  const canShootMounted = row.gear.includes('darts') || row.gear.includes('composite');
  if (row.gear.includes('horse') && hasRangedWeapon(row) && !canShootMounted)
    return 'Стрелять можно только после спешивания.';
  return '';
}

function editUnit(roster, row, onSave, index = -1) {
  const modal = selectElement('#modal');
  const rows = roster.rows.slice();
  rows[index < 0 ? rows.length : index] = row;
  const candidate = { ...roster, rows };
  modal.innerHTML = editorContent(roster, row, index);
  const confirmButton = modal.querySelector('#apply');
  const talentCount = modal.querySelector('#nSkills');

  function refresh() {
    const summary = assessRoster(candidate);
    if (talentCount) talentCount.textContent = `· ${row.skills.length} / 2`;
    const error = unitInputError(roster, row) || summary.errors[0];
    modal.querySelector('#error').textContent = error || editorHint(candidate, row);
    confirmButton.disabled = Boolean(error);
    const action = index < 0 ? 'Добавить' : 'Сохранить';
    confirmButton.textContent = `${action} · ${(row.quantity || 0) * unitCost(row, summary.handlers)} зм`;
  }

  modal.oninput = ({ target }) => {
    if (target.dataset.gear) {
      // Сохраняем порядок снаряжения в TXT. Обязательных предметов в полях выбора нет.
      const selected = new Set(requiredEquipment[row.unit] || []);
      for (const field of modal.querySelectorAll('[data-gear]:checked')) {
        if (field.dataset.gear !== 'none') selected.add(field.dataset.gear);
      }
      row.gear = row.gear.filter((key) => selected.has(key));
      for (const key of selected) if (!row.gear.includes(key)) row.gear.push(key);
    }
    if (target.dataset.skill !== undefined)
      row.skills = Array.from(modal.querySelectorAll('[data-skill]:checked'), (field) =>
        Number(field.dataset.skill)
      );
    if (target.id === 'qty') row.quantity = Number(target.value);
    refresh();
  };
  modal.querySelector('#close').onclick = () => modal.close();
  confirmButton.onclick = () => {
    if (!onSave(rows)) {
      modal.querySelector('#error').textContent = selectElement('#saveStatus').textContent;
      return;
    }
    modal.close();
    notify(index < 0 ? 'Боец добавлен' : 'Изменения сохранены');
  };
  if (talentCount) bindTalentTips(modal);
  refresh();
  modal.showModal();
}
