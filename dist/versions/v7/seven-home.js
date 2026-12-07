function enableDayTabs(board) {
  const list = board.querySelector('[data-sh7-tablist]');
  const tabs = [...list.querySelectorAll('[data-sh7-tab]')];
  const panels = [...board.querySelectorAll('[data-sh7-panel]')];
  if (!tabs.length || tabs.length !== panels.length) return;

  function select(index, focus = false) {
    tabs.forEach((tab, tabIndex) => {
      const active = tabIndex === index;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      panels[tabIndex].hidden = !active;
    });
    if (focus) tabs[index].focus();
  }

  list.setAttribute('role', 'tablist');
  list.setAttribute('aria-label', 'Части школьного дня');
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
  });

  list.addEventListener('click', event => {
    const index = tabs.indexOf(event.target.closest('[data-sh7-tab]'));
    if (index >= 0) select(index);
  });

  list.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;

    const targets = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!Object.hasOwn(targets, event.key)) return;

    event.preventDefault();
    select(targets[event.key], true);
  });

  select(0);
  list.hidden = false;
  board.dataset.enhanced = '';
}

for (const board of document.querySelectorAll('[data-sh7-day]')) enableDayTabs(board);
