// Internal pointer transfer only: outside drops, files and text cannot become official data.
window.AtlasCardDrag=(list,official,collect)=>{
  let gesture;
  function cancel(){
    if(!gesture)return;
    const g=gesture;gesture=null;
    g.events.abort();
    g.preview?.remove();g.card.classList.remove('lifting');
    g.target?.classList.remove('atlas-drop-active');
    if(list.hasPointerCapture(g.id))list.releasePointerCapture(g.id);
  }
  function targetAt(x,y){
    const hit=document.elementFromPoint(x,y);
    return hit?.closest('[data-observation-drop],#research-book');
  }
  function move(e){
    const g=gesture;
    if(!g||g.id!==e.pointerId)return;
    if(!g.preview){
      const dx=e.clientX-g.x,dy=e.clientY-g.y;
      if(Math.hypot(dx,dy)<6)return;
      if(e.pointerType==='touch'&&list.scrollWidth>list.clientWidth&&Math.abs(dx)>Math.abs(dy)){cancel();return;}
      const preview=document.createElement('div');
      preview.className='atlas-card-preview';preview.setAttribute('aria-hidden','true');
      const title=document.createElement('strong'),value=document.createElement('span');
      title.textContent=g.card.querySelector('strong').textContent;
      value.textContent=g.row.referenceYear+' · '+g.row.value+g.row.unit;
      preview.append(title,value);list.closest('#data-atlas').append(preview);g.preview=preview;g.card.classList.add('lifting');
    }
    e.preventDefault();
    const x=Math.min(Math.max(4,e.clientX+13),innerWidth-g.preview.offsetWidth-4);
    const y=Math.min(Math.max(4,e.clientY+13),innerHeight-g.preview.offsetHeight-4);
    g.preview.style.transform='translate('+x+'px,'+y+'px)';
    g.target?.classList.remove('atlas-drop-active');
    g.target=targetAt(e.clientX,e.clientY);g.target?.classList.add('atlas-drop-active');
  }
  function finish(e){
    if(!gesture||gesture.id!==e.pointerId)return;
    const {row,preview}=gesture;
    const accepted=preview&&location.hash.startsWith('#/workspace/atlas')&&list.isConnected&&targetAt(e.clientX,e.clientY);
    cancel();
    if(accepted)collect(row);
  }
  function start(e){
    const card=e.target.closest('[data-draggable]');
    if(!card||e.target.closest('button')||gesture||!e.isPrimary||e.button!==0)return;
    const row=official.find(card.dataset.cardGeo,card.dataset.year);
    if(!official.valid(row))return;
    const events=new AbortController(),opts={signal:events.signal};
    gesture={card,row,id:e.pointerId,x:e.clientX,y:e.clientY,events};
    list.setPointerCapture(e.pointerId);
    list.addEventListener('pointermove',move,{...opts,passive:false});
    list.addEventListener('pointerup',finish,opts);
    list.addEventListener('pointercancel',cancel,opts);
    list.addEventListener('lostpointercapture',cancel,opts);
    for(const event of ['blur','hashchange','popstate','pagehide'])window.addEventListener(event,cancel,opts);
    window.addEventListener('keydown',key=>{if(key.key==='Escape')cancel();},opts);
  }
  list.addEventListener('pointerdown',start);
  return {cancel,destroy(){cancel();list.removeEventListener('pointerdown',start);}};
};
