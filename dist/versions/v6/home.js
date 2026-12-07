function plainClick(event) {
  return event instanceof MouseEvent && !event.defaultPrevented && event.button === 0
    && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

for (const day of document.querySelectorAll('[data-school-day]')) {
  const options = [...day.querySelectorAll('[data-grade]')];
  const cards = [...day.querySelectorAll('[data-grade-card]')];
  const gradeItems = [...day.querySelectorAll('[data-grade-first]')];

  function showGrade() {
    const requested = new URLSearchParams(location.search).get('grade');
    const grade = options.find((option) => option.dataset.grade === requested)?.dataset.grade || 'all';
    for (const option of options) {
      if (option.dataset.grade === grade) option.setAttribute('aria-current', 'true');
      else option.removeAttribute('aria-current');
    }
    for (const card of cards) card.hidden = card.dataset.gradeCard !== grade;
    for (const item of gradeItems) {
      item.hidden = grade === 'all' ? item.hasAttribute('data-grade-only')
        : Number(grade) < Number(item.dataset.gradeFirst) || Number(grade) > Number(item.dataset.gradeLast);
    }
  }

  function showHashPhase() {
    const phase = [...day.querySelectorAll('.sv-home-phase')].find((item) => `#${item.id}` === location.hash);
    if (phase) phase.open = true;
  }

  for (const option of options) {
    option.addEventListener('click', (event) => {
      if (!plainClick(event)) return;
      const url = new URL(location.href);
      url.searchParams.set('grade', option.dataset.grade);
      url.hash = 'day';
      if (url.href !== location.href) history.pushState(null, '', url);
      event.preventDefault();
      showGrade();
    });
  }
  window.addEventListener('popstate', showGrade);
  window.addEventListener('hashchange', showHashPhase);
  showGrade();
  showHashPhase();
  day.querySelector('.sv-home-grades').hidden = false;
  day.querySelector('[data-grade-hint]').hidden = false;
}

for (const gallery of document.querySelectorAll('[data-school-gallery]')) {
  const dialog = gallery.querySelector('dialog');
  if (typeof dialog?.showModal !== 'function') continue;

  const pictures = [...gallery.querySelectorAll('[data-gallery-picture]')];
  const count = dialog.querySelector('[data-gallery-count]');
  const picture = dialog.querySelector('[data-gallery-image]');
  const stage = picture.parentElement;
  const error = dialog.querySelector('[data-gallery-error]');
  const modes = [...dialog.querySelectorAll('[data-gallery-mode]')];
  const title = dialog.querySelector('[data-gallery-title-view]');
  const caption = dialog.querySelector('[data-gallery-caption-view]');
  const close = dialog.querySelector('[data-gallery-close]');
  let current = 0;
  let opener = null;
  let swipeStart = null;
  let fallbackTried = false;

  function showMode(mode) {
    stage.classList.toggle('is-detail', mode === 'detail');
    for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.galleryMode === mode));
  }

  function show(index) {
    current = (index + pictures.length) % pictures.length;
    const link = pictures[current];
    fallbackTried = false;
    error.hidden = true;
    picture.hidden = false;
    stage.style.setProperty('--sv-photo-focus', link.dataset.galleryFocus);
    picture.alt = link.querySelector('img').alt;
    picture.src = link.href;
    title.textContent = link.dataset.galleryTitle;
    caption.textContent = link.dataset.galleryCaption;
    count.textContent = `${current + 1} из ${pictures.length}`;
  }

  pictures.forEach((link, index) => {
    link.addEventListener('click', (event) => {
      if (!plainClick(event)) return;
      event.preventDefault();
      opener = link;
      showMode('full');
      show(index);
      dialog.showModal();
      close.focus();
    });
  });

  close.addEventListener('click', () => dialog.close());
  for (const button of modes) button.addEventListener('click', () => showMode(button.dataset.galleryMode));
  dialog.querySelector('[data-gallery-previous]').addEventListener('click', () => show(current - 1));
  dialog.querySelector('[data-gallery-next]').addEventListener('click', () => show(current + 1));

  picture.addEventListener('error', () => {
    if (!fallbackTried) {
      fallbackTried = true;
      picture.src = pictures[current].dataset.galleryFallback;
      return;
    }
    picture.hidden = true;
    error.hidden = false;
  });

  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });

  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) dialog.close();
  });

  picture.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.pointerType === 'mouse') return;
    swipeStart = { x: event.clientX, y: event.clientY };
    picture.setPointerCapture(event.pointerId);
  });

  picture.addEventListener('pointerup', (event) => {
    if (!swipeStart || !event.isPrimary) return;
    const x = event.clientX - swipeStart.x;
    const y = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.3) show(current + (x < 0 ? 1 : -1));
  });

  picture.addEventListener('pointercancel', () => { swipeStart = null; });
  picture.addEventListener('dragstart', (event) => event.preventDefault());
  dialog.addEventListener('close', () => {
    opener?.focus();
    opener = null;
    swipeStart = null;
  });
}
