import { enableCover } from './cover-gallery.js';

const poster = document.querySelector('.eight-front-poster');
if (poster) enableCover(poster);

// Each visual group enters once. A card carries its image, copy and link together.
if ('IntersectionObserver' in window) {
  const groups = [
    '.eight-front-board', '.eight-front-details', '.e8-family-heading', '.e8-family-card',
    '.e8-family-concerns-more', '.e8-day-heading', '.e8-day-map', '.e8-day-periods',
    '.e8-day-footer', '.v8-stages-head', '.v8-catalog nav', '.v8-catalog-photo',
    '.work-copy', '.work-film', '.n9-answers-heading', '.n9-answers-chapter',
    '.n9-answers-footer', '.eleven-tuition-intro', '.eleven-tuition-rates',
    '.eleven-tuition-includes', '.eleven-tuition-link', '.v8-pass',
  ];
  const home = document.querySelector('body[data-page="index.html"]');
  const items = home ? home.querySelectorAll(groups.join(',')) :
    document.querySelectorAll('.page-top-grid, .level-hero > .wrap');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const reveal = el => {
    el.dataset.journalEntry = 'shown';
    observer.unobserve(el);
  };
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) reveal(entry.target);
  }, {rootMargin:'0px 0px 0px 0px',threshold:0});

  for (const item of items) {
    // Do not replay the entrance over the initial screen, restored scroll or deep link.
    if (reduced.matches || item.getBoundingClientRect().top <= innerHeight) continue;
    item.dataset.journalEntry = 'waiting';
    observer.observe(item);
  }
  document.addEventListener('focusin', event => {
    const group = event.target.closest('[data-journal-entry="waiting"]');
    if (group) reveal(group);
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) document.querySelectorAll('[data-journal-entry="waiting"]').forEach(reveal);
  });
}
