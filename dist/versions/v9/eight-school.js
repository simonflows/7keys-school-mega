const catalog = document.querySelector('.v8-catalog');
if (catalog) {
  const photos = [...catalog.querySelectorAll('[data-stage-photo]')];
  const select = event => {
    const row = event.target.closest('[data-stage]');
    if (!row || !catalog.contains(row)) return;
    for (const photo of photos) photo.hidden = row.dataset.stage !== photo.dataset.stagePhoto;
  };
  catalog.addEventListener('pointerover', select);
  catalog.addEventListener('focusin', select);
}


const mark = document.querySelector('.v8-marked');
if (mark && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    mark.classList.add('is-tracing');
    observer.disconnect();
  }, { threshold: .8 });
  observer.observe(mark);
}
