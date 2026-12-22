// Единственная граница между моделью ростера и форматом старых сохранений.
// Поля f, u и qty и ключи pillage.rows.* должны читаться и прошлыми версиями сайта.

function draftKey({ faction, scenario, role }) {
  return `rows.${faction}.${scenario}.${role}`;
}

function encodeRows(rows) {
  return rows.map(({ faction, unit, quantity, gear, skills }) => ({
    f: faction,
    u: unit,
    qty: quantity,
    gear,
    skills,
  }));
}

function decodeRows(rows) {
  return rows.map(({ f, u, qty, gear, skills }) => ({
    faction: f,
    unit: u,
    quantity: qty,
    gear,
    skills,
  }));
}

function createDraftStore(storage) {
  function current() {
    const saved = storage.get('state');
    if (!saved) return createRoster();
    const { f, scenario, role, budget, rows } = saved;
    return { faction: f, scenario, role, budget, rows: decodeRows(rows) };
  }

  function save({ faction, scenario, role, budget, rows }) {
    const encoded = encodeRows(rows);
    storage.set('state', { f: faction, scenario, role, budget, rows: encoded });
    storage.set(draftKey({ faction, scenario, role }), encoded);
  }

  function switchTo(roster, setting, value) {
    save(roster);
    const next = { ...roster };
    changeRosterSetting(next, setting, value);
    next.rows = decodeRows(storage.get(draftKey(next)) ?? []);
    return next;
  }

  // Импорт может заменить черновик другой фракции. Отмена восстанавливает оба.
  function importDraft(previous, incoming) {
    const key = draftKey(incoming);
    const originalRows = storage.get(key) ?? [];
    save(incoming);
    return function undoImport() {
      storage.set(key, originalRows);
      save(previous);
      return previous;
    };
  }

  return { current, save, switchTo, importDraft };
}
