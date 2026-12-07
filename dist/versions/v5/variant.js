const utility = document.querySelector('.utility');
const header = document.querySelector('.site-header');

if (document.body.dataset.page === 'index.html' && utility && header && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    header.classList.toggle('is-stuck', !entry.isIntersecting);
  });
  observer.observe(utility);
}
