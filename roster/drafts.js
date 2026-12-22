// Имя можно менять. Постоянный числовой id нужен для адреса редактора и автосохранения.
function cleanRosterName(name) {
  return name.normalize('NFC').trim().replace(/\s+/gu, ' ');
}

function rosterNameError(items, name, exceptId) {
  const cleaned = cleanRosterName(name);
  if (!cleaned) return 'Введите название отряда.';
  const taken = items.some(
    (item) => item.id !== exceptId && item.name.toLowerCase() === cleaned.toLowerCase()
  );
  return taken ? 'Отряд с таким названием уже есть.' : '';
}

function createRosterStore(storage) {
  // Читаем актуальный каталог и записываем его целиком за один setItem.
  // Отдельные снимки не дают редактору менять исходный отряд до успешной записи.
  function read() {
    const saved = storage.get('rosters');
    return saved ? structuredClone(saved) : { nextId: 1, items: [], claimedDrafts: [] };
  }

  function write(catalog) {
    if (storage.set('rosters', catalog) === false) {
      throw new Error('Не удалось сохранить отряд. Проверьте доступ и свободное место в браузере.');
    }
  }

  function get(id) {
    return read().items.find((item) => item.id === id);
  }

  function add(roster, name, draftKey) {
    const catalog = read();
    const error = rosterNameError(catalog.items, name);
    if (error) throw new Error(error);
    const item = { ...structuredClone(roster), name: cleanRosterName(name), id: catalog.nextId++ };
    catalog.items.unshift(item);
    if (draftKey) catalog.claimedDrafts.push(draftKey);
    write(catalog);
    return structuredClone(item);
  }

  function update(roster) {
    const catalog = read();
    const index = catalog.items.findIndex((item) => item.id === roster.id);
    if (index < 0) throw new Error('Отряд уже удалён.');
    const error = rosterNameError(catalog.items, roster.name, roster.id);
    if (error) throw new Error(error);
    const item = { ...roster, name: cleanRosterName(roster.name) };
    catalog.items[index] = structuredClone(item);
    write(catalog);
    return item;
  }

  function duplicate(id) {
    const { items } = read();
    const original = items.find((item) => item.id === id);
    if (!original) throw new Error('Отряд уже удалён.');
    const names = new Set(items.map((item) => item.name.toLowerCase()));
    let name = `${original.name} (Копия)`;
    let number = 2;
    while (names.has(name.toLowerCase())) name = `${original.name} (Копия ${number++})`;
    return add(original, name);
  }

  function remove(id) {
    const catalog = read();
    catalog.items = catalog.items.filter((item) => item.id !== id);
    write(catalog);
  }

  function pendingDrafts() {
    return legacyDrafts(storage, read().claimedDrafts);
  }

  return { list: () => read().items, get, add, update, duplicate, remove, pendingDrafts };
}

// До каталога хранился один безымянный набор бойцов на фракцию, сценарий и сторону.
// Только у последнего открытого набора сохранился пользовательский бюджет.
// Оригинальные данные оставляем на месте, их ключи отмечаем при присвоении имени.
function legacyDrafts(storage, claimed) {
  const last = storage.get('state');
  const lastKey = last && `rows.${last.f}.${last.scenario}.${last.role}`;
  const keys = new Set(storage.keys());
  if (lastKey) keys.add(lastKey);
  const drafts = [];
  for (const key of keys) {
    const match = key.match(/^rows\.([a-z]+)\.(\d+)\.([01])$/);
    if (!match || claimed.includes(key)) continue;
    const [, faction, scenario, role] = match;
    const rows = key === lastKey ? last.rows : storage.get(key);
    if (!rows?.length || !scenarios[scenario] || !factionNames[faction]) continue;
    const roster = { faction, scenario: Number(scenario), role: Number(role) };
    const rules = scenarioRules(roster);
    roster.budget = key === lastKey ? last.budget : (rules.budgets?.[roster.role] ?? rules.budget);
    roster.rows = rows.map(({ f, u, qty, gear, skills }) => ({
      faction: f,
      unit: u,
      quantity: qty,
      gear,
      skills,
    }));
    drafts.push({ key, roster });
  }
  return drafts;
}
