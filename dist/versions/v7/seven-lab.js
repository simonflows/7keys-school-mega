function pairs(container) {
  return Array.from(container.querySelectorAll('nav a[href^="#"]'), link => ({
    link,
    panel: document.getElementById(link.hash.slice(1)),
  })).filter(item => item.panel);
}

function markCurrent(options, current) {
  for (const option of options) {
    if (option === current) option.link.setAttribute('aria-current', 'true');
    else option.link.removeAttribute('aria-current');
  }
}

function useLocalLink(event, callback) {
  if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  callback();
}

for (const picker of document.querySelectorAll('.v7-lab [data-lab-picker]')) {
  const options = pairs(picker);
  if (!options.length) continue;

  function show(option) {
    markCurrent(options, option);
    for (const item of options) item.panel.hidden = item !== option;
  }

  function showHash() {
    const option = options.find(item => item.link.hash === location.hash);
    show(option ?? options[0]);
  }

  showHash();
  for (const option of options) {
    option.link.setAttribute('aria-controls', option.panel.id);
    option.link.addEventListener('click', event => useLocalLink(event, () => {
      show(option);
      history.replaceState(history.state, '', option.link.hash);
    }));
  }
  picker.dataset.ready = '';
  window.addEventListener('hashchange', showHash);
}

for (const film of document.querySelectorAll('.v7-lab .lab-film')) {
  const track = film.querySelector('[data-lab-film]');
  const options = pairs(film);
  if (!track || !options.length) continue;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const offset = panel => Math.min(panel.offsetLeft, track.scrollWidth - track.clientWidth);
  let pending = false;

  function updateCurrent() {
    let active = options[0];
    let minDistance = Infinity;
    for (const option of options) {
      const distance = Math.abs(track.scrollLeft - offset(option.panel));
      if (distance < minDistance) {
        minDistance = distance;
        active = option;
      }
    }
    markCurrent(options, active);
    pending = false;
  }

  for (const option of options) {
    option.panel.tabIndex = -1;
    option.link.setAttribute('aria-controls', option.panel.id);
    option.link.addEventListener('click', event => useLocalLink(event, () => {
      if (event.detail === 0) option.panel.focus({ preventScroll: true });
      track.scrollTo({ left: offset(option.panel), behavior: motion.matches ? 'auto' : 'smooth' });
    }));
  }
  track.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateCurrent);
  }, { passive: true });
  updateCurrent();
}
