function rosterDetails(roster) {
  const side = roster.scenario >= 2 ? ' · ' + sidesFor(roster)[roster.role] : '';
  const faction = factionOptions(roster)[roster.faction];
  return { faction, mission: scenarios[roster.scenario] + side };
}

function rosterBadge(faction) {
  let emblem = 'viking';
  let label = 'Раннее Средневековье';
  if (romeFactions[faction]) {
    emblem = 'aquila';
    label = 'Поздняя Античность · Падение Рима';
  } else if (faction === 'free') {
    emblem = 'shield';
    label = 'Универсальный список без привязки к эпохе';
  }
  return `<span class="roster-badge" role="img" aria-label="${label}" title="${label}">${icon(emblem)}</span>`;
}

function rosterCard(roster) {
  const { id, name, budget } = roster;
  const { faction, mission } = rosterDetails(roster);
  const { fighters, total, valid } = assessRoster(roster);
  return `<article class="paper roster-card">
  <a class="roster-link" href="#roster-${id}">
    <div class="row">
      ${rosterBadge(roster.faction)}
      <div><h3>${escapeHtml(name)}</h3><span class="small">${faction}</span></div>
      ${icon('right')}
    </div>
    <span class="row mission-name">${icon('map')}${mission}</span>
    <div class="between roster-figures">
      <span class="row">${icon('users')}Бойцы · ${fighters}</span>
      <strong class="row ${total > budget ? 'danger' : ''}">${icon('coins')}${total} / ${budget} зм</strong>
    </div>
  </a>
  ${sheetLink(roster)}
  <div class="between roster-actions">
   <span class="row small">${icon(valid ? 'check' : 'edit')}${valid ? 'Готов' : 'Черновик'}</span>
   <button class="row duplicate" data-duplicate="${id}">${icon('copy')}Копировать</button>
   ${iconButton('trash', 'Удалить отряд', `data-delete="${id}"`)}
  </div>
 </article>`;
}

function legacySection(drafts) {
  if (!drafts.length) return '';
  const rows = drafts.map(({ roster }, index) => {
    const { faction, mission } = rosterDetails(roster);
    return `<button class="paper between legacy-draft" data-draft="${index}">
    <span>${faction} · ${mission} · ${roster.budget} зм</span>
    <span class="row">Дать имя ${icon('right')}</span>
   </button>`;
  });
  return `<section class="legacy-list"><h3>Прежние черновики</h3>
   <p class="small">Укажите название, чтобы добавить черновик в каталог.</p>${rows.join('')}</section>`;
}

// При создании из правил передаём начальные настройки. Импортированные
// составы и старые черновики требуют только уникального названия.
function openRosterForm(store, roster, { imported = false, draftKey } = {}) {
  const modal = selectElement('#modal');
  const title = imported ? 'Импорт отряда' : draftKey ? 'Назвать черновик' : 'Новый отряд';
  const { faction, mission } = rosterDetails(roster);
  const nameOnly = imported || draftKey;
  modal.oninput = null;
  modal.innerHTML = `<form id="newRosterForm" class="new-roster-form">
  <div class="dialog-header between">
    <h3>${title}</h3><button type="button" class="square" aria-label="Закрыть" data-cancel>${icon('x')}</button>
  </div>
  <div class="config">
   <label>Название отряда
    <input type="text" class="name-input" id="rosterName" required autofocus autocomplete="off"
     placeholder="Например, Северные волки" aria-describedby="nameError" value="${escapeHtml(roster.name ?? '')}">
   </label>
   <p id="nameError" class="small danger name-error" role="alert"></p>
   ${
     nameOnly
       ? `<p>${faction} · ${mission} · ${roster.budget} зм</p>`
       : `<div class="new-roster-fields">${renderRosterFields(roster)}</div>`
   }
  </div>
  <div class="dialog-footer row">
    <button type="button" class="button" data-cancel>Отмена</button>
    <button class="button primary" type="submit">${imported ? 'Импортировать' : 'Создать отряд'}</button>
  </div>
 </form>`;
  const form = modal.querySelector('form');
  const input = form.querySelector('#rosterName');
  const message = form.querySelector('#nameError');
  const submit = form.querySelector('[type=submit]');
  function validate() {
    const error = rosterNameError(store.list(), input.value);
    message.textContent = error;
    input.setAttribute('aria-invalid', Boolean(error));
    submit.disabled = Boolean(error);
    return !error;
  }
  input.oninput = validate;
  if (input.value) validate();
  form.onchange = ({ target }) => {
    if (!target.matches('select')) return;
    const value = target.id === 'faction' ? target.value : Number(target.value);
    const budget = form.querySelector('#budget').valueAsNumber;
    if (Number.isSafeInteger(budget) && budget > 0) roster.budget = budget;
    changeRosterSetting(roster, target.id, value);
    form.querySelector('.new-roster-fields').innerHTML = renderRosterFields(roster);
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    if (!nameOnly) {
      const budget = form.querySelector('#budget').valueAsNumber;
      if (!Number.isSafeInteger(budget) || budget < 1) {
        message.textContent = 'Укажите целый бюджет от 1 зм.';
        return;
      }
      roster.budget = budget;
    }
    try {
      const created = store.add(roster, input.value, draftKey);
      modal.close();
      location.hash = 'roster-' + created.id;
    } catch (error) {
      message.textContent = error.message;
    }
  };
  for (const button of form.querySelectorAll('[data-cancel]')) button.onclick = () => modal.close();
  modal.addEventListener('close', () => form.remove(), { once: true });
  modal.showModal();
  input.select();
}

function createRosterLibrary(store) {
  const library = selectElement('#rosterLibrary');
  const filePicker = selectElement('#rosterFile');
  let drafts = [];
  let items = [];

  function showCards() {
    const query = normalizeText(library.querySelector('input').value.trim());
    const filtered = items.filter((item) => {
      const { faction, mission } = rosterDetails(item);
      return normalizeText([item.name, faction, mission].join(' ')).includes(query);
    });
    const grid = library.querySelector('.roster-grid');
    if (filtered.length) grid.innerHTML = filtered.map(rosterCard).join('');
    else if (query) grid.innerHTML = '<div class="empty paper">По этому запросу отрядов нет.</div>';
    else
      grid.innerHTML = `<div class="empty paper">
    ${icon('shield')}<h3>Здесь будут ваши отряды</h3>
    Дайте отряду имя, выберите сценарий и фракцию или импортируйте состав из файла.
   </div>`;
  }

  function open(initialRoster) {
    items = store.list();
    drafts = store.pendingDrafts();
    library.innerHTML = `<div class="library-toolbar">
   <label class="roster-search" ${items.length ? '' : 'hidden'}>
    ${icon('search')}<input type="search" aria-label="Поиск отрядов" placeholder="Название, фракция или сценарий">
   </label>
   <button id="importFromFile" class="button paper">${icon('upload')}Импорт .txt</button>
   <button id="newRoster" class="button primary">${icon('plus')}Создать отряд</button>
  </div>
  <div class="roster-grid"></div>
  ${legacySection(drafts)}
  <p class="small library-note">Отряды сохраняются в этом браузере. Для переноса на другое устройство используйте экспорт в .txt.</p>`;
    library.querySelector('input').oninput = showCards;
    showCards();
    if (initialRoster) openRosterForm(store, initialRoster);
  }

  library.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'newRoster') return openRosterForm(store, createRoster());
    if (button.id === 'importFromFile') return filePicker.click();
    const { draft, duplicate, delete: remove } = button.dataset;
    if (draft !== undefined) {
      const { roster, key } = drafts[draft];
      return openRosterForm(store, roster, { draftKey: key });
    }
    try {
      if (duplicate) {
        const copy = store.duplicate(Number(duplicate));
        open();
        const link = library.querySelector(`[href="#roster-${copy.id}"]`);
        link.focus();
        notify('Создан отряд «' + copy.name + '»');
      }
      if (remove) {
        const roster = store.get(Number(remove));
        if (roster && confirm(`Удалить отряд «${roster.name}»? Это действие нельзя отменить.`)) {
          store.remove(roster.id);
          open();
          notify('Отряд удалён');
        }
      }
    } catch (error) {
      notify(error.message);
    }
  });

  filePicker.onchange = async () => {
    const file = filePicker.files[0];
    filePicker.value = '';
    if (!file) return;
    const route = currentRoute();
    try {
      const incoming = parseRoster(await file.text());
      if (currentRoute() === route) openRosterForm(store, incoming, { imported: true });
    } catch (error) {
      notify('Импорт не выполнен. ' + error.message);
    }
  };
  return open;
}
