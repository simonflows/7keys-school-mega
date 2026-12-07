const catalog = document.querySelector('.v8-catalog');
if (catalog) {
  const photos = [...catalog.querySelectorAll('[data-stage-photo]')];
  const rows = [...catalog.querySelectorAll('[data-stage]')];
  const browse = catalog.querySelector('.stage-browse');
  let index = photos.findIndex(photo => !photo.hidden);

  function show(indexToShow) {
    index = (indexToShow + photos.length) % photos.length;
    for (const [i, photo] of photos.entries()) {
      photo.classList.toggle('photo-active', i === index);
      photo.setAttribute('aria-hidden', String(i !== index));
      rows[i].toggleAttribute('data-preview', i === index);
    }
  }
  function previewRow(event) {
    const row = event.target.closest('[data-stage]');
    if (row) show(rows.indexOf(row));
  }
  show(index);
  catalog.dataset.photoReady = '';
  photos.forEach(photo => { photo.hidden = false; });
  catalog.addEventListener('pointerover', event => { if (event.pointerType !== 'touch') previewRow(event); });
  catalog.addEventListener('focusin', previewRow);
  browse.hidden = false;
  browse.addEventListener('click', event => {
    const step = event.target.closest('[data-step]');
    if (!step) return;
    show(index + Number(step.dataset.step));
    const photo = photos[index];
    catalog.querySelector('[data-stage-status]').textContent =
      photo.querySelector('figcaption').textContent + '. ' + photo.querySelector('img').alt;

  });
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
