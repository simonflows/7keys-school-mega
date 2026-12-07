function words(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').match(/[\p{L}\p{N}]+/gu) ?? [];
}

for (const root of document.querySelectorAll('[data-answers]')) {
  const nav = root.querySelector('[data-answers-nav]');
  const search = root.querySelector('[data-answers-search]');
  const query = search.querySelector('input');
  const clear = search.querySelector('[data-answers-clear]');
  const status = root.querySelector('[data-answers-status]');
  const chapters = Array.from(nav.querySelectorAll('a'), link => {
    const section = document.getElementById(link.hash.slice(1));
    const questions = section.querySelector('[data-answers-questions]');
    const toggle = section.querySelector('[data-answers-toggle]');
    const toggleLabel = toggle.querySelector('span');
    const answers = Array.from(section.querySelectorAll('[data-answers-item]'), answer => ({
      answer,
      searchText: words(`${answer.textContent} ${answer.dataset.keywords}`).join(' '),
    }));
    return { link, section, questions, toggle, toggleLabel, moreLabel: toggleLabel.textContent, expanded: false, answers };
  });

  function render() {
    const terms = words(query.value);
    const searching = terms.length > 0;
    let resultCount = 0;

    root.toggleAttribute('data-answers-searching', searching);
    for (const chapter of chapters) {
      let chapterCount = 0;

      for (const { answer, searchText } of chapter.answers) {
        const matches = terms.every(term => searchText.includes(term));
        answer.hidden = !matches;
        chapterCount += Number(matches);
      }

      chapter.section.hidden = searching && chapterCount === 0;
      chapter.questions.hidden = searching ? chapterCount === 0 : !chapter.expanded;
      chapter.toggle.hidden = searching;
      chapter.toggle.setAttribute('aria-expanded', String(chapter.expanded));
      chapter.toggleLabel.textContent = chapter.expanded ? 'Свернуть вопросы' : chapter.moreLabel;
      if (!searching && chapter.link.hash === location.hash) chapter.link.setAttribute('aria-current', 'location');
      else chapter.link.removeAttribute('aria-current');
      resultCount += chapterCount;
    }

    clear.hidden = query.value.length === 0;
    if (!searching) status.textContent = '';
    else if (resultCount === 0) status.textContent = 'Ничего не нашли. Попробуйте другое слово или сбросьте поиск.';
    else status.textContent = `Найдено ответов: ${resultCount}`;
  }

  function resetSearch() {
    query.value = '';
    render();
    query.focus();
  }

  nav.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a');
    if (!link || !query.value) return;

    query.value = '';
    render();
  });
  for (const chapter of chapters) {
    chapter.toggle.addEventListener('click', () => {
      chapter.expanded = !chapter.expanded;
      render();
    });
  }
  query.addEventListener('input', render);
  query.addEventListener('keydown', event => {
    if (event.key === 'Escape' && query.value) {
      event.preventDefault();
      resetSearch();
    }
  });
  clear.addEventListener('click', resetSearch);
  search.addEventListener('submit', event => event.preventDefault());
  window.addEventListener('hashchange', render);

  render();
  search.hidden = false;
}
