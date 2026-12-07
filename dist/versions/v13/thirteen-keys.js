const keysRoot = document.querySelector('[data-seven-keys]');
if (keysRoot) {
  const rail = keysRoot.querySelector('.v13-keys-rail');
  const thumb = keysRoot.querySelector('.v13-keys-thumb');
  const tabs = [...keysRoot.querySelectorAll('[data-key-tab]')];
  const panels = [...keysRoot.querySelectorAll('.v13-keys-panel')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let activeIndex = Math.max(0, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'));

  function syncThumb(tab) {
    if (!thumb || !tab) return;
    thumb.style.width = `${tab.offsetWidth}px`;
    thumb.style.height = `${tab.offsetHeight}px`;
    thumb.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)`;
    thumb.classList.add('is-ready');
  }

  function selectKey(nextIndex, { focusTab = false, scrollRail = true } = {}) {
    const index = (nextIndex + tabs.length) % tabs.length;
    const prevIndex = activeIndex;
    activeIndex = index;

    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    panels.forEach((panel, i) => {
      const selected = i === index;
      panel.hidden = !selected;
      if (selected && i !== prevIndex && !reduced.matches) {
        panel.classList.remove('is-entering');
        void panel.offsetWidth;
        panel.classList.add('is-entering');
      }
    });

    const activeTab = tabs[index];
    syncThumb(activeTab);

    if (scrollRail && rail.scrollWidth > rail.clientWidth) {
      activeTab.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
    }
    if (focusTab) activeTab.focus({ preventScroll: true });
  }

  rail.addEventListener('click', event => {
    const tab = event.target.closest('[data-key-tab]');
    if (!tab) return;
    const index = tabs.indexOf(tab);
    if (index >= 0) selectKey(index, { focusTab: false });
  });

  rail.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    let target = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') target = index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') target = index - 1;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = tabs.length - 1;
    if (target < 0) return;
    event.preventDefault();
    selectKey(target, { focusTab: true });
  });

  keysRoot.addEventListener('click', event => {
    const step = event.target.closest('[data-key-step]');
    if (!step) return;
    selectKey(activeIndex + Number(step.dataset.keyStep), { focusTab: false });
  });

  syncThumb(tabs[activeIndex]);
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => syncThumb(tabs[activeIndex])).observe(rail);
  }
  window.addEventListener('resize', () => syncThumb(tabs[activeIndex]), { passive: true });
}

/* Lightbox for School Moments (dynamically populated to keep static HTML photos unique) */
const triggers = [...document.querySelectorAll('[data-lightbox-open]')];
if (triggers.length) {
  const items = triggers.map(btn => {
    const img = btn.querySelector('img');
    const figure = btn.closest('figure');
    const caption = figure?.querySelector('figcaption')?.textContent || img?.alt || '';
    return {
      btn,
      src: img?.currentSrc || img?.src || '',
      alt: img?.alt || '',
      caption,
    };
  });

  const dialog = document.createElement('dialog');
  dialog.className = 'v13-lightbox';
  dialog.setAttribute('aria-label', 'Просмотр фотографии');
  dialog.innerHTML = `<div class="v13-lightbox-inner">
    <div class="v13-lightbox-stage"></div>
    <div class="v13-lightbox-bar">
      <p class="v13-lightbox-caption"></p>
      <div class="v13-lightbox-controls">
        <button type="button" class="v13-lightbox-btn v13-lightbox-prev" aria-label="Предыдущее фото"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>
        <button type="button" class="v13-lightbox-btn v13-lightbox-next" aria-label="Следующее фото"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button>
        <button type="button" class="v13-lightbox-btn v13-lightbox-close" aria-label="Закрыть"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6 18 18M18 6 6 18"/></svg></button>
      </div>
    </div>
  </div>`;
  document.body.appendChild(dialog);

  const dlgStage = dialog.querySelector('.v13-lightbox-stage');
  const dlgCaption = dialog.querySelector('.v13-lightbox-caption');
  const prevBtn = dialog.querySelector('.v13-lightbox-prev');
  const nextBtn = dialog.querySelector('.v13-lightbox-next');
  const closeBtn = dialog.querySelector('.v13-lightbox-close');
  let current = 0;
  let lastTrigger = null;

  function showSlide(index) {
    current = (index + items.length) % items.length;
    const item = items[current];
    const liveImg = item.btn.querySelector('img');
    let dlgImg = dlgStage.querySelector('.v13-lightbox-img');
    if (!dlgImg) {
      dlgImg = document.createElement('img');
      dlgImg.className = 'v13-lightbox-img';
      dlgStage.appendChild(dlgImg);
    }
    dlgImg.src = liveImg?.currentSrc || liveImg?.src || item.src;
    dlgImg.alt = item.alt;
    dlgCaption.textContent = `${item.caption} — ${item.alt}`;
  }

  triggers.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      lastTrigger = btn;
      showSlide(idx);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    });
  });

  prevBtn.addEventListener('click', () => showSlide(current - 1));
  nextBtn.addEventListener('click', () => showSlide(current + 1));
  closeBtn.addEventListener('click', () => {
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  });

  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  });

  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); showSlide(current - 1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); showSlide(current + 1); }
  });

  dialog.addEventListener('close', () => {
    dlgStage.replaceChildren();
    lastTrigger?.focus({ preventScroll: true });
  });
}
