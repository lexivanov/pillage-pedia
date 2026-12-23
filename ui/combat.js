// Одни и те же обозначения в редакторе и на игровых карточках.
const threshold = (value) => (value === 6 || value === 9 ? String(value) : value + '+');
const inches = (value) => String(value).replace('.', ',') + '″';
const signedNumber = (value) => (value < 0 ? '−' : '+') + Math.abs(value);
const armourName = (level) => armourClasses[level];

function statValue(stat, format = String) {
  const value = format(stat.value);
  if (!stat.modifiers.length) return value;
  const suffix = format === threshold ? ' к порогу' : format === inches ? '″' : '';
  const changes = stat.modifiers.map(
    ({ label, delta }) => label + ' ' + signedNumber(delta) + suffix
  );
  const name = format === threshold ? 'Базовый порог' : 'Базовое значение';
  const tip = [name + ' ' + format(stat.base), ...changes].join('\n');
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
  if (key === 'hasta')
    return weapon.throwingHasta
      ? 'Метание как дротик. После броска гаста остаётся у бойца. Повозка не удваивает выстрел.'
      : 'В бою как копьё, но без поддержки. Можно метать вместо другого стрелкового оружия. Учитывается в лимите стрелков.';
  if (key === 'kontos')
    return 'Только при рывке верхом. Немедленный бой, −1 к защите цели, без ответной атаки. Затем смените оружие.';
  if (key === 'angon')
    return weapon.shieldOnly
      ? 'Учтён щит у цели в ЧБ. Действует как дротик, повозка даёт второй выстрел.'
      : 'Как дротик. Против ЧБ от щита базовое попадание на 4+. Повозка даёт второй выстрел.';
  if (key === 'francisca')
    return 'Бросок после объявления рывка до реакции противника и измерения дистанции. −1 к защите. Если цель погибла, рывок отменяется и движение закончено. Совместима с копьём.';
  if (key === 'plumbata')
    return 'Только в ответ на рывок противника, даже после движения. Без штрафов за выстрел в упор и дальнюю дистанцию.';
  if (key === 'darts' && row.faction === 'oldpict')
    return 'Один выстрел после любого движения. У пиктов нет штрафа за дальнюю дистанцию.';
  if (key === 'composite' && row.faction === 'hun')
    return 'Без штрафа за дальнюю дистанцию. Стрельба верхом и залповый огонь.';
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
  horse: 'При рывке пехота в контакте получает −1 к защите.',
  flag: 'Носителю −1 к защите. В радиусе 6″, включая носителя, автоматический успех духа и переброс единиц на попадание в ближнем бою.',
  horn: 'Союзникам в радиусе 6″ +2″ к движению и автоматический успех духа. Сам горнист не получает прибавку к движению.',
  dogs: 'Хозяин в ББ. Пока псы на привязи, рывок возможен только на свору.',
};

function equipmentEffect(key, row, army) {
  if (key === 'flag') {
    const common = 'Носителю −1 к защите. В 6″, включая носителя, автоматический успех духа и ';
    if (row.faction === 'rom') return common + 'переброс всех неудачных бросков на защиту.';
    if (row.faction === 'vis') return common + 'переброс всех промахов в ближнем бою.';
    if (row.faction === 'brit')
      return (
        equipmentEffects.flag + ' Рывок врага на романо-бритта в 6″ от штандарта короче на 2″.'
      );
  }
  if (key === 'horn' && army.skills.has(romeTalentIds.cornu))
    return (
      equipmentEffects.horn +
      ' Корну даёт союзникам в 6″ +1 к броску и +2″ к дистанции отступления.'
    );
  if (key === 'armour' && row.faction === 'oldpict' && row.unit === 'warrior')
    return 'Две бесплатные кольчуги на вождя. С щитом дают ПБ.';
  if (key === 'horse') {
    const weapons = [...rangedWeapons, 'hasta'].filter(
      (item) => item in unitProfiles(row.faction)[row.unit] && canShootMounted(row.faction, item)
    );
    const shooting = weapons.map((item) => equipmentName(row.faction, item)).join(', ');
    return [
      equipmentEffects.horse,
      shooting && 'Стрельба верхом — ' + shooting + '.',
      hasLasso({ ...row, gear: [...row.gear, 'horse'] }) && 'Лассо бесплатно.',
    ]
      .filter(Boolean)
      .join(' ');
  }
  return equipmentEffects[key];
}
