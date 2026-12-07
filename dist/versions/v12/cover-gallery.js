export function enableCover(poster) {
  const frames = [...poster.querySelectorAll('.front-frame')];
  if (frames.length < 2) return;
  const images = frames.map(frame => frame.querySelector('img'));
  const status = poster.querySelector('[data-front-status]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rest = 6200;
  const unavailable = new Set();
  let current = 0;
  let requested = 0;
  let paused = false;
  let inView = true;
  let timer;
  let busy = false;
  let fade;
  let announce = false;
  let pointer;
  let swiped = false;

  function canRotate() {
    return !paused && !reduced.matches && inView && !document.hidden;
  }
  function schedule() {
    clearTimeout(timer);
    if (canRotate() && !busy) timer = setTimeout(() => step(1, false), rest);
  }
  function step(direction, manual) {
    for (let i = 1; i < frames.length; i++) {
      const next = (requested + direction * i + frames.length) % frames.length;
      if (unavailable.has(next)) continue;
      requested = next;
      announce = manual;
      run();
      break;
    }
  }
  async function run() {
    if (busy) return;
    clearTimeout(timer);
    busy = true;
    while (requested !== current) {
      const next = requested;
      const image = images[next];
      try {
        image.loading = 'eager';
        await image.decode();
      } catch {
        unavailable.add(next);
        if (requested === next) requested = current;
        continue;
      }
      if (next !== requested) continue;
      if (!announce && !canRotate()) { requested = current; break; }

      const incoming = frames[next];
      // Leave the outgoing photo fully opaque under the entire dissolve.
      incoming.style.zIndex = '2';
      if (!reduced.matches && incoming.animate) {
        fade = incoming.animate([{opacity:0},{opacity:1}], {
          duration:1250, easing:'ease-in-out', fill:'both'
        });
        await fade.finished.catch(() => {});
      }
      frames[current].removeAttribute('data-current');
      frames[current].setAttribute('aria-hidden','true');
      incoming.setAttribute('data-current','');
      incoming.removeAttribute('aria-hidden');
      incoming.style.removeProperty('z-index');
      fade?.cancel();
      fade = undefined;
      current = next;
      if (announce && current === requested) status.textContent = image.alt;
    }
    busy = false;
    schedule();
  }
  function togglePause() {
    paused = !paused;
    status.textContent = paused ? 'Смена фотографий приостановлена.' : 'Смена фотографий возобновлена.';
    schedule();
  }

  poster.tabIndex = 0;
  function describeControls() {
    poster.setAttribute('aria-label', reduced.matches ? 'Школьные фотографии. Стрелки или свайп меняют кадр.' :
      'Школьные фотографии. Стрелки меняют кадр. Нажатие или пробел приостанавливает и возобновляет показ.');
  }
  describeControls();
  reduced.addEventListener('change', describeControls);
  images.forEach(image => { image.draggable = false; });
  poster.addEventListener('keydown', event => {
    if (!reduced.matches && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      togglePause();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1, true);
    }
  });
  poster.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) {
      pointer = {id:event.pointerId,x:event.clientX,y:event.clientY};
      swiped = false;
    }
  });
  poster.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer = null;
    swiped = Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy) * 1.25;
    if (swiped) step(dx < 0 ? 1 : -1, true);
  });
  poster.addEventListener('pointercancel', () => { pointer = null; swiped = true; });
  poster.addEventListener('click', () => { if (!swiped && !reduced.matches) togglePause(); swiped = false; });
  poster.addEventListener('focus', () => {
    if (poster.matches(':focus-visible') && !reduced.matches) {
      paused = true;
      status.textContent = 'Показ на паузе. Нажмите пробел, чтобы продолжить.';
    }
    schedule();
  });
  poster.addEventListener('blur', schedule);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', () => { if (reduced.matches) fade?.finish(); schedule(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }, {threshold:.05}).observe(poster);
  }
  schedule();
}
