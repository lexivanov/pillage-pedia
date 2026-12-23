function sheetLink(roster) {
  return `<a class="button sheet-link" href="#sheet-${roster.id}">${icon('list')}Карточки бойцов</a>`;
}

function sheetStat(label, value) {
  return `<div><dt>${label}</dt><dd>${value}</dd></div>`;
}

function fighterStats(profile, row) {
  const { health, attacks, movement, charge, morale, retreat, melee, shootingDefence } = profile;
  const protections = melee.map((weapon) => weapon.defence);
  const defence = protections[0];
  const different = protections.some((other) => other.level !== defence.level);
  return `<dl class="combat-stats">
    ${sheetStat('Здоровье', statValue(health) + ' ОЗ')}
    ${sheetStat('Атаки', statValue(attacks) + 'd6')}
    ${sheetStat('Движение', statValue(movement, inches))}
    ${sheetStat('Рывок', row.unit === 'merchant' ? 'Нет' : statValue(charge, inches) + ' + 1d3″')}
    ${sheetStat('Защита в бою', different ? 'По оружию' : defenceText(defence))}
    ${sheetStat('От стрельбы', defenceText(shootingDefence))}
    ${sheetStat('Боевой дух', morale ? statValue(morale, threshold) : 'Авто')}
    ${sheetStat('Отступление', statValue(retreat, threshold))}
  </dl>`;
}

function hitRow(label, hits, ...changes) {
  const cells = hits.map((hit) => {
    const adjusted = changes.length ? rollTarget(hit.base, ...hit.modifiers, ...changes) : hit;
    return `<td>${statValue(adjusted, threshold)}</td>`;
  });
  return `<tr><th scope="row">${label}</th>${cells.join('')}</tr>`;
}

function renderWeapon(weapon, row, profile) {
  const { hits, name, range, blocked, shots } = weapon;
  const { attacks, melee } = profile;
  const isRanged = Boolean(range);
  let rows,
    explanation = '';
  if (isRanged) {
    const half = inches(range.value / 2);
    rows = weapon.noRangePenalty
      ? hitRow(weapon.timing || 'Любая дистанция', hits)
      : hitRow('До ' + half, hits) +
        hitRow('Свыше ' + half, hits, modifier('Дальняя дистанция', 1));
    if (weapon.timing)
      explanation = `<p><b>${weapon.timing} · 1d6.</b> ${blocked ? 'Только после спешивания.' : ''}</p>`;
    else {
      const dice = shots.map((stat) => statValue(stat)).join(' / ');
      explanation = `<p>${blocked ? '<b>Стрельба только после спешивания.</b> ' : ''}Выстрелы <b>${dice}</b> — с места / до половины движения / дальше. По 1d6 в одну цель.</p>`;
      if (weapon.supplied) explanation += '<p>Без снабжения — 1 / 1 / 1.</p>';
    }
  } else {
    const chargeBonus = modifier('Бонус за рывок', -1);
    rows = hitRow(weapon.key === 'kontos' ? 'Рывок без бонуса' : 'В бою', hits);
    const afterKontos = weapon.key === 'hand' && profile.mounted && row.gear.includes('kontos');
    if (row.unit !== 'merchant' && !afterKontos)
      rows += hitRow('С бонусом рывка', hits, chargeBonus);
    if (profile.equites)
      rows += hitRow(
        'С бонусом от 6″',
        hits,
        chargeBonus,
        talentModifier(romeTalentIds.equites, -1)
      );

    if (melee.length > 1)
      explanation += `<p>Своя защита с этим оружием <b>${defenceText(weapon.defence)}</b></p>`;
  }
  rows += weapon.enemyDefence
    ? hitRow('Защита цели', weapon.enemyDefence)
    : '<tr><th scope="row">Защита цели</th><td colspan="3">Нет броска</td></tr>';
  if (weapon.key === 'kontos') {
    rows += hitRow(
      'Защита соседей',
      armourClasses.map((_, i) => rollTarget(6 - i))
    );
    explanation +=
      '<p>После удара бросьте по 1d6 за каждую другую фигуру в контакте с вами или целью, включая союзников. Каждую проверяйте один раз, без штрафа контоса и бонуса за рывок по основной цели.</p>';
  }
  const label = isRanged ? statValue(range, inches) : statValue(attacks) + 'd6';
  return `<section class="weapon-block">
    <div class="between"><h4>${icon(isRanged ? 'bow' : 'swords')} ${name}</h4><strong>${label}</strong></div>
    <table aria-label="Попадание — ${name}"><thead><tr><th scope="col">Попадание</th>
    ${armourClasses.map((type) => `<th scope="col">${type}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    ${explanation}
    <p>${weaponEffect(weapon, row)}</p>
  </section>`;
}

function ability(title, description) {
  return `<p><b>${title}${title.endsWith('!') ? '' : '.'}</b> ${description}</p>`;
}

function fighterAbilities(row, profile, army) {
  const { unit, faction, gear, skills } = row;
  const { mounted, horseArmour, horseDefence, raisedShield, afterShot, ranged, fire } = profile;
  const notes = [];
  const add = (name, text) => notes.push(ability(name, text));
  if (unit === 'chief') add('Вождь', 'Две базовые атаки. Автоматически проходит проверки духа.');
  if (unit === 'berserk') {
    add('Ярость', 'Противник не бросает защиту от атак берсерка.');
    add(
      'Грибы',
      'В начале движения вне боя до конца игры дают +1 атаку и автоматический успех духа. Перед каждой фазой движения бросьте 1d6. На 1 стойте на месте, в бою нет атак и −1 к защите. На 2–5 действуйте как обычно. На 6 вне боя совершите рывок с 1d6″ вместо 1d3″ на ближайшую видимую фигуру, даже союзника. Нет цели — как при 1.'
    );
  }
  if (unit === 'huscarl') {
    add('Выбор оружия', 'В каждом раунде выберите топор или меч. Их атаки не складываются.');
    add(
      'Вперёд!',
      'Раз за игру в конце движения союзники в 6″, включая хускарла, могут двигаться ещё раз. Только одно дополнительное движение за ход, без рывка и только если уже не совершали рывок.'
    );
  }
  if (unit === 'healer')
    add(
      'Лечение',
      'В момент ранения союзника в контакте бросьте 1d6. На 5+ отмените ранение. Одна попытка на цель за ход. Нельзя лечить верхом и в бою.'
    );
  if (unit === 'cat' && faction === 'byz')
    add(
      'Катафракт',
      'Выберите копьё или одноручное оружие в начале боя. Сменить его можно только после боя.'
    );
  if (unit === 'cat' && faction !== 'byz')
    add(
      'Катафракт',
      mounted
        ? 'При рывке бейте контосом. После первого удара до следующего рывка используйте одноручное оружие.'
        : 'Пешком сражается только одноручным оружием.'
    );
  if (canCombineWeapons(row))
    add('Бёк', 'Выберите оружие в начале боя. Можно сменить его даже во время схватки.');
  if (unit === 'priest')
    add(
      'Реликвия',
      'При гибели или выходе священника с поля бросьте 1d6. На 4+ реликвия у него. Последний священник с ещё не найденной реликвией — её носитель.'
    );
  if (unit === 'knight')
    add(
      'Белый рыцарь',
      'Выходит с любого края в третий ход. При его гибели защитники проигрывают.'
    );
  if (unit === 'merchant') add('Торговец', 'Может отвечать на атаки, но не совершает рывков.');
  if (mounted) {
    if (army.skills.has(romeTalentIds.steppe))
      add('Степная подвижность', 'Автоматически преодолеваете препятствия.');
    else
      add(
        'Препятствие',
        `Бросьте 1d6. Продолжайте движение на ${statValue(profile.obstacle, threshold)}. ${army.skills.has(3) ? 'На 1 остановитесь перед препятствием, на 2 сразу за ним. Штрафа к движению нет.' : 'На 1 падение, на 2 остановка перед препятствием, на 3 сразу за ним. Пересечение стоит 2″ движения.'}`
      );
    add(
      'Конь',
      `1 ОЗ · ${statValue(horseArmour, armourName)} · защита ${statValue(horseDefence, threshold)}. Перед каждой атакой по паре бросьте 1d6. На 1–3 цель конь, на 4–6 всадник. При гибели коня всадник становится пешим и получает удар импровизированным оружием без защиты.`
    );
    add(
      'Натиск',
      'В ход рывка пешим врагам в контакте −1 к защите в бою. В трудной местности нет бонуса рывка. Опрокидывание в фазе движения удаётся на 5+, на 1 всадник падает.'
    );
  }
  if (raisedShield) {
    add(
      'Поднять щит',
      `Защита ${defenceText(raisedShield)} против всех врагов вместо атак. Объявите до броска на попадание. В стене щитов нельзя.`
    );
    if (!['cel', 'pict', 'bre', 'oldsax'].includes(faction) && !ranged.length)
      add(
        'Стена щитов',
        `От ${statValue(army.wallSize)} пеших со щитами. Передняя шеренга получает +${army.skills.has(romeTalentIds.legionWall) ? 2 : 1} к защите в бою и от стрельбы. При атаке с тыла −1 к защите.`
      );
  }
  if (faction === 'rus' && gear.includes('spear') && !mounted)
    add(
      'Стена копий',
      '−1 к попаданию врагам. Складывается с поддержкой копейщика и стеной щитов.'
    );
  if (gear.includes('dogs')) {
    add(
      'Боевые псы',
      `${statValue(army.dogs)} в своре. Каждый — 1 ОЗ, ББ, 1d6 зубами (5+ / 6 / 6). До трёх псов на цель. Против всадника сначала атакуют коня. ${equipmentEffects.dogs}`
    );
    add(
      'Спустить свору',
      'Видимая цель в 8″. Автоматический рывок без бонуса, игнорирует местность и препятствия. Хозяин заканчивает движение, копьём может поддержать одного пса. Без хозяина атакуют ближайшую фигуру в 8″.'
    );
  }
  for (const key of ['flag', 'horn'])
    if (gear.includes(key)) add(equipment[key], equipmentEffect(key, row, army));
  if (ranged.length && !ranged[0].blocked && !ranged[0].timing && !ranged[0].throwingHasta) {
    add(
      'Выстрел в упор',
      `Если ещё не двигались, в ответ на рывок один выстрел с −1 к попаданию. В последующем бою без щита и одноручного оружия (защита ${defenceText(afterShot)}, импровизированное оружие 5+ / 6 / 6). До конца хода нельзя двигаться и стрелять.`
    );
    if (gear.includes('bow') || gear.includes('composite'))
      add(
        'Залп',
        'От 4 неподвижных лучников в 2″ хотя бы от одного другого. За каждую фигуру в 3″ от маркера бросьте 1d6. На 6 одно попадание. Радиус +1″ за каждого лучника сверх четырёх. В следующую фазу движения область в 6″ труднопроходима.'
      );
  }
  if (!mounted && army.skills.has(9))
    add(
      'Тесак при рывке',
      'Дополнительно 1d6 импровизированным оружием на 5+ / 6 / 6 без бонуса рывка. Цель защищается как обычно.'
    );
  if (!mounted && army.skills.has(21))
    add(
      'Поджог',
      `Первая попытка на ${statValue(fire[0], threshold)}, с факелом на ${statValue(fire[1], threshold)}.`
    );
  if (gear.includes('plumbata') && !mounted)
    add(
      'После выстрела в упор',
      `До конца хода нельзя двигаться и стрелять. В последующем бою без щита и одноручного оружия, защита ${defenceText(afterShot)}, попадание 5+ / 6 / 6.`
    );
  if (profile.shieldBash)
    add(
      'Удар щитом',
      `Дополнительно 1d6 как импровизированным оружием на ${profile.shieldBash.hits.map((hit) => statValue(hit, threshold)).join(' / ')}. Подняв щит вместо атак, бить нельзя.`
    );
  if (
    army.skills.has(romeTalentIds.seax) &&
    (profile.shieldBash || profile.melee.some((weapon) => weapon.key === 'knife') || ranged.length)
  )
    add(
      'Скрамасакс',
      'Переброс промахов импровизированным оружием. Каждый кубик можно перебросить только один раз.'
    );
  if (faction === 'mer' && !mounted)
    add('Эксперты по местности', 'Леса и болота без штрафа к движению. К плаванию +2.');
  if (faction === 'rom')
    add(
      'Смерть лжеимператору',
      'Против другой римской армии можно перебрасывать любые броски на попадание по её вождям.'
    );
  if (faction === 'oldsax')
    add(
      'Мореходы',
      'На корабле всегда есть бонус за рывок, даже через препятствия. Ход корабля 25″. В болотах нет штрафа к движению. Стена щитов недоступна.'
    );
  if (faction === 'vis')
    add(
      'Защитить добычу!',
      'В контакте с врагом, если несёте добычу или касаетесь её, перебрасывайте неудачную защиту в ближнем бою.'
    );
  if (faction === 'oldpict')
    add(
      'Татуировки и горная засада',
      'Перебрасывайте проваленные проверки духа. В скалистой местности пикт не может быть целью стрельбы и игнорирует штраф к движению.'
    );
  if (faction === 'hun' && mounted) {
    if (hasLasso(row))
      add(
        'Лассо',
        'Отыграйте атаки всадника первым. На 6 при попадании в ближнем бою отмените атаку противника.'
      );
    add(
      'Конный поджигатель',
      `Можно подбирать факелы. Поджигать верхом можно только с факелом, первая попытка на ${statValue(fire[1], threshold)}.`
    );
  }
  for (const id of skills) {
    const name = talents[id].name;
    add(name, id === 2 ? 'Владелец получает +1 ОЗ.' : talentEffects[name]);
  }
  return notes.join('');
}

function sheetEntries(roster, summary) {
  const scenario = scenarioRules(roster);
  const entries = roster.rows.map((row) => {
    const name =
      scenario.conan && row.unit === 'chief'
        ? roster.role
          ? 'Конан'
          : 'Вильгельм Бастард'
        : unitName(row, roster.faction);
    return { row, name, price: unitCost(row, summary.handlers) };
  });
  const double = conanDouble(roster);
  if (double) entries.push({ row: double, name: 'Двойник Конана', price: unitCost(double) });
  function extra(unit, name, gear = [], quantity = 1) {
    entries.push({ name, row: { ...createUnit(roster.faction, unit), gear, quantity } });
  }
  if (priestCount(roster)) extra('priest', 'Священник', [], priestCount(roster));
  if (roster.role && scenario.knight) extra('knight', 'Белый рыцарь', ['horse', 'hand']);
  if (roster.role && scenario.market) extra('merchant', 'Торговец', [], 4);
  return entries;
}

function fighterBody(row, army, options) {
  if (row.unit === 'cart')
    return `<dl class="combat-stats">
    ${sheetStat('Здоровье', '2 ОЗ')}${sheetStat('Броня', 'ПБ')}${sheetStat('Защита', 'Нет')}${sheetStat('Движение', '6″')}
    </dl>${ability('Снабжение', 'Два выстрела дротиками или ангонами вместо одного. Бонус пропадает при уничтожении повозки или если у вола враг без дружественных фигур рядом.')}
    ${ability('Перемещение', 'Как конница, только при контакте вола с союзным пехотинцем. Повозку можно поджечь или разломать. Враг в контакте в конце игры получает 6 добычи.')}`;
  const profile = combatProfile(row, army, options);
  const activeRow = options.dismounted
    ? { ...row, gear: row.gear.filter((key) => key !== 'horse') }
    : row;
  const weapons = [...profile.melee, ...profile.ranged].map((weapon) =>
    renderWeapon(weapon, activeRow, profile)
  );
  return `${fighterStats(profile, row)}
    ${weapons.join('')}
    <div class="abilities">${fighterAbilities(row, profile, army)}</div>`;
}

function fighterCard({ row, name, price }, index, army) {
  const gear = row.gear.map((key) => equipmentName(row.faction, key));
  const quantity = row.quantity > 1 ? row.quantity + ' × ' : '';
  const cost = price === undefined ? 'По сценарию' : price * row.quantity + ' зм';
  function toggle(option, title) {
    return `<label class="combat-option"><input type="checkbox" data-option="${option}">${title}</label>`;
  }
  return `<article class="paper fighter-card" data-index="${index}">
    <div class="between"><h3>${quantity}${name}</h3><strong>${cost}</strong></div>
    ${gear.length ? `<p class="small">${gear.join(' · ')}</p>` : ''}
    ${
      row.unit === 'cart'
        ? ''
        : `<details class="combat-options"><summary>Условия боя</summary>
      ${toggle('cavalry', 'Цель верхом')}
      ${toggle('support', 'Копейщик поддерживает цель')}
      ${toggle('outnumbered', 'Один против нескольких')}
      ${row.skills.includes(17) ? toggle('vikings', 'Против викингов') : ''}
      ${row.faction === 'oldsax' ? toggle('marsh', 'Бой в болоте') : ''}
      ${row.faction === 'mer' && row.unit !== 'chief' && army.merovingianChief ? toggle('woundedChief', 'Аура вождя не действует') : ''}
      ${row.faction === 'rom' && row.unit !== 'chief' ? toggle('unpaid', 'Первая проверка после гибели вождя') : ''}
      ${army.skills.has(romeTalentIds.cry) ? toggle('cry', 'Боевой клич в этой фазе') : ''}
      ${army.cornu ? toggle('cornu', 'В пределах 6″ от корну') : ''}
      ${row.gear.includes('angon') || (row.faction === 'mag' && row.gear.includes('hand')) ? toggle('shieldOnly', 'ЧБ цели только от щита') : ''}
    </details>`
    }
    ${row.gear.includes('horse') ? toggle('dismounted', 'Спешился') : ''}
    ${row.unit === 'berserk' ? toggle('mushrooms', 'Под действием грибов') : ''}
    <div class="fighter-body">${fighterBody(row, army, {})}</div>
  </article>`;
}

function armyNotes(roster, army, summary) {
  const extras = rosterExtras(roster, summary);
  const effects = [];
  for (const faction of new Set(roster.rows.map((row) => row.faction))) {
    if (faction !== roster.faction) effects.push(traits[factionProfileKey(faction)]);
    if (romeFactions[faction])
      effects.push(`<a href="#${faction}">${factionNames[faction]} · особые правила</a>`);
  }
  if (army.cart) effects.push('Пока действует повозка, два выстрела дротиками или ангонами.');
  for (const key of ['flag', 'horn']) {
    const carrier = roster.rows.find((row) => row.gear.includes(key));
    if (carrier) effects.push(equipmentEffect(key, carrier, army));
  }
  for (const id of army.skills) {
    if ([2, 12, 13, 14, 17, 19].includes(id)) continue;
    const name = talents[id].name;
    effects.push(ability(name, talentEffects[name]));
  }
  return `<div class="army-notes">
    <p>${traits[factionProfileKey(roster.faction)]}</p>
    ${extras.length ? `<p>${extras.join(' · ')}</p>` : ''}
    ${effects.length ? `<details><summary>Эффекты отряда · ${effects.length}</summary>${effects.map((effect) => `<div>${effect}</div>`).join('')}</details>` : ''}
    <details><summary>Памятка по броскам</summary>
      ${ability('Броня цели', 'ББ — без брони, ЧБ — частичная, ПБ — полная. Бросайте 1d6 за атаку или выстрел и 1d6 на защиту за каждое попадание. Неудача защиты стоит 1 ОЗ.')}
      ${ability('Пороги', 'Единица всегда провал. Для 7+ нужна 6, затем 4+. Для 8+ нужна 6, затем 5+. Для 9 нужны две шестёрки. Выше 9 порог не растёт. Каждый кубик можно перебросить лишь раз.')}
      ${ability('Рывок', 'Дистанция — ход плюс 1d3″ (1d6 пополам вверх) с учётом талантов. На натуральной 1 нет бонуса к попаданию. Саксы из «Падения Рима» при рывке на борту корабля всегда получают бонус. Само присоединение к бою бонуса не даёт.')}
      ${ability('Против нескольких врагов', 'До трёх против одного. Одиночка атакует только первого и получает −1 к защите от каждого.')}
      ${ability('Против конницы', 'Перед каждой атакой 1d6. На 1–3 цель конь, на 4–6 всадник. К попаданию при стрельбе +1, в ближнем бою −1, кроме копья и его разновидностей.')}
      ${ability('Стрельба', 'В бою стрелять нельзя. С высоты более двух высот цели дальность +5″. За каждое препятствие на линии огня бросьте 1d6, на 1–3 препятствие становится целью.')}
      ${ability('Отступление', 'Только если ещё не двигались. При успехе отойдите на полный ход без бонусов. При провале и успешном рывке врага фигура уничтожена.')}
      <a href="#dice">Кубики</a> · <a href="#meleeTable">Ближний бой</a> · <a href="#shoot">Стрельба</a> · <a href="#wall">Стена щитов</a>
    </details>
  </div>`;
}

function openRosterSheet(roster) {
  const container = selectElement('#rosterSheet');
  const summary = assessRoster(roster);
  const army = armyEffects(roster);
  const entries = sheetEntries(roster, summary);
  const { faction, mission } = rosterDetails(roster);
  const rule = roster.scenario ? 'scenario' + roster.scenario : 'limits';
  const initiative = (value) => (value ? '1d6 ' + signedNumber(value) : '1d6');
  container.innerHTML = `<div class="between sheet-nav">
    <a href="#rosters" class="row back-link">${icon('arrow')}Все отряды</a>
    <a href="#roster-${roster.id}" class="button primary">${icon('edit')}Редактировать</a>
    </div>
    <section class="paper sheet-header">
      <h2>${escapeHtml(roster.name)}</h2>
      <p>${faction} · <a href="#${rule}">${mission}</a></p>
      <div class="sheet-summary"><b>${summary.total} / ${roster.budget} зм</b><b>Бойцы · ${summary.fighters}</b>
      <b>Инициатива · ${statValue(army.initiative, initiative)}</b></div>
      ${summary.valid ? '' : renderValidation(summary)}
      ${armyNotes(roster, army, summary)}
    </section>
    <div class="title"><h2>Карточки бойцов</h2><span class="line"></span></div>
    <p class="small sheet-help">Характеристики даны на одну фигуру. Нажмите на зелёное число или наведите курсор, чтобы увидеть расчёт.</p>
    <div class="sheet-grid">${entries.map((entry, index) => fighterCard(entry, index, army)).join('') || '<p>Отряд пока пуст. Добавьте бойцов в редакторе.</p>'}</div>
    <div id="statTip" class="talent-tooltip" role="tooltip" hidden></div>`;
  container.onchange = ({ target }) => {
    if (!target.dataset.option) return;
    const card = target.closest('.fighter-card');
    const options = {};
    for (const input of card.querySelectorAll('[data-option]'))
      options[input.dataset.option] = input.checked;
    const conditions = card.querySelector('.combat-options');
    const count = conditions.querySelectorAll('input:checked').length;
    conditions.querySelector('summary').textContent = count
      ? 'Условия боя · ' + count
      : 'Условия боя';
    card.querySelector('.fighter-body').innerHTML = fighterBody(
      entries[card.dataset.index].row,
      army,
      options
    );
  };
}

function bindStatTips(container) {
  function hide() {
    const tip = container.querySelector('#statTip');
    if (tip) tip.hidden = true;
  }
  function show(event) {
    const button = event.target.closest('.modified-stat');
    if (!button) return hide();
    const tip = container.querySelector('#statTip');
    tip.textContent = button.dataset.tip;
    tip.hidden = false;
    positionTooltip(tip, button);
  }
  container.addEventListener('focusin', show);
  container.addEventListener('focusout', hide);
  container.addEventListener('click', show);
  container.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'mouse') show(event);
  });
  container.addEventListener('pointerout', (event) => {
    if (event.pointerType === 'mouse') hide();
  });
  document.addEventListener('pointerdown', hide);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
  window.addEventListener('resize', hide);
  window.addEventListener('scroll', () => {
    const tip = container.querySelector('#statTip');
    if (!tip || tip.hidden) return;
    const button = container.querySelector('.modified-stat:focus');
    if (!button) return hide();
    const bounds = button.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > innerHeight) hide();
    else positionTooltip(tip, button);
  });
}

bindStatTips(selectElement('#rosterSheet'));
