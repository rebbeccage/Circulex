/* Presentation only. Does not read or write favorites, projects or policy records. */
(() => {
  let active=null;
  function close(restore=false){if(!active)return;active.popup.hidden=true;active.button.setAttribute('aria-expanded','false');if(restore)active.button.focus();active=null;}
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-ui-hint]');
    if(!button){if(!event.target.closest('.ui-help-popup'))close();return;}
    const popup=document.getElementById(button.dataset.uiHint);if(!popup)return;
    const wasOpen=active?.button===button;close();if(wasOpen)return;
    popup.hidden=false;button.setAttribute('aria-expanded','true');active={button,popup};
    const r=button.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;
    popup.style.left=Math.max(16,Math.min(r.left,window.innerWidth-w-16))+'px';
    popup.style.top=(r.bottom+10+h>window.innerHeight?Math.max(12,r.top-h-10):r.bottom+10)+'px';
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active){event.preventDefault();event.stopImmediatePropagation();close(true);}},true);
  window.addEventListener('resize',()=>close());
  window.addEventListener('hashchange',()=>close());
  window.addEventListener('scroll',event=>{if(active&&!active.popup.contains(event.target))close();},true);
})();
