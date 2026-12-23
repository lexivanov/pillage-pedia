// Обработчики ставятся один раз на контейнер. Внутри него можно обновлять
// только предпросмотр, не прерывая ввод бюджета и не сбрасывая фокус.

function createBuilder(store) {
  const container = selectElement('#builder');
  let roster;
  let origin;
  let previewVisible = false;
  let undo = null;
  let removedCount = 0;

  function render() {
    container.innerHTML = renderBuilderLayout(roster, origin);
    renderPreview();
    saveStatus();
  }

  function renderPreview() {
    const summary = assessRoster(roster);
    selectElement('#view').textContent = `Состав · ${summary.total} / ${roster.budget}`;
    selectElement('#preview').innerHTML = renderRosterPreview(roster, summary, Boolean(undo));
    const notice = container.querySelector('.roster-changes');
    notice.hidden = !removedCount;
    if (removedCount)
      notice.querySelector('span').textContent =
        `Из-за новых ограничений из отряда убрано бойцов: ${removedCount}.`;
    showPreview(previewVisible);
  }

  function showPreview(visible) {
    previewVisible = visible;
    const columns = container.querySelector('.roster-columns');
    columns.classList.toggle('view', visible);
    selectElement('#view').classList.toggle('chosen', visible);
    selectElement('#choose').classList.toggle('chosen', !visible);
    const tabs = container.querySelector('.roster-tabs');
    if (matchMedia('(max-width: 760px)').matches && tabs.getBoundingClientRect().top <= 12)
      columns.scrollIntoView();
  }

  function saveStatus(error = '') {
    const message = container.querySelector('#saveStatus');
    message.classList.toggle('danger', Boolean(error));
    message.textContent = error || 'Сохранено в браузере';
  }

  function commit(next) {
    try {
      roster = store.update(next);
      saveStatus();
      return true;
    } catch (error) {
      saveStatus(error.message);
      return false;
    }
  }

  function switchSetting(setting, value) {
    const previous = roster;
    const next = { ...roster };
    changeRosterSetting(next, setting, value);
    // Смена сценария не должна подменять отряд чужим черновиком.
    // При смене фракции или несовместимости набора даём отменить сброс.
    next.rows = compatibleRows(previous, next);
    if (!commit(next)) {
      container.querySelector('#' + setting).value = previous[setting];
      return;
    }
    const count = (rows) => rows.reduce((sum, row) => sum + row.quantity, 0);
    removedCount = count(previous.rows) - count(next.rows);
    undo = () => ({ ...previous, name: roster.name });
    origin = roster.faction;
    previewVisible = false;
    render();
  }

  function replaceRows(rows) {
    if (
      hasFederates(roster) &&
      rows.some((row) => row.faction !== 'rom') &&
      !hasFederates({ ...roster, rows })
    ) {
      notify('Сначала уберите федератов из отряда.');
      return false;
    }
    const previousRows = roster.rows;
    if (!commit({ ...roster, rows })) return false;
    removedCount = 0;
    undo = () => ({ ...roster, rows: previousRows });
    if (roster.faction === 'rom') {
      if (!recruitmentOrigins(roster).includes(origin)) origin = roster.faction;
      selectElement('#catalog').outerHTML = renderCatalog(roster, origin);
    }
    renderPreview();
    return true;
  }

  container.addEventListener('input', ({ target }) => {
    if (target.id === 'editRosterName') {
      const valid = commit({ ...roster, name: target.value });
      target.setAttribute('aria-invalid', !valid);
      if (valid) document.title = 'Pillagepedia — ' + roster.name;
      return;
    }
    if (target.id !== 'budget') return;
    const budget = target.valueAsNumber;
    if (!Number.isSafeInteger(budget) || budget <= 0) return;
    if (commit({ ...roster, budget })) renderPreview();
  });

  container.addEventListener('focusout', ({ target }) => {
    if (target.id !== 'editRosterName') return;
    target.value = roster.name;
    target.removeAttribute('aria-invalid');
    saveStatus();
  });

  container.addEventListener('change', ({ target }) => {
    switch (target.id) {
      case 'scenario':
      case 'role':
        return switchSetting(target.id, Number(target.value));
      case 'faction':
        return switchSetting('faction', target.value);
      case 'origin':
        origin = target.value;
        return render();
      case 'budget':
        target.value = roster.budget;
        break;
    }
  });

  function handleRowAction(data) {
    if (data.edit !== undefined) {
      const index = Number(data.edit);
      return editUnit(roster, structuredClone(roster.rows[index]), replaceRows, index);
    }
    if (data.remove !== undefined) {
      return replaceRows(roster.rows.filter((_, index) => index !== Number(data.remove)));
    }
    if (data.plus === undefined && data.minus === undefined) return;
    const index = Number(data.plus ?? data.minus);
    const increment = data.plus !== undefined;
    const rows = roster.rows.slice();
    const quantity = rows[index].quantity + (increment ? 1 : -1);
    rows[index] = { ...rows[index], quantity };
    if (increment) {
      const [error] = assessRoster({ ...roster, rows }).errors;
      if (error) return notify(error);
    }
    replaceRows(rows);
  }

  container.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    switch (button.id) {
      case 'importRoster':
        return selectElement('#rosterFile').click();
      case 'exportRoster':
        return downloadRoster(roster);
      case 'choose':
        return showPreview(false);
      case 'view':
        return showPreview(true);
      case 'copyList':
        return copyText(clipboardRoster(roster));
      case 'clearList':
        if (roster.rows.length) replaceRows([]);
        return;
      case 'undoSettings':
      case 'undo':
        if (!commit(undo())) return;
        origin = roster.faction;
        removedCount = 0;
        undo = null;
        return render();
    }
    if (button.dataset.unit) {
      return editUnit(roster, createUnit(origin, button.dataset.unit), replaceRows);
    }
    handleRowAction(button.dataset);
  });

  return function openBuilder(item) {
    if (item.id !== roster?.id) {
      removedCount = 0;
      undo = null;
      previewVisible = false;
      origin = item.faction;
    }
    roster = item;
    render();
  };
}

function downloadRoster(roster) {
  const file = new Blob(['\uFEFF', rosterText(roster)], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  const filename = roster.name.replace(/[\\/:*?"<>|]/g, '-').slice(0, 80);
  link.download = `Pillagepedia — ${filename} — ${roster.budget} зм.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
