const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* 1. Infinite Scroll-Reactive & Draggable Seven Keys Ribbon */
const ribbonViewport = document.querySelector('[data-keys-ribbon]');
if (ribbonViewport) {
  const track = ribbonViewport.querySelector('[data-ribbon-track]');
  const section = ribbonViewport.closest('.v15-keys');
  const prevBtn = section?.querySelector('[data-ribbon-prev]');
  const nextBtn = section?.querySelector('[data-ribbon-next]');
  const toggleBtn = section?.querySelector('[data-ribbon-toggle]');

  if (track && track.children.length) {
    const originals = [...track.children];
    originals.forEach(card => {
      const clone = card.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.removeAttribute('id');
      clone.querySelectorAll('a, button').forEach(el => { el.tabIndex = -1; });
      track.appendChild(clone);
    });

    let pos = 0;
    let halfWidth = track.scrollWidth / 2;
    let userPaused = false;
    let hoverPaused = false;
    let dragging = false;
    let dragMoved = false;
    let lastX = 0;
    let dragVel = 0;
    let scrollBoost = 0;
    let glideRemaining = 0;
    let lastScrollY = window.scrollY;
    let lastTs = performance.now();

    const measure = () => {
      halfWidth = track.scrollWidth / 2;
    };

    const wrap = val => {
      if (halfWidth <= 0) return 0;
      return ((val % halfWidth) + halfWidth) % halfWidth;
    };

    const syncToggle = () => {
      if (!toggleBtn) return;
      toggleBtn.setAttribute('aria-pressed', String(userPaused));
      toggleBtn.textContent = userPaused ? 'Крутить' : 'Пауза';
      toggleBtn.setAttribute('aria-label', userPaused ? 'Возобновить движение ленты' : 'Поставить ленту на паузу');
    };

    const step = now => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (!dragging) {
        const baseSpeed = (reduced.matches || userPaused || hoverPaused) ? 0 : 32;
        const glideStep = glideRemaining * Math.min(1, dt * 10);
        glideRemaining -= glideStep;
        pos = wrap(pos + (baseSpeed + scrollBoost + dragVel) * dt + glideStep);
        scrollBoost *= Math.pow(0.08, dt);
        dragVel *= Math.pow(0.04, dt);
        if (Math.abs(scrollBoost) < 0.2) scrollBoost = 0;
        if (Math.abs(dragVel) < 0.2) dragVel = 0;
        if (Math.abs(glideRemaining) < 0.2) glideRemaining = 0;
        track.style.transform = `translate3d(${-pos.toFixed(2)}px, 0, 0)`;
      }

      requestAnimationFrame(step);
    };

    window.addEventListener('scroll', () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      if (!reduced.matches && !userPaused) {
        scrollBoost = Math.max(-240, Math.min(240, scrollBoost + dy * 1.4));
      }
    }, { passive: true });

    window.addEventListener('resize', measure, { passive: true });

    ribbonViewport.addEventListener('mouseenter', () => { hoverPaused = true; });
    ribbonViewport.addEventListener('mouseleave', () => { hoverPaused = false; });
    ribbonViewport.addEventListener('focusin', () => { hoverPaused = true; });
    ribbonViewport.addEventListener('focusout', () => { hoverPaused = false; });

    ribbonViewport.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('a, button')) return;
      dragging = true;
      dragMoved = false;
      lastX = e.clientX;
      dragVel = 0;
      glideRemaining = 0;
      ribbonViewport.classList.add('is-dragging');
      ribbonViewport.setPointerCapture?.(e.pointerId);
    });

    ribbonViewport.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      if (Math.abs(dx) > 2) dragMoved = true;
      pos = wrap(pos - dx);
      dragVel = -dx * 22;
      track.style.transform = `translate3d(${-pos.toFixed(2)}px, 0, 0)`;
    });

    const endDrag = e => {
      if (!dragging) return;
      dragging = false;
      ribbonViewport.classList.remove('is-dragging');
      ribbonViewport.releasePointerCapture?.(e.pointerId);
    };

    ribbonViewport.addEventListener('pointerup', endDrag);
    ribbonViewport.addEventListener('pointercancel', endDrag);
    ribbonViewport.addEventListener('click', e => {
      if (dragMoved && e.target.closest('a')) e.preventDefault();
      dragMoved = false;
    }, true);

    prevBtn?.addEventListener('click', () => {
      const cardW = originals[0]?.offsetWidth || 380;
      glideRemaining -= cardW + 20;
    });

    nextBtn?.addEventListener('click', () => {
      const cardW = originals[0]?.offsetWidth || 380;
      glideRemaining += cardW + 20;
    });

    toggleBtn?.addEventListener('click', () => {
      userPaused = !userPaused;
      syncToggle();
    });

    syncToggle();

    if (section && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        section.classList.add('is-visible');
        obs.disconnect();
      }, { threshold: 0.12 });
      obs.observe(section);
    } else if (section) {
      section.classList.add('is-visible');
    }

    if ('ResizeObserver' in window) {
      new ResizeObserver(measure).observe(track);
    }

    requestAnimationFrame(step);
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

/* 3. Animate #ecosystem stat counters cleanly & quickly on scroll */
const ecoStatsWrap = document.querySelector('.v14-eco-stats');
if (ecoStatsWrap) {
  const statEls = [...ecoStatsWrap.querySelectorAll('dt[data-count-to], dt[data-count-range]')];
  statEls.forEach(el => { el.dataset.finalText = el.textContent; });
  let started = false;

  const animateCounters = () => {
    if (started) return;
    started = true;
    if (reduced.matches) {
      ecoStatsWrap.classList.add('is-counted');
      statEls.forEach(el => { el.textContent = el.dataset.finalText; });
      return;
    }

    ecoStatsWrap.classList.add('is-counting');
    const duration = 560;
    const easeOut = t => 1 - Math.pow(1 - t, 3);

    statEls.forEach((el, idx) => {
      const delay = idx * 55;
      const startTs = performance.now() + delay;

      const tick = now => {
        if (now < startTs) {
          requestAnimationFrame(tick);
          return;
        }
        const p = Math.min(1, (now - startTs) / duration);
        const k = easeOut(p);

        if (el.dataset.countRange) {
          const [startEnd, endTarget] = el.dataset.countRange.split(',').map(Number);
          const curStart = Math.round(startEnd * k);
          const curEnd = Math.round(endTarget * k);
          el.textContent = `${curStart}:00–${curEnd}:00`;
        } else {
          const from = Number(el.dataset.countFrom || 0);
          const to = Number(el.dataset.countTo || 0);
          const val = Math.round(from + (to - from) * k);
          el.textContent = `${el.dataset.countPrefix || ''}${val}${el.dataset.countSuffix || ''}`;
        }

        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = el.dataset.finalText;
      };

      requestAnimationFrame(tick);
    });
  };

  if (reduced.matches || !('IntersectionObserver' in window)) {
    animateCounters();
  } else {
    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      animateCounters();
      obs.disconnect();
    }, { rootMargin: '0px 0px 40px 0px', threshold: 0.05 });
    obs.observe(ecoStatsWrap);
  }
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
