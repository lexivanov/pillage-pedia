// Одни и те же обозначения в редакторе и на игровых карточках.
const threshold = (value) => (value === 6 || value === 9 ? String(value) : value + '+');
const inches = (value) => String(value).replace('.', ',') + '″';
const signedNumber = (value) => (value < 0 ? '−' : '+') + Math.abs(value);
const armourName = (level) => armourClasses[level];

function statValue(stat, format = String) {
  const value = format(stat.value);
  if (!stat.modifiers.length) return value;
  const changes = stat.modifiers.map(({ label, delta }) =>
    format === threshold
      ? label + ' ' + signedNumber(delta) + ' к порогу'
      : label + ' ' + signedNumber(delta)
  );
  const name = format === threshold ? 'Базовый порог' : 'Базовое значение';
  if (format === threshold) {
    const raw = stat.modifiers.reduce((sum, change) => sum + change.delta, stat.base);
    if (raw < 2) changes.push('Единица всегда означает неудачу');
    if (raw > 9) changes.push('Максимальный порог 9');
    if (stat.value > 6) changes.push('Бросьте 6, затем ' + threshold(stat.value - 3));
  }
  const tip = [name + ' ' + format(stat.base), ...changes, 'Итого ' + value].join('\n');
  return `<button type="button" class="modified-stat" data-tip="${escapeHtml(tip)}"
    aria-label="${escapeHtml(value + '. ' + tip)}">${value}</button>`;
}

function defenceText(defence, interactive = true) {
  const target = interactive
    ? statValue(defence.target, threshold)
    : threshold(defence.target.value);
  return armourName(defence.level) + ' · ' + target;
}

function weaponEffect(weapon, row) {
  const { key, mountedAxe, sabre } = weapon;
  if (mountedAxe)
    return 'Верхом считается одноручным оружием. Всегда бьёт последним, щит в бою недоступен.';
  if (sabre && weapon.shieldOnly)
    return 'ЧБ только от щита. Штраф −1 к попаданию учтён только против ПБ.';
  if (sabre)
    return 'Против доспехов −1 к попаданию уже учтён. Если ЧБ даёт только щит, базовый порог 4+.';
  if (key === 'axe') {
    const expert = row.unit === 'huscarl' || row.faction === 'rus';
    return (
      (row.unit === 'berserk'
        ? 'Две руки. Берсерк отменяет защиту цели. '
        : 'Две руки. −1 к защите цели. ') +
      (expert ? 'Удары одновременны даже без рывка.' : 'Без рывка бьёт последним.')
    );
  }
  if (key === 'spear')
    return row.gear.includes('horse')
      ? 'При рывке верхом бьёт первым. Игнорирует штраф к попаданию по коннице.'
      : 'Поддержка одного пешего союзника в контакте даёт его врагам −1 к попаданию. Без штрафа против конницы.';
  return {
    bare: 'Без оружия.',
    knife: 'Бесплатно. В ближнем бою так же бьют оружием стрелка.',
    hand: 'Одна рука свободна для щита.',
    pair: '+1 атака, −1 к своей защите. Нельзя взять щит и стрелковое оружие.',
    pike: '−1 к защите цели и владельца, в том числе от стрельбы по владельцу. Поддержка через союзника по прямой. Пороги взяты у копья — трактовка автора.',
    sling: 'Можно стрелять после полного движения.',
    darts: weapon.supplied
      ? 'Пока действует повозка, два выстрела вместо одного.'
      : 'Один выстрел даже после полного движения. С повозкой — два.',
    bow: 'Залповый огонь от четырёх неподвижных лучников.',
    composite: 'Можно стрелять верхом и вести залповый огонь.',
    crossbow: '−1 к защите цели. Стреляет только с места.',
  }[key];
}

const equipmentEffects = {
  armour: 'ЧБ самостоятельно, ПБ со щитом. Снижает скорость пехоты.',
  shield: 'ЧБ без доспехов, ПБ с ними. Пешком можно поднять вместо атак для +1 к защите.',
  horse:
    'При рывке пехота в контакте получает −1 к защите. Верхом стреляют только дротиками или из составного лука.',
  flag: 'Носителю −1 к защите. В радиусе 6″, включая носителя, автоматический успех духа и переброс единиц на попадание в ближнем бою.',
  horn: 'Союзникам в радиусе 6″ +2″ к движению и автоматический успех духа. Сам горнист не получает прибавку к движению.',
  dogs: 'Хозяин в ББ. Пока псы на привязи, рывок возможен только на свору.',
};
