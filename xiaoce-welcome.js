/* Shared first-visit introductions anchored to the existing assistant. */
(() => {
  const keys={home:'circulex:xo-onboarding:v1',research:'circulex:xo-research-onboarding:v1',atlas:'circulex:xo-atlas-onboarding:v1'};
  const visitKey=keys.home+':presented';
  function read(store,k){try{return window[store].getItem(k);}catch{return undefined;}}
  function write(store,k,v){try{window[store].setItem(k,v);return true;}catch{return false;}}
  const settled=value=>value==='dismissed'||value==='completed';
  const seen=(scope,value)=>settled(value)||(scope==='atlas'&&value==='presented');
  const finished=new Set(Object.keys(keys).filter(scope=>seen(scope,read('localStorage',keys[scope]))||seen(scope,read('sessionStorage',keys[scope]))));
  let homePresented=read('sessionStorage',visitKey)==='1';
  const exhausted=()=>finished.has('atlas')&&finished.has('research')&&(finished.has('home')||homePresented);
  if(exhausted()||(read('localStorage',keys.research)===undefined&&read('sessionStorage',keys.research)===undefined))return;
  const $=id=>document.getElementById(id),bubble=$('xiaoce-welcome'),launcher=$('capture-launch');
  const capture=$('capture-evidence'),portrait=launcher?.querySelector('.pose-idle')||$('capture-figure')?.querySelector('.pose-idle');
  if(!window.QuickCapture||!bubble||!launcher||!portrait)return;
  const listeners=new AbortController(),{signal}=listeners;
  let frame=0,shown='',route='',quietVisit=false,stopped=false,atlasPanel=null;
  const title=$('xiaoce-welcome-title'),copy=$('xiaoce-welcome-copy'),start=bubble.querySelector('[data-welcome-start]');
  const homeCopy={title:title.textContent,paragraphs:[...copy.children].map(el=>el.textContent),button:start.textContent};
  const researchCopy={title:'Hi，你发现新功能啦！',paragraphs:['这里是「我的研究」。你可以把收藏的政策条款、数据和灵感写进研究笔记或简报，点击引用就能回看来源。'],button:'先添加一条资料试试吧！'};
  const introductions={home:homeCopy,research:researchCopy,atlas:{
    title:'Hi，欢迎来到数据看板！',
    paragraphs:['在地图上选一个国家、切换年份，就能查看欧盟循环经济数据和变化趋势。',
      '发现有用的数据，点「收录为证据」，之后就能在「我的研究」中随时引用。'],
    prompt:'先选个国家试试吧！',
    button:'开始探索'
  }};
  const visible=el=>el?.isConnected&&!el.disabled&&!el.closest('[inert],[hidden]')&&el.getClientRects().length>0;
  function searchBox(){return [$('global-search'),$('home-search')].find(visible);}
  function surface(){
    if(/^#\/workspace\/atlas(?:[?]|$)/.test(location.hash)&&visible($('atlas-map')))return 'atlas';
    if(/^#\/workspace\/?(?:\?|$)/.test(location.hash)&&visible($('daily-project-form')))return 'research';
    const state=window.Atlas?.getState();
    if(!location.hash.startsWith('#/workspace')&&state?.home&&state.domain==='all'&&!state.topic&&!state.homeQ&&!state.actorInput&&visible($('home-search'))&&searchBox())return 'home';
    return '';
  }
  function present(scope){
    const content=introductions[scope];
    title.textContent=content.title;start.textContent=content.button;
    copy.replaceChildren(...content.paragraphs.map(text=>{const p=document.createElement('p');p.textContent=text;return p;}));
    if(content.prompt){
      const p=document.createElement('p'),strong=document.createElement('strong');
      strong.textContent=content.prompt;p.append(strong);copy.append(p);
    }
    shown=scope;bubble.dataset.surface=scope;bubble.hidden=false;
    if(scope==='atlas'){
      finished.add(scope);
      if(!write('localStorage',keys.atlas,'presented'))write('sessionStorage',keys.atlas,'presented');
    }
    if(scope==='home'){homePresented=true;write('sessionStorage',visitKey,'1');}
  }
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function place(){
    const rect=launcher.getBoundingClientRect(),view=window.visualViewport;
    const left=(view?.offsetLeft||0)+8,top=(view?.offsetTop||0)+8;
    const width=(view?.width||innerWidth)-16,height=(view?.height||innerHeight)-16;
    let available=width;
    if(shown==='atlas'){
      // On a narrow two-column map, use the open lane between the timeline
      // and the launcher before shortening the welcome text's viewport.
      const years=$('atlas-years').getBoundingClientRect();
      const lane=rect.left-10-years.right-4;
      if(lane>=250&&years.bottom>=rect.top&&years.top<=rect.bottom)available=Math.min(width,lane);
    }
    bubble.style.maxWidth=available+'px';
    bubble.toggleAttribute('data-narrow',shown==='atlas'&&available<280);
    const above=rect.top-top-10,below=top+height-rect.bottom-10;
    bubble.removeAttribute('data-compact');
    bubble.style.setProperty('--welcome-height',Math.max(56,Math.max(above,below))+'px');
    const w=bubble.offsetWidth,h=bubble.offsetHeight,cx=rect.left+rect.width/2;
    const up=above>=h||above>=below;
    const cy=rect.top+rect.height/2;
    const options=[
      {side:up?'above':'below',x:cx-w/2,y:up?rect.top-10-h:rect.bottom+10},
      {side:'left',x:rect.left-10-w,y:cy-h/2},
      {side:'right',x:rect.right+10,y:cy-h/2}
    ];
    const controls=(shown==='atlas'?[...$('data-atlas').querySelectorAll('.atlas-filters,.atlas-zoom,#atlas-years,.atlas-results > :not(:empty)')]:shown==='research'?[$('daily-new-project'),document.querySelector('[data-daily-project]')]:[$('global-search-form'),$('home-search-form')]).filter(visible).map(el=>el.getBoundingClientRect());
    if(shown==='atlas'&&Math.min(above,below)>=h){
      options.push({side:up?'below':'above',x:cx-w/2,y:up?rect.bottom+10:rect.top-10-h});
    }
    function overlap(x,y,r){return Math.max(0,Math.min(x+w,r.right)-Math.max(x,r.left))*Math.max(0,Math.min(y+h,r.bottom)-Math.max(y,r.top));}
    let best=null;
    for(const option of options){
      const x=clamp(option.x,left,left+width-w),y=clamp(option.y,top,top+height-h);
      if(option.side==='left'&&x+w>rect.left-6||option.side==='right'&&x<rect.right+6)continue;
      const cost=controls.reduce((sum,r)=>sum+overlap(x,y,r),0);
      if(!best||cost<best.cost)best={side:option.side,x,y,cost};
      if(!cost)break;
    }
    // When a wide panel and the timeline leave only a shallow strip next
    // to the avatar, keep the actions visible and let the copy scroll.
    if(shown==='atlas'&&best.cost>w){
      const x=clamp(cx-w/2,left,left+width-w);
      const nearby=controls.filter(r=>r.width>0&&r.height>0&&r.left<x+w&&r.right>x);
      const end=rect.top-10,begin=rect.bottom+10;
      const roomAbove=end-Math.max(top,...nearby.filter(r=>r.top<end).map(r=>r.bottom+4));
      const roomBelow=Math.min(top+height,...nearby.filter(r=>r.bottom>begin).map(r=>r.top-4))-begin;
      const room=Math.floor(Math.max(roomAbove,roomBelow));
      if(room>=132&&room<h){
        const over=roomAbove>=roomBelow;
        bubble.dataset.compact='';bubble.style.setProperty('--welcome-height',room+'px');
        best={side:over?'above':'below',x,y:over?end-room:begin};
      }
    }
    if(bubble.hasAttribute('data-compact'))copy.tabIndex=0;
    else copy.removeAttribute('tabindex');
    const lateral=best.side==='left'||best.side==='right';
    bubble.dataset.side=best.side;
    bubble.style.left=best.x+'px';bubble.style.top=best.y+'px';
    bubble.style.setProperty('--welcome-tip',clamp(lateral?cy-best.y:cx-best.x,13,(lateral?h:w)-13)+'px');
  }
  function sync(){
    frame=0;
    const scope=surface();
    if(scope!==route){hide();quietVisit=false;route=scope;}
    const panel=scope==='atlas'&&(shown||!finished.has(scope))?document.querySelector('#data-atlas .atlas-results'):null;
    if(panel!==atlasPanel){
      if(atlasPanel)size?.unobserve(atlasPanel);
      if(panel)size?.observe(panel);
      atlasPanel=panel;
    }
    if(!scope||(!shown&&finished.has(scope))||quietVisit||(scope==='home'&&!shown&&homePresented))return;
    if(document.hidden||!visible(launcher)||!capture.hidden||document.querySelector('dialog[open],.catalog-menu-open')||
       document.activeElement?.matches('input,textarea,[contenteditable="true"]')||!portrait.complete||!portrait.naturalWidth){
      if(shown){quietVisit=true;hide();}
      return;
    }
    if(!shown)present(scope);
    place();
  }
  function hide(){shown='';bubble.hidden=true;delete bubble.dataset.surface;}
  function schedule(){if(!frame&&!stopped)frame=requestAnimationFrame(sync);}
  const changes=new MutationObserver(schedule);
  const size=window.ResizeObserver&&new ResizeObserver(schedule);
  function stop(){
    stopped=true;hide();cancelAnimationFrame(frame);
    listeners.abort();changes.disconnect();size?.disconnect();
  }
  function finish(value){
    const scope=shown;if(!scope)return;
    const returnFocus=bubble.contains(document.activeElement);
    finished.add(scope);
    if(!write('localStorage',keys[scope],value))write('sessionStorage',keys[scope],value);
    hide();if(exhausted())stop();
    if(value==='completed'){
      if(scope==='research')window.QuickCapture.open();
      else if(scope==='atlas'){
        const map=$('atlas-map');
        const country=map?.querySelector('[data-geo][aria-pressed="true"]')||map?.querySelector('[data-geo]');
        (country||$('atlas-region'))?.focus({preventScroll:true});
      }
      else searchBox()?.focus({preventScroll:true});
    }else if(returnFocus&&visible(launcher))launcher.focus({preventScroll:true});
  }
  start.addEventListener('click',()=>finish('completed'),{signal});
  bubble.querySelector('[data-welcome-close]').addEventListener('click',()=>finish('dismissed'),{signal});
  launcher.addEventListener('click',event=>{if(shown&&!event.defaultPrevented)finish('dismissed');},{signal});
  document.addEventListener('keydown',e=>{
    if(shown&&e.key==='Escape'&&!e.isComposing&&!document.querySelector('dialog[open]')){e.preventDefault();finish('dismissed');}
  },{signal});
  document.addEventListener('focusin',e=>{
    if(e.target.matches('input,textarea,[contenteditable="true"]')&&surface()){
      quietVisit=true;hide();
    }
  },{signal});
  window.addEventListener('storage',e=>{
    const scope=Object.keys(keys).find(s=>keys[s]===e.key);
    if(scope&&seen(scope,e.newValue)){
      finished.add(scope);if(shown===scope&&settled(e.newValue))hide();if(!shown&&exhausted())stop();
    }
  },{signal});
  for(const name of ['hashchange','popstate','resize','pageshow'])window.addEventListener(name,schedule,{signal});
  document.addEventListener('visibilitychange',schedule,{signal});
  portrait.addEventListener('load',schedule,{once:true,signal});
  window.visualViewport?.addEventListener('resize',schedule,{signal});
  window.visualViewport?.addEventListener('scroll',schedule,{signal});
  window.addEventListener('scroll',schedule,{passive:true,signal});
  changes.observe(launcher,{attributes:true,attributeFilter:['style','hidden']});
  changes.observe(document.body,{attributes:true,attributeFilter:['class']});
  changes.observe($('home-view'),{childList:true,attributes:true,attributeFilter:['hidden']});
  changes.observe($('research-workspace'),{childList:true,attributes:true,attributeFilter:['hidden']});
  changes.observe(capture,{attributes:true,attributeFilter:['hidden']});
  for(const dialog of document.querySelectorAll('dialog'))changes.observe(dialog,{attributes:true,attributeFilter:['open']});
  size?.observe(launcher);size?.observe(bubble);
  schedule();
})();
