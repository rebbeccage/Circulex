/* Only the draft and window position live here. Saved evidence uses WorkspaceStore. */
window.QuickCapture=(()=>{
  const get=id=>document.getElementById(id),panel=get('capture-evidence'),form=get('capture-evidence-form'),launch=get('capture-launch');
  if(!panel||!form||!launch)return;
  const body=get('capture-body'),url=get('capture-url'),note=get('capture-note'),err=get('capture-error'),handle=get('capture-handle');
  const draftKey='circulex.capture.draft.v1',prefKey='circulex.capture.window.v1';
  function load(which,key){try{return JSON.parse(window[which].getItem(key))||{};}catch{return {};}}
  const pref=load('localStorage',prefKey),draft=load('sessionStorage',draftKey);
  let mode=draft.mode==='open'?'open':'minimized',ctx=draft.ctx||null,pos=pref.pos,drag=null,trigger=null;
  let launcherPosition=pref.launcherPosition||null, launcherDrag=null, suppressLaunch=false;
  const obs=window.AtlasRecordForm;
  let captureType=draft.captureType==='data'?'data':'note',editId=draft.editId||'',dataDirty=!!draft.dataDirty;
  obs.fill(draft.observation);
  const EU=window.AtlasEUFields,eu=get('capture-eu');
  eu.innerHTML=EU.html('capture');
  EU.fill(eu,draft.eu||EU.initial(false),captureType==='data');
  const tagged=()=>EU.draft(eu).enabled;
  function syncRegion(){eu.hidden=captureType!=='data';EU.sync(eu,captureType==='data');obs.indexed(tagged());}
  function transferCoordinates(){
    if(captureType!=='data')return;
    const saved=obs.values();
    if(tagged()){
      const indexed=EU.draft(eu);
      if(indexed.level==='unknown'&&!indexed.period){
        EU.fill(eu,EU.initial(true,obs.coordinates(saved)),true);
      }
    }else{
      // If a country name is unfinished, keep the draft rather than blocking opt-out.
      try{
        const c=EU.coordinates(eu,true),geo=window.AtlasObservations.geography(c.geography),time=window.AtlasObservations.period(c.period);
        const v=obs.initial({...geo,...time});obs.fill({...saved,geo:v.geo,historical:v.historical,time:v.time,year:v.year,start:v.start,end:v.end,date:v.date});
      }catch{}
    }
  }
  let editVersion=draft.editVersion||'',staged=null,pending=null;
  const mobile=()=>window.matchMedia?.('(max-width:700px)').matches||false;
  const kind=()=>form.querySelector(':checked[name="capture-kind"]')?.value||'personal_insight';
  const setKind=k=>{form.elements['capture-kind'].value=k==='quotation'?'quotation':'personal_insight';};
  body.value=draft.body||'';url.value=draft.url||'';note.value=draft.note||'';setKind(draft.kind);
  // Carry forward optional text in an unfinished draft from the older data form.
  const legacyLabels={definition:'指标定义',scope:'统计范围',method:'计算方法',title:'来源标题',published:'发表日期',location:'原文位置',topics:'议题'};
  if(draft.captureType==='data' && !draft.editId){
    const extra=Object.entries(legacyLabels).filter(([key])=>draft.observation?.[key]).map(([key,label])=>label+'：'+draft.observation[key]);
    if(extra.length)note.value=[note.value,...extra].filter(Boolean).join('\n');
  }
  const noteField=note.closest('label'),options=form.querySelector('.capture-options');
  get('capture-auto').checked=pref.auto!==false;
  function prefs(){try{localStorage.setItem(prefKey,JSON.stringify({pos,launcherPosition,auto:get('capture-auto').checked}));}catch{}}
  function stash(){try{sessionStorage.setItem(draftKey,JSON.stringify({mode,pendingFilename:pendingFile?.name||missingFile,body:body.value,note:note.value,url:url.value,ctx,kind:kind(),captureType,editId,editVersion,dataDirty,eu:EU.draft(eu),observation:obs.values()}));}catch{err.textContent='草稿仅在本页保留。';}}
  const picker=get('capture-pdf'),fileLabel=get('capture-file-label'),removeFile=form.querySelector('[data-cap-remove-file]');
  let pendingFile=null,saving=false,missingFile=draft.pendingFilename||'';
  if(missingFile){fileLabel.textContent='请重新选择 '+missingFile;removeFile.hidden=false;}
  function chooseFile(file){
    pendingFile=file;missingFile='';picker.value='';
    fileLabel.textContent=file?file.name+' · '+(file.size<1048576?Math.ceil(file.size/1024)+' KB':(file.size/1048576).toFixed(1)+' MB'):'';
    removeFile.hidden=!file;paint();stash();
  }
  picker.addEventListener('change',()=>{
    const file=picker.files[0];if(file){chooseFile(file);err.textContent='';}
  });
  form.querySelector('[data-cap-pdf]').addEventListener('click',()=>picker.click());
  removeFile.addEventListener('click',()=>{chooseFile(null);err.textContent='';form.querySelector('[data-cap-pdf]').focus();});
  function label(){get('capture-origin').textContent=[ctx?.location,ctx?.version,ctx?.language==='zh-CN'?'中文参考译文':''].filter(Boolean).join(' · ');}
  function position(x,y,snap=false){
    if(mobile()||mode!=='open'){panel.style.left='';panel.style.top='';return;}
    const margin=8,maxX=Math.max(margin,innerWidth-panel.offsetWidth-margin),maxY=Math.max(margin,innerHeight-panel.offsetHeight-margin);
    x=Math.max(margin,Math.min(Number.isFinite(x)?x:maxX,maxX));y=Math.max(margin,Math.min(Number.isFinite(y)?y:maxY,maxY));
    if(snap){x=x-margin<20?margin:maxX-x<20?maxX:x;y=y-margin<20?margin:maxY-y<20?maxY:y;}
    panel.style.left=x+'px';panel.style.top=y+'px';return {x,y};
  }
  // Fractions of the available travel keep the launcher in view after a rotation or resize.
  function launcherBounds(){
    const v=window.visualViewport, margin=8;
    const width=v?.width||innerWidth,height=v?.height||innerHeight;
    const x=(v?.offsetLeft||0)+margin,y=(v?.offsetTop||0)+margin;
    return {x,y,w:Math.max(0,width-launch.offsetWidth-2*margin),h:Math.max(0,height-launch.offsetHeight-2*margin)};
  }
  const unit=n=>Math.max(0,Math.min(1,n));
  function placeLauncher(){
    if(launch.hidden)return;
    const b=launcherBounds(),v=window.visualViewport;
    const zoomed=v&&(v.scale>1||v.offsetTop||v.offsetLeft||v.height<innerHeight-2);
    if(!launcherPosition&&!zoomed){
      for(const prop of ['left','top','right','bottom'])launch.style.removeProperty(prop);
      delete launch.dataset.nearLeft;
      return;
    }
    const x=unit(launcherPosition?.x??1),y=unit(launcherPosition?.y??1);
    Object.assign(launch.style,{left:(b.x+x*b.w)+'px',top:(b.y+y*b.h)+'px',right:'auto',bottom:'auto'});
    launch.toggleAttribute('data-near-left',x*b.w<100);
  }
  function moveLauncher(x,y){
    const b=launcherBounds();
    launcherPosition={x:b.w?unit((x-b.x)/b.w):0,y:b.h?unit((y-b.y)/b.h):0};placeLauncher();
  }
  function resetLauncher(){launcherPosition=null;placeLauncher();prefs();}
  launch.addEventListener('keydown',e=>{
    const step=e.shiftKey?40:12;
    const delta={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
    if(delta){e.preventDefault();const r=launch.getBoundingClientRect();moveLauncher(r.left+delta[0],r.top+delta[1]);prefs();}
    if(e.key==='Home'){e.preventDefault();resetLauncher();}
  });
  launch.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    suppressLaunch=false;
    const r=launch.getBoundingClientRect();
    launcherDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,started:false};
    launch.setPointerCapture(e.pointerId);
  });
  launch.addEventListener('pointermove',e=>{
    if(!launcherDrag||e.pointerId!==launcherDrag.id)return;
    const d=launcherDrag,dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.started&&Math.hypot(dx,dy)<6)return;
    d.started=true;launch.classList.add('moving');moveLauncher(d.left+dx,d.top+dy);
  });
  function finishLauncherDrag(e){
    if(!launcherDrag||e.pointerId!==launcherDrag.id)return;
    suppressLaunch=launcherDrag.started||e.type==='pointercancel';
    if(suppressLaunch){staged=null;prefs();}
    launcherDrag=null;launch.classList.remove('moving');
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])launch.addEventListener(name,finishLauncherDrag);
  launch.addEventListener('click',e=>{
    if(suppressLaunch&&e.detail!==0){e.preventDefault();e.stopPropagation();}
    suppressLaunch=false;
  },true);
  window.addEventListener('resize',placeLauncher);
  window.visualViewport?.addEventListener('resize',placeLauncher);
  window.visualViewport?.addEventListener('scroll',placeLauncher);
  const figure=get('capture-figure'),feedback=get('capture-status');
  let temporaryPose='',feedbackTimer=0;
  function updateFigure(){
    const anchor=mode==='open'?get('capture-portrait-slot'):launch;
    if(figure.parentElement!==anchor)anchor.append(figure);
    const writing=mode==='open'&&(body.value.trim()||note.value.trim()||dataDirty||url.value.trim()&&url.value!==ctx?.url);
    figure.dataset.pose=temporaryPose||(writing?'writing':'idle');
  }
  function finishFeedback(){
    clearTimeout(feedbackTimer);temporaryPose='';feedback.hidden=true;feedback.replaceChildren();updateFigure();
  }
  function signal(pose,message){
    clearTimeout(feedbackTimer);temporaryPose=pose;
    feedback.hidden=false;feedback.textContent=message;updateFigure();
    feedbackTimer=setTimeout(finishFeedback,1650);
  }
  document.addEventListener('circulex-evidence-opened',e=>{
    if(e.detail?.id&&mode!=='open'&&temporaryPose!=='saved')signal('found','找到啦！');
  });
  function paint(){const data=captureType==='data';
    if(data)get('capture-observation').after(noteField);
    else options.querySelector('summary').after(noteField);
    get('capture-observation').hidden=!data;body.required=!data&&!pendingFile&&!missingFile;form.querySelector('.capture-mode').hidden=data;
    form.querySelector('label[for="capture-body"]').textContent=data?'原文摘录（可选）':'内容或发现';
    form.querySelectorAll('[data-cap-type]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.capType===captureType));b.disabled=!!editId;});
    syncRegion();panel.hidden=mode!=='open';launch.hidden=mode!=='minimized';launch.setAttribute('aria-expanded',String(mode==='open'));label();updateFigure();position(pos?.x,pos?.y);placeLauncher();}
  function current(selection){
    const host=window.EvidencePreview?.context();if(host)return {...host};
    if(!location.hash.includes('/articles'))return {route:location.hash.slice(0,2400)};
    const state=window.Atlas?.getState(),id=state?.article;if(!id)return {route:location.hash.slice(0,2400)};
    const range=selection?.rangeCount?selection.getRangeAt(0):null;
    const element=node=>node?.nodeType===1?node:node?.parentElement;
    const first=element(range?.startContainer),last=element(range?.endContainer);
    const p=first?.closest('.article-reader [data-paragraph]'),same=p&&p===last?.closest('.article-reader [data-paragraph]');
    if(range&&!selection.isCollapsed&&(!first?.closest('.article-reader')||!last?.closest('.article-reader')))return {route:location.hash};
    const i=same?Number(p.dataset.paragraph):range&&!selection.isCollapsed?null:Number.isInteger(state.paragraph)?state.paragraph:null;
    const ref={kind:'article',articleId:id,...(i===null?{}:{kind:'paragraph',paragraphIndex:i})};
    const c=window.EvidencePreview.resolve({ref}).context;
    c.language=same&&first.closest('[lang]')===last?.closest('[lang]')?first.closest('[lang]')?.lang||'':'';
    return c;
  }
  function selection(){
    const s=window.getSelection();if(!s?.rangeCount||s.isCollapsed||!s.toString().trim()||panel.contains(s.anchorNode))return null;
    return {text:s.toString().trim(),context:current(s)};
  }
  function followPage(){
    if(!missingFile&&!pendingFile&&!dataDirty&&!editId&&!body.value&&!note.value&&ctx&&ctx.route!==location.hash&&url.value===(ctx.url||'')){
      ctx=current();url.value=ctx.url||'';label();stash();
    }
  }
  form.addEventListener('beforeinput',followPage);
  window.addEventListener('hashchange',followPage);
  window.addEventListener('popstate',followPage);
  function open(context,text=''){
    trigger=document.activeElement;context=context||current();
    if(!missingFile&&!pendingFile&&!dataDirty&&!editId&&!body.value.trim()&&!note.value.trim()&&(!url.value||url.value===ctx?.url)){
      ctx=context;url.value=context.url||'';if(text){body.value=text;setKind('quotation');}
    }else if(text){pending={context,text};err.textContent='先保存当前草稿，再收录所选内容。';}
    if(!pending)err.textContent='';
    const host=document.querySelector('dialog[open]:last-of-type')||[...document.querySelectorAll('dialog[open]')].at(-1);
    if(host&&host!==panel.parentElement){
      host.append(panel);host.addEventListener('close',()=>{if(panel.parentElement===host)document.body.append(panel);},{once:true});
    }
    mode='open';paint();stash();body.focus({preventScroll:true});
  }
  function fold(next){mode=next;paint();stash();(mode==='minimized'?launch:trigger)?.focus?.({preventScroll:true});}
  function clear(){chooseFile(null);editId='';editVersion='';dataDirty=false;obs.fill();EU.fill(eu,EU.initial(false));captureType='note';body.value='';note.value='';url.value='';ctx=null;setKind('personal_insight');label();stash();}
  function confirmSaved(){
    signal('saved','收好啦！');
    const burst=document.createElement('span');burst.className='capture-sparks';burst.setAttribute('aria-hidden','true');
    for(let i=0;i<8;i++){
      const spark=document.createElement('i');spark.style.setProperty('--angle',(i*45)+'deg');burst.append(spark);
    }
    feedback.append(burst);
  }
  async function saved(){
    const original=url.value.trim()===String(ctx?.url||'').trim(),c=original?ctx:{route:ctx?.route||location.hash};
    const fields={url:url.value.trim()||(!ctx?.url&&window.WorkspaceStore.embeddedURL(body.value))||'',userNote:note.value,evidenceKind:kind(),captureContext:c,verificationStatus:'unverified'};
    if(original&&c?.sourceId&&window.WorkspaceStore.personalSources().some(s=>s.id===c.sourceId))fields.useSourceId=c.sourceId;
    if(original&&c?.location)fields.sectionOrLocation=c.location;
    if(original&&c?.pageNumber)fields.pageNumber=c.pageNumber;
    const previous=editId&&window.WorkspaceStore.inbox().find(n=>n.id===editId);
    fields.isEURelevant=captureType==='data'?tagged():!!previous?.isEURelevant;
    const coords=captureType==='data'&&tagged()?EU.coordinates(eu,true):null;
    if(editId){
      if(!previous)throw Error('原记录已删除，请先清空草稿。');
      if(editVersion&&previous.updatedAt!==editVersion)throw Error('原记录已更新，请核对原记录后再编辑。');
      const sourceChanged=fields.url!==(previous.sourceLocationUrl||window.WorkspaceStore.sourceFor(previous)?.url||'');
      fields.captureContext=sourceChanged?{route:previous.captureContext?.route||''}:previous.captureContext;
      fields.verificationStatus=previous.verificationStatus==='user_checked'?'needs_review':previous.verificationStatus;
    }
    if(captureType==='data'){
      const data=obs.fields(coords);
      if(previous)data.metrics={...previous.metrics,...data.metrics};
      Object.assign(fields,data);
    }else{
      fields.evidenceKind=previous?.evidenceKind&&!['quotation','personal_insight'].includes(previous.evidenceKind)?previous.evidenceKind:kind();

    }
    const file=pendingFile,content=body.value.trim()||fields.metrics?.indicatorName||file?.name||'';
    if(missingFile)throw Error('请重新选择 PDF，或移除附件后保存。');
    if(file){
      if(previous?.attachmentId)throw Error('这条资料已有 PDF，请先在研究素材库中移除原附件。');
      await window.WorkspaceAttachments.validatePDF(file);
      fields.attachmentId=await window.WorkspaceAttachments.put(file.type?file:new File([file],file.name,{type:'application/pdf',lastModified:file.lastModified}));
      fields.attachmentName=file.name;fields.attachmentType='application/pdf';fields.attachmentSize=file.size;
      if(!fields.url&&!fields.useSourceId&&!previous?.sourceId)fields.source={title:file.name};
    }
    try{
      window.WorkspaceStore.saveRecord(content,editId||undefined,fields);
    }catch(error){
      if(file)await window.WorkspaceAttachments.changeMany([{id:fields.attachmentId}],true);
      throw error;
    }
    clear();document.dispatchEvent(new Event('circulex-captured'));
    confirmSaved();
    if(pending){const next=pending;pending=null;open(next.context,next.text);}
    else if(get('capture-auto').checked)fold('minimized');
    else{ctx=current();url.value=ctx.url||'';paint();stash();body.focus({preventScroll:true});}
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();if(saving)return;saving=true;
    const submit=form.querySelector('[type=submit]');submit.disabled=true;form.setAttribute('aria-busy','true');
    // Keep the pending file and text together until both stores have committed.
    const controls=[...form.elements].filter(el=>el!==submit&&!el.disabled);
    for(const el of controls)el.disabled=true;
    let committed=false;
    try{await saved();committed=true;err.textContent='';}
    catch(ex){finishFeedback();err.textContent=ex.name==='QuotaExceededError'?'本地空间不足，未保存。':ex.message||'无法保存，请重试。';stash();}
    finally{saving=false;for(const el of controls)el.disabled=false;submit.disabled=false;form.removeAttribute('aria-busy');paint();if(committed&&mode==='open')body.focus({preventScroll:true});}
  });
  form.addEventListener('input',e=>{if(get('capture-observation').contains(e.target))dataDirty=true;
    if(eu.contains(e.target)){if(e.target.name==='eu-enabled')transferCoordinates();dataDirty=true;syncRegion();}if(!ctx)ctx=current();if(temporaryPose)finishFeedback();else updateFigure();stash();label();prefs();});
  document.addEventListener('pointerdown',e=>{if(e.target.closest('[data-quick-record]'))staged=selection();},true);
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-quick-record')){
      const src=window.WorkspaceStore.personalSources().find(s=>s.id===b.dataset.quickRecord),s=staged||selection();staged=null;
      open(src?{sourceId:src.id,url:src.url,route:location.hash}:s?.context,s?.text);return;
    }
    if(b.dataset.capType&&!editId){
      captureType=b.dataset.capType;
      if(captureType==='data'&&!dataDirty)obs.fill();
      paint();stash();if(captureType==='data')obs.focus();else body.focus();return;
    }
    if(b.hasAttribute('data-cap-min'))fold('minimized');
    if(b.hasAttribute('data-cap-hide'))fold('minimized');
    if(b.hasAttribute('data-cap-clear')&&confirm('清空这份未保存的草稿？')){pending=null;clear();paint();err.textContent='';}
  });
  document.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.altKey&&e.shiftKey&&e.code==='KeyN'){e.preventDefault();const s=selection();open(s?.context,s?.text);}
    if(e.key==='Escape'&&panel.contains(e.target)){e.stopPropagation();e.preventDefault();fold('minimized');}
    if(e.target!==handle||mobile())return;
    const delta={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];
    if(delta){e.preventDefault();pos=position(panel.offsetLeft+delta[0],panel.offsetTop+delta[1],true);prefs();}
    if(e.key==='Home'){e.preventDefault();pos=null;position();prefs();}
  });
  handle.addEventListener('pointerdown',e=>{
    if(mobile()||e.button!==0||e.target.closest('button'))return;
    e.preventDefault();handle.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX-panel.offsetLeft,y:e.clientY-panel.offsetTop};
  });
  handle.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId)position(e.clientX-drag.x,e.clientY-drag.y);});
  function drop(){if(drag){drag=null;pos=position(panel.offsetLeft,panel.offsetTop,true);prefs();}}
  handle.addEventListener('pointerup',drop);handle.addEventListener('lostpointercapture',drop);
  window.addEventListener('resize',()=>position(pos?.x,pos?.y));
  if(window.ResizeObserver)new ResizeObserver(()=>{if(!drag)position(pos?.x,pos?.y);}).observe(panel);
  window.addEventListener('pagehide',stash);
  function openData(o={},edit=false){
    if(missingFile||pendingFile||editId||dataDirty||body.value.trim()||note.value.trim()||url.value&&url.value!==ctx?.url){
      mode='open';paint();err.textContent='请先保存或清空当前草稿。';stash();return;
    }
    open();
    const n=edit&&window.WorkspaceStore.inbox().find(n=>n.id===o.evidenceId);
    if(edit&&!n){err.textContent='未找到原记录。';return;}
    captureType=!n||n.evidenceKind==='data'?'data':'note';
    const coords=n?.metrics||{geography:o.geoId,period:o.referenceYear};
    obs.fill(obs.initial(o));EU.fill(eu,EU.initial(true,coords),captureType==='data');dataDirty=true;
    if(n){editId=n.id;editVersion=n.updatedAt;body.value=n.body;url.value=o.sourceUrl;note.value=n.userNote||'';setKind(n.evidenceKind);ctx=n.captureContext||null;}
    paint();stash();if(captureType==='data')obs.focus();else body.focus({preventScroll:true});
  }
  // Keep one accessible launcher in the active dialog as well as on ordinary pages.
  function hostLauncher(){
    const host=Array.from(document.querySelectorAll('dialog[open]')).at(-1)||document.body;
    if(launch.parentNode!==host)host.append(launch);
    if(mode==='open'&&panel.parentNode!==host)host.append(panel);
  }
  new MutationObserver(changes=>{
    if(!launch.isConnected||mode==='open'&&!panel.isConnected||changes.some(m=>m.type==='attributes'&&m.target.tagName==='DIALOG'))hostLauncher();
  }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open'],childList:true});
  paint();return {open,openData,confirmSaved};
})();
