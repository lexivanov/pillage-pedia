// Состояние поиска и закладок принадлежит только читалке.

function createReader() {
  const bookmarks = new Set(storage.get('saved', []).map(ruleAlias));
  const articleList = selectElement('#articles'),
    searchInput = selectElement('#query'),
    menuButton = selectElement('#menu'),
    contentsList = selectElement('#contents');

  function searchSnippet(terms, body, correction) {
    const line = [correction, ...body]
      .filter(Boolean)
      .map(plainText)
      .find((text) => terms.some((term) => normalizeText(text).includes(term)));
    if (!line) return '';
    const positions = terms
      .map((term) => normalizeText(line).indexOf(term))
      .filter((index) => index >= 0);
    const start = Math.max(0, Math.min(...positions) - 55);
    const end = start + 190;
    const excerpt = (start ? '…' : '') + line.slice(start, end) + (line.length > end ? '…' : '');
    return `<div class="search-snippet">${escapeHtml(excerpt)}</div>`;
  }

  function renderArticle(article, open, terms, faqMode) {
    const { id, title, body, source, links } = article;
    const [faqPage, correction] = faq[id] || [];
    const snippet = terms.length ? searchSnippet(terms, body, correction) : '';
    const update = correction
      ? `<div class="notice">
    <a target="_blank" href="rules_source/Pillage_FAQ_rus.pdf#page=${faqPage}">FAQ 2026 · стр. ${faqPage}</a> ${correction}
  </div>`
      : '';
    const pricesSource = romeFactions[id]
      ? '<p>Таблица цен · ' + sourceLink(article.end) + '</p>'
      : '';
    const content = faqMode
      ? `<a href="#${id}">К правилу «${title}» →</a>`
      : renderParagraphs(body) +
        pricesSource +
        `<div class="related">${icon('link')}${links.map(relatedLink).join('')}</div>`;
    const toggleAttrs = `data-open="${id}" aria-expanded="${open}"`;
    const bookmarkAttrs = `data-save="${id}" aria-pressed="${bookmarks.has(id)}"`;
    const tableClass = id === 'compendiumIntro' ? 'scenario-index' : '';
    return `<article id="rule-${id}" class="paper rule-card ${tableClass} ${open ? 'open' : ''}">
    <div class="rule-header">
      <h3><button ${toggleAttrs}>${title}</button></h3>
      ${sourceLink(source)}
      <div class="actions">
        ${iconButton('link', 'Копировать ссылку', `data-copy="${id}"`)}
        ${iconButton('bookmark', 'Закладка', bookmarkAttrs)}
        ${iconButton('down', 'Показать или скрыть правило', toggleAttrs)}
      </div>
    </div>
    ${snippet}
    <div class="rule-body">${update}${content}</div>
  </article>`;
  }

  function readerPage(id, terms) {
    if (terms.length) {
      const titleMatch = (article) => Number(normalizeText(article.title).includes(terms[0]));
      const items = Object.values(rules)
        .filter((article) => terms.every((term) => article.search.includes(term)))
        .sort((first, second) => titleMatch(second) - titleMatch(first));
      return { title: 'Результаты поиска · ' + items.length, items };
    }
    if (id === 'saved') {
      return { title: 'Закладки', items: [...bookmarks].map((key) => rules[key]).filter(Boolean) };
    }
    if (id === 'faq') {
      return {
        title: 'Разъяснения и поправки',
        items: Object.keys(faq).map((key) => rules[key]),
        activeId: 'faq',
      };
    }
    const section = rules[id]?.group || sections.find((group) => group.id === id) || sections[0];
    const next = sections[sections.indexOf(section) + 1];
    return { title: section.title, items: section.items, activeId: section.id, next };
  }

  function emptyMessage(saved) {
    const title = saved ? 'Пока нет закладок' : 'Ничего не найдено';
    const hint = saved
      ? 'Нажмите на значок закладки рядом с заголовком правила.'
      : 'Попробуйте часть слова или другой запрос.';
    return `<div class="paper empty">${icon(saved ? 'bookmark' : 'search')}<h3>${title}</h3>${hint}</div>`;
  }

  function renderReader() {
    const id = currentRoute();
    const terms = normalizeText(searchInput.value.trim()).split(/\s+/).filter(Boolean);
    const { title, items, activeId, next } = readerPage(id, terms);
    selectElement('#reset').hidden = !terms.length;
    selectElement('kbd').hidden = terms.length > 0;
    const navigation = [...sections, { id: 'faq', icon: 'info', title: 'FAQ 2026' }];
    contentsList.innerHTML = navigation
      .map(
        (section) => `
   <a class="${section.id === activeId ? 'active' : ''}" href="#${section.id}">
    ${icon(section.icon)}${section.title}${icon('right')}
   </a>`
      )
      .join('');

    const faqMode = activeId === 'faq';
    const first = rules[id] || items[0];
    const cards = items.map((article) => {
      const open = faqMode || (!terms.length && article === first);
      return renderArticle(article, open, terms, faqMode);
    });
    const expandButton = `<button id="expand" class="expand-all">${icon('expand')}<span></span></button>`;
    articleList.innerHTML = `
    <div class="title"><h2>${title}</h2><span class="line"></span>${items.length ? expandButton : ''}</div>
    ${cards.join('') || emptyMessage(id === 'saved')}
    ${next ? `<a class="next" href="#${next.id}">${next.title} ${icon('arrow')}</a>` : ''}`;
    if (!items.length) return;
    syncExpandButton();
    selectElement('#expand').onclick = () => {
      const open = !!articleList.querySelector('article:not(.open)');
      articleList.querySelectorAll('article').forEach((element) => toggleArticle(element, open));
      syncExpandButton();
    };
    highlightMatches(articleList, terms);
  }

  function syncExpandButton() {
    selectElement('#expand span').textContent = articleList.querySelector('article:not(.open)')
      ? 'Развернуть всё'
      : 'Свернуть всё';
  }
  function toggleArticle(articleElement, open) {
    articleElement.classList.toggle('open', open);
    articleElement
      .querySelectorAll('[data-open]')
      .forEach((button) => button.setAttribute('aria-expanded', open));
  }
  articleList.onclick = (event) => {
    const button = event.target.closest('button'),
      articleElement = event.target.closest('article');
    if (!articleElement || event.target.closest('a')) return;
    if (button?.dataset.copy)
      return copyText(location.href.split('#')[0] + '#' + button.dataset.copy);
    if (button?.dataset.save) {
      const id = button.dataset.save;
      if (bookmarks.has(id)) bookmarks.delete(id);
      else bookmarks.add(id);
      storage.set('saved', [...bookmarks]);
      button.setAttribute('aria-pressed', bookmarks.has(id));
      notify(bookmarks.has(id) ? 'Добавлено в закладки' : 'Закладка удалена');
      if (currentRoute() === 'saved') renderReader();
      return;
    }
    if (event.target.closest('.rule-header,.search-snippet')) {
      toggleArticle(articleElement, !articleElement.classList.contains('open'));
      syncExpandButton();
    }
  };
  function closeMenu() {
    menuButton.setAttribute('aria-expanded', 'false');
  }
  menuButton.onclick = () =>
    menuButton.setAttribute('aria-expanded', menuButton.getAttribute('aria-expanded') !== 'true');
  searchInput.oninput = () => renderReader();
  selectElement('#reset').onclick = () => {
    searchInput.value = '';
    renderReader();
    searchInput.focus();
  };
  document.addEventListener('keydown', (event) => {
    if (selectElement('#reader').hidden || selectElement('#modal').open) return;
    if (event.key === '/' && document.activeElement !== searchInput) {
      event.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
    if (event.key === 'Escape' && document.activeElement === searchInput)
      selectElement('#reset').click();
  });

  return function openReader() {
    searchInput.value = '';
    closeMenu();
    renderReader();
  };
}
