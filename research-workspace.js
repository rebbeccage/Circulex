/* Two-column research editor. Tools live in a non-modal overlay, never a third column. */
(()=>{'use strict';const S=window.WorkspaceStore,T=window.ResearchTools,P=window.WorkspacePanels,$=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));let api={},opened=false,origin=null,rich=null,timer,maxTimer,dirty=false,query='',scope='current',section='evidence',collapsed=false,toolOpen=false,previewId='',toolName='',restoring=false;const views=new Map();
  const brandMark=document.querySelector('#landing-header .brand-lockup')?.outerHTML||'循策';
 function sync(){document.querySelectorAll('[data-workspace-count]').forEach(e=>e.textContent=S.current()?.evidence.length||0);api.syncReading?.();}
 function status(){if(!$('ws-save-state'))return;const error=S.error();$('ws-save-state').textContent=dirty?'保存中…':error||'已保存';$('ws-save-state').classList.toggle('save-error',!!error);$('ws-retry').hidden=!error;}
 function snapshot(){const p=S.current();if(!p||!rich)return;const json=rich.editor.getJSON();p.richDoc=json;p.markdown=window.CircuLexEditor.markdown(json);}
 function flush(){clearTimeout(timer);clearTimeout(maxTimer);maxTimer=null;P?.flush();if(dirty&&S.current()?.id===displayed){snapshot();const p=S.current();p.recoveryPoints||=[];if(!p.recoveryPoints.length||Date.now()-p.recoveryPoints.at(-1).at>300000){p.recoveryPoints.push({at:Date.now(),richDoc:p.richDoc,title:p.title,markdown:p.markdown});p.recoveryPoints=p.recoveryPoints.slice(-4);}S.update({richDoc:p.richDoc,markdown:p.markdown,title:$('ws-title')?.value||p.title});dirty=false;}status();}
 function schedule(){dirty=true;status();clearTimeout(timer);timer=setTimeout(flush,500);if(!maxTimer)maxTimer=setTimeout(flush,3000);}
const tabsKey='circulex.writing-tabs.v1',limit=3,sessions=new Map();
 let tabs=null,displayed='',pendingOpen=null,openPanel='';
 function loadTabs(){
   if(tabs!==null)return;
   let saved;
   try{saved=JSON.parse(window.localStorage.getItem(tabsKey));}catch{}
   const valid=new Set(S.projects().map(p=>p.id));
   if(Array.isArray(saved?.ids))tabs=[...new Set(saved.ids.filter(id=>valid.has(id)))].slice(0,limit);
   else tabs=S.current()?[S.current().id]:[];
   for(const [id,v] of Object.entries(saved?.views||{})){
     if(valid.has(id)&&v&&Number.isFinite(v.scroll)&&typeof v.query==='string'&&
        (!v.selection||v.selection.pid===id&&Number.isSafeInteger(v.selection.from)&&Number.isSafeInteger(v.selection.to)&&v.selection.from>=0&&v.selection.to>=v.selection.from))views.set(id,v);
   }
 }
 function storeTabs(){try{window.localStorage.setItem(tabsKey,JSON.stringify({ids:tabs,views:Object.fromEntries(views)}));}catch{}}
 const project=id=>S.projects().find(p=>p.id===id);
 const articleName=p=>p.title||p.name;
 function nextName(){let n=1;const names=new Set(S.projects().map(articleName));while(names.has('草稿 '+n))n++;return '草稿 '+n;}
 function saveView(){
   if(!displayed||!rich)return;
   const saved={selection:rich.selection(),scroll:window.scrollY,library:$('ws-library-content')?.scrollTop||0,query,scope,section,collapsed};
   views.set(displayed,saved);storeTabs();
 }
 function prepareSwitch(){
   if(!displayed||displayed!==S.current()?.id)return true;
   saveView();const session=sessions.get(displayed);
   if(session?.edited){rich.endUndoGroup();session.edited=false;}
   saveToolDraft();flush();
   if(S.error()){api.toast?.(S.error());return false;}return true;
 }
 function navigate(id){api.navigate?.('#/workspace/'+(id||''),{workspaceOrigin:origin});}
 function open(){
   if(opened){action('back');return;}
   origin=api.capture?.()||{hash:location.hash,y:window.scrollY};
   navigate('');
 }
 function updateBook(){
   const b=$('research-book');if(!b)return;
   const label=opened?'返回研究页面':'工作台';
   b.removeAttribute('title');b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(opened));
   if(b.querySelector('.book-tip'))b.querySelector('.book-tip').textContent='工作台';
 }
 function discardSession(id){sessions.get(id)?.rich.destroy();sessions.delete(id);}
 function openArticle(make,id='',replace=''){
   if(!prepareSwitch())return;
   if(id&&tabs.includes(id)){navigate(id);return;}
   if(tabs.length>=limit&&!tabs.includes(replace)){
     pendingOpen={make,id};
     const choices=tabs.map(t=>`<button class="draft-choice" data-replace-tab="${esc(t)}">${esc(articleName(project(t)))}</button>`).join('');
     openDialog('已打开三篇',`<p>选择要收起的文章，草稿会保留。</p>${choices}`,false);return;
   }
   const next=make();
   if(!next||!project(next))return;
   if(replace&&tabs.includes(replace)){tabs.splice(tabs.indexOf(replace),1,next);discardSession(replace);if(replace===displayed){displayed='';rich=null;}}
   else tabs.push(next);
   pendingOpen=null;storeTabs();navigate(next);
 }
 function closeTab(id){
   if(!tabs.includes(id)||!prepareSwitch())return;
   const index=tabs.indexOf(id);tabs.splice(index,1);discardSession(id);storeTabs();
   if(id!==displayed){renderTabs();return;}
   displayed='';rich=null;navigate(tabs[Math.min(index,tabs.length-1)]||'');
 }
 function show(requested){
   loadTabs();
   if(opened&&!prepareSwitch()){api.replaceWorkspace?.(displayed);return;}
   closeFinder();
   const prevOpen=opened,fromDaily=opened&&!displayed;
   opened=true;origin=window.history.state?.indicatorOrigin||origin||window.history.state?.workspaceOrigin||null;
   document.body.classList.add('research-open');$('research-workspace').hidden=false;updateBook();
   if(!project(requested)){
     displayed='';rich=null;toolOpen=false;toolName='';pendingOpen=null;
     window.WorkspaceDaily.show(requested,{go:navigate,download,brandMark});
     return;
   }
   const wanted=requested;
   if(!displayed&&tabs.length>=limit&&!tabs.includes(wanted)){
     const removed=tabs.pop();sessions.get(removed)?.rich.destroy();sessions.delete(removed);
   }
   let id=wanted||(tabs.includes(S.current()?.id)?S.current().id:tabs[0]);
   const needsSlot=id&&!tabs.includes(id)&&tabs.length>=limit;
   if(needsSlot)id=tabs.includes(displayed)?displayed:(tabs.includes(S.current()?.id)?S.current().id:tabs[0]);
   if(id&&!tabs.includes(id))tabs.push(id);
   if(id&&S.current()?.id!==id)S.select(id);
   displayed=id||'';rich=null;toolOpen=false;toolName='';pendingOpen=null;
   if(!prevOpen||!views.has(id))collapsed=!!window.matchMedia?.('(max-width:800px)').matches||!(project(displayed)?.evidence.length||S.inbox().some(r=>r.projectIds.includes(id)));
   storeTabs();api.replaceWorkspace?.(displayed);render(fromDaily);
   if(needsSlot)openArticle(()=>wanted,wanted);
 }
 function hide(){
   toolbarSize?.disconnect();stopAnnotations?.();
   if(!opened)return;
   closeFinder();saveView();const session=sessions.get(displayed);
   if(session?.edited){rich.endUndoGroup();session.edited=false;}
   saveToolDraft();flush();opened=false;displayed='';rich=null;pendingOpen=null;toolOpen=false;toolName='';
   $('research-workspace').hidden=true;document.body.classList.remove('research-open');updateBook();sync();
 }
 function renderTabs(){
   const list=$('ws-tabs');if(!list)return;
   list.innerHTML=tabs.map(id=>{
     const active=id===displayed,name=articleName(project(id));
     return `<span class="draft-tab${active?' is-active':''}" role="presentation"><button type="button" role="tab" id="tab-${id}" data-write-tab="${id}" aria-selected="${active}" tabindex="${active?'0':'-1'}" aria-controls="writing-paper"><span>${esc(name)}</span></button><button type="button" data-close-tab="${id}" aria-label="关闭标签" title="关闭标签" aria-describedby="tab-${id}">×</button></span>`;
   }).join('');
 }
 function articlePicker(){
   const items=[...S.projects()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
   const rows=items.map(p=>`<button type="button" class="draft-choice" data-open-draft="${p.id}"><strong>${esc(articleName(p))}</strong>${tabs.includes(p.id)?'<small>已打开</small>':''}</button>`).join('');
   openDialog('文章库',`<div class="draft-picker-actions"><button type="button" data-new-draft>新建文章</button><button type="button" data-tool-action="templates">用模板</button><button type="button" data-ws-action="restore">导入备份</button></div>${rows}`,false);
 }
 let toolbarSelection=null,exporting=false,toolbarSize,stopAnnotations;
 function closeWritingMenu(focus=false){
   const panel=$('ws-writing-menu');if(!panel||panel.hidden)return;
   const trigger=panel.dataset.trigger;panel.hidden=true;panel.replaceChildren();
   const b=document.querySelector('[data-ws-action="'+trigger+'"]');b?.setAttribute('aria-expanded','false');
   if(focus)b?.focus({preventScroll:true});
 }
 function showWritingMenu(action,contents){
   const panel=$('ws-writing-menu'),wasOpen=!panel.hidden&&panel.dataset.trigger===action;
   closeWritingMenu();if(wasOpen)return;
   toolbarSelection=rich.selection();panel.dataset.trigger=action;panel.innerHTML=contents;panel.hidden=false;
   document.querySelector('[data-ws-action="'+action+'"]')?.setAttribute('aria-expanded','true');
   panel.querySelector('button')?.focus({preventScroll:true});
 }
 function chooseCitation(){
   closeWritingMenu();
   if(!rich?.editor.isEditable)return;
   if($('ws-find')?.open)closeFinder();
   rich.setCitationAnchor(rich.editor.state.selection.to);
   findEvidence(null,true);
 }
 function citePersonal(id){
   const r=S.inbox().find(n=>n.id===id);if(!r)return;
   if(r.evidenceKind==='data'&&!r.passport){
     const missing=S.missingMetrics(r.metrics);
     if(missing.length&&!confirm('尚缺'+missing.join('、')+'。仍插入引用？'))return;
   }
   S.linkRecord(r.id,displayed,true);
   const c=S.citation(r.id);rich.insert({type:'citation',attrs:{ref:c.id}});snapshot();flush();renderLibrary();
 }
 async function exportWriting(format){
   if(exporting)return;
   exporting=true;closeWritingMenu();const pid=displayed;
   try{
     snapshot();flush();if(!S.persist())throw Error(S.error()||'草稿保存失败。');
     const p=JSON.parse(JSON.stringify(S.current())),date=new Date();
     const stamp=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('');
     const name=(p.title||p.name||'未命名研究').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim()||'未命名研究';
     let blob,note='';
     if(format==='pdf'){const out=await window.CircuLexEditor.pdf(p);blob=out.blob;note=out.fontNote;}
     else blob=await window.CircuLexEditor.word(p);
     download(name+'_'+stamp+(format==='pdf'?'.pdf':'.docx'),blob);
     if(displayed===pid)api.toast?.(note?'PDF 已生成，采用'+note:'已保存并生成 '+(format==='pdf'?'PDF':'Word'));
   }finally{exporting=false;status();}
 }
 function setupWritingTools(){
   const toolbar=document.querySelector('.writing-toolbar'),overflow=$('ws-writing-more');
   const controls=[...toolbar.querySelectorAll('[data-format="bold"],#ws-list,[data-format="undo"],[data-format="redo"]')].map(el=>{
     const place=document.createComment('format');el.before(place);return {el,place};
   });
   let previous=-1;
   const layout=()=>{
     const mode=toolbar.clientWidth<400?2:toolbar.clientWidth<560?1:0;if(mode===previous)return;
     previous=mode;overflow.hidden=!mode;overflow.open=false;
     controls.forEach(({el,place})=>{
       const secondary=el.matches('[data-format="undo"],[data-format="redo"]');
       if(mode===2||mode===1&&secondary)overflow.querySelector('div').append(el);
       else place.after(el);
     });
   };
   layout();if(window.ResizeObserver){toolbarSize=new ResizeObserver(layout);toolbarSize.observe(toolbar);}
 }
 function formatToolbar(){
   return `<div class="draft-format writing-toolbar" role="group" aria-label="正文格式"><select id="ws-heading" aria-label="段落样式"><option value="0">正文</option><option value="1">一级标题</option><option value="2">二级标题</option></select><button data-format="bold">加粗</button><select id="ws-list" aria-label="列表样式"><option value="">列表</option><option value="bullet">项目列表</option><option value="ordered">编号列表</option></select><button data-format="undo">撤销</button><button data-format="redo">重做</button><details id="ws-writing-more" hidden><summary aria-label="更多格式操作">更多</summary><div></div></details><button data-ws-action="insert-citation" aria-haspopup="dialog" aria-controls="ws-find">添加引用</button><button data-ws-action="export-writing" aria-expanded="false" aria-controls="ws-writing-menu">保存并导出</button><div id="ws-writing-menu" hidden></div><button data-format="addRow" hidden>加一行</button><button data-format="addColumn" hidden>加一列</button></div>`;
 }
 function syncFormat(){
   const find=$('ws-find-open');
   if(find&&rich){const label=rich.editor.state.selection.empty?'找依据':'查找相关证据';const caption=find.getAttribute('aria-expanded')==='true'?'收起找依据':label;find.setAttribute('aria-label',caption);}

   const menu=$('research-workspace').querySelector('.writing-toolbar');
   if(!rich||!menu)return;
   const editor=rich.editor;menu.querySelectorAll('[data-format="addRow"],[data-format="addColumn"]').forEach(b=>b.hidden=!editor.isActive('table'));
   $('ws-heading').value=String(editor.getAttributes('heading').level||0);
   $('ws-list').value=editor.isActive('bulletList')?'bullet':editor.isActive('orderedList')?'ordered':'';
   menu.querySelector('[data-format="bold"]').setAttribute('aria-pressed',String(editor.isActive('bold')));
   menu.querySelector('[data-format="undo"]').disabled=!editor.can().undo();
   menu.querySelector('[data-format="redo"]').disabled=!editor.can().redo();
 }
 function render(focusWriting=false){
   toolbarSize?.disconnect();stopAnnotations?.();
   const p=project(displayed),v=views.get(displayed);
   query=v?.query||'';scope=v?.scope||'current';section=v?.section||'evidence';collapsed=v?.collapsed??collapsed;
   const workspace=$('research-workspace');
   workspace.innerHTML=`<header class="research-toolbar"><nav class="daily-editor-nav" aria-label="工作区导航"><a class="daily-brand" href="#/home/all" aria-label="循策首页">${brandMark}</a></nav>
     <div class="writing-switch"><div id="ws-tabs" role="tablist" aria-label="写作文章"></div><button class="new-writing" type="button" data-ws-action="articles" aria-label="打开文章" title="打开文章">＋</button></div>
     ${p?`<div class="writing-actions"><span id="ws-save-state" role="status"></span><button id="ws-retry" hidden data-ws-action="retry">重试保存</button><button type="button" data-ws-action="collapse" aria-controls="writing-library" aria-label="资料栏" aria-expanded="${!collapsed}">资料</button><button type="button" data-ws-action="toolbox" aria-controls="ws-dialog" aria-expanded="false">工具</button></div>`:''}</header>
     ${window.WorkspaceDaily.navigation('project',true)}<h1 class="sr-only">工作台</h1>${p?`<div class="research-layout${collapsed?' library-collapsed':''}"><aside id="writing-library" class="research-library" aria-label="资料栏"><div class="research-library-top"><button data-ws-action="evidence" aria-pressed="${section==='evidence'}">资料</button><button data-ws-action="outline" aria-pressed="${section==='outline'}">目录</button></div><div id="ws-library-content"></div></aside>
       <section id="writing-paper" class="research-paper" role="tabpanel" aria-labelledby="tab-${p.id}"><h1 id="ws-print-title" hidden>${esc(articleName(p))}</h1><input id="ws-title" aria-label="文章标题" maxlength="200" placeholder="文章标题" value="${esc(p.title)}">${formatToolbar()}<div id="ws-editor"></div><div id="ws-references"></div></section>
       <div class="writing-finder"><button type="button" id="ws-find-open" data-find-open aria-label="找依据" aria-controls="ws-find" aria-expanded="false"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65"><rect x="3" y="3" width="18" height="18" rx="2.5"/><path d="M15 3v18"/><path d="M17.5 7v10" opacity=".45"/></svg><span class="book-tip" aria-hidden="true">找依据</span></button><dialog id="ws-find" aria-label="找依据"></dialog></div></div>`:'<div class="writing-empty"><p>还没有打开的文章。</p><button data-new-draft>新建文章</button></div>'}
     <aside id="ws-dialog" class="tool-drawer" aria-label="文章工具" hidden></aside><input id="ws-import-file" type="file" accept=".json" hidden>`;
   const finder=$('ws-find-open');
   if(finder)for(const event of ['pointerenter','focus'])finder.addEventListener(event,()=>finder.removeAttribute('data-tip-muted'));
   renderTabs();document.title=p?articleName(p)+' · 工作台 | CircuLex':'工作台 | CircuLex';
   if(!p)return;
   if(!p.richDoc&&!p.legacyMarkdown){p.legacyMarkdown={text:p.markdown,at:new Date().toISOString()};if(!S.persist()){status();return;}}
   try{
     const host=$('ws-editor');let session=sessions.get(p.id);
     if(session&&session.project!==p){discardSession(p.id);session=null;}
     if(!session){
       const element=document.createElement('div');host.append(element);
       const editor=window.CircuLexEditor.mount(element,p,(json,md)=>{
         p.richDoc=json;p.markdown=md;if(session)session.edited=true;
         if(displayed!==p.id)return;
         schedule();references();syncFormat();if(section==='outline')renderLibrary();
       },syncFormat);
       session={element,rich:editor,project:p};sessions.set(p.id,session);
     }else host.append(session.element);
     rich=session.rich;setupWritingTools();stopAnnotations=window.CircuLexEditor.annotate(rich.editor,p);
     if(!p.richDoc){p.richDoc=rich.editor.getJSON();p.markdown=window.CircuLexEditor.markdown(p.richDoc);S.persist();}
     if(v?.selection){
       const current=rich.editor.state.selection;
       if(current.from!==v.selection.from||current.to!==v.selection.to)rich.restore(v.selection);
       if(focusWriting)rich.editor.view.focus();
     }
     syncFormat();
     requestAnimationFrame(()=>{if(opened&&displayed===p.id)window.scrollTo({top:v?.scroll||0,behavior:'instant'});});
   }catch(err){$('ws-editor').textContent='编辑器未能加载，请重试或备份文章。';api.toast?.(err.message);}
   renderLibrary();if(v)$('ws-library-content').scrollTop=v.library;references();status();
 }
const favoriteOwner='favorites';
 let undo=null;
 function entries() {
   const current=S.current(),projects=scope==='all'?[current,...S.projects().filter(p=>p.id!==current.id)]:[current];
   const rows=projects.flatMap(p=>p.evidence.map(e=>({e,owner:p.id,label:p.title||p.name})));
   if(scope==='all')for(const f of window.ReadingState?.snapshot().favorites||[]){
     const r=S.resolve({kind:'article',articleId:f.articleId});if(!r)continue;
     rows.push({owner:favoriteOwner,label:'条文收藏',e:{id:'article:'+f.articleId,kind:'article',articleId:f.articleId,paragraphIndex:null,policyId:r.policyId,snapshot:r.snapshot,note:''}});
   }
   return rows;
 }
 function material(id,owner) {
   if(!owner||owner===S.current().id)return S.current().evidence.find(e=>e.id===id);
   if(owner!==favoriteOwner)return S.projects().find(p=>p.id===owner)?.evidence.find(e=>e.id===id);
   const articleId=id.slice('article:'.length);
   if(!window.ReadingState?.isSaved(articleId))return;
   const r=S.resolve({kind:'article',articleId});
   if(r)return {id,kind:'article',articleId,paragraphIndex:null,policyId:r.policyId,snapshot:r.snapshot,note:''};
 }
 function ensure(id,owner) {
   const source=material(id,owner);
   if(!source)throw Error('这份资料已移除。');
   if(S.current().evidence.some(e=>e.id===id))return source;
   if(owner===favoriteOwner)return S.add({kind:'article',articleId:source.articleId}).evidence;
   if(!S.restoreEvidence(S.current().id,JSON.parse(JSON.stringify(source)),S.current().evidence.length))throw Error(S.error()||'当前研究无法加入这份资料。');
   return S.current().evidence.at(-1);
 }
 function removeMaterial(id,owner=S.current().id) {
   flush();
   const e=material(id,owner);if(!e){renderLibrary();return;}
   let index,bookmark;
   if(owner===favoriteOwner){
     const reading=window.ReadingState;reading.load();
     const favorites=reading.snapshot().favorites;index=favorites.findIndex(f=>f.articleId===e.articleId);bookmark=favorites[index];
     if(!bookmark){renderLibrary();return;}
     reading.toggle(e.articleId);
     if(!reading.isPersistent()){reading.load();throw Error('收藏未能保存，请重试。');}
   }else{
     const p=S.projects().find(p=>p.id===owner);index=p.evidence.indexOf(e);
     if(!S.removeEvidence(id,owner))throw Error(S.error()||'资料未能移除。');
   }
   undo={e,owner,index,bookmark,shownIn:S.current().id};
   if($('ws-preview').open)$('ws-preview').close();
   renderLibrary();sync();references();status();
   $('ws-undo-remove')?.focus({preventScroll:true});
 }
 function undoRemoval() {
   if(!undo||undo.shownIn!==S.current().id)return;
   const {e,owner,index,bookmark}=undo;
   if(owner===favoriteOwner){
     if(!window.ReadingState.restoreFavorite(bookmark,index))throw Error('收藏未能恢复，请重试。');
   }else if(!material(e.id,owner)&&!S.restoreEvidence(owner,e,index))throw Error(S.error()||'这份研究已无法恢复该资料。');
   undo=null;renderLibrary();sync();references();status();
   const card=[...$('ws-library-content').querySelectorAll('[data-ws-remove]')].find(b=>b.dataset.wsRemove===e.id&&b.closest('[data-library-owner]')?.dataset.libraryOwner===owner);
   card?.focus({preventScroll:true});
 }
 function libraryCard({e,owner,note}){
   const source=S.sourceFor(note||e),c=window.EvidenceDisplay.card({evidence:e,note,source});
   const id=note?.id||e.id,open=note?'data-project-note':'data-ws-peek',insert=note?'data-cite-personal':'data-ws-insert';
   const url=note?(note.sourceLocationUrl||source?.url):e.snapshot.officialSource;
   const remove=note?(note.projectIds.includes(displayed)?'data-unlink-note':''):'data-ws-remove';
   return '<article class="workspace-evidence slim-evidence" data-library-owner="'+esc(owner)+'"><button class="material-title evidence-open" '+open+'="'+esc(id)+'"><strong>'+esc(c.head)+'</strong>'+
     (c.text?'<span>'+esc(c.text)+'</span>':'')+'<small>'+esc([c.meta,c.pending].filter(Boolean).join(' · '))+'</small></button><div class="evidence-actions"><button '+insert+'="'+esc(id)+'">插入引用</button>'+
     (/^https?:\/\//i.test(url)?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+(e?.articleId?'来源定位':'查看原文')+'</a>':'')+
     (remove?'<details class="material-menu"><summary aria-label="更多操作">···</summary><button class="evidence-remove" '+remove+'="'+esc(id)+'">'+(note?'移除关联':owner===favoriteOwner?'取消收藏':'移除资料')+'</button></details>':'')+'</div></article>';
 }
 function renderLibrary(){const p=S.current(),el=$('ws-library-content');if(!p||!el)return;const scroll=el.scrollTop;
 if(section==='outline'){const rows=[];rich?.editor.state.doc.descendants((n,pos)=>{if(n.type.name==='heading')rows.push({pos,title:n.textContent,level:n.attrs.level});});el.innerHTML=rows.map(h=>`<button class="outline-entry level-${h.level}" data-rich-heading="${h.pos}">${esc(h.title)}</button>`).join('')||'<div class="library-empty"><p>还没有正文标题。</p><button data-ws-action="focus-editor">编辑正文</button></div>';return;}
 const linked=S.inbox().filter(r=>(scope==='all'&&!r.inboxRemoved||r.projectIds.includes(p.id))&&[r.body,r.userNote,r.topics,S.sourceFor(r)?.title,S.sourceFor(r)?.authorOrOrganization].join(' ').toLowerCase().includes(query.toLowerCase()));
 const notes=linked.map(note=>libraryCard({note,owner:p.id})).join('');
 const matched=new Set(query?(window.LegalSearch?.search(query)||[]).map(x=>x.id):[]),items=entries().filter(({e,label})=>[e.snapshot.policyName,e.snapshot.title,e.snapshot.location,e.snapshot.excerpt,e.note,scope==='all'?label:''].join(' ').toLowerCase().includes(query.toLowerCase())||matched.has(e.articleId));
 el.innerHTML=`<div class="library-search"><input id="ws-evidence-search" type="search" aria-label="搜索资料" placeholder="搜索资料" value="${esc(query)}"><button data-tool-action="external" title="添加资料" aria-label="添加资料">＋</button></div><select id="ws-scope" aria-label="资料范围"><option value="current" ${scope==='current'?'selected':''}>当前文章</option><option value="all" ${scope==='all'?'selected':''}>全部收藏</option></select>${undo?.shownIn===p.id?`<div class="library-removal"><span role="status">已移除资料</span><button id="ws-undo-remove" type="button">撤销</button></div>`:''}${(notes+items.map(libraryCard).join(''))||'<div class="library-empty"><p>暂无匹配资料。</p></div>'}`;el.scrollTop=scroll;}
 function references(){
   const p=S.current();if(!p)return;
   const refs=T.documentReferences(p);
   $('ws-editor').querySelectorAll('[data-ws-citation]').forEach(b=>{
     const n=refs.byToken.get(b.dataset.wsCitation)?.displayNumber;
     b.textContent=n?'['+n+']':'[?]';b.setAttribute('aria-label',n?'定位参考资料 '+n:'待核查引用');
   });
   const list=$('ws-references');list.hidden=!refs.ordered.length;
   list.innerHTML='<h2>参考资料</h2>'+refs.ordered.map(c=>{
     const r=T.referenceEntry(c);
     return '<p id="ws-source-'+c.displayNumber+'" tabindex="-1"><button data-ws-citation="'+esc(c.id)+'" aria-label="查看资料 '+c.displayNumber+'">['+c.displayNumber+']</button> '+esc(r.label)+(r.url?' <a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">来源</a>':'')+(r.attachmentId?' <button data-attachment="'+esc(r.attachmentId)+'">已存文件</button>':'')+'</p>';
   }).join('');
 }
function closeTools(){
   saveToolDraft();flush();toolOpen=false;toolName='';openPanel='';pendingOpen=null;
   $('ws-dialog').hidden=true;document.querySelector('[data-ws-action="toolbox"]')?.setAttribute('aria-expanded','false');
 }
 function saveToolDraft(){
   if(restoring||!toolName||!displayed||S.current()?.id!==displayed||!$('ws-dialog')||$('ws-dialog').hidden)return;
   const fields={};$('ws-dialog').querySelectorAll('input:not([type=file]),textarea,select').forEach(el=>{if(el.id)fields[el.id]=el.value;});
   if(Object.keys(fields).length){S.current().toolDrafts||={};S.current().toolDrafts[toolName]=fields;S.persist();}
 }
 function openDialog(title,html,back=true){
   closeFinder();
   if($('ws-preview')?.open)$('ws-preview').close();
   saveToolDraft();openPanel=title;
   toolName=title+'|'+(/data-(?:form-key|claim-form|matrix)="([^"]*)"/.exec(html)?.[1]||'');
   const el=$('ws-dialog');el.hidden=false;el.classList.remove('matrix-dialog');
   el.innerHTML=`<header>${back?'<button class="text-button" data-ws-action="tool-home">返回工具</button>':'<span></span>'}<button data-ws-action="close-dialog" aria-label="关闭面板" title="关闭面板">×</button></header><h2>${esc(title)}</h2>${html.replace(/<p class="dialog-help">([\s\S]*?)<\/p>/g,(_,text)=>window.CircuLexUI?.hint(text,'说明')||`<details><summary>说明</summary>${text}</details>`)}`;
   toolOpen=true;document.querySelector('[data-ws-action="toolbox"]')?.setAttribute('aria-expanded',String(title!=='文章库'&&title!=='已打开三篇'));
   restoring=true;const values=displayed&&S.current()?.toolDrafts?.[toolName];
   if(values)el.querySelectorAll('input:not([type=file]),textarea,select').forEach(x=>{if(x.id&&values[x.id]!==undefined)x.value=values[x.id];});restoring=false;
   el.querySelector('header button')?.focus({preventScroll:true});
 }
 function closeFinder(){
   if($('ws-find')?.open)$('ws-find').querySelector('[data-find-close]').click();
   capturedRange=null;
 }
 let capturedRange;
 function findEvidence(ref,picking=false){
   if(!rich)return;
   if($('ws-find')?.open){$('ws-find').querySelector('[data-find-close]').click();capturedRange=null;return;}
   if(toolOpen)closeTools();
   flush();
   if(capturedRange?.pid===displayed)rich.restore(capturedRange);capturedRange=null;
   window.openEvidenceFinder({rich,syncFormat,read:goSource,sync:renderLibrary,review:P.checkReferences,afterInsert:()=>{snapshot();flush();renderLibrary();references();syncFormat();}},ref,picking);
 }
 function toolbox(){
   openDialog('工具',`<div class="writing-tool-list"><button data-tool-action="inspirations">研究论点</button><button data-tool-action="matrices">政策对比</button><button data-tool-action="data-list">数据摘录</button><button data-tool-action="check-references">核查引用</button><button data-ws-action="export">导出文章</button><button data-ws-action="backup">备份文章</button><button data-ws-action="history">历史版本</button></div>`,false);
 }
 function insert(md){flush();rich.insertMarkdown(md);closeTools();snapshot();flush();references();}
 function cite(id,quote=false,owner){const before=material(id,owner);
   if(before?.kind==='data'){const missing=S.missingMetrics(before.dataCard);if(missing.length&&!confirm('尚缺'+missing.join('、')+'。仍插入引用？'))return;}
   const e=ensure(id,owner),c=S.citation(e.id,e);if(quote){const source=S.resolve(e)?.body||e.snapshot.excerpt;if(!source)throw Error('未保存原文摘录，请先补充资料。');rich.insert([{type:'blockquote',content:[{type:'paragraph',content:[{type:'text',text:(['article','paragraph'].includes(e.kind)?'':(['requirement','participation','institution','document','relationship'].includes(e.kind)?'研究摘要（非官方原文）：\n':'用户登记摘录：\n'))+source},{type:'citation',attrs:{ref:c.id}}]}]},{type:'paragraph'}]);}else rich.insert({type:'citation',attrs:{ref:c.id}});$('ws-preview').open&&$('ws-preview').close();if(innerWidth<800){collapsed=true;toggleRail(false);}snapshot();flush();renderLibrary();}
 function goSource(context){
   flush();saveView();api.openArticle?.(context,displayed,origin);
 }
 function peek(id,cid,owner=S.current()?.id){
   const p=S.current(),c=cid&&p.citations.find(c=>c.id===cid||String(c.number)===cid);
   const eid=id||c?.savedEvidenceId,n=S.inbox().find(r=>r.id===eid);
   const e=material(eid,owner),snap=c?.snapshot||e?.snapshot;
   if(!snap&&!n)return;
   const range=rich?.selection();previewId=e?.id;
   const restore=()=>{if(range&&displayed===range.pid&&rich&&(rich.editor.state.selection.from!==range.from||rich.editor.state.selection.to!==range.to))rich.restore(range);};
   const matched=e&&(!c||c.snapshot.fingerprint===e.snapshot.fingerprint);
   const insert=()=>{restore();if(c){rich.insert({type:'citation',attrs:{ref:c.id}});snapshot();flush();references();}else if(n){document.querySelector('[data-cite-personal="'+n.id+'"]')?.click();}else cite(e.id,false,owner);};
   const more=matched?'<details><summary>更多操作</summary>'+
     (e.snapshot.attachmentId?'<button data-attachment="'+esc(e.snapshot.attachmentId)+'">下载附件</button>':'')+
     (owner===p.id?'<label>备注<textarea id="ws-note">'+esc(e.note)+'</textarea></label>':'')+
     '<button data-quote="'+esc(e.id)+'">引用摘录</button>'+
     (e.articleId&&window.BilingualReader.get(window.LEGAL_LIBRARY.articles.find(a=>a.id===e.articleId))?'<button data-quote-zh="'+esc(e.id)+'">引用中文</button>':'')+
     (owner===p.id&&['external','data'].includes(e.kind)?'<button data-tool-'+e.kind+'-edit="'+esc(e.id)+'">补充来源</button>':'')+'</details>':'';
   $('ws-preview').dataset.libraryOwner=owner;
   window.EvidencePreview.open({evidence:matched?e:undefined,citation:c,note:n,query:c?'':query},{recalled:!c,read:goSource,insert,restore,more,edit:n?()=>navigate('inbox?'+new URLSearchParams({item:n.id,draft:displayed})):null});
 }
 function toggleRail(flip=true){
   if(flip)collapsed=!collapsed;
   const layout=document.querySelector('.research-layout');if(!layout)return;
   layout.classList.toggle('library-collapsed',collapsed);
   const control=document.querySelector('[data-ws-action="collapse"]');control?.setAttribute('aria-expanded',String(!collapsed));
   if(control)control.title=collapsed?'展开资料':'收起资料';
 }
 function download(name,body,type){const a=document.createElement('a'),url=URL.createObjectURL(body instanceof Blob?body:new Blob([body],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function backup(){flush();const bundle=JSON.parse(S.exportJSON());bundle.attachments=[];const ids=new Set([...bundle.project.evidence,...bundle.project.citations].map(x=>x.snapshot.attachmentId).concat((bundle.linkedInbox||[]).map(n=>n.attachmentId)).filter(Boolean));for(const id of ids){const f=await window.WorkspaceAttachments.get(id);if(f){const bytes=new Uint8Array(await f.blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));bundle.attachments.push({id:f.id,name:f.name,type:f.type,base64:btoa(binary)});}}download((bundle.project.title||bundle.project.name)+'.json',JSON.stringify(bundle),'application/json');}
 async function action(a){if(a==='insert-citation')chooseCitation();else if(a==='export-writing')showWritingMenu(a,'<button data-ws-action="word">Word（.docx）</button><button data-ws-action="pdf">PDF（.pdf）</button>');else if(a==='articles'){if(toolOpen&&openPanel==='文章库')closeTools();else articlePicker();}else if(a==='back'){if(!prepareSwitch())return;const target=origin;origin=null;api.restore?.(target||{hash:'#/home/all',y:0});}else if(a==='focus-editor')rich?.editor.commands.focus();else if(a==='collapse')toggleRail();else if(a==='toolbox'){toolOpen&&openPanel==='工具'?closeTools():toolbox();}else if(a==='tool-home')toolbox();else if(a==='close-dialog')closeTools();else if(a==='close-preview')$('ws-preview').close();else if(a==='retry'){snapshot();S.persist();status();}else if(a==='evidence'||a==='outline'){section=a;renderLibrary();document.querySelectorAll('[data-ws-action="evidence"],[data-ws-action="outline"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wsAction===a)));}else if(a==='backup')await backup();else if(a==='restore')$('ws-import-file').click();else if(a==='history')openDialog('恢复点',(S.current().recoveryPoints||[]).map((r,i)=>`<button data-recover="${i}">${new Date(r.at).toLocaleString()}</button>`).join('')||'<div class="library-empty"><p>还没有恢复点。</p><button data-ws-action="close-dialog">继续编辑</button></div>');else if(a==='export')openDialog('导出简报','<div class="project-menu"><button data-tool-action="check-references">核查引用</button><button data-ws-action="markdown">导出Markdown</button><button data-ws-action="word">导出Word</button><button data-ws-action="print">打印或PDF</button></div>');else if(a==='markdown'){flush();download((S.current().title||S.current().name)+'.md',S.exportMarkdown(),'text/markdown;charset=utf-8');}else if(a==='word'||a==='pdf')await exportWriting(a);else if(a==='print'){flush();closeTools();window.print();}}
 document.addEventListener('click',async ev=>{
 const section=ev.target.closest('.workspace-sections a');
 if(opened&&section&&ev.button===0&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey&&!ev.altKey){
   ev.preventDefault();const hash=section.hash;
   if(hash!==location.hash)navigate(hash.slice('#/workspace/'.length));
   return;
 }
 const b=ev.target.closest('button');if(!b)return;try{if(b.dataset.openWorkspace||b.id==='daily-entry'){open();return;}if(!opened)return;
 const owner=b.closest('[data-library-owner]')?.dataset.libraryOwner||S.current()?.id;
 if(b.closest('#ws-writing-menu')){if(toolbarSelection)rich.restore(toolbarSelection);closeWritingMenu();}
 if(b.hasAttribute('data-find-open'))findEvidence();
 else if(b.dataset.projectNote)peek(b.dataset.projectNote,null,owner);
 else if(b.dataset.citePersonal)citePersonal(b.dataset.citePersonal);
 else if(b.dataset.unlinkNote){S.linkRecord(b.dataset.unlinkNote,displayed,false);renderLibrary();}
 else if(b.dataset.writeTab){if(b.dataset.writeTab!==displayed)navigate(b.dataset.writeTab);$('tab-'+displayed)?.focus({preventScroll:true});}
 else if(b.dataset.closeTab)closeTab(b.dataset.closeTab);
 else if(b.hasAttribute('data-new-draft'))openArticle(()=>S.create(nextName()).id);
 else if(b.dataset.openDraft)openArticle(()=>b.dataset.openDraft,b.dataset.openDraft);
 else if(b.dataset.replaceTab&&pendingOpen){const {make,id}=pendingOpen;openArticle(make,id,b.dataset.replaceTab);}
 else if(b.id==='ws-undo-remove')undoRemoval();else if(b.dataset.wsAction)await action(b.dataset.wsAction);else if(b.dataset.wsInsert)cite(b.dataset.wsInsert,false,owner);else if(b.dataset.quoteZh){const e=ensure(b.dataset.quoteZh,owner),a=window.LEGAL_LIBRARY.articles.find(a=>a.id===e.articleId),t=window.BilingualReader.get(a);if(!t)throw Error('此版本尚无有效中文参考译文。');const text=e.paragraphIndex!==null?t.paragraphs[e.paragraphIndex].zh:t.paragraphs.map(p=>p.zh).join('\n\n'),c=S.citation(e.id,e);rich.insert([{type:'blockquote',content:[{type:'paragraph',content:[{type:'text',text:'中文参考译文（非官方、未人工核对）：\n'+text},{type:'citation',attrs:{ref:c.id}}]}]},{type:'paragraph'}]);snapshot();flush();}else if(b.dataset.quote)cite(b.dataset.quote,true,owner);else if(b.dataset.wsPeek)peek(b.dataset.wsPeek,null,owner);else if(b.dataset.wsCitation){
   if(b.closest('#ws-editor')){const n=T.documentReferences(S.current()).byToken.get(b.dataset.wsCitation)?.displayNumber;$('ws-source-'+n)?.focus();}
   else peek(null,b.dataset.wsCitation);
 }else if(b.dataset.attachment)await window.WorkspaceAttachments.download(b.dataset.attachment);else if(b.dataset.wsReadSource){flush();saveView();api.openArticle?.(material(b.dataset.wsReadSource,owner),S.current().id,origin);}else if(b.dataset.wsRemove)removeMaterial(b.dataset.wsRemove,owner);else if(b.dataset.richHeading){rich.editor.chain().focus().setTextSelection(+b.dataset.richHeading+1).scrollIntoView().run();}else if(b.dataset.recover){flush();const p=S.current(),old=p.recoveryPoints[+b.dataset.recover],current={at:Date.now(),richDoc:p.richDoc,markdown:p.markdown,title:p.title};p.recoveryPoints.push(current);p.recoveryPoints=p.recoveryPoints.slice(-4);p.richDoc=old.richDoc;p.markdown=old.markdown;p.title=old.title;S.persist();discardSession(p.id);rich=null;dirty=false;show(p.id);}else if(b.dataset.format){const cmd=b.dataset.format,chain=rich.editor.chain().focus();if(cmd==='bold')chain.toggleBold().run();if(cmd==='undo')chain.undo().run();if(cmd==='redo')chain.redo().run();if(cmd==='addRow')chain.addRowAfter().run();if(cmd==='addColumn')chain.addColumnAfter().run();if(cmd==='link'){const href=prompt('链接网址（https://）');if(href&&/^https?:\/\//.test(href))chain.setLink({href}).run();}}
 }catch(e){api.toast?.(e.message);status();}});
 document.addEventListener('input',ev=>{if(!opened)return;const el=ev.target;if(el.id==='ws-title'){S.current().title=el.value;$('ws-print-title').textContent=el.value||S.current().name;const title=el.value||S.current().name;const tab=$('tab-'+displayed)?.querySelector('span');if(tab)tab.textContent=title;document.title=title+' · 工作台 | CircuLex';schedule();}if(el.id==='ws-evidence-search'){const pos=el.selectionStart;query=el.value;renderLibrary();$('ws-evidence-search').focus();$('ws-evidence-search').setSelectionRange(pos,pos);}if(el.id==='ws-note')S.note(previewId,el.value);if(el.closest('#ws-dialog')){saveToolDraft();status();}});
 document.addEventListener('change',async ev=>{if(!opened)return;try{const el=ev.target;if(el.id==='tool-file'&&el.files[0]){const file=el.files[0],p=S.current(),key=toolName;const id=await window.WorkspaceAttachments.put(file);p.toolDrafts||={};p.toolDrafts[key]||={};p.toolDrafts[key]['tool-attachment-id']=id;if(!p.toolDrafts[key]['tool-title'])p.toolDrafts[key]['tool-title']=file.name;S.persist();if(p.id===displayed&&key===toolName&&$('tool-attachment-id')){$('tool-attachment-id').value=id;$('tool-file-status').textContent='附件已保存，尚未解析正文';if(!$('tool-title').value)$('tool-title').value=file.name;}}if(el.id==='ws-scope'){scope=el.value;renderLibrary();}if(el.id==='ws-heading'){const c=rich.editor.chain().focus();+el.value?c.setHeading({level:+el.value}).run():c.setParagraph().run();}if(el.id==='ws-list'){if(el.value==='bullet')rich.editor.chain().focus().toggleBulletList().run();if(el.value==='ordered')rich.editor.chain().focus().toggleOrderedList().run();syncFormat();}if(el.id==='ws-import-file'){flush();const f=el.files[0];if(!f)return;const b=JSON.parse(await f.text());for(const a of b.attachments||[]){const bytes=Uint8Array.from(atob(a.base64),c=>c.charCodeAt(0));await window.WorkspaceAttachments.put(new File([bytes],a.name,{type:a.type}),a.id);}if(opened)openArticle(()=>S.importJSON(JSON.stringify({...b,attachments:undefined})).id);}}catch(e){api.toast?.(e.message);}});
 document.addEventListener('keydown',e=>{
   if(!opened||e.isComposing)return;
   if(e.key==='Escape'&&document.querySelector('.selection-comment:not([hidden])'))return;
   if(e.key==='Escape'&&$('ws-writing-menu')&&!$('ws-writing-menu').hidden){closeWritingMenu(true);e.preventDefault();return;}
   const finder=$('ws-find-open');
   if(e.key==='Escape'&&finder?.getAttribute('aria-expanded')==='false'&&getComputedStyle(finder.querySelector('.book-tip')).visibility==='visible'){
     finder.setAttribute('data-tip-muted','');e.preventDefault();return;
   }
   if($('ws-find')?.open){
     if(e.key==='Escape'&&!document.querySelector('dialog:modal')){
       e.preventDefault();$('ws-find').querySelector('[data-find-close]').click();
     }
     return;
   }
   const tab=e.target.closest?.('[data-write-tab]');
   if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
     const pos=tabs.indexOf(tab.dataset.writeTab);
     const target=e.key==='Home'?tabs[0]:e.key==='End'?tabs.at(-1):tabs[(pos+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length];
     e.preventDefault();navigate(target);$('tab-'+target)?.focus({preventScroll:true});return;
   }
   if(e.key==='Escape'&&!$('ws-preview')?.open){
     if(toolOpen){const from=openPanel;closeTools();document.querySelector(from==='文章库'||from==='已打开三篇'?'.new-writing':'[data-ws-action="toolbox"]')?.focus();}
     else if(displayed&&!collapsed&&innerWidth<=800){toggleRail();document.querySelector('[data-ws-action="collapse"]')?.focus();}
   }
 });
 document.addEventListener('pointerdown',e=>{
   if(!opened)return;
   if(!e.target.closest('.writing-toolbar'))closeWritingMenu();
   if(e.target.closest('#ws-find-open')&&rich){capturedRange={pid:displayed,from:rich.editor.state.selection.from,to:rich.editor.state.selection.to};e.preventDefault();return;}
   if(e.target.closest('.writing-toolbar button'))e.preventDefault();
 });window.addEventListener('pagehide',()=>{flush();saveView();});window.addEventListener('beforeunload',e=>{flush();if(S.error()){e.preventDefault();e.returnValue='';}});
 P?.configure({find:findEvidence,openNote:id=>navigate('inbox?'+new URLSearchParams({item:id,draft:displayed})),repair:(ref,id)=>{
   const matches=[];rich.editor.state.doc.descendants((n,pos)=>{if(n.type.name==='citation'&&n.attrs.ref===ref)matches.push(pos);});
   if(!matches.length)throw Error('正文中未找到该引用。');
   const c=S.citation(id),tr=rich.editor.state.tr;
   for(const pos of matches)tr.setNodeMarkup(pos,null,{ref:c.id});
   rich.editor.view.dispatch(tr);flush();P.checkReferences();
 },flush,status,dialog:openDialog,closeDialog:closeTools,renderLibrary,sync,toast:m=>api.toast?.(m),draft:()=>S.current()?.markdown||'',replaceDraft:md=>{rich.editor.commands.setContent(window.CircuLexEditor.html(md));schedule();},insert,openArticle:make=>openArticle(make),download});
 function citeFromAtlas(pid,id,owner){
   navigate(pid);
   if(displayed!==pid||!rich)throw Error('未打开目标草稿。');
   if(owner){cite(id,false,owner);return;}
   const n=S.inbox().find(r=>r.id===id);if(!n)throw Error('找不到这条数据。');
   const missing=S.missingMetrics(n.metrics);
   if(missing.length&&!confirm('尚缺'+missing.join('、')+'。仍插入引用？'))return;
   const c=S.citation(id);rich.insert({type:'citation',attrs:{ref:c.id}});snapshot();flush();renderLibrary();references();
 }
 window.ResearchWorkspace=Object.freeze({citeFromAtlas,configure:a=>{api=a;sync();},show,hide,open,canLeave:()=>!opened||prepareSwitch(),resume:id=>navigate(id),add:ref=>S.add(ref),sync,flush});
})();
