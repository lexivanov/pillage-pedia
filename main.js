// Скрипты загружаются с defer. При запуске разметка и данные уже доступны.
const openReader = createReader();
const rosterStore = createRosterStore(storage);
const openLibrary = createRosterLibrary(rosterStore);
const openBuilder = createBuilder(rosterStore);

function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  selectElement('#theme').innerHTML = icon(dark ? 'sun' : 'moon');
}
applyTheme(storage.get('dark', false));
selectElement('#theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark');
  storage.set('dark', dark);
  applyTheme(dark);
};

function route() {
  selectElement('#toast').classList.remove('show');
  const modal = selectElement('#modal');
  if (modal.open) modal.close();

  // Из статьи открывается форма нового отряда, уже созданные составы не меняются.
  const scenarioId = currentRoute().match(/^build-(\d+)$/)?.[1];
  const faction = currentRoute().match(/^recruit-([a-z]+)$/)?.[1];
  let initialRoster;
  if (scenarioBook[scenarioId] || factions[faction]) {
    initialRoster = createRoster();
    if (scenarioId) changeRosterSetting(initialRoster, 'scenario', Number(scenarioId));
    else initialRoster.faction = faction;
    history.replaceState(null, '', '#rosters');
  }

  const [, screen, rosterId] = currentRoute().match(/^(roster|sheet)-(\d+)$/) || [];
  const showingSheet = screen === 'sheet';
  const roster = rosterId && rosterStore.get(Number(rosterId));
  if (rosterId && !roster) history.replaceState(null, '', '#rosters');
  const id = currentRoute();
  const building = id === 'rosters' || Boolean(roster);
  document.body.classList.toggle('building', building);
  selectElement('#rosterLibrary').hidden = id !== 'rosters';
  const sheet = selectElement('#rosterSheet');
  sheet.hidden = !roster || !showingSheet;
  if (sheet.hidden) sheet.replaceChildren();
  const builder = selectElement('#builder');
  builder.hidden = !roster || showingSheet;
  if (builder.hidden) builder.replaceChildren();
  selectElement('#reader').hidden = building;
  selectElement('#rulesTab').classList.toggle('selected', !building && id !== 'saved');
  selectElement('#builderTab').classList.toggle('selected', building);
  selectElement('#saved').classList.toggle('selected', id === 'saved');
  const title = building ? 'Мои отряды' : 'Правила игры';
  selectElement('h1').textContent = title;
  document.title = 'Pillagepedia — ' + (roster?.name || rules[id]?.title || title);

  if (roster && showingSheet) openRosterSheet(roster);
  else if (roster) openBuilder(roster);
  else if (building) openLibrary(initialRoster);
  else openReader();
  window.scrollTo(0, 0);
  document.getElementById('rule-' + id)?.scrollIntoView({ block: 'start' });
}

// Повторный щелчок на текущую ссылку не вызывает hashchange.
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    route();
  }
});
window.addEventListener('hashchange', route);
route();
