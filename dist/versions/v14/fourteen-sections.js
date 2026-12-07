const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* 1. Rebuilt Seven Keys Notebook Switcher */
const keysRoot = document.querySelector('[data-seven-keys]');
if (keysRoot) {
  const tabs = [...keysRoot.querySelectorAll('[data-key-tab]')];
  const panels = [...keysRoot.querySelectorAll('.v14-key-sheet')];
  const section = keysRoot.closest('.v14-keys');
  let activeIndex = Math.max(0, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'));

  function selectKey(nextIndex, { focusTab = false } = {}) {
    const index = (nextIndex + tabs.length) % tabs.length;
    const prevIndex = activeIndex;
    const forward = index > prevIndex || (prevIndex === tabs.length - 1 && index === 0);
    activeIndex = index;

    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    panels.forEach((panel, i) => {
      const selected = i === index;
      panel.hidden = !selected;
      panel.classList.remove('is-entering-fwd', 'is-entering-bwd');
      if (selected && i !== prevIndex && !reduced.matches) {
        void panel.offsetWidth;
        panel.classList.add(forward ? 'is-entering-fwd' : 'is-entering-bwd');
      }
    });

    if (focusTab) tabs[index].focus({ preventScroll: true });
  }

  keysRoot.addEventListener('click', event => {
    const tab = event.target.closest('[data-key-tab]');
    if (tab) {
      const index = tabs.indexOf(tab);
      if (index >= 0) selectKey(index);
      return;
    }
    const step = event.target.closest('[data-key-step]');
    if (step) {
      selectKey(activeIndex + Number(step.dataset.keyStep));
    }
  });

  keysRoot.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    let target = -1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') target = index + 1;
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') target = index - 1;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = tabs.length - 1;
    if (target < 0) return;
    event.preventDefault();
    selectKey(target, { focusTab: true });
  });

  if (section && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      section.classList.add('is-visible');
      obs.disconnect();
    }, { threshold: 0.15 });
    obs.observe(section);
  } else if (section) {
    section.classList.add('is-visible');
  }
}

/* 2. Dark МИДиС Ecosystem Path Switcher */
const ecoTabsWrap = document.querySelector('[data-eco-tabs]');
if (ecoTabsWrap) {
  const ecoCard = ecoTabsWrap.closest('.v14-eco-card');
  const tabs = [...ecoTabsWrap.querySelectorAll('[role="tab"]')];
  const panels = [...(ecoCard?.querySelectorAll('.v14-eco-panel') || [])];
  let active = 0;

  function selectEco(nextIndex, focusTab = false) {
    const index = (nextIndex + tabs.length) % tabs.length;
    active = index;
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach((panel, i) => {
      const selected = i === index;
      panel.hidden = !selected;
      if (selected && !reduced.matches && panel.animate) {
        panel.animate(
          [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
          { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
        );
      }
    });
    if (focusTab) tabs[index].focus({ preventScroll: true });
  }

  ecoTabsWrap.addEventListener('click', event => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) selectEco(tabs.indexOf(tab));
  });

  ecoTabsWrap.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    let target = -1;
    if (event.key === 'ArrowRight') target = index + 1;
    else if (event.key === 'ArrowLeft') target = index - 1;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = tabs.length - 1;
    if (target < 0) return;
    event.preventDefault();
    selectEco(target, true);
  });
}

/* 3. Interactive Clubs & Studios Explorer */
const clubsGrid = document.querySelector('[data-clubs-grid]');
if (clubsGrid) {
  const section = clubsGrid.closest('.v14-clubs');
  const filterWrap = section?.querySelector('[data-clubs-filters]');
  const filterBtns = [...(filterWrap?.querySelectorAll('[data-club-filter]') || [])];
  const chips = [...clubsGrid.querySelectorAll('[data-club-name]')];
  const status = section?.querySelector('[data-clubs-status]');
  const tourLink = section?.querySelector('[data-clubs-tour]');
  const selected = new Set();

  if (filterWrap) filterWrap.hidden = false;

  function saveSelected() {
    const names = [...selected];
    try {
      if (names.length) sessionStorage.setItem('sevenKeysInterests', names.join(', '));
      else sessionStorage.removeItem('sevenKeysInterests');
    } catch { /* ignore storage restrictions */ }

    if (status) {
      status.textContent = names.length
        ? `Выбрано для обсуждения (${names.length}): ${names.join(', ')}.`
        : 'Нажмите на любые кружки или секции, чтобы добавить их к вопросу об экскурсии. Всё входит в стоимость обучения.';
    }
    if (tourLink) {
      tourLink.textContent = '';
      tourLink.insertAdjacentHTML(
        'afterbegin',
        `${names.length ? `Обсудить выбранное (${names.length})` : 'Обсудить на экскурсии'} <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12" stroke="currentColor" stroke-width="1.5"/></svg>`
      );
    }
  }

  filterWrap?.addEventListener('click', event => {
    const btn = event.target.closest('[data-club-filter]');
    if (!btn) return;
    const group = btn.dataset.clubFilter;
    filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    chips.forEach(chip => {
      const show = group === 'all' || chip.dataset.clubGroup === group;
      chip.hidden = !show;
      if (show && !reduced.matches && chip.animate) {
        chip.animate(
          [{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
          { duration: 180, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
        );
      }
    });
  });

  clubsGrid.addEventListener('click', event => {
    const chip = event.target.closest('[data-club-name]');
    if (!chip) return;
    const name = chip.dataset.clubName;
    const next = chip.getAttribute('aria-pressed') !== 'true';
    chip.setAttribute('aria-pressed', String(next));
    if (next) selected.add(name);
    else selected.delete(name);
    saveSelected();
  });
}
