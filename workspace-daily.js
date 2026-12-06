/* Personal research home and Inbox use the same project store as the editor. */
window.WorkspaceDaily=(()=>{
  const S=window.WorkspaceStore;
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stamp=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  const time=s=>Number.isFinite(Date.parse(s))?'<time datetime="'+esc(s)+'">'+esc(stamp.format(new Date(s)))+'</time>':'';
  const projectName=p=>p.title||p.name;
  const sortedProjects=()=>[...S.projects()].sort((a,b)=>(b.draftEditedAt||b.updatedAt).localeCompare(a.draftEditedAt||a.updatedAt));
  let actions,mode='',selected='',filter='',flash='',repeatSource='';
  const kinds={personal_insight:'个人判断',finding:'研究发现',data:'统计数据',argument:'论点',quotation:'引文'};
  const types={other:'其他',news:'新闻',research_report:'研究报告',official_document:'官方文件',dataset:'数据集',stakeholder_statement:'利益相关方声明'};
  const states={unverified:'未核实',user_checked:'已核对来源',needs_review:'需要重新核查'};
  const metrics={indicatorName:'指标名称',value:'数值',unit:'单位',period:'年份或期间',geography:'地理范围',method:'统计口径'};
  const sourceLabel=s=>s?.title||s?.authorOrOrganization||(s?.url&&new URL(s.url).hostname)||'个人记录';
  const options=(values,current)=>Object.entries(values).map(([key,title])=>`<option value="${key}" ${key===current?'selected':''}>${title}</option>`).join('');
  const field=(name,label,value='',type='text')=>`<label>${label}<input name="${name}" type="${type}" maxlength="${type==='url'?2400:500}" value="${esc(value)}"></label>`;
  const select=(name,label,values,current)=>`<label>${label}<select name="${name}">${options(values,current)}</select></label>`;
  const safeUrl=value=>{
    try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:'';}catch{return '';}
  };
  function items(includeRemoved=false){
    const rows=new Map();
    for(const p of S.projects())for(const e of p.evidence){
      if(e.inboxRemoved&&!includeRemoved)continue;
      const external=['external','data'].includes(e.kind),key=external?'e:'+p.id+':'+e.id:'e:'+e.id;
      if(rows.has(key)&&Date.parse(rows.get(key).at)<=Date.parse(e.createdAt))continue;
      rows.set(key,{key,projectId:p.id,title:e.snapshot.title,body:e.snapshot.excerpt,at:e.createdAt,type:external?'个人来源 · '+(e.snapshot.publisher||e.snapshot.title):(['article','paragraph'].includes(e.kind)?'官方原文 · ':'政策资料 · ')+(e.snapshot.policyCode||'研究资料'),
        url:safeUrl(e.snapshot.officialSource),articleId:e.articleId,policyId:e.policyId,evidence:e,paragraph:e.paragraphIndex,sourceId:e.sourceId,location:e.snapshot.location});
    }
    for(const f of window.ReadingState?.snapshot().favorites||[]){
      const key='e:article:'+f.articleId;
      if(rows.has(key)){const row=rows.get(key);if(Date.parse(f.at)<Date.parse(row.at))row.at=f.at;continue;}
      const r=S.resolve({kind:'article',articleId:f.articleId});if(!r)continue;
      rows.set(key,{key,title:r.snapshot.title,body:r.snapshot.excerpt,at:f.at,type:'官方条文 · 收藏',
        url:safeUrl(r.snapshot.officialSource),articleId:f.articleId,policyId:r.policyId,location:r.snapshot.location,code:r.snapshot.policyCode});
    }
    for(const n of S.inbox()){
      if(n.inboxRemoved&&!includeRemoved)continue;
      const s=S.sourceFor(n),url=n.sourceLocationUrl||s?.url||'';
      rows.set(n.id,{key:n.id,title:n.body.split('\n')[0],body:n.body,at:n.createdAt,type:s?'个人来源 · '+sourceLabel(s):'个人记录',url,note:n,
        search:[n.attachmentName,n.userNote,n.topics,n.pageNumber,n.sectionOrLocation,kinds[n.evidenceKind],states[n.verificationStatus],...Object.values(n.metrics||{}),s?.authorOrOrganization,s?.documentIdentifier,s?.publicationDate,types[s?.sourceType]].join(' ')});
    }
    // Inbox already stores newest insertions first, including records that share a millisecond.
    return [...rows.values()].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  }
  function itemList(rows,allowRemoval=false){
    return rows.map(r=>{
      const s=S.sourceFor(r.note||r.evidence),e=r.evidence;
      const c=window.EvidenceDisplay.card({...r,title:s?.title||e?.snapshot.title||(r.note?'':r.title),source:s,
        kind:r.articleId?'law':undefined,type:r.note||e?.kind==='external'?undefined:r.type});
      const link=r.url?'<a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+(r.articleId?'来源定位':'查看原文')+'</a>':'';
      const canDelete=allowRemoval;
      const remove=canDelete?'<button type="button" class="inbox-remove" data-daily-delete="'+esc(r.key)+'" aria-label="删除记录：'+esc(c.head.slice(0,60))+'" title="删除记录">×</button>':'';
      return '<div class="daily-result'+(canDelete?' has-remove':'')+'"><button type="button" class="daily-row" data-daily-item="'+esc(r.key)+'"><strong>'+esc(c.head)+'</strong>'+
        (c.text?'<span>'+esc(c.text)+'</span>':'')+'<small>'+esc([c.meta,c.pending].filter(Boolean).join(' · '))+'</small></button>'+(r.note?.attachmentId?pdfButton(r.note):'')+link+remove+'</div>';
    }).join('');
  }
  async function cleanupFile(id){
    const inUse=S.inbox().some(n=>n.attachmentId===id)||S.projects().some(p=>[...p.evidence,...p.citations].some(e=>e.snapshot?.attachmentId===id));
    if(!inUse)try{await window.WorkspaceAttachments.changeMany([{id}],true);}catch{flash+='，本地文件暂未清理。';}
  }
  function pdfButton(record){
    return '<button type="button" class="daily-text" data-read-pdf="'+esc(record.attachmentId)+'" title="'+esc(record.attachmentName)+'">查看 PDF</button>';
  }
  function info(){return '<p class="daily-feedback" role="status">'+esc(flash)+'</p>';}
  function navigation(section,editor=false){
    const atlas=section==='atlas',home='#/workspace/',key='circulex.workspace.researchRoute';
    let resume=home;
    try{
      if(!atlas)sessionStorage.setItem(key,location.hash);
      const last=sessionStorage.getItem(key)||home,route=last.split('?')[0].slice(home.length);
      if(last.startsWith(home)&&(route===''||route==='inbox'||S.projects().some(p=>p.id===route)))resume=last;
    }catch{}
    return '<nav class="workspace-sections" aria-label="工作台页面"><a '+(editor?'data-editor-home':'data-daily-home')+' href="'+esc(atlas?resume:home)+'"'+(atlas?' data-observation-drop':'')+(!atlas?' aria-current="page"':'')+'>我的研究</a>'+
      '<a href="#/workspace/atlas"'+(atlas?' aria-current="page"':'')+'>数据看板</a></nav>';
  }
  function renderHome(){
    const p=sortedProjects()[0],recent=items().slice(0,3);
    return `<main class="daily-main"><h1 class="sr-only">我的研究</h1><div class="daily-grid">
      <section class="daily-continue"><h2>继续研究</h2>${p?`<h3>${esc(projectName(p))}</h3><p>最近编辑 ${time(p.draftEditedAt||p.updatedAt)}</p><button class="daily-primary" data-daily-project="${esc(p.id)}">继续编辑 <span aria-hidden="true">→</span></button>`:'<p>还没有研究项目。</p>'}</section>
      <section class="daily-new"><h2>新建研究</h2><form id="daily-project-form"><input name="projectTitle" id="daily-project-title" aria-label="输入研究题目" placeholder="输入研究题目" maxlength="120" required><button id="daily-new-project" class="daily-primary" data-daily-new type="submit" disabled>创建项目+</button></form></section>
      <section class="daily-recent"><header><h2>素材箱</h2><button data-daily-inbox>查看所有 →</button></header>${recent.length?itemList(recent):'<p>还没有收录记录。</p>'}</section></div></main>`;
  }
  function list(){
    const q=filter.trim().toLocaleLowerCase(),found=items().filter(r=>!q||[r.body,r.title,r.type,r.url,r.search].some(s=>s?.toLocaleLowerCase().includes(q)));
    return itemList(found,true)||(q?'<p>没有匹配的记录。</p>':'<p>研究素材库暂无资料。</p>');
  }
  function detail(r){
    const url=r.url?`<a href="${esc(r.url)}" rel="noopener noreferrer" target="_blank">打开来源 ↗</a>`:'';
    const draft=new URLSearchParams(location.hash.split('?')[1]||'').get('draft');
    const origin=new URLSearchParams(location.hash.split('?')[1]||'').get('from')||'';
    const back=origin.startsWith('#/home/all?')&&new URLSearchParams(origin.split('?')[1]).get('library')==='1'
      ?'<a class="daily-text" data-library-back href="'+esc(origin)+'">← 返回搜索</a> ':'';
    const nav=back+(S.projects().some(p=>p.id===draft)?'<button data-daily-project="'+esc(draft)+'">返回草稿</button> ':'')+'<button class="daily-text" data-daily-inbox>← 研究素材库</button>';
    if(!r.note)return `${nav}<h1>${esc(r.title)}</h1><p>${esc(r.type)} · ${esc(r.location||'')} · ${time(r.at)}</p><p class="daily-body">${esc(r.body)}</p>${url} ${r.sourceId?`<button data-quick-record="${esc(r.sourceId)}">再摘一条</button>`:''}`;
    const projects=sortedProjects(),choices=projects.map(p=>`<label><input type="checkbox" data-daily-link="${esc(p.id)}" ${r.note.projectIds.includes(p.id)?'checked':''}>${esc(projectName(p))}</label>`).join('');
    const n=r.note,s=S.sourceFor(n)||{},uses=n.sourceId?S.sourceUseCount(n.sourceId):0;
    if(n.passport)return `${nav}<h1>${esc(n.body)}</h1><p>Eurostat · ${esc(n.passport.datasetCode)}　${url}</p>
      <details class="daily-metadata"><summary>数据详情</summary>${window.EurostatPassport.details(n.passport,esc)}</details>
      <form id="daily-edit-form" data-record-version="${esc(n.updatedAt)}"><label>我的备注<textarea name="userNote" rows="2" maxlength="10000">${esc(n.userNote||'')}</textarea></label>
      <button type="submit" class="daily-primary">保存备注</button></form>
      <button data-at-locate="${esc(n.id)}">在数据看板中查看</button>
      <details class="daily-project-links"><summary>关联项目</summary>${choices||'<p>还没有研究项目。</p>'}</details>${info()}`;
    return `${nav}<h1>${esc(kinds[n.evidenceKind]||'个人记录')}</h1><p>${esc(r.type)} · ${esc(states[n.verificationStatus]||'未核实')} · ${time(r.at)}</p>${n.attachmentId?pdfButton(n)+' <button type="button" class="daily-text" data-detach-pdf="'+esc(n.attachmentId)+'">移除附件</button>':''}<form id="daily-edit-form"><label for="daily-edit">原始摘录或发现</label><textarea id="daily-edit" maxlength="10000" required rows="4">${esc(r.body)}</textarea>
      ${window.AtlasEUFields.html('inbox',window.AtlasEUFields.initial(n.isEURelevant,n.metrics))}
      ${n.isEURelevant&&window.EUDataAtlas?.record(n.id)?.geographicLevel!=='unknown'?'<button type="button" data-at-locate="'+esc(n.id)+'">在数据看板中查看</button>':''}
      <details class="daily-metadata"><summary>补充资料</summary><div class="daily-fields">
      ${field('url','来源链接',r.url,'url')}${field('title','来源标题',s.title)}${field('authorOrOrganization','作者或发布机构',s.authorOrOrganization)}
      ${select('sourceType','来源类型',types,s.sourceType||'other')}${field('publicationDate','发表日期',s.publicationDate,'date')}${field('documentIdentifier','文件编号',s.documentIdentifier)}
      ${field('pageNumber','页码',n.pageNumber)}${field('sectionOrLocation','章节或原文位置',n.sectionOrLocation)}${field('topics','研究议题',n.topics)}
      ${select('verificationStatus','来源核实状态',states,n.verificationStatus||'unverified')}${field('lastCheckedAt','来源核对日期',s.lastCheckedAt,'date')}
      ${select('evidenceKind','证据类型',kinds,n.evidenceKind||'personal_insight')}
      <div class="daily-metrics" ${n.evidenceKind==='data'?'':'hidden'}>${Object.entries(metrics).map(([k,v])=>field(k,v,n.metrics?.[k])).join('')}</div>
      <label class="daily-wide">我的想法<textarea name="userNote" rows="2" maxlength="10000">${esc(n.userNote||'')}</textarea></label></div>
      ${uses>1?`<small>这份来源有 ${uses} 条摘录，共用标题、机构和日期。</small>`:''}</details>
      <div class="daily-edit-actions"><button class="daily-primary" type="submit">保存修改</button>${url}${s.id?`<button type="button" data-quick-record="${esc(s.id)}">再摘一条</button>`:''}<button type="button" data-daily-delete>删除记录</button></div></form>
      <details class="daily-project-links"><summary>关联项目${r.note.projectIds.length?'（'+r.note.projectIds.length+'）':''}</summary>${choices||'<p>还没有研究项目。</p>'}</details>${info()}`;
  }
  function renderInbox(){
    const r=selected&&items(true).find(i=>i.key===selected);
    if(r)return '<main class="daily-main daily-detail">'+detail(r)+'</main>';
    const orphans=S.personalSources().filter(s=>!S.sourceUseCount(s.id));
    return `<main class="daily-main"><div class="daily-inbox-title"><h1>研究素材库</h1></div><label class="sr-only" for="daily-filter">搜索收录</label><input type="search" id="daily-filter" placeholder="搜索收录" value="${esc(filter)}">
      <div id="daily-list">${list()}</div>${info()}<details class="daily-backups"><summary>数据备份</summary><button data-full-export>备份全部</button><button data-daily-export>仅备份文字</button><button data-daily-import>恢复备份</button><input id="daily-import-file" type="file" accept=".json" hidden></details>
      ${orphans.length?`<details class="daily-backups"><summary>未关联来源</summary>${orphans.map(s=>`<div>${esc(sourceLabel(s))} <button data-source-delete="${esc(s.id)}">删除来源</button></div>`).join('')}</details>`:''}</main>`;
  }
  function show(route,api){
    actions=api;mode=route==='atlas'?'atlas':route==='inbox'?'inbox':'home';
    selected=mode==='inbox'?new URLSearchParams(location.hash.split('?')[1]||'').get('item')||'':'';
    const host=$('research-workspace');
    document.title=(mode==='home'?'我的研究':'研究素材库')+' · CircuLex';
    const header=`<header class="daily-bar"><a class="daily-brand" href="#/home/all" aria-label="循策首页">${api.brandMark}</a></header>${navigation(mode)}`;
    if(mode==='atlas'){host.innerHTML=header+'<main id="data-atlas"></main>';document.title='数据看板 · CircuLex';window.EUDataAtlas.mount();return;}
    host.innerHTML=header+(mode==='home'?renderHome():renderInbox());
    const region=host.querySelector('.eu-index-fields');
    if(region){
      const n=S.inbox().find(r=>r.id===selected);
      window.AtlasEUFields.fill(region,window.AtlasEUFields.initial(n.isEURelevant,n.metrics),n.evidenceKind==='data');
      syncIndex(region);region.closest('form').dataset.recordVersion=n.updatedAt;
    }
    flash='';
  }
  function refresh(){show(mode,actions);}
  function announce(t){const el=$('research-workspace').querySelector('.daily-feedback');if(el)el.textContent=t;}
  function openItem(id){actions.go('inbox?'+new URLSearchParams({item:id}));}
  function syncIndex(region){
    const numeric=region.closest('form').elements.evidenceKind.value==='data';
    window.AtlasEUFields.sync(region,numeric);
    const enabled=window.AtlasEUFields.draft(region).enabled;
    for(const k of ['period','geography'])region.closest('form').elements[k].parentElement.hidden=enabled;
  }
  function editRecord(form){
    const n=S.inbox().find(r=>r.id===selected),prior=S.sourceFor(n)||{},values=new FormData(form);
    if(!n||form.dataset.recordVersion!==n.updatedAt)throw Error('资料已更新，请重新打开后编辑。');
    const value=k=>String(values.get(k)||'').trim(),s={};
    if(n.passport){S.saveRecord(n.body,n.id,{userNote:value('userNote')});return;}
    for(const k of ['title','authorOrOrganization','publicationDate','documentIdentifier','lastCheckedAt','sourceType'])
      if(value(k)!==(prior[k]||(k==='sourceType'?'other':'')))s[k]=value(k);
    const fields={url:value('url'),source:s,metrics:{...n.metrics,...Object.fromEntries(Object.keys(metrics).map(k=>[k,value(k)]))}};
    for(const k of ['userNote','pageNumber','sectionOrLocation','topics','evidenceKind','verificationStatus'])fields[k]=value(k);
    const eu=form.querySelector('.eu-index-fields');
    fields.isEURelevant=window.AtlasEUFields.draft(eu).enabled;
    if(fields.isEURelevant)Object.assign(fields.metrics,window.AtlasEUFields.coordinates(eu,fields.evidenceKind==='data'));
    if(fields.verificationStatus==='user_checked'&&n.verificationStatus!=='user_checked'&&!value('lastCheckedAt'))s.lastCheckedAt=new Date().toISOString().slice(0,10);
    if(fields.verificationStatus===n.verificationStatus)delete fields.verificationStatus;
    S.saveRecord($('daily-edit').value,selected,fields);
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='daily-project-title')$('daily-new-project').disabled=!e.target.value.trim();
    if(e.target.form?.id==='daily-edit-form')e.target.form.dataset.modified='true';
    if(e.target.id==='daily-filter'){filter=e.target.value;$('daily-list').innerHTML=list();}
  });
  document.addEventListener('submit',async e=>{
    if(e.target.id==='daily-project-form'){
      e.preventDefault();
      const title=e.target.elements.projectTitle.value.trim();
      if(!title||!actions)return;
      try{actions.go(S.create(title,title).id);}catch(err){announce(err.message);}
      return;
    }
    if(e.target.id!=='daily-edit-form')return;e.preventDefault();
    try{
      editRecord(e.target);flash='已保存';refresh();
    }catch(err){announce(err.message);}
  });
  document.addEventListener('keydown',e=>{
    if(!e.isComposing&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&['daily-edit','capture-body','capture-url'].includes(e.target.id)){e.preventDefault();e.target.form.requestSubmit();}
  });
  document.addEventListener('change',async e=>{
    const region=e.target.form?.id==='daily-edit-form'&&e.target.form.querySelector('.eu-index-fields');
    if(region&&(region.contains(e.target)||e.target.name==='evidenceKind'))syncIndex(region);
    if(e.target.name==='evidenceKind'&&e.target.form?.id==='daily-edit-form')e.target.form.querySelector('.daily-metrics').hidden=e.target.value!=='data';
    if(e.target.dataset.dailyLink){try{S.linkRecord(selected,e.target.dataset.dailyLink,e.target.checked);const n=S.inbox().find(n=>n.id===selected).projectIds.length;e.target.closest('details').querySelector('summary').textContent=n?'关联项目（'+n+'）':'关联项目';announce('已保存');}catch(err){e.target.checked=!e.target.checked;announce(err.message);}}
    if(e.target.id==='daily-import-file'&&e.target.files[0])try{
      const raw=await e.target.files[0].text();
      if(JSON.parse(raw).format==='circulex-personal-library'){await window.WorkspaceBackup.restore(raw);location.reload();return;}
      S.importInbox(raw);flash='记录已恢复';refresh();
    }catch(err){announce(err.message);e.target.value='';}
  });
  document.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(!actions||!b.closest('#research-workspace'))return;
    try{
      if(b.hasAttribute('data-daily-home'))actions.go('');
      else if(b.hasAttribute('data-daily-inbox'))actions.go('inbox');
      else if(b.dataset.dailyProject)actions.go(b.dataset.dailyProject);
      else if(b.dataset.dailyItem){
        const r=items().find(v=>v.key===b.dataset.dailyItem);if(!r)return;
        window.EvidencePreview.open({query:$('daily-filter')?filter:'',note:r.note,evidence:r.evidence,ref:r.articleId&&!r.evidence?{kind:'article',articleId:r.articleId}:null},{
          recalled:true,edit:()=>openItem(r.key),read:c=>{const q=new URLSearchParams({article:c.articleId,from:location.hash});if(c.term)q.set('term',c.term);if(c.senses)q.set('sense',c.senses);if(Number.isInteger(c.paragraphIndex))q.set('paragraph',c.paragraphIndex);location.hash='#/'+c.policyId+'/articles?'+q;}
        });
      }
      else if(b.dataset.detachPdf){
        if(!window.confirm('移除这条资料的 PDF 附件？'))return;
        S.detachPDF(selected,b.dataset.detachPdf);flash='附件已移除';await cleanupFile(b.dataset.detachPdf);refresh();
      }
      else if(b.hasAttribute('data-daily-delete')){
        const record=items().find(r=>r.key===(b.dataset.dailyDelete||selected));
        if(!record)return;
        const title=(record.note?.body||record.title).slice(0,52);
        const note=record.note,external=['external','data'].includes(record.evidence?.kind);
        const keep=note?S.recordReferenced(note.id):(!external||S.recordReferenced(record.evidence.id,record.projectId));
        const message=keep?'已有研究项目中的资料和引用会保留。':note?.projectIds.length?'同时解除这条记录的项目关联。':'';
        if(!window.confirm('从研究素材库删除“'+title+'”？'+message))return;
        const articleFavorite=record.articleId&&record.key==='e:article:'+record.articleId;
        const reading=window.ReadingState,removed=articleFavorite&&reading?.removeFavorite(record.articleId);
        try{
          S.removeFromInbox({noteId:note?.id,evidenceId:record.evidence?.id||(articleFavorite?'article:'+record.articleId:null),owner:external?record.projectId:null});
        }catch(err){
          if(removed&&!reading.restoreFavorite(removed.entry,removed.index))throw Error('条文收藏已移除，项目记录未保存，请刷新核对后重试。');
          throw err;
        }
        flash='已从研究素材库删除';
        if(note?.attachmentId)await cleanupFile(note.attachmentId);
        if(selected)actions.go('inbox');else{refresh();$('daily-filter')?.focus({preventScroll:true});}
      }
      else if(b.hasAttribute('data-daily-export'))actions.download('CircuLex-研究素材库.json',S.exportInbox(),'application/json');
      else if(b.hasAttribute('data-full-export'))actions.download('CircuLex-研究资料.json',await window.WorkspaceBackup.exportAll(),'application/json');
      else if(b.dataset.sourceDelete&&window.confirm('删除这份未关联的来源？')){S.removeSource(b.dataset.sourceDelete);flash='来源已删除';refresh();}
      else if(b.hasAttribute('data-daily-import'))$('daily-import-file').click();
    }catch(err){announce(err.message);}
  });
  document.addEventListener('circulex-captured',()=>{if(document.querySelector('#daily-list'))document.querySelector('#daily-list').innerHTML=list();else if(document.querySelector('.daily-recent')||document.querySelector('#daily-edit-form:not([data-modified])'))refresh();});
  return {show,openItem,navigation,materials:()=>items()};
})();
