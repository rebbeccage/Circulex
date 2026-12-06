/* Transient lookup at the current editor selection. */
window.openEvidenceFinder=function(api,reviewRef,picking=false){
  const dialog=document.getElementById('ws-find'),S=window.WorkspaceStore,T=window.ResearchTools,F=window.WorkspaceFinder;
  if(!dialog||dialog.open)return;
  const {editor}=api.rich,p=S.current(),doc=editor.state.doc,{from,to}=editor.state.selection;
  const selected=doc.textBetween(from,to,' ').trim();
  const reviewing=reviewRef&&p.citations.find(c=>c.id===reviewRef);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let limit=9,results=[],timer,sense='',draggedKey=null;
  const events=new AbortController();
  dialog.innerHTML='<header><h2>'+ (reviewing?'核对法律依据':'素材箱') +'</h2><button type="button" data-find-close aria-label="关闭查找">×</button></header><form><label for="find-terms" class="sr-only">研究问题或关键词</label><input id="find-terms" type="search" maxlength="500" placeholder="研究问题或关键词"><button>查找</button></form><p class="find-message" role="status"></p><div class="find-results"></div>';
  const input=dialog.querySelector('input'),message=dialog.querySelector('[role=status]'),list=dialog.querySelector('.find-results');
  input.value=(reviewing?reviewing.snapshot.legalReference||reviewing.snapshot.excerpt:picking?'':selected).slice(0,500);
  const lang=()=>window.SearchResults.displayLanguage(input.value);
  const t=text=>window.SearchResults.ui(text,lang());
  function row(r,i){
    const c=window.EvidenceDisplay.card({note:r.noteRecord,source:r.sourceRecord,evidence:r.evidence,body:r.snippet||r.body,title:r.title,location:r.location,
      code:r.origin==='law'?r.title:undefined,
      kind:r.origin==='law'?'law':r.origin==='claim'?'thought':undefined,type:r.type,at:r.at});
    const tag=t(c.meta||r.type);
    return '<article class="find-row" '+(reviewing?'':'draggable="true" data-material-id="'+esc(r.id)+'"')+' data-find-row="'+i+'"><button class="find-summary" data-find-preview><strong>'+esc(c.head)+'</strong>'+
      (c.text?'<span>'+esc(c.text)+'</span>':'')+'<small>'+esc(tag)+'</small></button><div class="find-actions"><button data-find-preview>'+t('查看原文')+'</button><button data-find-insert>'+t(reviewing?'登记已核对':'插入引用')+'</button></div></article>';
  }
  function preview(r,i){
    const options=p.claims.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.text.slice(0,65))+'</option>').join('');
    const roles=Object.entries(T.roles).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('');
    const more=!reviewing?'<details class="find-link"><summary>关联论点</summary><select name="claim"><option value="">'+(selected?'选中的论点':'新建论点')+'</option>'+options+'</select>'+
      (!selected?'<input name="new-claim" aria-label="新论点">':'')+'<select name="role"><option value="">选择关系</option>'+roles+'</select><button data-preview-link>保存关联</button></details>':'';
    const item={note:r.noteRecord,evidence:r.evidence,ref:r.ref,hit:r.hit,terms:r.hit?.needles||[]};
    if(r.origin==='claim')item.note={body:r.body,userNote:r.note,evidenceKind:'personal_insight',id:r.id};
    window.EvidencePreview.open(item,{more,recalled:!!(r.evidence||r.noteRecord),insert:()=>dialog.querySelector('[data-find-row="'+i+'"] [data-find-insert]').click(),
      read:c=>{cancel();api.read(c);}});
    const link=document.querySelector('#ws-preview [data-preview-link]');
    if(link)link.onclick=()=>{
      const fields=link.closest('details'),role=fields.querySelector('[name=role]').value,chosen=p.claims.find(c=>c.id===fields.querySelector('[name=claim]').value);
      const text=chosen?.text||selected||fields.querySelector('[name=new-claim]')?.value?.trim();
      const status=document.querySelector('#ws-preview .ep-status');
      if(!role||!text){status.textContent='请填写论点并选择关系。';return;}
      try{sameDraft();const c=chosen||p.claims.find(c=>c.text===text),eid=F.attach(r);
        T.saveClaim({id:c?.id,text,evidenceIds:[...new Set([...(c?.evidenceIds||[]),eid])],limitations:c?.limitations||'',evidenceRoles:{...c?.evidenceRoles,[eid]:role}});
        api.sync();status.textContent='已关联';}catch(e){status.textContent=e.message;}
    };
  }
  function display(){list.innerHTML=results.slice(0,limit).map(row).join('')+
    (results.length>limit?'<button data-find-more>'+t('展开更多')+'</button>':'');}
  function search(){
    if(!dialog.open||!dialog.isConnected)return;
    clearTimeout(timer);const q=input.value.trim();limit=q?3:9;
    const legal=reviewing&&q&&F.policies(q,sense);
    results=reviewing?(legal?legal.hits.filter(r=>r.type==='官方法律依据'):[]):F.materials(q);display();
    message.textContent=!q?(reviewing||results.length?'':'素材箱暂无资料。'):results.length?(lang()==='en'?results.length+' results':'找到 '+results.length+' 项'):t('当前范围未找到匹配内容。');
    if(legal?.choices?.length)list.innerHTML=legal.choices.map(c=>'<button data-find-sense="'+esc(c.conceptId)+'">'+esc(window.LegalSearch.vocabulary.concepts.get(c.conceptId)?.[lang()]||c.conceptId)+'</button>').join('');
  }
  function sameDraft(){
    if(!dialog.isConnected||editor.isDestroyed||S.current()?.id!==p.id)throw Error('草稿位置已变化，请关闭后重新选择。');
  }
  function insertMaterial(row,dropAt){
    sameDraft();
    const r=F.materials().find(item=>item.materialKey===row.materialKey);
    if(!r)throw Error('素材已移除，请重新选择。');
    const at=dropAt??(picking?api.rich.citationAnchor():editor.state.selection.to);
    if(!Number.isInteger(at)||!editor.isEditable||!editor.state.doc.resolve(at).parent.inlineContent)
      throw Error('请在正文中重新选择引用位置。');
    const data=r.noteRecord?.evidenceKind==='data'?r.noteRecord:r.evidence?.kind==='data'?r.evidence:null;
    if(data&&!data.passport&&!data.dataCard?.passport){
      const missing=S.missingMetrics(data.metrics||data.dataCard);
      if(missing.length&&!confirm('尚缺'+missing.join('、')+'。仍插入引用？'))return;
    }
    const c=S.citation(F.attach(r));
    api.rich.restore({pid:p.id,from:at,to:at});
    api.rich.insert({type:'citation',attrs:{ref:c.id}});
    close();restore();api.afterInsert();
  }
  const transferType='application/x-circulex-material';
  function dragEnd(){draggedKey=null;dialog.classList.remove('dragging-material');}
  list.ondragstart=e=>{
    const card=e.target.closest('[data-find-row]'),r=card&&results[+card.dataset.findRow];
    if(!r?.materialKey)return;
    draggedKey=r.materialKey;e.dataTransfer.effectAllowed='copy';
    e.dataTransfer.setData(transferType,draggedKey);
  };
  list.ondragend=dragEnd;
  const body=editor.view.dom,options={capture:true,signal:events.signal};
  body.addEventListener('dragover',e=>{
    if(!draggedKey||!e.dataTransfer.types.includes(transferType))return;
    e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='copy';
  },options);
  function dropMaterial(key,x,y){
    const r=results.find(item=>item.materialKey===key);
    const at=editor.view.posAtCoords({left:x,top:y});
    if(r&&at)try{insertMaterial(r,at.pos);}catch(err){message.textContent=err.message;}
  }
  body.addEventListener('drop',e=>{
    if(!draggedKey||e.dataTransfer.getData(transferType)!==draggedKey)return;
    e.preventDefault();e.stopImmediatePropagation();
    dropMaterial(draggedKey,e.clientX,e.clientY);dragEnd();
  },options);
  // A horizontal pull on touch lifts the card. Vertical gestures scroll the material list.
  let touch=null,muteUntil=0;
  list.onpointerdown=e=>{
    if(e.pointerType!=='touch'||!e.isPrimary||!e.target.closest('.find-summary'))return;
    const card=e.target.closest('[draggable=true]');if(!card)return;
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,row:results[+card.dataset.findRow]};
  };
  list.onpointermove=e=>{
    if(!touch||e.pointerId!==touch.id)return;
    if(!draggedKey){
      const dx=Math.abs(e.clientX-touch.x),dy=Math.abs(e.clientY-touch.y);
      if(Math.max(dx,dy)<10)return;
      if(dy>dx){touch=null;return;}
      draggedKey=touch.row.materialKey;list.setPointerCapture(e.pointerId);
      dialog.classList.add('dragging-material');
    }
  };
  list.onpointercancel=e=>{
    if(touch?.id!==e.pointerId)return;
    touch=null;dragEnd();
  };
  list.onpointerup=e=>{
    if(!touch||e.pointerId!==touch.id)return;
    if(draggedKey){
      muteUntil=performance.now()+450;
      if(body.contains(document.elementFromPoint(e.clientX,e.clientY)))dropMaterial(draggedKey,e.clientX,e.clientY);
    }
    touch=null;dragEnd();
  };
  function restore(){
    if(S.current()?.id===p.id&&!editor.isDestroyed)editor.view.focus();
  }
  function close(){
    clearTimeout(timer);
    events.abort();dragEnd();
    if(picking&&api.rich.citationAnchor()!=null)api.rich.setCitationAnchor(null);
    dialog.close();
    toggle.setAttribute('aria-expanded','false');
    api.syncFormat();
  }
  function cancel(){close();restore();}
  dialog.oncancel=e=>{e.preventDefault();cancel();};
  dialog.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();e.stopPropagation();cancel();}};
  dialog.oninput=e=>{
    if(e.target!==input||e.isComposing)return;
    sense='';results=[];list.replaceChildren();message.textContent='';clearTimeout(timer);timer=setTimeout(search,180);
  };
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();search();};
  dialog.onclick=async e=>{
    if(performance.now()<muteUntil)return;
    const b=e.target.closest('button');if(!b)return;
    try{
      if(b.hasAttribute('data-find-close')){cancel();return;}
      if(b.dataset.findSense){sense=b.dataset.findSense;search();return;}
      if(b.hasAttribute('data-find-more')){limit+=9;display();return;}
      const article=b.closest('[data-find-row]'),r=article&&results[+article.dataset.findRow];
      if(!r)return;
      if(b.hasAttribute('data-find-preview')){preview(r,+article.dataset.findRow);return;}
      sameDraft();
      if(b.hasAttribute('data-find-file')){await window.WorkspaceAttachments.download(r.attachment);return;}
      if(!b.hasAttribute('data-find-insert'))return;
      if(reviewing){
        const eid=F.attach(r),law=p.evidence.find(e=>e.id===eid);
        const old=reviewing.legalCheck;
        reviewing.legalCheck={evidenceId:eid,lawFingerprint:law.snapshot.fingerprint,externalFingerprint:reviewing.snapshot.fingerprint,at:new Date().toISOString()};
        if(!S.persist()){reviewing.legalCheck=old;throw Error(S.error());}
        close();api.review();return;
      }
      insertMaterial(r);
    }catch(err){message.textContent=err.message;}
  };
  const toggle=document.getElementById('ws-find-open');
  dialog.onclose=()=>{
    if(dialog.open)return;
    events.abort();dragEnd();
    if(picking&&!editor.isDestroyed&&api.rich.citationAnchor()!=null)api.rich.setCitationAnchor(null);
    clearTimeout(timer);
    toggle.setAttribute('aria-expanded','false');
    api.syncFormat();
  };
  toggle.setAttribute('aria-expanded','true');
  api.syncFormat();
  dialog.show();search();input.focus({preventScroll:true});if(input.value)input.select();
};
