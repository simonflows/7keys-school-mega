const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

/* 1. Header Scroll Elevation & Reading Progress Bar */
const header = document.querySelector('.site-header');
if (header) {
  const progressBar = document.createElement('span');
  progressBar.className = 'v13-scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  header.appendChild(progressBar);

  let rafId = 0;
  function updateScrollUI() {
    rafId = 0;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    header.classList.toggle('is-scrolled', y > 12);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, y / maxScroll));
    progressBar.style.transform = `scaleX(${ratio})`;
  }
  function scheduleScrollUI() {
    if (!rafId) rafId = requestAnimationFrame(updateScrollUI);
  }
  window.addEventListener('scroll', scheduleScrollUI, { passive: true });
  window.addEventListener('resize', scheduleScrollUI, { passive: true });
  updateScrollUI();
}

/* 2. Staggered Nav Dropdown Links */
for (const dropdown of document.querySelectorAll('.nav-dropdown')) {
  dropdown.addEventListener('toggle', () => {
    if (!dropdown.open || reduced.matches) return;
    const links = dropdown.querySelectorAll('.nav-panel a');
    links.forEach((link, i) => {
      link.animate?.(
        [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }],
        { duration: 180, delay: Math.min(i * 22, 130), easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'both' }
      );
    });
  });
}

/* 3. Smooth WAAPI <details> Accordion Engine (interruptible) */
function enhanceDetails(details) {
  const summary = details.querySelector('summary');
  if (!summary) return;
  const content = details.querySelector('.v13-faq-body, .e8-family-answer-body, .answer');
  let activeAnim = null;

  function finishAnimation(isOpen) {
    activeAnim = null;
    details.style.removeProperty('height');
    details.style.removeProperty('overflow');
    if (!isOpen) details.open = false;
  }

  summary.addEventListener('click', event => {
    if (reduced.matches || !details.animate) return;
    event.preventDefault();

    if (activeAnim) {
      activeAnim.cancel();
      activeAnim = null;
    }

    const startHeight = details.offsetHeight;
    const opening = !details.open;

    if (opening) {
      details.open = true;
      const endHeight = details.scrollHeight;
      details.style.overflow = 'hidden';
      details.style.height = `${startHeight}px`;

      activeAnim = details.animate(
        { height: [`${startHeight}px`, `${endHeight}px`] },
        { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
      if (content?.animate) {
        content.animate(
          [
            { opacity: 0, transform: 'translateY(-4px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
        );
      }
      activeAnim.onfinish = () => finishAnimation(true);
      activeAnim.oncancel = () => { activeAnim = null; };
    } else {
      const endHeight = summary.offsetHeight;
      details.style.overflow = 'hidden';
      details.style.height = `${startHeight}px`;

      activeAnim = details.animate(
        { height: [`${startHeight}px`, `${endHeight}px`] },
        { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
      if (content?.animate) {
        content.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 150, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
        );
      }
      activeAnim.onfinish = () => finishAnimation(false);
      activeAnim.oncancel = () => { activeAnim = null; };
    }
  });
}

document.querySelectorAll('.v13-faq-item, .e8-family-answer, .faq-item').forEach(enhanceDetails);

/* 4. Site-wide Scroll Reveals & Stagger Choreography */
if ('IntersectionObserver' in window) {
  const home = document.querySelector('body[data-page="index.html"]');
  const staggerGroups = [
    '.focus-grid',
    '.profile-grid',
    '.admission-steps',
    '.v3-life-grid',
    '.contacts-grid',
    '.price-layout',
    '.faq-list',
    '.v13-moments-grid',
  ];

  const homeExtra = home
    ? home.querySelectorAll('.v13-keys-head, .v13-keys-shell, .v13-moments-head, .v13-moment-card')
    : [];

  const innerTargets = !home
    ? document.querySelectorAll([
        '.focus-grid > article',
        '.profile-grid > article',
        '.admission-steps > article',
        '.v3-life-frame',
        '.v3-growth__chapter',
        '.article-body > article',
        '.contacts-grid > div',
        '.price-layout > *',
        '.v13-faq-item',
        '.v8-pass',
        '.v10-preschool-intro > .wrap',
        '.ten-full-answer',
      ].join(','))
    : [];

  const allTargets = [...homeExtra, ...innerTargets];
  const delays = [0, 45, 85, 120, 155];

  for (const selector of staggerGroups) {
    for (const container of document.querySelectorAll(selector)) {
      [...container.children].forEach((child, idx) => {
        if (delays[idx]) child.style.setProperty('--v13-delay', `${delays[idx]}ms`);
      });
    }
  }

  const revealEl = el => {
    el.dataset.v13Reveal = 'shown';
    observer.unobserve(el);
  };

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) revealEl(entry.target);
    }
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.02 });

  for (const item of allTargets) {
    if (reduced.matches || item.getBoundingClientRect().top <= innerHeight) continue;
    item.dataset.v13Reveal = 'waiting';
    observer.observe(item);
  }

  document.addEventListener('focusin', event => {
    const target = event.target.closest('[data-v13-reveal="waiting"]');
    if (target) revealEl(target);
  });

  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      document.querySelectorAll('[data-v13-reveal="waiting"]').forEach(revealEl);
    }
  });
}

/* 5. Sliding Pill Highlight on Tablists (.v3-growth__tabs, .admission-tabs) */
for (const tablist of document.querySelectorAll('.v3-growth__tabs, .admission-tabs')) {
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  if (tabs.length < 2) continue;
  const pill = document.createElement('span');
  pill.className = 'v13-tab-pill';
  pill.setAttribute('aria-hidden', 'true');
  tablist.prepend(pill);
  tablist.setAttribute('data-v13-sliding', '');

  function syncPill() {
    const active = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
    if (!active || !active.offsetWidth) return;
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.height = `${active.offsetHeight}px`;
    pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
    pill.classList.add('is-ready');
  }

  const mutation = new MutationObserver(syncPill);
  tabs.forEach(t => mutation.observe(t, { attributes: true, attributeFilter: ['aria-selected'] }));
  if ('ResizeObserver' in window) new ResizeObserver(syncPill).observe(tablist);
  window.addEventListener('resize', syncPill, { passive: true });
  requestAnimationFrame(syncPill);
}

/* 6. Tuition Monthly / Annual Toggle */
for (const toggle of document.querySelectorAll('[data-tuition-toggle]')) {
  const section = toggle.closest('.eleven-tuition');
  const thumb = toggle.querySelector('.v13-tuition-thumb');
  const buttons = [...toggle.querySelectorAll('[data-tuition-mode]')];
  const rates = [...(section?.querySelectorAll('.eleven-tuition-rate') || [])];
  if (!buttons.length || !rates.length) continue;

  toggle.hidden = false;

  function syncThumb() {
    const active = buttons.find(b => b.getAttribute('aria-pressed') === 'true') || buttons[0];
    if (!thumb || !active || !active.offsetWidth) return;
    thumb.style.width = `${active.offsetWidth}px`;
    thumb.style.transform = `translateX(${active.offsetLeft - 4}px)`;
    thumb.classList.add('is-ready');
  }

  function applyMode(mode) {
    buttons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.tuitionMode === mode)));
    syncThumb();
    rates.forEach(rate => {
      const main = rate.querySelector('[data-rate-main]');
      const unit = rate.querySelector('[data-rate-unit]');
      const alt = rate.querySelector('[data-rate-alt]');
      if (!main || !unit || !alt) return;

      const isAnnual = mode === 'annual';
      const nextMain = isAnnual ? rate.dataset.annual : rate.dataset.monthly;
      const nextUnit = isAnnual ? 'за учебный год' : 'за платёж';
      const nextAlt = isAnnual
        ? `${rate.dataset.monthly} за платёж · 9 платежей`
        : `${rate.dataset.annual} за учебный год`;

      if (main.textContent !== nextMain) {
        main.textContent = nextMain;
        unit.textContent = nextUnit;
        alt.textContent = nextAlt;
        if (!reduced.matches && main.animate) {
          main.animate(
            [{ opacity: 0.35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
            { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
          );
        }
      }
    });
  }

  toggle.addEventListener('click', event => {
    const btn = event.target.closest('[data-tuition-mode]');
    if (btn) applyMode(btn.dataset.tuitionMode);
  });

  if ('ResizeObserver' in window) new ResizeObserver(syncThumb).observe(toggle);
  requestAnimationFrame(syncThumb);
}

/* 7. Subtle 3D Pointer Tilt on Scrapbook Cards & Workshop Paper (desktop fine pointer only) */
function enablePointerTilt(el, baseDeg, maxTilt = 2.4) {
  if (!el) return;
  el.addEventListener('pointermove', event => {
    if (!finePointer.matches || reduced.matches || event.pointerType !== 'mouse') return;
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    const rx = (-y * maxTilt * 2).toFixed(2);
    const ry = (x * maxTilt * 2).toFixed(2);
    el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${baseDeg})`;
  });
  el.addEventListener('pointerleave', () => {
    el.style.removeProperty('transform');
  });
}

for (const card of document.querySelectorAll('[data-moment-card]')) {
  const baseDeg = getComputedStyle(card).getPropertyValue('--moment-tilt').trim() || '0deg';
  enablePointerTilt(card, baseDeg, 2.2);
}

const workPaper = document.querySelector('.work-paper');
if (workPaper) enablePointerTilt(workPaper, '-1.25deg', 1.8);

/* 8. Floating Back-to-Top Pill */
if (document.documentElement.scrollHeight > window.innerHeight * 1.6) {
  const topBtn = document.createElement('button');
  topBtn.type = 'button';
  topBtn.className = 'v13-top-btn';
  topBtn.setAttribute('aria-label', 'Наверх страницы');
  topBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Наверх</span>';
  document.body.appendChild(topBtn);

  let topRaf = 0;
  function updateTopBtn() {
    topRaf = 0;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    topBtn.classList.toggle('is-visible', y > 650);
  }
  window.addEventListener('scroll', () => {
    if (!topRaf) topRaf = requestAnimationFrame(updateTopBtn);
  }, { passive: true });

  topBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
  });
  updateTopBtn();
}
