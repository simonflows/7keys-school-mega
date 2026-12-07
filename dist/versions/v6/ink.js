const figure = document.querySelector('.sv-home-hero-figure');
if (figure) {
  const ns = 'http://www.w3.org/2000/svg';
  function svgElement(name, attributes) {
    const node = document.createElementNS(ns,name);
    for (const [key,value] of Object.entries(attributes)) node.setAttribute(key,value);
    return node;
  }
  const scene = svgElement('svg',{class:'sk-pencil-scene',viewBox:'0 0 425 160','aria-hidden':'true',focusable:'false'});
  const drawing = 'M7 139 C36 131 86 144 96 122 C100 102 70 109 75 123 C82 144 128 125 167 105';
  const shadow = svgElement('path',{d:drawing,fill:'none',stroke:'#484b42','stroke-width':'2.4','stroke-linecap':'round',opacity:'.85'});
  const grain = svgElement('path',{d:drawing,fill:'none',stroke:'#848477','stroke-width':'.9','stroke-linecap':'round',transform:'translate(.3 1.35)'});
  const pencil = svgElement('g',{});
  const object = svgElement('image',{href:'assets/craft/pencil.svg',x:'-1',y:'-14.5',width:'265',height:'28.4'});
  pencil.append(object);
  scene.append(shadow,grain,pencil);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  figure.append(scene);
  const length = shadow.getTotalLength();
  const samples = Array.from({length:101},(_,n)=>shadow.getPointAtLength(length*n/100));
  function frame(progress) {
    const {x,y} = samples[Math.round(progress*100)];
    for (const path of [shadow,grain]) path.style.strokeDashoffset = String(length*(1-progress));
    pencil.setAttribute('transform','translate('+x+' '+y+') rotate('+(-22+2*Math.sin(progress*Math.PI))+')');
  }
  for (const path of [shadow,grain]) path.style.strokeDasharray = String(length);
  figure.classList.add('sk-live-pencil');
  let animation = 0;
  let finished = false;
  function finish() {
    cancelAnimationFrame(animation);
    finished = true;
    frame(1);
  }
  function draw(start) {
    function step(time) {
      if (still.matches || document.hidden || finished) { finish(); return; }
      const t = Math.min(1,Math.max(0,(time-start)/750));
      frame(t*t*(3-2*t));
      if (t<1) animation=requestAnimationFrame(step);
      else finish();
    }
    animation=requestAnimationFrame(step);
  }
  if(still.matches || location.hash || document.hidden) finish();
  else { frame(0); draw(performance.now()); }
  still.addEventListener('change',finish);
  window.addEventListener('pagehide',finish,{once:true});
}

