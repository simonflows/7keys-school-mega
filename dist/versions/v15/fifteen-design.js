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

/* 2. Reveal v15 sections smoothly on scroll (non-overlapping with eleven-motion/thirteen-motion) */
if ('IntersectionObserver' in window) {
  const staggerContainers = [
    '.v14-moments-grid',
  ];
  const delays = [0, 75, 140];
  for (const sel of staggerContainers) {
    for (const container of document.querySelectorAll(sel)) {
      [...container.children].forEach((child, idx) => {
        if (delays[idx]) child.style.setProperty('--v13-delay', `${delays[idx]}ms`);
      });
    }
  }

  const v15Targets = document.querySelectorAll([
    '.v14-keys-head',
    '.v15-ribbon-viewport',
    '.v14-eco-card',
    '.v14-moments-head',
    '.v14-moment-card',
    '.inquiry-card',
  ].join(','));

  const revealEl = el => {
    el.dataset.v13Reveal = 'shown';
    v15Observer.unobserve(el);
    window.setTimeout(() => { el.style.removeProperty('--v13-delay'); }, 700);
  };

  const v15Observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) revealEl(entry.target);
    }
  }, { rootMargin: '0px 0px 40px 0px', threshold: 0.01 });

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
