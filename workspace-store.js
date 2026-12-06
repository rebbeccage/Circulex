/* Browser-local research projects. References + compact citation snapshots, no second legal corpus. */
(() => {
 'use strict';
 const key='circulex.workspace.v1', MAX_BYTES=4*1024*1024;
 const empty=()=>({version:1,revision:0,activeId:'',projects:[],inbox:[],sources:[]});
 let data=empty(),error='',blocked=false,loadFailed=false,externalChange=false;
 const clone=v=>JSON.parse(JSON.stringify(v)),now=()=>new Date().toISOString();
 const id=()=> 'p-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 const text=(s,max=500)=>typeof s==='string'&&s.length<=max;
 const safeURL=s=>typeof s==='string'&&/^https?:\/\//.test(s)&&s.length<2500;
 const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16);};
 const policies=()=>window.RESEARCH_UPDATE.dossiers;
 const sources=()=>({...window.ATLAS.sources,...window.RESEARCH_UPDATE.sources});
 const docs=()=>window.LEGAL_LIBRARY.documents;
 const arts=()=>window.LEGAL_LIBRARY.articles;
 const current=()=>data.projects.find(p=>p.id===data.activeId)||null;
 function snapshotValid(s){return s&&['title','policyCode','policyName','legalReference','location','version','citation','excerpt','fingerprint'].every(k=>text(s[k],k==='excerpt'?1800:k==='citation'?4000:1000))&&(safeURL(s.officialSource)||s.officialSource===''&&text(s.title,1000))&&['publisher','publishedAt','checkedAt','sourceDocumentId'].every(k=>s[k]===undefined||text(s[k],1000));}
 function evidenceValid(e){return e&&text(e.id,300)&&['article','paragraph','requirement','participation','institution','document','relationship','external','data'].includes(e.kind)&&['policyId','articleId','paragraphId','requirementId','institutionId','participationId'].every(k=>e[k]===null||text(e[k],200))&&(e.paragraphIndex===null||Number.isInteger(e.paragraphIndex)&&e.paragraphIndex>=0)&&text(e.note,10000)&&text(e.createdAt,50)&&snapshotValid(e.snapshot)&&['sourceDocumentId','productId'].every(k=>e[k]===undefined||e[k]===null||text(e[k],200))&&(e.evidenceType===undefined||['legal','policy','research','position','institutional'].includes(e.evidenceType))&&(e.kind!=='data'||e.dataCard&&['value','unit','period','geography','method'].every(k=>text(e.dataCard[k],10000))&&['unverified','user_checked'].includes(e.dataCard.verification))&&(!['external','data'].includes(e.kind)||['unverified','user_checked'].includes(e.verificationStatus));}
 function validComments(p){
   const rows=p?.comments;if(rows===undefined)return true;
   return Array.isArray(rows)&&rows.every(c=>c&&typeof c.commentId==='string'&&c.commentId.length<=128&&c.documentId===p.id&&
     typeof c.selectedTextSnapshot==='string'&&text(c.commentText,4000)&&text(c.createdAt,50)&&['pending','resolved'].includes(c.status)&&
     (c.selectionAnchor===null||Number.isSafeInteger(c.selectionAnchor?.from)&&Number.isSafeInteger(c.selectionAnchor?.to)&&c.selectionAnchor.from>=0&&c.selectionAnchor.to>c.selectionAnchor.from))&&
     new Set(rows.map(c=>c.commentId)).size===rows.length;
 }
 function projectValid(p){return validComments(p)&&(!p?.richDoc||JSON.stringify(p.richDoc).length<1000000&&p.richDoc.type==='doc')&& p&&/^p-[a-z0-9-]+$/.test(p.id)&&text(p.name,120)&&text(p.title,200)&&text(p.markdown,200000)&&text(p.createdAt,50)&&text(p.updatedAt,50)&&Array.isArray(p.evidence)&&p.evidence.length<=500&&p.evidence.every(evidenceValid)&&new Set(p.evidence.map(e=>e.id)).size===p.evidence.length&&Array.isArray(p.citations)&&p.citations.length<=1000&&p.citations.every(c=>/^ref\d+$/.test(c.id)&&Number.isInteger(c.number)&&c.number>0&&text(c.savedEvidenceId,300)&&snapshotValid(c.snapshot))&&new Set(p.citations.map(c=>c.id)).size===p.citations.length&&new Set(p.citations.map(c=>c.number)).size===p.citations.length&&(!window.ResearchTools||window.ResearchTools.validate(p));}
 function load(){try{const raw=window.localStorage.getItem(key);if(!raw){data=empty();return;}const d=JSON.parse(raw);if(d.version!==1||!Number.isInteger(d.revision)||!Array.isArray(d.projects)||d.projects.length>30||!d.projects.every(projectValid)||new Set(d.projects.map(p=>p.id)).size!==d.projects.length)throw Error('shape');if(d.inbox!==undefined&&!validInbox(d.inbox))throw Error('inbox');d.inbox??=[];initializeRecords(d);for(const p of d.projects)for(const e of p.evidence)registerProjectSource(e,d.sources);data=d;data.projects.forEach(p=>{p.draftEditedAt??=p.updatedAt;window.ResearchTools?.hydrate(p);});data.activeId=data.projects.some(p=>p.id===d.activeId)?d.activeId:data.projects[0]?.id||'';}catch{loadFailed=true;blocked=true;error='无法读取原工作台数据。为避免覆盖，已停止写入。请先备份或检查浏览器存储。';}}
 function persist(){
  if(blocked)return false;
  try{const raw=window.localStorage.getItem(key),existing=raw?JSON.parse(raw):null;if(existing&&existing.revision!==data.revision){blocked=true;error='其他窗口已修改工作台。当前改动仅在内存，请先导出备份，再刷新合并。';return false;}
   const next={...data,revision:data.revision+1},json=JSON.stringify(next);if(json.length*2>MAX_BYTES)throw Error('capacity');window.localStorage.setItem(key,json);data.revision=next.revision;error='';if(typeof document!=='undefined')document.dispatchEvent?.(new Event('circulex-library-changed'));return true;
  }catch{error='保存失败：浏览器存储不可用或空间不足。当前改动仅在本次页面，请立即导出 JSON 备份。';return false;}
 }
 function create(name='未命名研究',title=''){if(data.projects.length>=30)throw Error('最多保留 30 个项目，请先导出不常用项目。');const stamp=now(),p={id:id(),name:name.trim().slice(0,120)||'未命名研究',title:title.trim().slice(0,120),markdown:'',evidence:[],citations:[],claims:[],matrices:[],createdAt:stamp,updatedAt:stamp,draftEditedAt:stamp};const previous=data.activeId;data.projects.push(p);data.activeId=p.id;if(!persist()&&title){data.projects.pop();data.activeId=previous;throw Error(error);}return p;}
 function select(projectId){if(!data.projects.some(p=>p.id===projectId))return false;data.activeId=projectId;return persist();}
 function update(patch){const p=current();if(!p)return false;if(typeof patch.name==='string')p.name=patch.name.trim().slice(0,120)||'未命名研究';if(typeof patch.title==='string')p.title=patch.title.slice(0,200);if(typeof patch.markdown==='string')p.markdown=patch.markdown.slice(0,200000);if(patch.richDoc)p.richDoc=clone(patch.richDoc);p.updatedAt=now();p.draftEditedAt=p.updatedAt;return persist();}
 function resolve(ref){
  let p,document,a,title='',location='',source='',version='',body='',legalReference='',policyId=ref.policyId||null;
  if(['external','data'].includes(ref.kind))return {policyId:null,body:ref.snapshot.excerpt,snapshot:ref.snapshot};
  if(['article','paragraph'].includes(ref.kind)){
   a=arts().find(a=>a.id===ref.articleId);if(!a)return null;document=docs().find(d=>d.id===a.document_id);p=policies().find(p=>p.id===document?.policy_id);if(!p||!document)return null;policyId=p.id;title=a.title;location=a.location||'Article '+a.number;
   const paragraphs=a.text.split('\n\n').filter(t=>t.trim());body=a.text;
   if(ref.kind==='paragraph'){if(!Number.isInteger(ref.paragraphIndex)||!paragraphs[ref.paragraphIndex])return null;body=paragraphs[ref.paragraphIndex];const n=/^(\d+[a-z]?)\.\s/.exec(body);location+=n?'('+n[1]+')':' · text segment '+(ref.paragraphIndex+1);}
   source=(a.source_html||(a.indexed_annex?document.download_html:document.html_url))+(a.anchor?'#'+a.anchor:'');version=document.version;legalReference=p.reference||document.title;
  }else if(ref.kind==='requirement'){
   const r=window.REQUIREMENTS_DATA.requirements.find(r=>r.id===ref.requirementId);if(!r||r.verificationStatus==='needs_review')return null;p=policies().find(p=>p.id===r.policyId);document=docs().find(d=>d.id===r.documentId)||docs().find(d=>d.id===arts().find(a=>a.id===r.provisionRefs[0])?.document_id);policyId=r.policyId;title=r.titleZh;location=r.paragraph;source=r.sourceRefs[0]?.url;version=document?.version||r.sourceVersion||'';body=[...new Set([r.summaryZh,r.obligationZh,r.responsibleActors,...(r.applicationDates||[]).map(d=>[d.date,d.condition].filter(Boolean).join(' · ')),r.exemptions].filter(Boolean))].join('\n');legalReference=p?.reference||r.legalBasis.join('; ');
  }else if(ref.kind==='participation'){
   const r=window.RESEARCH_UPDATE.participation.find(r=>r.id===ref.participationId);if(!r||r.verificationStatus==='needs_review')return null;p=policies().find(p=>p.id===r.dossier_id);const o=window.ATLAS.organisations.find(o=>o.id===r.org_id);policyId=r.dossier_id;title=(o?.code||r.org_id)+' · '+r.role;location=r.time_label||r.stage;source=sources()[r.source_ids[0]]?.url;version=r.checked_at||window.RESEARCH_UPDATE.checked_at;body=r.evidence;legalReference=p?.reference||p?.name;
  }else if(ref.kind==='institution'){
   const o=window.ATLAS.organisations.find(o=>o.id===ref.institutionId);if(!o)return null;p=policies().find(p=>p.id===policyId);title=o.name;location='机构档案 · 历史快照';source=sources()[o.source_ids[0]]?.url;version=o.snapshot_date||window.ATLAS.checked_at;body=o.description||o.name;legalReference=o.en||o.name;
  }else if(ref.kind==='document'){
   document=docs().find(d=>d.id===ref.sourceDocumentId);if(!document)return null;p=policies().find(p=>p.id===document.policy_id);policyId=p?.id||null;title=document.title;location='文件整体';source=document.html_url||document.pdf_url;version=document.version;body=document.note||'';legalReference=document.celex?'CELEX '+document.celex:document.title;
  }else if(ref.kind==='relationship'){
   const domain=(window.PRODUCT_DOMAINS||[]).find(d=>d.id===ref.productId),link=domain?.links.find(l=>l.policy_id===ref.policyId);if(!link)return null;p=policies().find(p=>p.id===ref.policyId);title=domain.name+' · '+p.name;location='产品领域关联说明';body=link.reason||'';source=sources()[link.source_ids?.[0]]?.url;version=sources()[link.source_ids?.[0]]?.checked_at||'';legalReference=p.reference||p.name;
  }else return null;
  if(!safeURL(source))return null;
  const citation=[legalReference,location,version,source].filter(Boolean).join(', ');
  return {policyId,body,article:a,document,snapshot:{title:title||location,policyCode:p?.code||'机构',policyName:p?.name||title,legalReference:legalReference||'',location:location||'',officialSource:source,version:version||'',citation,excerpt:body.slice(0,1800),fingerprint:hash(body+'|'+version+'|'+source),sourceDocumentId:document?.id||'',publisher:Object.values(sources()).find(s=>s.url===source.split('#')[0])?.publisher||'',publishedAt:Object.values(sources()).find(s=>s.url===source.split('#')[0])?.published_at||'',checkedAt:document?.checked_at||p?.checked_at||''}};
 }
 function evidenceKey(ref){if(ref.kind==='document')return 'document:'+ref.sourceDocumentId;if(ref.kind==='relationship')return 'relationship:'+ref.policyId+':'+ref.productId;return ref.kind==='paragraph'?'paragraph:'+ref.articleId+':'+ref.paragraphIndex:ref.kind+':'+(ref.articleId||ref.requirementId||ref.participationId||ref.institutionId);}
 function has(ref){return !!current()?.evidence.some(e=>e.id===evidenceKey(ref));}
 function add(ref){const resolved=resolve(ref);if(!resolved)throw Error('此证据暂时缺少可追溯的官方来源，未收录。');const p=current()||create(),eid=evidenceKey(ref);if(p.evidence.some(e=>e.id===eid))return {added:false,evidence:p.evidence.find(e=>e.id===eid),saved:!error};if(p.evidence.length>=500)throw Error('当前项目已收录 500 项证据，请新建项目。');
  const e={id:eid,kind:ref.kind,policyId:resolved.policyId,articleId:ref.articleId||null,paragraphId:ref.kind==='paragraph'?ref.articleId+'-p-'+ref.paragraphIndex:null,paragraphIndex:ref.kind==='paragraph'?ref.paragraphIndex:null,requirementId:ref.requirementId||null,institutionId:ref.institutionId||null,participationId:ref.participationId||null,sourceDocumentId:resolved.document?.id||ref.sourceDocumentId||null,productId:ref.productId||null,evidenceType:['participation','institution'].includes(ref.kind)?'institutional':['document','relationship'].includes(ref.kind)?'policy':'legal',verificationStatus:'database_record',snapshot:resolved.snapshot,note:'',createdAt:now()};if(ref.kind==='requirement'){
    const requirement=window.REQUIREMENTS_DATA.requirements.find(item=>item.id===ref.requirementId);
    e.provisionRefs=[...requirement.provisionRefs];
    e.articleId=requirement.provisionRefs[0]||null;
    e.paragraphIndex=requirement.paragraphIndex??null;
  }
  p.evidence.push(e);p.updatedAt=now();return {added:true,evidence:e,saved:persist()};
 }
function removeEvidence(eid,projectId=current()?.id) {
   const p=data.projects.find(p=>p.id===projectId),index=p?.evidence.findIndex(e=>e.id===eid);
   if(!p||index<0)return false;
   const e=p.evidence[index],previous=p.updatedAt,edits=[];
   // Older documents may refer to a data card by ID only. Keep the values with its matching citation.
   if(e.kind==='data')for(const c of p.citations){
     if(c.savedEvidenceId===eid&&c.snapshot.fingerprint===e.snapshot.fingerprint&&!c.dataCard){
       c.dataCard=clone(e.dataCard);c.dataNote=e.note;edits.push(c);
     }
   }
   p.evidence.splice(index,1);p.updatedAt=now();
   if(persist())return true;
   p.evidence.splice(index,0,e);p.updatedAt=previous;for(const c of edits){delete c.dataCard;delete c.dataNote;}return false;
 }
 function restoreEvidence(projectId,e,index) {
   const p=data.projects.find(p=>p.id===projectId);
   if(!p||p.evidence.length>=500||p.evidence.some(v=>v.id===e.id)||!evidenceValid(e))return false;
   index=Math.max(0,Math.min(index,p.evidence.length));
   const previous=p.updatedAt;p.evidence.splice(index,0,e);p.updatedAt=now();
   if(persist())return true;
   p.evidence.splice(index,1);p.updatedAt=previous;return false;
 }
 function note(eid,value){const e=current()?.evidence.find(e=>e.id===eid);if(!e)return false;e.note=value.slice(0,10000);return persist();}
 function citation(eid,source){const p=current(),stored=p?.evidence.find(e=>e.id===eid)||personalMaterial(eid),e=stored&&source?.id===eid?source:stored;if(!e)throw Error('请先收录这项证据。');let c=p.citations.find(c=>c.savedEvidenceId===eid&&c.snapshot.fingerprint===e.snapshot.fingerprint);if(!c){if(p.citations.length>=1000)throw Error('引用数量已达上限，请另建项目。');const number=Math.max(0,...p.citations.map(c=>c.number))+1;const registered=e.snapshot.officialSource&&Object.entries({...window.ATLAS?.sources,...window.RESEARCH_UPDATE?.sources}).find(([,s])=>s.url===e.snapshot.officialSource.split('#')[0])?.[0];
     c={id:'ref'+number,number,savedEvidenceId:eid,evidenceId:eid,sourceId:e.sourceId||e.sourceDocumentId||e.snapshot.sourceDocumentId||registered||null,
       articleId:e.articleId||null,paragraphIndex:e.paragraphIndex??null,kind:e.kind,snapshot:clone(e.snapshot)};if(e.kind==='data'){
       c.dataCard=clone(e.dataCard);c.dataNote=e.note;
       if(window.AtlasObservations){
         const record=data.inbox.find(n=>n.id===eid)||e;
         const o=window.AtlasObservations.from(record,sourceFor(record));
         c.dataCard={...c.dataCard,dataId:o.dataId,evidenceId:eid,sourceId:c.sourceId,geoId:o.geoId,referenceYear:o.referenceYear||null,periodType:o.periodType,indicatorName:o.indicatorName,sourceUrl:o.sourceUrl};
       }
     }p.citations.push(c);if(!persist()){p.citations.pop();throw Error(error);}}return c;}
 const sourceTypes=['other','news','research_report','official_document','dataset','stakeholder_statement'];
 const evidenceKinds=['personal_insight','data','finding','argument','quotation'];
 const verificationStates=['unverified','user_checked','needs_review'];
 const metricFields=['value','unit','period','geography','method'];
 const sourceFields=['title','authorOrOrganization','publicationDate','documentIdentifier','lastCheckedAt'];
 function webAddress(value){
   try{const u=new URL(value);if(['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&u.href.length<=2400)return u.href;}catch{}
   return '';
 }
 function documentURL(url){return webAddress(url).split('#')[0];}
 function embeddedURL(body){return webAddress(body.match(/https?:\/\/[^\s<>"，。；（）]+/iu)?.[0]);}
 function sourceValid(s){
   return !!s&&/^s-[a-z0-9-]+$/.test(s.id)&&sourceTypes.includes(s.sourceType)&&sourceFields.every(k=>text(s[k],500))
     &&text(s.url,2400)&&(!s.url||webAddress(s.url)===s.url);
 }
 function validSources(rows){
   if(!Array.isArray(rows)||!rows.every(sourceValid))return false;
   const urls=rows.map(s=>documentURL(s.url)).filter(Boolean);
   return new Set(rows.map(s=>s.id)).size===rows.length&&new Set(urls).size===urls.length;
 }
 function sourceFor(r){return data.sources.find(s=>s.id===r?.sourceId);}
 function localMetadata(url){
   if(!url)return {};
   const doc=window.LEGAL_LIBRARY?.documents.find(d=>[d.html_url,d.pdf_url].some(v=>v&&documentURL(v)===url));
   const registered=Object.values({...window.ATLAS?.sources,...window.RESEARCH_UPDATE?.sources}).find(s=>s.url&&documentURL(s.url)===url);
   if(doc||registered)return {title:doc?.title||registered.title,documentIdentifier:doc?.celex||'',
     authorOrOrganization:registered?.publisher||'',publicationDate:/^\d{4}-\d\d-\d\d$/.test(registered?.published_at)?registered.published_at:'',sourceType:doc?'official_document':'other'};
   for(const p of data.projects)for(const e of p.evidence){
     if(!['external','data'].includes(e.kind))continue;
     const s=e.snapshot;
     if(documentURL(s.officialSource)===url)return {title:s.title,authorOrOrganization:s.publisher||'',publicationDate:/^\d{4}-\d\d-\d\d$/.test(s.publishedAt)?s.publishedAt:'',documentIdentifier:s.legalReference||''};
   }
   return {};
 }
 function newSource(url){
   const s={id:'s-'+id().slice(2),url,title:'',authorOrOrganization:'',sourceType:'other',publicationDate:'',documentIdentifier:'',lastCheckedAt:'',...localMetadata(url)};
   for(const key of sourceFields)s[key]=String(s[key]||'').slice(0,500);
   return s;
 }
 function registerProjectSource(e,sources){
   if(!['external','data'].includes(e.kind))return;
   const snapshot=e.snapshot,url=documentURL(snapshot.officialSource);
   let s=sources.find(s=>s.id===e.sourceId&&s.url===url)||(url&&sources.find(s=>s.url===url));
   if(!s){
     s={...newSource(url),title:snapshot.title,authorOrOrganization:snapshot.publisher||'',documentIdentifier:snapshot.legalReference||'',
       publicationDate:/^\d{4}-\d\d-\d\d$/.test(snapshot.publishedAt)?snapshot.publishedAt:'',lastCheckedAt:/^\d{4}-\d\d-\d\d$/.test(snapshot.checkedAt)?snapshot.checkedAt:''};
     // Old snapshots accept longer metadata. Keep them intact and fit the source display fields.
     for(const k of sourceFields)s[k]=s[k].slice(0,500);
     sources.push(s);
   }
   e.sourceId=s.id;
 }
 function sourceUseCount(id){
   return data.inbox.filter(r=>r.sourceId===id).length+data.projects.reduce((n,p)=>n+p.evidence.filter(e=>e.sourceId===id).length,0);
 }
 function initializeRecords(d){
   if(!validSources(d.sources??[]))throw Error('sources');
   d.sources??=[];
   for(const r of d.inbox){
     // Old notes keep their ID, exact body and timestamps. Reuse links already present in the note.
     if(r.sourceId===undefined){
       const link=embeddedURL(r.body),url=documentURL(link);
       const source=url&&(d.sources.find(s=>s.url===url)||newSource(url));
       if(source&&!d.sources.includes(source))d.sources.push(source);
       r.sourceId=source?.id||null;r.sourceLocationUrl=link;
     }
     if(r.sourceId&&!d.sources.some(s=>s.id===r.sourceId))throw Error('missing source');
     r.evidenceKind??=r.sourceId?'finding':'personal_insight';
     // Only legacy data cards were indexed by the Atlas before explicit opt-in.
     r.isEURelevant??=r.evidenceKind==='data';r.verificationStatus??='unverified';
   }
   if(!validInbox(d.inbox))throw Error('inbox');
 }
 function validRecord(r){
   return r&&/^n-[a-z0-9-]+$/.test(r.id)&&r.kind==='personal'&&text(r.body,10000)&&!!r.body.trim()
     &&[r.createdAt,r.updatedAt].every(d=>text(d,40)&&Number.isFinite(Date.parse(d)))
     &&Array.isArray(r.projectIds)&&r.projectIds.every(v=>typeof v==='string'&&/^p-[a-z0-9-]+$/.test(v))
     &&new Set(r.projectIds).size===r.projectIds.length
     &&(r.isEURelevant===undefined||typeof r.isEURelevant==='boolean')
     &&(r.sourceId==null||/^s-[a-z0-9-]+$/.test(r.sourceId))
     &&(!r.sourceLocationUrl||!!webAddress(r.sourceLocationUrl))
     &&(r.attachmentId===undefined||typeof r.attachmentId==='string'&&/^[a-zA-Z0-9-]{1,100}$/.test(r.attachmentId)&&text(r.attachmentName,500))
     &&(r.attachmentSize===undefined||Number.isSafeInteger(r.attachmentSize)&&r.attachmentSize>0&&!!r.attachmentId)
     &&(r.attachmentType===undefined||r.attachmentType==='application/pdf'&&!!r.attachmentId)
     &&(r.evidenceKind===undefined||evidenceKinds.includes(r.evidenceKind))
     &&(r.verificationStatus===undefined||verificationStates.includes(r.verificationStatus))
     &&['userNote','pageNumber','sectionOrLocation','topics'].every(k=>r[k]===undefined||text(r[k],k==='userNote'?10000:500))
     &&(r.captureContext==null||typeof r.captureContext==='object'&&['policyId','articleId','version','evidenceId','sourceId','location','route','language','url','pageNumber'].every(k=>r.captureContext[k]==null||text(r.captureContext[k],2400))&&(r.captureContext.paragraphIndex==null||Number.isSafeInteger(r.captureContext.paragraphIndex)&&r.captureContext.paragraphIndex>=0))
     &&(r.passport===undefined||window.EurostatPassport?.valid(r.passport)&&r.evidenceKind==='data'&&!!r.sourceId)
     &&(!r.metrics||[...metricFields,'indicatorName','scope','definition'].every(k=>text(r.metrics[k]??'',500)));
 }
 function validInbox(rows){return Array.isArray(rows)&&rows.every(validRecord)&&new Set(rows.map(r=>r.id)).size===rows.length;}
 function commitInbox(rows,sources=data.sources){
   if(!validInbox(rows)||!validSources(sources)||rows.some(r=>r.sourceId&&!sources.some(s=>s.id===r.sourceId)))throw Error('记录或来源格式无效。');
   const previous=data;data={...data,inbox:rows,sources};
   if(!persist()){data=previous;throw Error(error);}
 }
 function saveObservation(geo,year,snapshot){
   const api=window.EurostatPassport,row=snapshot||api.find(geo,year);
   if(snapshot&&(!api.isIssued(snapshot)||snapshot.geoId!==geo||snapshot.referenceYear!==year))throw Error('无法核对这项观测，请重新选择。');
   if(!row||!api.valid(row))throw Error('当前年份没有可收录的官方观测。');
   const found=api.saved(row);
   if(found)return found;
   const archived=data.inbox.find(n=>n.inboxRemoved&&n.passport&&api.same(n.passport,row));
   if(archived){
     const restored={...archived,inboxRemoved:false};
     commitInbox(data.inbox.map(n=>n.id===restored.id?restored:n));return restored;
   }
   const region=geo==='EU27_2020'?'欧盟27国':window.AtlasObservations.countryName(geo);
   const body=region+' · '+year+' 年 · '+row.indicatorName+' '+row.value+'%';
   return writeRecord(body,undefined,{url:row.sourceUrl,evidenceKind:'data',isEURelevant:true,
     source:{sourceType:'dataset',title:api.sourceName,authorOrOrganization:'Eurostat',documentIdentifier:row.datasetCode},
     sectionOrLocation:region+' · '+year,metrics:{indicatorName:row.indicatorName,value:String(row.value),unit:row.unit,
       period:year,geography:geo,definition:row.definition,method:row.methodology,scope:region}},row);
 }
 function withdrawObservation(geo,year){
   const official=window.EurostatPassport,record=official.saved(official.find(geo,year));
   if(!record)return;
   commitInbox(data.inbox.map(n=>n.id===record.id?{...n,inboxRemoved:true}:n));
 }
 function detachPDF(recordId,attachmentId){
   const n=data.inbox.find(r=>r.id===recordId);
   if(!n||n.attachmentId!==attachmentId)throw Error('附件已变更，请重新打开记录。');
   const copy={...n,updatedAt:now()};
   for(const field of ['attachmentId','attachmentName','attachmentSize','attachmentType'])delete copy[field];
   commitInbox(data.inbox.map(r=>r===n?copy:r));
 }
 function saveRecord(body,recordId,fields={}){
   return writeRecord(body,recordId,fields);
 }
 function writeRecord(body,recordId,fields={},passport){
   const value=body.trim();if(!value||value.length>10000)throw Error('请填写 1 至 10000 字。');
   const previous=data.inbox.find(r=>r.id===recordId);
   if(recordId&&!previous)throw Error('记录已移除。');
   if(previous?.passport&&(value!==previous.body||Object.keys(fields).some(k=>!['userNote','topics','isEURelevant'].includes(k))))throw Error('官方观测快照只读，可另行补充个人备注。');
   const oldSource=sourceFor(previous),supplied=fields.source||{};
   const input=fields.url??previous?.sourceLocationUrl??oldSource?.url??embeddedURL(value);
   const link=webAddress(input),url=documentURL(link);
   if(input&&!link)throw Error('请输入完整的 http 或 https 来源链接。');
   let sources=data.sources,source=url?sources.find(s=>s.url===url):undefined;
   if(!source&&oldSource&&(oldSource.url===url||!oldSource.url))source={...oldSource,url};
   if(!source&&fields.useSourceId){
     source=sources.find(s=>s.id===fields.useSourceId&&s.url===url);
     if(!source)throw Error('原来源已变化，请重新打开。');
   }
   if(!source&&(url||sourceFields.some(k=>supplied[k])||supplied.sourceType&&supplied.sourceType!=='other'))source=newSource(url);
   if(source){
     const updated={...source};
     for(const key of [...sourceFields,'sourceType'])if(Object.hasOwn(supplied,key))updated[key]=supplied[key];
     sources=[...sources.filter(s=>s.id!==source.id),updated];
   }
   const stamp=now(),record={...previous,id:previous?.id||'n-'+id().slice(2),kind:'personal',body:value,isEURelevant:previous?.isEURelevant??false,
     sourceId:source?.id||null,sourceLocationUrl:link,evidenceKind:previous?.evidenceKind||(source?'finding':'personal_insight'),
     verificationStatus:previous?.verificationStatus||'unverified',projectIds:previous?.projectIds||[],createdAt:previous?.createdAt||stamp,updatedAt:stamp};
   for(const k of ['userNote','pageNumber','sectionOrLocation','topics','evidenceKind','verificationStatus','metrics','isEURelevant','captureContext','attachmentId','attachmentName','attachmentSize','attachmentType'])if(Object.hasOwn(fields,k))record[k]=fields[k];
   if(passport)record.passport=clone(passport);
   if(previous?.sourceId!==undefined&&previous.sourceId!==record.sourceId&&previous.verificationStatus==='user_checked'&&fields.verificationStatus!=='user_checked')record.verificationStatus='needs_review';
   if(record.verificationStatus==='user_checked'&&!(source&&(url||sources.find(s=>s.id===source.id&&[s.title,s.documentIdentifier,s.authorOrOrganization].some(Boolean)))))throw Error('请先填写可以核对的来源。');
   commitInbox(previous?data.inbox.map(r=>r.id===recordId?record:r):[record,...data.inbox],sources);
   return record;
 }
 function captureClaim(owner,claimId){
   const claim=data.projects.find(p=>p.id===owner)?.claims?.find(c=>c.id===claimId);
   if(!claim)throw Error('原论点已移除。');
   const prior=data.inbox.find(n=>n.claimOrigin?.owner===owner&&n.claimOrigin.id===claimId&&n.body===claim.text&&n.userNote===claim.limitations);
   const pid=current().id;
   if(prior){linkRecord(prior.id,pid);return prior.id;}
   const stamp=now(),n={id:'n-'+id().slice(2),kind:'personal',isEURelevant:false,body:claim.text,userNote:claim.limitations,claimOrigin:{owner,id:claimId},
     projectIds:[...new Set([owner,pid])],sourceId:null,sourceLocationUrl:'',evidenceKind:'argument',verificationStatus:'unverified',createdAt:stamp,updatedAt:stamp};
   commitInbox([n,...data.inbox]);return n.id;
 }
 function removeSource(id){
   if(sourceUseCount(id))throw Error('仍有摘录使用这份来源。');
   commitInbox(data.inbox,data.sources.filter(s=>s.id!==id));
 }
 function missingMetrics(fields={}){
   const labels={value:'数值',unit:'单位',period:'年份',geography:'地理范围',method:'统计口径'};
   return metricFields.filter(k=>!fields[k]?.trim()).map(k=>labels[k]);
 }
 function personalMaterial(eid,pid=current()?.id){
   const r=data.inbox.find(r=>r.id===eid&&r.projectIds.includes(pid));if(!r)return;
   const s=sourceFor(r),title=s?.title||r.body.slice(0,100),location=[r.pageNumber&&'p. '+r.pageNumber,r.sectionOrLocation].filter(Boolean).join(' · ');
   const snapshot={title,policyCode:'个人证据',policyName:title,legalReference:s?.documentIdentifier||'',location,version:s?.publicationDate||'',excerpt:r.body.slice(0,1800),
     officialSource:r.sourceLocationUrl||s?.url||'',publisher:s?.authorOrOrganization||'',publishedAt:s?.publicationDate||'',checkedAt:s?.lastCheckedAt||'',sourceDocumentId:s?.id||''};
   if(r.passport){
     snapshot.title=r.passport.indicatorName;snapshot.policyCode='官方统计';snapshot.policyName='Eurostat';snapshot.publisher='Eurostat';snapshot.legalReference=r.passport.datasetCode;
     snapshot.officialSource=r.passport.sourceUrl;snapshot.version=r.passport.sourceUpdatedAt;
     snapshot.location=[r.passport.observationDimensions.geo,r.passport.referenceYear,r.passport.value+'%',r.passport.statisticalFlags].filter(Boolean).join(' · ');
   }
   if(r.attachmentId){snapshot.attachmentId=r.attachmentId;snapshot.attachmentName=r.attachmentName;}
   snapshot.citation=[snapshot.title,snapshot.publisher,snapshot.publishedAt,snapshot.legalReference,snapshot.location,...(r.passport?['数据版本 '+snapshot.version]:[]),snapshot.officialSource].filter(Boolean).join(', ');
   snapshot.fingerprint=hash(JSON.stringify([snapshot,r.body,r.metrics,r.userNote,r.verificationStatus]));
   const row={id:r.id,kind:r.evidenceKind==='data'?'data':'external',snapshot,note:r.userNote||'',verificationStatus:r.verificationStatus};
   if(row.kind==='data')row.dataCard={...r.metrics,...(r.passport?{passport:clone(r.passport)}:{}),...Object.fromEntries(metricFields.map(k=>[k,r.metrics?.[k]||''])),verification:r.verificationStatus};
   return row;
 }
 function linkRecord(recordId,pid,linked=true){
   const item=data.inbox.find(r=>r.id===recordId);
   if(!item||!data.projects.some(p=>p.id===pid))throw Error('找不到记录或项目。');
   if(item.projectIds.includes(pid)===linked)return;
   const projectIds=linked?[...item.projectIds,pid]:item.projectIds.filter(x=>x!==pid);
   commitInbox(data.inbox.map(r=>r===item?{...r,projectIds,updatedAt:now()}:r));
 }
 function recordReferenced(recordId,projectId){
   return data.projects.filter(p=>!projectId||p.id===projectId).some(p=>p.citations.some(c=>c.savedEvidenceId===recordId||c.evidenceId===recordId)||
     p.claims?.some(c=>c.evidenceIds.includes(recordId))||p.matrices?.some(m=>m.rows.some(r=>r.evidenceId===recordId)));
 }
 function removeFromInbox({noteId,evidenceId,owner}){
   if(noteId){
     const note=data.inbox.find(r=>r.id===noteId);
     if(!note)return;
     if(!recordReferenced(noteId)){deleteRecord(noteId,{unlinkProjects:true});return;}
     // A cited record is still the target of bookmarks inside the author's draft.
     commitInbox(data.inbox.map(r=>r===note?{...r,inboxRemoved:true,updatedAt:now()}:r));
     return;
   }
   const matches=[];
   for(const project of data.projects){
     if(owner&&project.id!==owner)continue;
     const entry=project.evidence.find(e=>e.id===evidenceId&&!e.inboxRemoved);
     if(entry)matches.push(entry);
   }
   if(!matches.length)return;
   if(owner&&matches.length===1&&!recordReferenced(evidenceId,owner)){
     if(!removeEvidence(evidenceId,owner))throw Error(error||'删除失败。');
     return;
   }
   // One legal row may aggregate independent project notes, citations and a reader favourite.
   for(const e of matches)e.inboxRemoved=true;
   if(!persist()){for(const e of matches)delete e.inboxRemoved;throw Error(error);}
 }
 function deleteRecord(recordId,{unlinkProjects=false}={}){
   const note=data.inbox.find(r=>r.id===recordId);
   if(!note)return;
   if(recordReferenced(recordId))throw Error('研究稿仍在引用这条资料，请先处理引用。');
   if(note.projectIds.length&&!unlinkProjects)throw Error('这条资料仍关联研究项目，请先确认解除关联。');
   commitInbox(data.inbox.filter(r=>r.id!==recordId));
 }
 function mergeSources(rows,incoming){
   if(!validSources(rows))throw Error('来源备份格式无效。');
   const sources=data.sources.map(s=>({...s})),redirect=new Map();
   for(const s of rows){
     let dest=sources.find(v=>v.id===s.id);
     if(dest&&dest.url!==s.url)throw Error('来源编号冲突，未导入。');
     dest??=s.url&&sources.find(v=>v.url===s.url);
     if(!dest){sources.push({...s});continue;}
     for(const k of [...sourceFields,'sourceType']){
       if(!s[k]||k==='sourceType'&&s[k]==='other')continue;
       if(dest[k]&&dest[k]!==s[k]&&!(k==='sourceType'&&dest[k]==='other'))throw Error('来源资料有不同版本，未覆盖本机资料。');
       dest[k]=s[k];
     }
     redirect.set(s.id,dest.id);
   }
   const temp={inbox:clone(incoming),sources};
   for(const r of temp.inbox){if(redirect.has(r.sourceId))r.sourceId=redirect.get(r.sourceId);if(redirect.has(r.captureContext?.sourceId))r.captureContext.sourceId=redirect.get(r.captureContext.sourceId);}
   initializeRecords(temp);return {...temp,redirect};
 }
 function mergeInbox(incoming,pid,projects=data.projects){
   if(!validInbox(incoming))throw Error('研究素材库备份格式无效。');
   const merged=new Map(data.inbox.map(r=>[r.id,r]));
   for(const r of incoming){
     const prior=merged.get(r.id);
     const fields=['body','createdAt','sourceId','sourceLocationUrl','userNote','pageNumber','sectionOrLocation','topics','metrics','passport','evidenceKind','verificationStatus','captureContext','isEURelevant','attachmentId','attachmentName'];
     if(prior&&fields.some(k=>JSON.stringify(prior[k]??'')!==JSON.stringify(r[k]??'')))throw Error('本机有同名编号的不同记录，已保留原内容。');
     const links=pid?[pid]:r.projectIds.filter(id=>projects.some(p=>p.id===id));
     merged.set(r.id,{...(prior||r),projectIds:[...new Set([...(prior?.projectIds||[]),...links])]});
   }
   return [...merged.values()];
 }
 function exportInbox(){return JSON.stringify({format:'circulex-inbox',version:2,records:data.inbox,sources:data.sources},null,2);}
 function importInbox(raw){
   const v=JSON.parse(raw);if(v?.format!=='circulex-inbox'||![1,2].includes(v.version)||!validInbox(v.records))throw Error('请选择研究素材库 JSON 备份。');
   const combined=mergeSources(v.sources||[],v.records);commitInbox(mergeInbox(combined.inbox),combined.sources);
 }
 function remapCitations(p,redirect){
   for(const c of p.citations){
     if(redirect.has(c.sourceId))c.sourceId=redirect.get(c.sourceId);
     if(c.dataCard&&redirect.has(c.dataCard.sourceId))c.dataCard.sourceId=redirect.get(c.dataCard.sourceId);
   }
 }
 function exportLibrary(){return clone({format:'circulex-personal-library',version:1,projects:data.projects,activeId:data.activeId,records:data.inbox,sources:data.sources});}
 function importLibrary(v,validateOnly=false){
   if(v?.format!=='circulex-personal-library'||v.version!==1||!Array.isArray(v.projects)||!v.projects.every(projectValid)||!validInbox(v.records))throw Error('研究资料备份无效。');
   const ids=new Set(v.projects.map(p=>p.id));
   if(ids.size!==v.projects.length||v.records.some(n=>n.projectIds.some(id=>!ids.has(id))))throw Error('备份中有缺失的项目关联。');
   const merged=mergeSources(v.sources,v.records),projects=[...data.projects];
   for(const original of v.projects){
     const p=clone(original);remapCitations(p,merged.redirect);for(const e of p.evidence)if(e.sourceId){e.sourceId=merged.redirect.get(e.sourceId)||e.sourceId;if(!merged.sources.some(s=>s.id===e.sourceId))throw Error('缺少项目资料的来源。');}
     const local=projects.find(x=>x.id===p.id);
     if(local&&JSON.stringify(local)!==JSON.stringify(p))throw Error('项目有不同版本，未覆盖本机草稿。');
     if(!local)projects.push(clone(p));
   }
   if(projects.length>30)throw Error('项目数超出当前存储上限。');
   const inbox=mergeInbox(merged.inbox,null,projects);
   if(validateOnly)return;
   const previous=data;
   data={...data,projects,activeId:data.activeId||v.activeId||projects[0]?.id||'',inbox,sources:merged.sources};
   if(!persist()){data=previous;throw Error(error);}
 }
 function removeProject(pid){
   const previous=data;data={...data,projects:data.projects.filter(p=>p.id!==pid),inbox:data.inbox.map(r=>({...r,projectIds:r.projectIds.filter(id=>id!==pid)}))};
   if(data.activeId===pid)data.activeId=data.projects[0]?.id||'';
   if(persist())return true;data=previous;return false;
 }
 function exportJSON(){
   const linkedInbox=data.inbox.filter(r=>r.projectIds.includes(data.activeId)).map(r=>({...r,projectIds:[]}));
   return JSON.stringify({format:'circulex-research-project',version:1,exportedAt:now(),project:current(),linkedInbox,
     linkedSources:data.sources.filter(s=>linkedInbox.some(r=>r.sourceId===s.id)||current()?.evidence.some(e=>e.sourceId===s.id))},null,2);
 }
 function importJSON(raw){
   if(typeof raw!=='string'||raw.length*2>MAX_BYTES)throw Error('文件过大，请使用不超过 2 MB 的项目备份。');
   let v;try{v=JSON.parse(raw);}catch{throw Error('文件不是有效的 JSON。');}
   if(v.format!=='circulex-research-project'||v.version!==1||!projectValid(v.project))throw Error('项目备份格式无效，现有项目未改动。');
   if(data.projects.length>=30)throw Error('项目数量已达 30，请先备份并清理。');
   const p=clone(v.project);window.ResearchTools?.hydrate(p);p.id=id();for(const c of p.comments||[])c.documentId=p.id;p.name=(p.name+'（导入）').slice(0,120);p.updatedAt=now();
   const merged=mergeSources(v.linkedSources??[],v.linkedInbox??[]),rows=mergeInbox(merged.inbox,p.id),previous=data;
   remapCitations(p,merged.redirect);
   for(const e of p.evidence){e.sourceId=merged.redirect.get(e.sourceId)||e.sourceId;registerProjectSource(e,merged.sources);}
   data={...data,projects:[...data.projects,p],activeId:p.id,inbox:rows,sources:merged.sources};
   if(!persist()){data=previous;throw Error(error);}return p;
 }
 function exportMarkdown(){const p=current();if(!p)return '';if(window.ResearchTools)return window.ResearchTools.markdownExport(p);const refs=p.citations.filter(c=>p.markdown.includes('[^'+c.number+']'));return '# '+(p.title||p.name)+'\n\n'+p.markdown+'\n\n'+refs.map(c=>'[^'+c.number+']: '+c.snapshot.citation).join('\n');}

 function saveExternal(form,eid){
  const kind=form.kind==='data'?'data':'external',required=['title'];
  for(const k of required)if(typeof form[k]!=='string'||!form[k].trim())throw Error('请填写标题、来源网址及必填数据口径。');
  if(form.url&&(!/^https?:\/\/[^\s]+$/.test(form.url)||form.url.length>2400))throw Error('请使用有效的 http(s) 来源网址。');
  for(const [k,v] of Object.entries(form))if(typeof v!=='string'||v.length>(['excerpt','note','method'].includes(k)?10000:k==='url'?2400:1000))throw Error('资料字段过长或格式不正确。');
  const p=current()||create(),type=kind==='data'?'research':(['policy','research','position','legal'].includes(form.evidenceType)?form.evidenceType:'research');
  const key=eid||kind+':'+hash([form.url,form.title,form.page||'',form.excerpt||'',form.attachmentId||'',kind==='data'?form.period:''].join('|'));let e=p.evidence.find(e=>e.id===key);
  if(e&&!['external','data'].includes(e.kind))throw Error('不能通过外部资料编辑覆盖法律原文记录。');
  const snapshot={title:form.title.slice(0,500),policyCode:type==='research'?'研究资料':type==='position'?'公开立场':type==='legal'?'用户登记法律资料':'政策文件',policyName:form.title.slice(0,500),legalReference:form.reference||'',location:form.page?'p. '+form.page:kind==='data'?'数据卡':'页码未填写',officialSource:form.url||'',attachmentId:form.attachmentId||'',version:form.publishedAt||'发布日期未填写',excerpt:(form.excerpt||'').slice(0,1800),publisher:form.publisher||'',publishedAt:form.publishedAt||'',checkedAt:form.checkedAt||'',fingerprint:hash([form.excerpt,form.url,form.publishedAt,form.value||'',form.unit||'',form.period||'',form.geography||'',form.method||'',form.page||'',form.title||''].join('|'))};
  snapshot.citation=[snapshot.title,snapshot.legalReference,snapshot.publisher,snapshot.publishedAt,snapshot.location,snapshot.officialSource].filter(Boolean).join(', ');
  if(!snapshotValid(snapshot))throw Error('来源信息过长，请精简标题或机构名称。');
  if(!e){if(p.evidence.length>=500)throw Error('当前项目证据已达上限。');e={id:key,kind,policyId:null,articleId:null,paragraphId:null,paragraphIndex:null,requirementId:null,institutionId:null,participationId:null,createdAt:now()};p.evidence.push(e);}
  Object.assign(e,{snapshot,evidenceType:type,note:form.note||'',verificationStatus:form.verification==='user_checked'?'user_checked':'unverified'});
  if(kind==='data')e.dataCard={value:form.value||'',unit:form.unit||'',period:form.period||'',geography:form.geography||'',method:form.method||'',verification:e.verificationStatus};
  registerProjectSource(e,data.sources);p.updatedAt=now();persist();return e;
 }
 load();
 // Incorporate Inbox-only writes from another tab without replacing a live editor.
 window.addEventListener?.('storage',event=>{
   if(event.key!==key&&event.key!==null)return;
   externalChange=true;
   if(!event.newValue||blocked)return;
   try{
     const prior=JSON.parse(event.oldValue||'null'),next=JSON.parse(event.newValue);
     if((prior?.revision??0)!==data.revision||next.revision!==data.revision+1||
        JSON.stringify(prior?.projects||[])!==JSON.stringify(next.projects)||next.activeId!==(prior?.activeId||''))return;
     if(!validInbox(next.inbox))return;
     initializeRecords(next);data={...data,inbox:next.inbox,sources:next.sources,revision:next.revision};externalChange=false;
     document.dispatchEvent(new Event('circulex-captured'));
   }catch{/* Invalid or concurrent writes are handled by the normal revision guard. */}
 });
 // A project change from another tab can be reloaded once the writer has left the editor.
 function syncForLibrarySearch(){
   if(!externalChange||error||blocked||document.body?.classList.contains('research-open'))return;
   externalChange=false;load();
 }
 window.WorkspaceStore=Object.freeze({key,current,embeddedURL,syncForLibrarySearch,loadFailed:()=>loadFailed,retryRead:()=>{if(loadFailed&&!data.projects.length&&!data.inbox.length){loadFailed=false;blocked=false;error='';load();}},captureClaim,revision:()=>data.revision,inbox:()=>data.inbox,personalSources:()=>data.sources,sourceFor,missingMetrics,sourceUseCount,removeSource,personalMaterial,exportLibrary,importLibrary,saveObservation,withdrawObservation,detachPDF,saveRecord,linkRecord,deleteRecord,removeFromInbox,recordReferenced,importInbox,exportInbox,projects:()=>data.projects,create,select,update,resolve,has,add,removeEvidence,restoreEvidence,note,citation,removeProject,exportJSON,importJSON,exportMarkdown,persist,error:()=>error,evidenceKey,projectValid,snapshotValid,saveExternal});
})();
