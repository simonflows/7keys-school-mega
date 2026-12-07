const paper = document.querySelector('.work-paper');
if (paper) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const plane = paper.querySelector('.work-plane');
  const path = paper.querySelector('#work-flight-path');
  const trace = paper.querySelector('.work-trace-mask');
  const restingTransform = plane.getAttribute('transform');
  const length = path.getTotalLength();
  let frame = 0;
  let progress;
  let target = 0;
  let needsMeasurement = true;
  let lastFrameTime;

  function drawFlight(position) {
    const distance = length * position;
    const point = path.getPointAtLength(distance);
    const before = path.getPointAtLength(Math.max(0, distance - 5));
    const after = path.getPointAtLength(Math.min(length, distance + 5));
    const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
    plane.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
    trace.style.strokeDashoffset = String(1 - position);
  }

  function followScroll(time) {
    frame = 0;
    if (needsMeasurement) {
      const {top, height} = paper.getBoundingClientRect();
      const start = window.innerHeight * .96;
      const end = window.innerHeight * .10 - height * .30;
      target = Math.max(0, Math.min(1, (start - top) / (start - end)));
      needsMeasurement = false;
    }

    if (progress === undefined) {
      progress = target;
      drawFlight(progress);
    } else if (progress !== target) {
      const elapsed = lastFrameTime === undefined ? 1000 / 60 : Math.min(time - lastFrameTime, 32);
      const remaining = target - progress;
      // Follow both directions without overshoot and cap jumps from a large scroll step.
      const step = Math.min(Math.abs(remaining) * (1 - Math.exp(-elapsed / 180)), elapsed * .00125);
      progress = Math.abs(remaining) < .001 ? target : progress + Math.sign(remaining) * step;
      drawFlight(progress);
    }

    lastFrameTime = progress === target ? undefined : time;
    if (progress !== target) frame = requestAnimationFrame(followScroll);
  }

  function scheduleFlight() {
    if (preference.matches) return;
    needsMeasurement = true;
    if (!frame) frame = requestAnimationFrame(followScroll);
  }

  function syncMotionPreference() {
    if (preference.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      progress = undefined;
      lastFrameTime = undefined;
      plane.setAttribute('transform', restingTransform);
      trace.style.removeProperty('stroke-dashoffset');
    } else {
      scheduleFlight();
    }
  }

  window.addEventListener('scroll', scheduleFlight, { passive: true });
  window.addEventListener('resize', scheduleFlight);
  window.addEventListener('pageshow', scheduleFlight);
  window.addEventListener('load', scheduleFlight);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleFlight).observe(paper);
  preference.addEventListener('change', syncMotionPreference);
  syncMotionPreference();
}

const search = document.querySelector('.ten-index-search');
if (search) {
  const normal = value => value.toLocaleLowerCase('ru').replaceAll('ё','е');
  const input = search.querySelector('input');
  const entries = [...document.querySelectorAll('.ten-full-answer')].map(el=>[el,normal(el.textContent + " " + el.dataset.keywords)]);
  const groups = document.querySelectorAll('.ten-index-group');
  function filter() {
    const terms = normal(input.value).trim().split(/\s+/).filter(Boolean);
    let count = 0;
    for(const [el, text] of entries) {
      el.hidden = !terms.every(term=>text.includes(term));
      if (!el.hidden) count++;
    }
    for(const group of groups) group.hidden = !group.querySelector('.ten-full-answer:not([hidden])');
    search.querySelector('[role=status]').textContent = !terms.length ? '' : count ? `Найдено ответов: ${count}` : 'Ничего не найдено. Попробуйте другое слово.';
  }
  input.addEventListener('input',filter);
  search.addEventListener('submit',event=>event.preventDefault());
  search.addEventListener('reset',()=>{input.value='';filter();input.focus();});
  search.hidden=false;
}

