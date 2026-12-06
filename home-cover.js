/* Homepage carousel, coverage figures and the existing workspace shortcut. */
window.HomeCover=(()=>{
  const host=document.getElementById('home-key-visual');
  const slides=[...host.querySelectorAll('.cover-slide')],pages=[...host.querySelectorAll('[data-cover-page]')],play=host.querySelector('[data-cover-play]');
  const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let visible=false,paused=!!motion?.matches,hover=false,focus=false,playHere=false,index=0,timer=null,counted=false,intersecting=true;
  const slideIntervalMs=4500;
  function schedule(){
    clearTimeout(timer);
    if(visible&&intersecting&&!document.hidden&&!paused&&(playHere||!hover&&!focus))timer=setTimeout(()=>select(1-index),slideIntervalMs);
  }
  function select(next){
    index=next;host.style.setProperty('--cover-index',String(index));
    slides.forEach((slide,i)=>{slide.inert=i!==index;slide.setAttribute('aria-hidden',String(i!==index));pages[i].setAttribute('aria-pressed',String(i===index));});
    play.setAttribute('aria-label',paused?'播放轮播':'暂停轮播');play.firstElementChild.textContent=paused?'▷':'Ⅱ';schedule();
  }
  host.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    if(button.hasAttribute('data-cover-page'))select(Number(button.dataset.coverPage));
    if(button===play){paused=!paused;playHere=!paused;select(index);}
  });
  host.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;playHere=false;schedule();}});
  host.addEventListener('pointerleave',()=>{hover=false;schedule();});
  host.addEventListener('focusin',()=>{focus=true;playHere=false;schedule();});
  host.addEventListener('focusout',e=>{focus=host.contains(e.relatedTarget);schedule();});
  let start;
  const frame=host.querySelector('.cover-window');
  frame.addEventListener('touchstart',e=>{const t=e.touches[0];start=e.touches.length===1?[t.clientX,t.clientY]:null;},{passive:true});
  frame.addEventListener('touchcancel',()=>{start=null;});
  frame.addEventListener('touchend',e=>{if(!start)return;const t=e.changedTouches[0],dx=Math.abs(t.clientX-start[0]);if(dx>45&&dx>1.6*Math.abs(t.clientY-start[1]))select(1-index);start=null;},{passive:true});
  document.addEventListener('visibilitychange',schedule);
  motion?.addEventListener?.('change',e=>{paused=e.matches;select(index);});
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{intersecting=entry.isIntersecting;schedule();}).observe(host);
  return {show(on,ids){
    if(on&&!counted){
      const keys=new Set(),docs=window.LegalSearch.documents;
      for(const a of window.LEGAL_LIBRARY.articles){
        const d=docs.get(a.document_id);
        if(d&&ids.has(d.policy_id)&&(a.kind||'article')==='article'&&a.text?.trim())keys.add(window.SearchResults.provisionKey(a,d));
      }
      document.getElementById('cover-policies').textContent=ids.size.toLocaleString('zh-CN');
      document.getElementById('cover-provisions').textContent=keys.size.toLocaleString('zh-CN');
      counted=true;
    }
    if(on!==visible){visible=on;if(!on){hover=false;focus=false;playHere=false;}select(on?0:index);}
  }};
})();
