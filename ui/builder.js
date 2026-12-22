// Обработчики ставятся один раз на контейнер. Внутри него можно обновлять
// только предпросмотр, не прерывая ввод бюджета и не сбрасывая фокус.

function createBuilder(drafts) {
  const container = selectElement('#builder');
  let roster;
  let origin;
  let previewVisible = false;
  let undo = null;

  function render() {
    container.innerHTML = renderBuilderLayout(roster, origin);
    renderPreview();
  }

  function renderPreview() {
    const summary = assessRoster(roster);
    selectElement('#view').textContent = `Ростер · ${summary.total} / ${roster.budget}`;
    selectElement('#preview').innerHTML = renderRosterPreview(roster, summary, Boolean(undo));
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

  function switchDraft(setting, value) {
    roster = drafts.switchTo(roster, setting, value);
    origin = roster.faction;
    previewVisible = false;
    undo = null;
    drafts.save(roster);
    render();
  }

  function replaceRows(rows) {
    const previousRows = roster.rows;
    undo = () => ({ ...roster, rows: previousRows });
    roster = { ...roster, rows };
    drafts.save(roster);
    renderPreview();
  }

  function generate() {
    const rows = generateRoster(roster);
    if (!rows)
      return notify(
        `Недостаточно золота для обязательного состава. Нужно хотя бы ${minimumBudget(roster)} зм.`
      );
    replaceRows(rows);
    showPreview(true);
    notify('Отряд собран');
  }

  async function importFile(file) {
    if (!file) return;
    try {
      const incoming = parseRoster(await file.text());
      if (currentRoute() !== 'builder') return;
      const restore = drafts.importDraft(roster, incoming);
      undo = () => {
        const previous = restore();
        origin = previous.faction;
        return previous;
      };
      roster = incoming;
      origin = roster.faction;
      previewVisible = true;
      render();
      notify('Ростер импортирован');
    } catch (error) {
      notify('Импорт не выполнен. ' + error.message);
    }
  }

  container.addEventListener('input', ({ target }) => {
    if (target.id !== 'budget') return;
    const budget = target.valueAsNumber;
    if (!Number.isSafeInteger(budget) || budget <= 0) return;
    roster.budget = budget;
    drafts.save(roster);
    renderPreview();
  });

  container.addEventListener('change', ({ target }) => {
    switch (target.id) {
      case 'scenario':
      case 'role':
        return switchDraft(target.id, Number(target.value));
      case 'faction':
        return switchDraft('faction', target.value);
      case 'origin':
        origin = target.value;
        return render();
      case 'budget':
        target.value = roster.budget;
        break;
      case 'rosterFile':
        importFile(target.files[0]);
        target.value = '';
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
      case 'generate':
        return generate();
      case 'choose':
        return showPreview(false);
      case 'view':
        return showPreview(true);
      case 'copyList':
        return copyText(clipboardRoster(roster));
      case 'clearList':
        if (roster.rows.length) replaceRows([]);
        return;
      case 'undo':
        roster = undo();
        undo = null;
        drafts.save(roster);
        return render();
    }
    if (button.dataset.unit) {
      return editUnit(roster, createUnit(origin, button.dataset.unit), replaceRows);
    }
    handleRowAction(button.dataset);
  });

  return function openBuilder(scenario) {
    roster ??= drafts.current();
    origin ??= roster.faction;
    if (scenario !== null && scenario !== roster.scenario) return switchDraft('scenario', scenario);
    drafts.save(roster);
    render();
  };
}

function downloadRoster(roster) {
  const file = new Blob(['\uFEFF', rosterText(roster)], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `Pillagepedia — ${factionNames[roster.faction]} — ${roster.budget} зм.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
