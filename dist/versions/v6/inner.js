const levelRanges = {
  'primary-school.html': [2, 4],
  'middle-school.html': [5, 9],
  'high-school.html': [10, 11],
};
const range = levelRanges[document.body.dataset.page];
const selected = new URLSearchParams(location.search).get('grade');
if (range && /^(?:[1-9]|10|11)$/.test(selected ?? '')) {
  const grade = Number(selected);
  for (const link of document.querySelectorAll('a[data-level-link]')) {
    if (grade < range[0] || grade > range[1] || grade < Number(link.dataset.min) || grade > Number(link.dataset.max)) continue;
    const target = new URL(link.href);
    target.searchParams.set('grade', selected);
    link.href = target;
  }
}

for (const grid of document.querySelectorAll('[data-learning-grid]')) {
  const cards = [...grid.querySelectorAll('[data-learning-card]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function moveFocus(element) {
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  function openFromHash() {
    const card = cards.find(({ id }) => window.location.hash === `#${id}`);
    if (card) card.open = true;
  }

  function showCurrentDirection(card) {
    const url = new URL(window.location.href);
    if (card.open) url.hash = card.id;
    else if (url.hash === `#${card.id}`) url.hash = 'directions';
    else return;
    window.history.replaceState(window.history.state, '', url);
  }

  for (const card of cards) {
    const summary = card.querySelector('summary');
    const heading = card.querySelector('.in-learning-detail h3');
    const back = card.querySelector('[data-learning-back]');
    back.hidden = false;

    summary.addEventListener('click', () => {
      requestAnimationFrame(() => {
        showCurrentDirection(card);
        if (card.open) moveFocus(heading);
      });
    });

    back.addEventListener('click', () => {
      card.open = false;
      showCurrentDirection(card);
      moveFocus(summary);
    });
  }

  openFromHash();
  window.addEventListener('hashchange', openFromHash);
}
