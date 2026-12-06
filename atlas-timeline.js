/* UI for a series of discrete reporting years. Only a committed year updates the Atlas. */
window.AtlasTimeline = function createTimeline(host, onSelect) {
  host.innerHTML = '<select class="atlas-period-kind" aria-label="统计期间类型" hidden></select>'+
    '<div class="atlas-slider" hidden><div class="atlas-track" aria-hidden="true">'+
    '<i class="atlas-track-fill"></i><i class="atlas-thumb"><span></span></i><i class="atlas-ghost" hidden><span></span></i>'+
    '</div><input type="range" aria-label="统计年份" aria-controls="atlas-map atlas-official atlas-list" min="0" step="1">'+
    '<div class="atlas-ticks" aria-hidden="true"></div></div>';
  const select=host.querySelector('select'), slider=host.querySelector('.atlas-slider');
  const input=slider.querySelector('input'), track=slider.querySelector('.atlas-track');
  const bubble=slider.querySelector('.atlas-thumb span'), ghost=slider.querySelector('.atlas-ghost');
  const ticks=slider.querySelector('.atlas-ticks');
  let years=[], selected=-1, pointer=null, preview=-1, lastAnnual='', lastTicks='';
  const position=i=>(years.length>1?100*i/(years.length-1):50)+'%';
  const nearest=x=>{
    const box=track.getBoundingClientRect();
    return Math.max(0,Math.min(years.length-1,Math.round((x-box.left)/Math.max(1,box.width)*(years.length-1))));
  };
  function paint(index) {
    if(index<0)return;
    slider.style.setProperty('--selected',position(index));
    bubble.textContent=years[index];input.value=String(index);input.setAttribute('aria-valuetext',years[index]);
  }
  function hover(index) {
    if(index===preview)return;
    preview=index;ghost.hidden=index<0||index===selected||pointer!==null;
    if(!ghost.hidden){
      slider.style.setProperty('--preview',position(index));ghost.firstElementChild.textContent=years[index];
      const distance=Math.abs(index-selected)*track.clientWidth/Math.max(1,years.length-1);
      slider.classList.toggle('near-preview',distance<52);
    }else slider.classList.remove('near-preview');
  }
  function reset() {
    pointer=null;slider.classList.remove('scrubbing');hover(-1);paint(selected);
  }
  function commit(index) {
    const year=years[index];if(!year)return;
    lastAnnual=year;if(index!==selected)onSelect(year);else paint(selected);
  }
  input.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||pointer!==null||!years.length)return;
    e.preventDefault();input.focus({preventScroll:true});hover(-1);pointer=e.pointerId;
    slider.classList.add('scrubbing');input.setPointerCapture(pointer);paint(nearest(e.clientX));
  });
  input.addEventListener('pointermove',e=>{
    if(pointer===e.pointerId)paint(nearest(e.clientX));
    else if(pointer===null&&e.pointerType!=='touch')hover(nearest(e.clientX));
  });
  input.addEventListener('pointerleave',()=>{if(pointer===null)hover(-1);});
  input.addEventListener('pointerup',e=>{
    if(pointer!==e.pointerId)return;
    const index=nearest(e.clientX);pointer=null;input.releasePointerCapture(e.pointerId);
    slider.classList.remove('scrubbing');commit(index);
  });
  input.addEventListener('pointercancel',reset);
  input.addEventListener('lostpointercapture',()=>{if(pointer!==null)reset();});
  input.addEventListener('blur',reset);
  // Native range input supplies keyboard, switch control and screen reader actions.
  input.addEventListener('input',()=>{if(pointer===null){hover(-1);commit(input.valueAsNumber);}});
  select.addEventListener('change',()=>onSelect(select.value==='annual'?
    (years.includes(lastAnnual)?lastAnnual:years.at(-1)):select.value));
  function layoutTicks(){
    if(slider.hidden||!years.length)return;
    const count=Math.min(years.length,Math.max(2,Math.min(6,Math.floor(track.clientWidth/88)+1)));
    const indices=Array.from({length:count},(_,i)=>Math.round(i*(years.length-1)/Math.max(1,count-1)));
    const key=indices.map(i=>years[i]+':'+position(i)).join(',');
    if(key===lastTicks)return;
    lastTicks=key;ticks.replaceChildren(...indices.map(i=>{
      const label=document.createElement('span');label.style.left=position(i);label.textContent=years[i];return label;
    }));
  }
  function render(available,current,kinds){
    const options=kinds.map(([value,label])=>value+'|'+label).join('/');
    if(select.dataset.options!==options){
      select.replaceChildren(...kinds.map(([value,label])=>new Option(label,value)));
      select.dataset.options=options;
    }
    const index=available.indexOf(current);
    select.hidden=kinds.length<=1;select.value=index<0?current:'annual';
    slider.hidden=index<0;host.hidden=slider.hidden&&select.hidden;
    if(pointer!==null&&current===years[selected]&&available.join()===years.join())return;
    years=available;selected=index;reset();
    input.max=String(Math.max(0,years.length-1));input.disabled=years.length<2;
    if(index>=0){lastAnnual=current;paint(index);layoutTicks();}
  }
  return {render,layoutTicks};
};
