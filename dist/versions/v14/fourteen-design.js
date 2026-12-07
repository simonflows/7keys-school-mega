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

/* 2. Reveal new v14 sections cleanly on scroll (one entrance per container) */
if ('IntersectionObserver' in window) {
  const v14Targets = document.querySelectorAll([
    '.v14-keys-head',
    '.v14-keys-grid',
    '.v14-eco-card',
    '.v14-clubs-head',
    '.v14-clubs-grid',
    '.v14-moments-head',
    '.v14-moment-card',
  ].join(','));

  const revealEl = el => {
    el.dataset.v13Reveal = 'shown';
    v14Observer.unobserve(el);
  };

  const v14Observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) revealEl(entry.target);
    }
  }, { rootMargin: '0px 0px -30px 0px', threshold: 0.02 });

  for (const el of v14Targets) {
    if (reduced.matches || el.getBoundingClientRect().top <= window.innerHeight) continue;
    el.dataset.v13Reveal = 'waiting';
    v14Observer.observe(el);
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
