for (const film of document.querySelectorAll('[data-day-film]')) {
  const day = film.closest('[data-school-day]');
  const range = film.querySelector('input');
  const photo = film.querySelector('[data-film-photo]');
  const caption = film.querySelector('[data-film-caption]');
  const bracket = film.querySelector('.sk-film-bracket');
  const buttons = [...film.querySelectorAll('[data-film-phase]')];
  const phases = buttons.map(button => day.querySelector('#day-' + button.dataset.filmPhase));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let pending = 0;
  function missingPhoto() {
    photo.hidden = true;
    caption.textContent = buttons[active].dataset.filmCaptionText;
  }
  photo.addEventListener('error',missingPhoto);
  if (photo.complete && !photo.naturalWidth) missingPhoto();
  function mark() {
    if (reduced.matches || !bracket.animate) return;
    bracket.getAnimations().forEach(animation => animation.cancel());
    bracket.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}], {duration:235, easing:'cubic-bezier(.23,1,.32,1)'});
  }
  function choose(index, openPhase) {
    const button = buttons[index];
    if (!button) return;
    range.value = String(index);
    range.setAttribute('aria-valuetext',button.textContent);
    buttons.forEach((item,i)=>item.setAttribute('aria-pressed',String(i===index)));
    if (openPhase && phases[index]) phases[index].open = true;
    if (active === index) return;
    active = index;
    const request = ++pending;
    const next = new Image();
    next.onload = () => {
      if (request !== pending) return;
      photo.src = next.src;
      photo.alt = button.dataset.filmAlt;
      caption.textContent = button.dataset.filmCaptionText;
      photo.hidden = false;
      if (!reduced.matches) photo.animate([{opacity:.5},{opacity:1}],{duration:160});
    };
    next.onerror = () => {
      if (request !== pending) return;
      photo.hidden = true;
      caption.textContent = button.dataset.filmCaptionText;
    };
    next.src = button.dataset.filmSrc;
    mark();
  }
  buttons.forEach((button,index)=>{
    button.addEventListener('click',()=>choose(index,true));
    phases[index]?.setAttribute('name','school-day-period');
    phases[index]?.addEventListener('toggle',()=>{ if(phases[index].open) choose(index,false); });
  });
  range.addEventListener('input',()=>choose(Number(range.value),true));
  day.addEventListener('click',event=>{if(event.target.closest('[data-grade]')) mark();});
  film.querySelector('.sk-film-control').hidden = false;
  const open = phases.findIndex(phase=>phase?.open);
  if (open>=0) choose(open,false);
}

