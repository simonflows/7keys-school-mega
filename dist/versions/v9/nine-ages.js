for (const section of document.querySelectorAll('[data-n9-ages]')) {
  const tabList = section.querySelector('[data-n9-age-tabs]');
  const tabs = Array.from(tabList.querySelectorAll('[data-n9-age-tab]'));
  const panels = tabs.map(tab => section.querySelector(tab.hash));
  if (!tabs.length || panels.some(panel => !panel)) continue;

  function showStage(activeIndex) {
    tabs.forEach((tab, index) => {
      const active = index === activeIndex;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      panels[index].hidden = !active;
    });
  }

  function hashIndex() {
    return tabs.findIndex(tab => tab.hash === window.location.hash);
  }

  tabList.setAttribute('role', 'tablist');
  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;

    tab.addEventListener('click', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      showStage(index);
    });

    tab.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const destination = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
        ' ': index,
      }[event.key];
      if (!Number.isInteger(destination)) return;
      event.preventDefault();
      showStage(destination);
      tabs[destination].focus();
    });
  });

  const linkedStage = hashIndex();
  const start = tabs.findIndex(tab => tab.hasAttribute('data-n9-age-start'));
  showStage(linkedStage >= 0 ? linkedStage : Math.max(0, start));

  window.addEventListener('hashchange', () => {
    const linkedStage = hashIndex();
    if (linkedStage >= 0) showStage(linkedStage);
  });
}
