// Скрипты загружаются с defer. При запуске разметка и данные уже доступны.
const openReader = createReader();
const openBuilder = createBuilder(createDraftStore(storage));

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

  // Переход из статьи выбирает сценарий однократно. Обновление страницы сохраняет выбор игрока.
  const match = currentRoute().match(/^build-(\d+)$/);
  const scenario = match && scenarioBook[match[1]] ? Number(match[1]) : null;
  if (scenario !== null) history.replaceState(null, '', '#builder');

  const id = currentRoute();
  const building = id === 'builder';
  document.body.classList.toggle('building', building);
  selectElement('#builder').hidden = !building;
  selectElement('#reader').hidden = building;
  selectElement('#rulesTab').classList.toggle('selected', !building && id !== 'saved');
  selectElement('#builderTab').classList.toggle('selected', building);
  selectElement('#saved').classList.toggle('selected', id === 'saved');
  const title = building ? 'Ростербилдер' : 'Правила игры';
  selectElement('h1').textContent = title;
  document.title = 'Pillagepedia — ' + (rules[id]?.title || title);

  if (building) openBuilder(scenario);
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
