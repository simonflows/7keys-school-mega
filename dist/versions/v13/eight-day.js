function enableDayMap(section) {
  const stops = section.querySelector('[data-eight-day-stops]');
  const track = section.querySelector('[data-eight-day-track]');
  const tabs = [...stops.querySelectorAll('[data-eight-day-stop]')];
  const panels = [...section.querySelectorAll('[data-eight-day-panel]')];
  if (!tabs.length || tabs.length !== panels.length) return;
  const photos = panels.map(panel => panel.querySelector('.e8-day-photo'));
  const images = photos.map(photo => photo.querySelector('img'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const readySources = new Map();
  const loadingPhotos = new Set();
  let selectedIndex = -1;
  let shownPhoto = -1;

  function showPhoto(index, animateTransition = false) {
    const incoming = images[index];
    if (shownPhoto !== -1 && shownPhoto !== index) {
      const previous = images[shownPhoto];
      if (animateTransition && !reduced.matches && incoming.animate) {
        incoming.style.zIndex = '2';
        const anim = incoming.animate(
          [{ opacity: 0, transform: 'scale(1.035)' }, { opacity: 1, transform: 'scale(1)' }],
          { duration: 360, easing: 'cubic-bezier(0.33, 0, 0.2, 1)', fill: 'both' }
        );
        anim.finished.catch(() => {}).finally(() => {
          incoming.style.removeProperty('z-index');
          anim.cancel();
        });
      }
      photos[shownPhoto].prepend(previous);
      previous.removeAttribute('aria-hidden');
    }
    photos[index].removeAttribute('data-photo-pending');
    shownPhoto = index;
  }

  function preparePhoto(index) {
    const image = images[index];
    if (loadingPhotos.has(image) || readySources.get(image) === image.currentSrc) return;
    image.loading = 'eager';
    loadingPhotos.add(image);
    image.decode().then(() => {
      readySources.set(image, image.currentSrc);
      if (selectedIndex === index) showPhoto(index, true);
    }).catch(() => {
      // The visible photograph stays in place if its replacement fails to load.
    }).finally(() => loadingPhotos.delete(image));
  }

  function animateScheduleItems(panel) {
    if (reduced.matches || !panel.animate) return;
    const items = panel.querySelectorAll('.e8-day-item');
    items.forEach((item, i) => {
      item.animate(
        [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 240, delay: Math.min(i * 35, 140), easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'both' }
      );
    });
  }

  function select(index, moveFocus = false) {
    if (index !== selectedIndex) {
      const wasSelected = selectedIndex !== -1;
      photos[selectedIndex]?.removeAttribute('data-photo-pending');
      tabs.forEach((tab, position) => {
        const active = position === index;
        tab.tabIndex = active ? 0 : -1;
        tab.setAttribute('aria-selected', String(active));
        panels[position].hidden = !active;
      });
      if (track) track.dataset.phase = String(index);
      selectedIndex = index;
      if (wasSelected) animateScheduleItems(panels[index]);
      if (shownPhoto === index || readySources.get(images[index]) === images[index].currentSrc) {
        showPhoto(index, wasSelected);
      } else {
        if (shownPhoto !== -1) {
          // Keep the decoded image on screen while the selected panel's image loads.
          const previous = images[shownPhoto];
          previous.setAttribute('aria-hidden', 'true');
          photos[index].setAttribute('data-photo-pending', '');
          photos[index].prepend(previous);
        }
      }
      preparePhoto(index);
    }

    if (moveFocus) tabs[index].focus();
  }

  function hashIndex() {
    const id = window.location.hash.slice(1);
    return panels.findIndex((panel, index) => {
      return id === panel.id || id === tabs[index].id ||
        [...panel.querySelectorAll('.e8-day-alias')].some(alias => alias.id === id);
    });
  }

  stops.setAttribute('role', 'tablist');
  stops.setAttribute('aria-label', 'Части школьного дня');
  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;
  });

  stops.addEventListener('click', event => {
    const index = tabs.indexOf(event.target.closest('[data-eight-day-stop]'));
    if (index < 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(index);
  });

  stops.addEventListener('keydown', event => {
    const index = tabs.indexOf(event.target);
    if (index < 0) return;
    const targets = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
      ' ': index,
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    select(targets[event.key], true);
  });

  window.addEventListener('hashchange', () => {
    const index = hashIndex();
    if (index < 0) return;
    select(index);
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  });

  select(Math.max(0, hashIndex()));

  const preparePhotos = () => images.forEach((image, index) => preparePhoto(index));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      preparePhotos();
      observer.disconnect();
    }, { rootMargin: '720px' });
    observer.observe(stops);
  } else {
    preparePhotos();
  }
}

for (const section of document.querySelectorAll('[data-eight-day]')) enableDayMap(section);
