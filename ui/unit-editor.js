// Нативные поля сохраняют управление стрелками, пробелом и голосовым вводом.
function equipmentFields(row, prices) {
  const required = requiredGear(row.faction, row.unit);
  const groups = [
    { label: 'Обязательное снаряжение', keys: required, fixed: true },
    { label: 'Защита', keys: ['armour', 'shield'] },
    {
      label: 'Оружие ближнего боя',
      keys: meleeWeapons,
      radio: !canCombineWeapons(row),
      empty: 'knife',
    },
    { label: 'Оружие дальнего боя', keys: rangedWeapons, radio: true, empty: 'unarmed' },
    { label: 'Особое снаряжение', keys: ['horse', 'flag', 'horn', 'dogs'] },
  ];
  return groups
    .map(({ label, keys, radio, empty, fixed }) => {
      const available = keys.filter((key) => key in prices && (fixed || !required.includes(key)));
      if (!available.length) return '';
      const selected = available.some((key) => row.gear.includes(key));
      if (radio) available.unshift(empty);
      const cards = available.map((key) => {
        const checked = key === empty ? !selected : row.gear.includes(key);
        const name =
          key === 'unarmed'
            ? 'hasta' in prices
              ? 'Без отдельного оружия дальнего боя'
              : 'Без оружия дальнего боя'
            : equipmentName(row.faction, key);
        const field = fixed
          ? ''
          : `<input type="${radio ? 'radio' : 'checkbox'}" name="${radio ? label : key}"
        data-gear="${key === empty ? 'none' : key}" ${checked ? 'checked' : ''}>`;
        const tag = fixed ? 'div' : 'label';
        return `<${tag} class="gear-card">
        ${field}
        <span class="gear-title">${fixed ? '' : icon('check')}<b>${name}</b><small>${prices[key] || 0} зм</small></span>
        <span class="gear-info" data-info="${key}"></span>
      </${tag}>`;
      });
      return `<fieldset><legend>${label}</legend><div class="gear-grid">${cards.join('')}</div></fieldset>`;
    })
    .join('');
}

function equipmentInfo(key, row, army) {
  if (key === 'unarmed') return 'Оставляет доступными все виды оружия ближнего боя.';
  if (weaponTable[key]) {
    const weapon = weaponProfile(key, row, army);
    const targets = weapon.hits.map(
      (hit, i) => `<span>${armourClasses[i]} <b>${threshold(hit.value)}</b></span>`
    );
    let info = `<span class="gear-values">${targets.join('')}</span>`;
    if (weapon.range) {
      const shots = weapon.timing
        ? '1 выстр. · ' + weapon.timing
        : weapon.shots.map((stat) => stat.value).join(' / ') + ' выстр.';
      info += `<b>${inches(weapon.range.value)} · ${shots}</b> ${weapon.blocked ? 'Только пешком. ' : ''}`;
    }
    if (key === 'hasta') {
      const thrown = weaponProfile(key, row, army, { throwing: true });
      info +=
        '<b>Бросок ' +
        inches(thrown.range.value) +
        ' · ' +
        thrown.hits.map((hit) => threshold(hit.value)).join(' / ') +
        '.</b> ';
    }
    return info + weaponEffect(weapon, row);
  }
  const withItem = { ...row, gear: [...new Set([...row.gear, key])] };
  const profile = combatProfile(withItem, army);
  let stats = '';
  if (key === 'armour' || key === 'shield') {
    const melee = profile.melee[0].defence;
    const shooting = profile.shootingDefence;
    stats = `Бой ${defenceText(melee, false)} · Обстрел ${defenceText(shooting, false)}`;
  }
  if (key === 'horse')
    stats = `Ход ${inches(profile.movement.value)} · Конь ${armourName(profile.horseArmour.value)} · ${threshold(profile.horseDefence.value)}`;
  if (key === 'dogs') stats = `Псов в своре · ${army.dogs.value} · Рывок 8″`;
  return (
    (stats ? `<span class="gear-values">${stats}</span>` : '') + equipmentEffect(key, row, army)
  );
}

function refreshEquipment(modal, candidate, row) {
  const army = armyEffects(candidate);
  const profile = combatProfile(row, army);
  for (const field of modal.querySelectorAll('[data-info]')) {
    field.innerHTML = equipmentInfo(field.dataset.info, row, army);
  }
  const summary = modal.querySelector('.fighter-summary');
  if (row.unit === 'cart') {
    summary.textContent = '2 ОЗ · ПБ без броска защиты · Ход 6″';
    return;
  }
  const defence = profile.melee.map((weapon) => threshold(weapon.defence.target.value));
  summary.textContent = [
    profile.health.value + ' ОЗ',
    'Атаки ' + profile.attacks.value,
    'Ход ' + inches(profile.movement.value),
    'Защита в бою ' + [...new Set(defence)].join(' / '),
  ].join('  ·  ');
}

function talentFields(row, chosenSkills) {
  function option(talentId) {
    const talent = talents[talentId];
    const suffix =
      talentId === DOG_TRAINER_ID
        ? ' за свору'
        : talentId === romeTalentIds.magicSword
          ? ' + оружие'
          : '';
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
  const ruleId =
    row.unit === 'cat' && row.faction !== 'byz'
      ? 'romeCat'
      : row.unit === 'warrior'
        ? romeFactions[row.faction]
          ? row.faction
          : 'weapons'
        : row.unit;
  const chosenSkills = new Set(
    roster.rows.filter((_, position) => position !== index).flatMap((other) => other.skills)
  );
  const showTalents = row.unit === 'chief' && !scenarioRules(roster).fields;
  return `<div class="dialog-header between">
   <div><h3>${unitName(row, roster.faction)}</h3><div class="fighter-summary small" aria-live="polite"></div></div>${iconButton('x', 'Закрыть', 'id="close"')}
  </div>
  <div class="config">
   <div class="small">Базовая стоимость · ${prices.base} зм　<a href="#${ruleId}">Правила</a></div>
   ${row.unit === 'cart' ? '' : '<p class="small">Попадание по броне цели — ББ без брони, ЧБ частичная, ПБ полная. Выстрелы указаны с места, после движения до половины хода и дальше.</p>'}
   ${row.unit === 'healer' ? '<p>Без брони, импровизированное оружие.</p>' : ''}
   ${row.unit === 'cart' ? '<p>Одна повозка на армию. Не учитывается при расчёте долей войск.</p>' : ''}
   ${canCombineWeapons(row) ? '<p>Бёк может сочетать копьё, саблю и составной лук. Без копья и сабли в бою использует импровизированное оружие.</p>' : ''}
   ${equipmentFields(row, prices)}
   ${showTalents ? talentFields(row, chosenSkills) : ''}
  </div>
  <div class="dialog-footer">
   <div id="error" class="editor-message" aria-live="polite"></div>
   <div class="between">
    <label class="row">Кол‑во <input aria-label="Количество бойцов" id="qty" class="unit-quantity" type="number" min="1" step="1" value="${row.quantity}"></label>
    <button id="apply" class="button primary"></button>
   </div>
  </div>`;
}

function editorHint(roster, row) {
  const double = conanDouble(roster);
  if (double && row === roster.rows.find((other) => other.unit === 'chief'))
    return `В отряд также войдёт двойник за ${unitCost(double)} зм.`;
  if (
    row.gear.includes('horse') &&
    hasRangedWeapon(row) &&
    !row.gear.some((key) => canShootMounted(row.faction, key))
  )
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
    refreshEquipment(modal, candidate, row);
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
      const selected = new Set(requiredGear(row.faction, row.unit));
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
