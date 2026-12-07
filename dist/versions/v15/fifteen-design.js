const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* 1. Trigger once-only stroke animations on hand-drawn icons & age artworks */
const aliveNodes = [...document.querySelectorAll('[data-alive-svg], .n9-answers-practices, .n9-answers-timeline')];
if (aliveNodes.length && 'IntersectionObserver' in window) {
  aliveNodes.forEach(node => {
    node.querySelectorAll('svg path, svg rect, svg circle, svg ellipse').forEach(shape => {
      if (!shape.hasAttribute('pathLength')) shape.setAttribute('pathLength', '1');
    });
  });
  const obs = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-alive');
      obs.unobserve(entry.target);
    }
  }, { threshold: 0.15 });
  for (const node of aliveNodes) {
    if (reduced.matches || node.getBoundingClientRect().top <= window.innerHeight) {
      node.classList.add('is-alive');
    } else {
      obs.observe(node);
    }
  }
}

/* 2. Reveal sections & bento grids smoothly on scroll with subtle stagger */
if ('IntersectionObserver' in window) {
  const staggerContainers = [
    '.e8-family-grid',
    '.v14-eco-stats',
    '.v14-moments-grid',
    '.eleven-tuition-cards',
    '.ten-index-group > div:last-child',
  ];
  const delays = [0, 65, 130, 195, 250];
  for (const sel of staggerContainers) {
    for (const container of document.querySelectorAll(sel)) {
      [...container.children].forEach((child, idx) => {
        if (delays[idx]) child.style.setProperty('--v13-delay', `${delays[idx]}ms`);
      });
    }
  }

  const v15Targets = document.querySelectorAll([
    '.e8-family-heading',
    '.e8-family-card',
    '.e8-day-heading',
    '.e8-day-map',
    '.e8-day-periods',
    '.e8-day-footer',
    '.v14-keys-head',
    '.v15-ribbon-viewport',
    '.v14-eco-card',
    '.v14-eco-stat',
    '.v8-stages-head',
    '.v8-catalog',
    '.ten-workshop .wrap',
    '.v14-moments-head',
    '.v14-moment-card',
    '.n9-answers-heading',
    '.eleven-tuition-intro',
    '.eleven-tuition-card',
    '.v8-pass',
    '.page-top-grid',
    '.level-hero .hero-grid',
    '.inquiry-card',
  ].join(','));

  const revealEl = el => {
    el.dataset.v13Reveal = 'shown';
    v15Observer.unobserve(el);
  };

  const v15Observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) revealEl(entry.target);
    }
  }, { rootMargin: '0px 0px -30px 0px', threshold: 0.02 });

  for (const el of v15Targets) {
    if (reduced.matches || el.getBoundingClientRect().top <= window.innerHeight) continue;
    el.dataset.v13Reveal = 'waiting';
    v15Observer.observe(el);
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
