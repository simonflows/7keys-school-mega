const catalog = document.querySelector('.v8-catalog');
if (catalog) {
  const photos = [...catalog.querySelectorAll('[data-stage-photo]')];
  const levels = catalog.querySelector('nav');
  const rows = [...levels.querySelectorAll('[data-stage]')];
  const images = photos.map(photo => photo.querySelector('img'));
  const photoStatus = catalog.querySelector('[data-stage-status]');
  const readySources = new Map();
  const loadingPhotos = new Set();
  let visibleIndex = -1;
  let requestedIndex = -1;
  let announceRequest = false;

  function showPhoto(index) {
    const focusedStep = photos[visibleIndex]?.contains(document.activeElement)
      ? document.activeElement.dataset.step
      : undefined;
    visibleIndex = index;
    catalog.dataset.stageIndex = String(index);
    for (const [i, photo] of photos.entries()) {
      photo.classList.toggle('photo-active', i === index);
      rows[i].toggleAttribute('data-preview', i === index);
    }
    if (focusedStep) photos[index].querySelector(`[data-step="${focusedStep}"]`).focus({ preventScroll: true });
    if (announceRequest) {
      photoStatus.textContent = photos[index].querySelector('figcaption').textContent + '. ' + images[index].alt;
    }
  }

  function preparePhoto(index) {
    const image = images[index];
    if (loadingPhotos.has(image) || readySources.get(image) === image.currentSrc) return;
    image.loading = 'eager';
    loadingPhotos.add(image);
    image.decode().then(() => {
      readySources.set(image, image.currentSrc);
      if (requestedIndex === index) showPhoto(index);
    }).catch(() => {
      // Keep the current photograph available if the requested file fails to load.
    }).finally(() => loadingPhotos.delete(image));
  }

  function requestPhoto(index, announce = false) {
    requestedIndex = (index + photos.length) % photos.length;
    announceRequest = announce;
    const image = images[requestedIndex];
    if (readySources.get(image) === image.currentSrc) showPhoto(requestedIndex);
    else preparePhoto(requestedIndex);
  }

  function hashPhotoIndex() {
    return photos.findIndex(photo => `#${photo.id}` === window.location.hash);
  }

  function previewRow(event) {
    const row = event.target.closest('[data-stage]');
    if (row) requestPhoto(rows.indexOf(row));
  }

  const fromHash = hashPhotoIndex();
  const defaultIndex = photos.findIndex(photo => photo.hasAttribute('data-stage-default'));
  requestedIndex = fromHash < 0 ? Math.max(0, defaultIndex) : fromHash;
  showPhoto(requestedIndex);
  catalog.dataset.photoReady = '';

  levels.addEventListener('pointerover', event => { if (event.pointerType !== 'touch') previewRow(event); });
  levels.addEventListener('focusin', previewRow);
  catalog.addEventListener('click', event => {
    const step = event.target.closest('[data-step]');
    if (!step || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    requestPhoto(requestedIndex + Number(step.dataset.step), true);
  });
  window.addEventListener('hashchange', () => {
    const index = hashPhotoIndex();
    if (index >= 0) requestPhoto(index);
  });

  const preparePhotos = () => images.forEach((image, index) => preparePhoto(index));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      preparePhotos();
      observer.disconnect();
    }, { rootMargin: '720px' });
    observer.observe(catalog);
  } else {
    preparePhotos();
  }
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
