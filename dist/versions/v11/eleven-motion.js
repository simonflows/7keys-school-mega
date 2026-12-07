const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

function initPoster(poster) {
  const frames = [...poster.querySelectorAll('.front-frame')];
  const controls = poster.querySelector('.front-controls');
  const play = controls.querySelector('[data-front-play]');
  const next = controls.querySelector('[data-front-next]');
  const count = controls.querySelector('[data-front-count]');
  let current = 0;
  let paused = motionPreference.matches;
  let visible = false;
  let timer;

  function showNext(announce = false) {
    const old = frames[current];
    old.removeAttribute('data-current');
    old.setAttribute('aria-hidden', 'true');
    current = (current + 1) % frames.length;
    frames[current].setAttribute('data-current', '');
    frames[current].removeAttribute('aria-hidden');
    count.textContent = (current + 1) + ' / ' + frames.length;
    if (announce) {
      poster.querySelector('[data-front-status]').textContent =
        'Фото ' + (current + 1) + ' из ' + frames.length + '. ' + frames[current].querySelector('img').alt;
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (paused || !visible || document.hidden) return;
    timer = setTimeout(() => { showNext(); schedule(); }, 5800);
  }
  function setPaused(value) {
    paused = value;
    play.toggleAttribute('data-paused', value);
    play.setAttribute('aria-label', value ? 'Включить смену фотографий' : 'Приостановить смену фотографий');
    schedule();
  }
  play.addEventListener('click', () => setPaused(!paused));
  next.addEventListener('click', () => { setPaused(true); showNext(true); });
  controls.addEventListener('focusin', event => {
    if (!controls.contains(event.relatedTarget) && event.target.matches(':focus-visible')) setPaused(true);
  });
  document.addEventListener('visibilitychange', schedule);
  motionPreference.addEventListener('change', () => setPaused(motionPreference.matches));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); },
      { threshold: .15 }).observe(poster);
  } else visible = true;
  controls.hidden = false;
  setPaused(paused);
}

const poster = document.querySelector('.eight-front-poster');
if (poster) initPoster(poster);

// Observe the heading itself so long sections enter naturally on narrow screens.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('pencil-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: .08 });
  const selectors = ['.eight-front-heading', '.e8-family-heading', '.e8-family-card',
    '.v8-stages-head', '.work-copy', '.n9-answers-heading', '.n9-answers-chapter',
    '.v8-pass-main', '.page-top-grid', '.level-hero h1', '.eleven-tuition-intro'];
  document.querySelectorAll(selectors.join(',')).forEach(node => observer.observe(node));
}

