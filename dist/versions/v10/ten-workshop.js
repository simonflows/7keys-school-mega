const play = document.querySelector('.work-play');
if (play && window.matchMedia) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const plane = document.querySelector('.work-plane');
  let animation;
  const update = () => {
    play.hidden = preference.matches || typeof plane?.animate !== 'function';
    if (preference.matches) animation?.cancel();
  };
  play.addEventListener('click', () => {
    if (preference.matches) return;
    animation?.cancel();
    animation = plane.animate([
      { transform: 'translate(-75px,26px) rotate(8deg)', opacity: .55 },
      { transform: 'translate(0,0) rotate(-3deg)', opacity: 1, offset: .48 },
      { transform: 'translate(76px,-18px) rotate(3deg)', opacity: 1, offset: .82 },
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
    ], {duration: 1350, easing:'ease-in-out'});
  });
  update();
  preference.addEventListener('change', update);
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

