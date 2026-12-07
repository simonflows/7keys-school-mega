function words(value) {
  return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').match(/[\p{L}\p{N}]+/gu) ?? [];
}

for (const index of document.querySelectorAll('[data-family-index]')) {
  const search = index.querySelector('[data-family-search]');
  const query = search.querySelector('input');
  const clear = search.querySelector('[data-family-clear]');
  const status = search.querySelector('[data-family-status]');
  const groups = Array.from(index.querySelectorAll('[data-family-group]'), group => ({
    group,
    answers: Array.from(group.querySelectorAll('[data-family-answer]'), answer => ({
      answer,
      searchText: words(`${answer.textContent} ${answer.dataset.keywords}`).join(' '),
    })),
  }));

  function filterAnswers() {
    const terms = words(query.value);
    let resultCount = 0;

    for (const { group, answers } of groups) {
      let groupCount = 0;
      for (const { answer, searchText } of answers) {
        const matches = terms.every(term => searchText.includes(term));
        answer.hidden = !matches;
        groupCount += Number(matches);
      }
      group.hidden = groupCount === 0;
      resultCount += groupCount;
    }

    clear.hidden = query.value.length === 0;
    if (terms.length === 0) {
      status.textContent = '';
    } else if (resultCount === 0) {
      status.textContent = 'Ничего не нашли. Попробуйте другое слово или сбросьте поиск.';
    } else {
      status.textContent = `Найдено ответов: ${resultCount}`;
    }
  }

  function resetSearch() {
    query.value = '';
    filterAnswers();
    query.focus();
  }

  query.addEventListener('input', filterAnswers);
  query.addEventListener('keydown', event => {
    if (event.key === 'Escape' && query.value) {
      event.preventDefault();
      resetSearch();
    }
  });
  clear.addEventListener('click', resetSearch);
  search.addEventListener('submit', event => event.preventDefault());

  filterAnswers();
  search.hidden = false;
}
