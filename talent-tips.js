// Краткие игровые эффекты из книги (стр. 90–92), «Востока» и FAQ 1.2.
const talentEffects = {
  'Физическая Подготовка': 'Пехота игнорирует штраф к движению за преодолимые препятствия и может совершать рывок через них.',
  'Дрессировщик Собак': 'У каждого хозяина своры 4 пса вместо 3. Платите 10 зм за каждого хозяина. Против одного врага одновременно сражаются не больше трёх псов.',
  'Природная Сила': 'Вождь получает 1 дополнительное очко здоровья. Теперь у него 4 очка вместо 3.',
  'Гранд Маршал Конницы': 'Конница не теряет движение при пересечении преодолимых препятствий и получает +1 к броску на падение. Всадники при этом не падают.',
  'Охотник': 'Пехота проходит труднопроходимую местность как обычную. Движение конницы сокращается вдвое вместо четырёх раз.',
  'Король Засад': 'До расстановки тайно запишите позиции до 25% фигур (округляйте вверх). Выведите всех одновременно в любую фазу движения. Они могут двигаться и совершать рывки. По FAQ запрещены особые персонажи, особое снаряжение и засады в зоне развёртывания врага.',
  'Непристойные Провокации': 'В первом ближнем бою партии противник получает −1 ко всем броскам на попадание.',
  'Обучение Стрельбе': 'Дальность стрельбы всего вашего оружия дальнего боя увеличивается на 2″.',
  'Мастер Уклонения': 'Пешие фигуры получают +1 к броску на отступление. Успех на 3+.',
  'Владение Тесаком': 'При рывке каждый пеший воин может провести дополнительную атаку импровизированным оружием без бонуса за рывок. Противник защищается как обычно.',
  'Мастер Изматывания': 'Конница успешно отступает на 3+ вместо 4+.',
  'Угощение Медовухой': 'Все ваши фигуры получают +1″ к рывку. Дистанция равна обычному движению плюс 1d3″ и ещё 1″.',
  'Кротовье Чутьё': 'Вождь автоматически проходит броски на поиск добычи.',
  'Взор Одина': 'Вождь может совершить рывок на противника без линии видимости.',
  'Специалист по Ядам': 'В начале игры выберите вражеского вождя и один раз бросьте 1d6. На 1–2 ничего не происходит, на 3–4 вождь не действует до второго хода, на 5–6 теряет 1 очко здоровья.',
  'Хранитель Реликвии': 'Вождь и все союзники в пределах 6″ от него могут перебрасывать неудачные броски на попадание в ближнем бою.',
  'Владение Щитом': 'Для создания и поддержания стены щитов достаточно 4 фигур вместо 5.',
  'Истребитель Язычников': 'Вождь получает +1 к броскам на попадание против викингов. На другие фракции бонус не действует.',
  'Быстрый как Молния': 'Вождь даёт +1 к броскам на инициативу.',
  'Тэн': 'Назначьте тэном одну фигуру с любым классом брони. Если она в пределах 2″ от вождя, он игнорирует первое полученное ранение.',
  'Боевые Кони': 'Боевые кони получают частичную броню (ЧБ) вместо обычного класса без брони (ББ).',
  'Война Огня': 'Все ваши фигуры получают +1 к броскам на поджог.',
  'Верность Императору': 'Армия не проходит проверку боевого духа при уходе вождя с поля боя.',
  'Запасные Лошади': 'В начале фазы движения за каждого всадника, потерявшего коня в прошлый ход, бросьте 1d6. На 6 он получает нового коня и не двигается в этот ход. Иначе движется как обычно и остаётся пешим до конца партии.',
  'Подкуп': 'После расстановки выберите обычного вражеского воина без особого снаряжения. На 4+ он переходит к вам. Поставьте его в своей зоне развёртывания.'
};

function bindTalentTips(modal) {
  const tip = modal.querySelector('[role=tooltip]');
  const events = new AbortController();
  const on = (node, event, fn, capture = false) =>
    node.addEventListener(event, fn, {signal: events.signal, capture});
  let timer, held, start;

  function hide() {
    clearTimeout(timer);
    tip.hidden = true;
  }

  function show(label) {
    const talent = talents[label.querySelector('input').dataset.skill];
    tip.querySelector('strong').textContent = talent.name;
    tip.querySelector('span').textContent = talentEffects[talent.name];
    tip.hidden = false;
    const box = label.getBoundingClientRect();
    const margin = 10;
    const x = box.left + (box.width - tip.offsetWidth) / 2;
    const y = box.top - tip.offsetHeight - margin;
    const top = y >= margin ? y : box.bottom + margin;
    tip.style.left = Math.max(margin, Math.min(x, innerWidth - tip.offsetWidth - margin)) + 'px';
    tip.style.top = Math.max(margin, Math.min(top, innerHeight - tip.offsetHeight - margin)) + 'px';
  }

  on(modal, 'close', () => events.abort());
  on(modal, 'scroll', () => {
    const hovered = modal.querySelector('.skill:hover');
    if (!start && hovered && matchMedia('(hover:hover)').matches) show(hovered);
    else hide();
  });
  on(window, 'resize', hide);
  on(modal, 'keydown', e => {
    if (e.key === 'Escape' && !tip.hidden) {
      e.preventDefault();
      hide();
    }
  });
  on(modal, 'pointerdown', e => {
    held = null;
    const label = e.target.closest('.skill');
    if (label && e.pointerType === 'mouse') return;
    hide();
    if (!label || !e.isPrimary) return;
    start = e;
    timer = setTimeout(() => {
      held = label;
      show(label);
    }, 480);
  });
  on(modal, 'pointermove', e => {
    if (start && Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 10) hide();
  });
  function release() {
    clearTimeout(timer);
    start = null;
  }
  on(modal, 'pointerup', release);
  on(modal, 'pointercancel', release);
  // Некоторые браузеры отправляют click и после долгого нажатия на label.
  on(modal, 'click', e => {
    if (held?.contains(e.target) && e.detail !== 0) {
      e.preventDefault();
      held = null;
    }
  }, true);
  for (const label of modal.querySelectorAll('.skill')) {
    on(label, 'contextmenu', e => e.preventDefault());
    on(label, 'pointerenter', e => { if (e.pointerType === 'mouse') show(label) });
    on(label, 'pointerleave', e => { if (e.pointerType === 'mouse') hide() });
    on(label, 'focusin', e => { if (e.target.matches(':focus-visible')) show(label) });
    on(label, 'focusout', hide);
  }
}
