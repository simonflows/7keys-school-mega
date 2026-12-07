function enableDayMap(section) {
  const stops = section.querySelector('[data-eight-day-stops]');
  const tabs = [...stops.querySelectorAll('[data-eight-day-stop]')];
  const panels = [...section.querySelectorAll('[data-eight-day-panel]')];
  if (!tabs.length || tabs.length !== panels.length) return;
  let selectedIndex = -1;

  function select(index, moveFocus = false) {
    if (index !== selectedIndex) {
      if (selectedIndex !== -1) section.setAttribute('data-eight-day-interacted', '');
      tabs.forEach((tab, position) => {
        const active = position === index;
        tab.tabIndex = active ? 0 : -1;
        tab.setAttribute('aria-selected', String(active));
        panels[position].hidden = !active;
      });
      selectedIndex = index;
    }

    if (moveFocus) tabs[index].focus();
  }

  function hashIndex() {
    const id = window.location.hash.slice(1);
    return panels.findIndex((panel, index) => {
      return id === panel.id || id === tabs[index].id ||
        [...panel.querySelectorAll('.e8-day-alias')].some(alias => alias.id === id);
    });
  }

  stops.setAttribute('role', 'tablist');
  stops.setAttribute('aria-label', 'Части школьного дня');
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
  });

  stops.addEventListener('click', event => {
    const index = tabs.indexOf(event.target.closest('[data-eight-day-stop]'));
    if (index < 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(index);
  });

  stops.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const targets = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
      ' ': index,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    select(targets[event.key], true);
  });

  window.addEventListener('hashchange', () => {
    const index = hashIndex();
    if (index < 0) return;
    select(index);
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  });

  select(Math.max(0, hashIndex()));

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      for (const photo of section.querySelectorAll('.e8-day-photo img')) photo.loading = 'eager';
      observer.disconnect();
    }, { rootMargin: '320px' });
    observer.observe(stops);
  }
}

for (const section of document.querySelectorAll('[data-eight-day]')) enableDayMap(section);
