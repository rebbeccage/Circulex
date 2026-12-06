/* Small interaction primitives; no network requests and no animation dependency. */
(() => {
  'use strict';
  const presets = Object.freeze({drag:Object.freeze({stiffness:1200,damping:80,mass:1}),like:Object.freeze({stiffness:380,damping:18,mass:1})});
  const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const dragStates = new WeakMap(), copyStates = new Map(), collapseStates = new WeakMap();
  let toastTimer;


  // Exact solution of the overdamped 1200/80 unit-mass spring: roots -20 and -60.
  function dragStep(position,velocity,target,dt) {
    const displacement=position-target, a=(velocity+60*displacement)/40, b=displacement-a;
    const e1=Math.exp(-20*dt), e2=Math.exp(-60*dt);
    const next=target+a*e1+b*e2, speed=-20*a*e1-60*b*e2;
    if((position-target)*(next-target)<0) return {position:target,velocity:0};
    return {position:next,velocity:speed};
  }
  function stopDrag(el) {const s=dragStates.get(el);if(s)cancelAnimationFrame(s.frame);dragStates.delete(el);}
  function dragTo(el,x,y) {
    x=Math.max(0,Math.min(x,Math.max(0,el.scrollWidth-el.clientWidth)));
    y=Math.max(0,Math.min(y,Math.max(0,el.scrollHeight-el.clientHeight)));
    if(reduced()){stopDrag(el);el.scrollLeft=x;el.scrollTop=y;return;}
    let s=dragStates.get(el);
    if(s){s.tx=x;s.ty=y;return;}
    s={x:el.scrollLeft,y:el.scrollTop,vx:0,vy:0,tx:x,ty:y,time:performance.now(),frame:0};
    dragStates.set(el,s);
    const tick=now=>{
      const dt=Math.min(.05,Math.max(0,(now-s.time)/1000));s.time=now;
      const nx=dragStep(s.x,s.vx,s.tx,dt),ny=dragStep(s.y,s.vy,s.ty,dt);
      s.x=nx.position;s.vx=nx.velocity;s.y=ny.position;s.vy=ny.velocity;
      el.scrollLeft=s.x;el.scrollTop=s.y;
      if(Math.abs(s.x-s.tx)+Math.abs(s.y-s.ty)<.2 && Math.abs(s.vx)+Math.abs(s.vy)<.5){el.scrollLeft=s.tx;el.scrollTop=s.ty;dragStates.delete(el);return;}
      s.frame=requestAnimationFrame(tick);
    };
    s.frame=requestAnimationFrame(tick);
  }
  // Ready for a future real like control. No like count or button is invented here.
  function likeScale(t) {
    const omega=Math.sqrt(presets.like.stiffness), zeta=presets.like.damping/(2*omega);
    const damped=omega*Math.sqrt(1-zeta*zeta);
    return 1+.1*Math.exp(-zeta*omega*t)*Math.sin(damped*t);
  }
  function pulseLike(button) {
    if(reduced()||!button?.animate)return;
    const frames=Array.from({length:61},(_,i)=>({transform:`scale(${likeScale(i/60)})`,offset:i/60}));
    frames[60].transform='scale(1)';button.animate(frames,{duration:1000,easing:'linear'});
  }
  function announce(message,duration) {
    const el=document.getElementById('toast');if(!el)return;
    clearTimeout(toastTimer);el.hidden=false;
    el.textContent=String(message);
    toastTimer=setTimeout(()=>{el.hidden=true;},duration??2500);
  }
  function clearCopy(button){
    const state=copyStates.get(button);if(!state)return;
    clearTimeout(state.timer);
    if(state.status&&state.status.textContent===state.message)state.status.textContent='';
    state.tick.remove();button.classList.remove('copy-feedback');copyStates.delete(button);
  }
  const attempts=new WeakMap();
  async function copyText(text,button,message='已复制',status=null){
    const attempt={};if(button){attempts.set(button,attempt);clearCopy(button);}
    try{await navigator.clipboard.writeText(text);}
    catch(error){if(button&&(!button.isConnected||attempts.get(button)!==attempt))return;throw error;}
    if(button&&(!button.isConnected||attempts.get(button)!==attempt))return;
    flashCopy(button,status,message);
    if(status){status.textContent=message;}else announce(message,2500);
  }
  function flashCopy(button,status=null,message=null) {
    if(!button?.classList||button.tagName!=='BUTTON')return;
    clearCopy(button);
    const tick=document.createElement('span');tick.className='copy-tick';tick.setAttribute('aria-hidden','true');
    tick.innerHTML='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8 3.2 3.2L13 4.5"/></svg>';
    button.classList.add('copy-feedback');button.append(tick);
    const timer=setTimeout(()=>clearCopy(button),2500);
    copyStates.set(button,{tick,timer,status,message});
  }
  function wrapDetails(detail) {
    if(detail.closest?.('#ws-preview,#ws-find,#capture-evidence,.material-menu,.ProseMirror'))return;
    if(collapseStates.has(detail))return collapseStates.get(detail);
    const summary=detail.querySelector(':scope > summary');if(!summary)return null;
    const grid=document.createElement('div'),inner=document.createElement('div');
    grid.className='collapse-grid';inner.className='collapse-content';
    for(const n of [...detail.childNodes])if(n!==summary)inner.append(n);
    grid.append(inner);detail.append(grid);
    const open=detail.open;
    grid.classList.toggle('is-open',open);detail.dataset.expanded=String(open);summary.setAttribute('aria-expanded',String(open));inner.inert=!open;
    const s={grid,inner,summary,expanded:open,timer:0,frame:0};collapseStates.set(detail,s);return s;
  }
  function toggleDetails(detail) {
    const s=wrapDetails(detail);if(!s)return;
    clearTimeout(s.timer);cancelAnimationFrame(s.frame);s.expanded=!s.expanded;
    detail.dataset.expanded=String(s.expanded);s.summary.setAttribute('aria-expanded',String(s.expanded));s.inner.inert=!s.expanded;
    if(reduced()){detail.open=s.expanded;s.grid.classList.toggle('is-open',s.expanded);return;}
    if(s.expanded){
      detail.open=true;
      // Two frames expose the zero-row starting state before growing the grid.
      s.frame=requestAnimationFrame(()=>{s.frame=requestAnimationFrame(()=>{if(s.expanded)s.grid.classList.add('is-open');});});
    }else{
      s.grid.classList.remove('is-open');
      s.timer=setTimeout(()=>{if(!s.expanded)detail.open=false;},reduced()?0:230);
    }
  }
  document.addEventListener('click',e=>{
    const summary=e.target.closest?.('summary');
    if(e.target.closest?.('a,button,input,select,textarea')||summary?.parentElement?.tagName!=='DETAILS'||summary.closest('#ws-preview,#ws-find,#capture-evidence,.material-menu,.ProseMirror'))return;
    e.preventDefault();toggleDetails(summary.parentElement);
  });
  function prepare(){document.querySelectorAll('details').forEach(wrapDetails);}
  if(typeof MutationObserver!=='undefined')new MutationObserver(changes=>{
    for(const change of changes)for(const node of change.addedNodes){
      if(node.nodeType!==1)continue;
      if(node.matches('details'))wrapDetails(node);
      node.querySelectorAll('details').forEach(wrapDetails);
    }
    for(const button of copyStates.keys())if(!button.isConnected)clearCopy(button);
  }).observe(document.body,{childList:true,subtree:true});
  prepare();
  window.CircuLexMotion=Object.freeze({presets,dragStep,dragTo,stopDrag,likeScale,pulseLike,announce,flashCopy,copyText,toggleDetails});
})();
