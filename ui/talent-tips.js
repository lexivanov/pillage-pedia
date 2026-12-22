function positionTooltip(tooltip, label) {
  const bounds = label.getBoundingClientRect();
  const margin = 10;
  const x = bounds.left + (bounds.width - tooltip.offsetWidth) / 2;
  const y = bounds.top - tooltip.offsetHeight - margin;
  const top = y >= margin ? y : bounds.bottom + margin;
  tooltip.style.left =
    Math.max(margin, Math.min(x, innerWidth - tooltip.offsetWidth - margin)) + 'px';
  tooltip.style.top =
    Math.max(margin, Math.min(top, innerHeight - tooltip.offsetHeight - margin)) + 'px';
}

function bindTalentTips(modal) {
  const tooltip = modal.querySelector('[role=tooltip]');
  const events = new AbortController();
  const on = (node, event, handler, capture = false) =>
    node.addEventListener(event, handler, { signal: events.signal, capture });
  let holdTimer, heldLabel, startEvent;

  function hide() {
    clearTimeout(holdTimer);
    tooltip.hidden = true;
  }

  function show(label) {
    const talent = talents[label.querySelector('input').dataset.skill];
    tooltip.querySelector('strong').textContent = talent.name;
    tooltip.querySelector('span').textContent = talentEffects[talent.name];
    tooltip.hidden = false;
    positionTooltip(tooltip, label);
  }

  on(modal, 'close', () => events.abort());
  on(modal, 'scroll', () => {
    const hovered = modal.querySelector('.skill:hover');
    if (!startEvent && hovered && matchMedia('(hover:hover)').matches) show(hovered);
    else hide();
  });
  on(window, 'resize', hide);
  on(modal, 'keydown', (event) => {
    if (event.key === 'Escape' && !tooltip.hidden) {
      event.preventDefault();
      hide();
    }
  });
  on(modal, 'pointerdown', (event) => {
    heldLabel = null;
    const label = event.target.closest('.skill');
    if (label && event.pointerType === 'mouse') return;
    hide();
    if (!label || !event.isPrimary) return;
    startEvent = event;
    holdTimer = setTimeout(() => {
      heldLabel = label;
      show(label);
    }, 480);
  });
  on(modal, 'pointermove', (event) => {
    if (
      startEvent &&
      Math.hypot(event.clientX - startEvent.clientX, event.clientY - startEvent.clientY) > 10
    )
      hide();
  });
  function release() {
    clearTimeout(holdTimer);
    startEvent = null;
  }
  on(modal, 'pointerup', release);
  on(modal, 'pointercancel', release);
  // Некоторые браузеры отправляют click и после долгого нажатия на label.
  on(
    modal,
    'click',
    (event) => {
      if (heldLabel?.contains(event.target) && event.detail !== 0) {
        event.preventDefault();
        heldLabel = null;
      }
    },
    true
  );
  for (const label of modal.querySelectorAll('.skill')) {
    on(label, 'contextmenu', (event) => event.preventDefault());
    on(label, 'pointerenter', (event) => {
      if (event.pointerType === 'mouse') show(label);
    });
    on(label, 'pointerleave', (event) => {
      if (event.pointerType === 'mouse') hide();
    });
    on(label, 'focusin', (event) => {
      if (event.target.matches(':focus-visible')) show(label);
    });
    on(label, 'focusout', hide);
  }
}
