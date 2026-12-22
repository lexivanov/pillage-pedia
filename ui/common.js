const selectElement = (selector) => document.querySelector(selector);
const escapeHtml = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const storage = {
  keys() {
    try {
      const prefix = 'pillage.';
      return Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .map((key) => key.slice(prefix.length));
    } catch {
      return [];
    }
  },
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem('pillage.' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem('pillage.' + key, JSON.stringify(value));
    } catch {
      if (key !== 'rosters') notify('Браузер не разрешил сохранение на этом устройстве');
      return false;
    }
  },
};
let toastTimer;

function notify(message) {
  selectElement('#toast').textContent = message;
  selectElement('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => selectElement('#toast').classList.remove('show'), 2600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    notify('Скопировано');
  } catch {
    const field = document.createElement('textarea');
    document.body.append(field);
    field.value = text;
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    if (copied) notify('Скопировано');
    else prompt('Скопируйте текст', text);
  }
}

const iconButton = (image, title, attrs = '') =>
  `<button type="button" class="square" title="${title}" aria-label="${title}" ${attrs}>${icon(image)}</button>`;
document
  .querySelectorAll('[data-icon]')
  .forEach((placeholder) => (placeholder.outerHTML = icon(placeholder.dataset.icon)));

// Старые ссылки и закладки вели на три отдельных списка талантов.
const ruleAlias = (id) => (['talents1', 'talents2', 'talents3'].includes(id) ? 'talents' : id);
const currentRoute = () => ruleAlias(location.hash.slice(1)) || 'basics';
