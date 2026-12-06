/* Task 6: project-local research objects; all legal facts come from existing records. */
(() => {
 'use strict';
 const S=()=>window.WorkspaceStore, copy=v=>JSON.parse(JSON.stringify(v));
 const uid=p=>p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
 const text=(v,n=10000)=>typeof v==='string'&&v.length<=n;
 const types={legal:'法律依据',policy:'政策文件',research:'研究与数据',position:'公开立场',institutional:'机构参与证据'};
 const templates=[
  {id:'blank',label:'空白研究笔记',en:'Blank Research Note',headings:[]},
  {id:'rapid',label:'快速政策简报',en:'Rapid Policy Brief',headings:['Executive Summary','Policy Background','Key Developments','Implications','Recommended Actions','References']},
  {id:'thematic',label:'议题政策简报',en:'Thematic Policy Brief',headings:['Executive Summary','Policy Context','Key Developments','EU Legal Framework','Evidence & Challenges','Policy Implications','References']},
  {id:'comparison',label:'跨政策比较',en:'Cross-Policy Comparison',headings:['研究问题与比较范围','比较维度与资料','法规比较','制度差异与证据局限','研究结论','References']}
 ];
 const dimensions=[['product','产品 / 废物流'],['policy','政策 / 文件'],['form','法律形式'],['basis','法律依据'],['actors','责任主体'],['obligations','核心要求'],['application','适用时间与条件'],['source','官方来源']];
 function hydrate(p){p.claims||=[];p.matrices||=[];return p;}
 function validate(p){
  if(p.claims!==undefined&&(!Array.isArray(p.claims)||p.claims.length>300||!p.claims.every(c=>/^claim-[a-z0-9-]+$/.test(c.id)&&text(c.text)&&text(c.limitations)&&Array.isArray(c.evidenceIds)&&c.evidenceIds.length<=500&&c.evidenceIds.every(x=>text(x,300))&&(!c.evidenceRoles||Object.entries(c.evidenceRoles).every(([k,v])=>c.evidenceIds.includes(k)&&Object.hasOwn(roles,v))))||new Set(p.claims.map(c=>c.id)).size!==p.claims.length))return false;
  if(p.matrices!==undefined&&(!Array.isArray(p.matrices)||p.matrices.length>30||!p.matrices.every(m=>/^matrix-[a-z0-9-]+$/.test(m.id)&&text(m.title,200)&&Array.isArray(m.columns)&&m.columns.length<=20&&m.columns.every(c=>/^[a-z][a-z0-9-]*$/.test(c.id)&&!['__proto__','constructor','prototype'].includes(c.id)&&text(c.label,120))&&new Set(m.columns.map(c=>c.id)).size===m.columns.length&&Array.isArray(m.rows)&&m.rows.length<=100&&m.rows.every(r=>/^row-[a-z0-9-]+$/.test(r.id)&&text(r.evidenceId,300)&&r.cells&&typeof r.cells==='object'&&!Array.isArray(r.cells)&&Object.entries(r.cells).every(([k,v])=>m.columns.some(c=>c.id===k)&&text(v,10000))&&r.source&&text(r.source.url,2500)&&/^https?:\/\//.test(r.source.url)&&text(r.source.citation,4000)&&text(r.source.location,1000)&&text(r.citationId,60)&&Array.isArray(r.editedCells)&&r.editedCells.every(x=>text(x,100)))&&new Set(m.rows.map(r=>r.id)).size===m.rows.length)||new Set(p.matrices.map(m=>m.id)).size!==p.matrices.length))return false;
  return true;
 }
 function evidenceType(e){if(e.evidenceType)return e.evidenceType;return ['institution','participation'].includes(e.kind)?'institutional':e.kind==='document'?'policy':'legal';}
 function mark(eid){return '[^'+S().citation(eid).id+']';}
 function commit(){const p=S().current();p.updatedAt=new Date().toISOString();return S().persist();}
 const roles={support:'支持性证据',counter:'相反或不同观点',background:'背景资料',pending:'尚未核对'};
 function findEvidence(p,id){return p.evidence.find(e=>e.id===id)||S().personalMaterial?.(id,p.id);}
 function saveClaim({id,text:body,evidenceIds=[],evidenceRoles={},limitations=''}){
   const p=hydrate(S().current()),old=p.claims.find(c=>c.id===id);
   if(!body.trim()||!text(body)||!text(limitations))throw Error('请填写有效的论点和说明。');
   const ids=[...new Set(evidenceIds)].filter(eid=>findEvidence(p,eid)||old?.evidenceIds.includes(eid));
   if(ids.length>500||!old&&p.claims.length>=300)throw Error('当前项目的论点或关联已达上限。');
   const c={id:old?.id||uid('claim'),text:body.trim(),evidenceIds:ids,limitations,
     evidenceRoles:Object.fromEntries(ids.map(eid=>[eid,evidenceRoles[eid]??old?.evidenceRoles?.[eid]]).filter(([,v])=>Object.hasOwn(roles,v)))};
   const before=p.claims;p.claims=old?p.claims.map(x=>x===old?c:x):[...p.claims,c];
   if(!commit()){p.claims=before;throw Error(S().error());}return c;
 }
 function claimText(c){const p=S().current(),refs=c.evidenceIds.filter(id=>findEvidence(p,id)).map(mark).join('');return c.text+refs+(c.limitations?'\n\n> 证据局限：'+c.limitations:'')+'\n';}
 function removeClaim(id){const p=hydrate(S().current());p.claims=p.claims.filter(c=>c.id!==id);commit();}
 function legalRow(e,columns){
  const p=window.RESEARCH_UPDATE.dossiers.find(p=>p.id===e.policyId),found=e.requirementId?window.REQUIREMENTS_DATA.requirements.find(r=>r.id===e.requirementId):window.REQUIREMENTS_DATA.requirements.find(r=>r.policyId===e.policyId&&r.overviewFeatured!==false&&r.provisionRefs?.[0]===e.articleId);
  const r=found?.verificationStatus==='needs_review'?null:found;
  const product=(window.PRODUCT_DOMAINS||[]).filter(d=>d.links.some(l=>l.policy_id===e.policyId)).map(d=>d.name).join('、');
  const values={product:product||'待补充',policy:p?.name||e.snapshot.policyName,form:({regulation:'法规',implementing_decision:'实施决定',directive:'指令',amending_directive:'修订指令',communication:'政策通报',initiative:'政策倡议'})[p?.document_type]||'未注明',basis:r?.legalBasis?.join('；')||[p?.reference,e.snapshot.location].filter(Boolean).join(' · '),actors:r?.responsibleActors||'待补充',obligations:r?[...new Set([r.summaryZh,r.obligationZh].filter(Boolean))].join('\n'):'待补充',application:r?.applicationDates?.map(d=>[d.date||'',d.condition||''].filter(Boolean).join('：')).join('；')||'待补充',source:e.snapshot.officialSource};
  if(e.requirementId&&e.snapshot.fingerprint!==S().resolve(e)?.snapshot.fingerprint){
    values.basis=e.snapshot.location;values.obligations=e.snapshot.excerpt+'（保存时的摘要，需重新核对）';
    values.actors=values.application='需重新核对';
  }
  return {id:uid('row'),evidenceId:e.id,policyId:e.policyId,citationId:S().citation(e.id).id,source:{url:e.snapshot.officialSource,location:e.snapshot.location,citation:e.snapshot.citation},cells:Object.fromEntries(columns.map(c=>[c.id,values[c.id]||'待补充'])),editedCells:[]};
 }
 function makeMatrix(evidenceIds,title='跨法规比较',{allowFirstRow=false}={}){const p=hydrate(S().current());if(p.matrices.length>=30)throw Error('每项目最多 30 张比较表。');const selected=[...new Set(evidenceIds)].map(id=>p.evidence.find(e=>e.id===id)).filter(e=>e&&evidenceType(e)==='legal');if(selected.length<(allowFirstRow?1:2))throw Error('请选择至少两项法律依据。');if(selected.length>100)throw Error('每张比较表最多 100 行。');const m={id:uid('matrix'),title:title.slice(0,200),columns:dimensions.map(([id,label])=>({id,label})),rows:[]};m.rows=selected.map(e=>legalRow(e,m.columns));p.matrices.push(m);commit();return m;}
 const matrix=id=>hydrate(S().current()).matrices.find(m=>m.id===id);
 function cell(mid,rid,cid,value){const m=matrix(mid),r=m?.rows.find(r=>r.id===rid);if(!r||!m.columns.some(c=>c.id===cid)||!text(value))throw Error('无效的表格单元格。');r.cells[cid]=value;if(!r.editedCells.includes(cid))r.editedCells.push(cid);commit();}
 function addColumn(mid,label){const m=matrix(mid);if(m.columns.length>=20)throw Error('每张表最多 20 个维度。');if(!label.trim())throw Error('请填写比较维度名称。');const c={id:uid('col'),label:label.slice(0,120)};m.columns.push(c);m.rows.forEach(r=>r.cells[c.id]='待补充');commit();}
 function removeColumn(mid,cid){const m=matrix(mid);if(m.columns.length<=1)throw Error('至少保留一个比较维度。');m.columns=m.columns.filter(c=>c.id!==cid);m.rows.forEach(r=>{delete r.cells[cid];r.editedCells=r.editedCells.filter(x=>x!==cid);});commit();}
 function moveColumn(mid,cid,delta){const m=matrix(mid),i=m.columns.findIndex(c=>c.id===cid),j=i+delta;if(i<0||j<0||j>=m.columns.length)return;[m.columns[i],m.columns[j]]=[m.columns[j],m.columns[i]];commit();}
 function addRow(mid,eid){const m=matrix(mid),e=S().current().evidence.find(e=>e.id===eid);if(!e||evidenceType(e)!=='legal')throw Error('请选择已收录的法律依据。');if(m.rows.length>=100)throw Error('每张表最多 100 行。');if(m.rows.some(r=>r.evidenceId===eid))throw Error('这项证据已在表中。');m.rows.push(legalRow(e,m.columns));commit();}
 function removeRow(mid,rid){const m=matrix(mid);m.rows=m.rows.filter(r=>r.id!==rid);commit();}
 const safeCell=v=>String(v??'').replace(/\|/g,'\\|').replace(/\r?\n/g,'<br>');
 function matrixMarkdown(m,p=S().current()){const cellRef=id=>p.citations.findLast(c=>c.savedEvidenceId===id)?.id||(p===S().current()&&p.evidence.some(e=>e.id===id)?S().citation(id).id:'');return '### '+m.title+'\n\n| '+m.columns.map(c=>safeCell(c.label)).join(' | ')+' | 引用 |\n| '+m.columns.map(()=> '---').join(' | ')+' | --- |\n'+m.rows.map(r=>'| '+m.columns.map(c=>safeCell(r.cells[c.id])+(r.cellSources?.[c.id]&&cellRef(r.cellSources[c.id])?' [^'+cellRef(r.cellSources[c.id])+']':'')).join(' | ')+' | [^'+r.citationId+'] |').join('\n')+'\n';}
 function dataMarkdown(e,cid){const d=e.dataCard;return '### '+e.snapshot.title+'\n\n'+d.value+' '+d.unit+'[^'+cid+']\n\n- 时间：'+d.period+'\n- 地理范围：'+d.geography+'\n- 统计口径：'+d.method+'\n- 核实状态：'+(d.passport?'Eurostat 官方统计快照':d.verification==='user_checked'?'用户标记已核对（不代表平台核验）' :'未核对来源')+(e.note?'\n- 备注：'+e.note:'')+'\n';}
 function expand(p,markdown=p.markdown){return markdown.replace(/\{\{matrix:([a-z0-9-]+)\}\}/g,(_,id)=>{const m=(p.matrices||[]).find(m=>m.id===id);return m?matrixMarkdown(m,p):'[比较表 '+id+' 已移除]';}).replace(/\{\{data:([a-z0-9:-]+)\}\}/g,(_,id)=>{const stored=p.evidence.find(e=>e.id===id&&e.kind==='data'),c=p.citations.findLast(c=>c.savedEvidenceId===id&&(!stored||c.snapshot.fingerprint===stored.snapshot.fingerprint))||p.citations.find(c=>c.savedEvidenceId===id);const e=stored||(c?.dataCard&&{snapshot:c.snapshot,dataCard:c.dataCard,note:c.dataNote});return e&&c?dataMarkdown(e,c.id):'[数据卡 '+id+' 已移除或未关联引用]';});}
 function references(p,markdown=p.markdown){const expanded=expand(p,markdown);
   const tokens=Array.from(expanded.matchAll(/\[\^([a-zA-Z0-9-]+)\]/g),m=>m[1]);
   const refs=numberReferences(p,tokens);
   return {...refs,expanded,markdown:expanded.replace(/\[\^([a-zA-Z0-9-]+)\]/g,(m,t)=>refs.byToken.has(t)?'[^'+refs.byToken.get(t).displayNumber+']':m)};
 }
 function numberReferences(p,tokens){const ordered=[],byToken=new Map(),bySource=new Map(),unresolved=[];for(const token of tokens){const c=p.citations.find(c=>c.id===token)||(/^\d+$/.test(token)?p.citations.find(c=>c.number===+token):null);if(!c){if(!unresolved.includes(token))unresolved.push(token);continue;}const key=JSON.stringify([c.savedEvidenceId||c.evidenceId||c.id,c.snapshot.fingerprint||c.snapshot.version,c.snapshot.location]);let row=bySource.get(key);if(!row){row={...c,displayNumber:ordered.length+1};bySource.set(key,row);ordered.push(row);}byToken.set(token,row);}
  return {ordered,byToken,unresolved};
 }
 function documentReferences(p){
   if(!p.richDoc)return references(p);
   const ids=[];
   function visit(node){if(node.type==='citation')ids.push(String(node.attrs.ref));else node.content?.forEach(visit);}
   visit(p.richDoc);return numberReferences(p,ids);
 }
 function referenceEntry(c){
   const s=c.snapshot,d=c.dataCard?.passport;
   const url=/^https?:\/\//i.test(s.officialSource||'')?s.officialSource:'';
   let fields;
   if(d)fields=['Eurostat',d.indicatorName,d.datasetCode,window.AtlasObservations?.countryName(d.geoId)||c.dataCard.geography||d.geoId,d.referenceYear,d.value+d.unit,d.retrievedAt&&'提取于 '+d.retrievedAt.slice(0,10)];
   else if(c.articleId||s.legalReference&&c.kind!=='external')fields=[s.policyName,s.legalReference,s.location||s.title,s.version,s.publisher];
   else fields=[s.publisher,s.title,s.publishedAt,s.location==='页码未填写'?'':s.location,s.legalReference];
   return {label:[...new Set(fields.filter(Boolean))].join(' · ')||s.citation||c.savedEvidenceId,url,attachmentId:s.attachmentId};
 }
 function citationText(c){const s=c.snapshot;return [s.policyName,s.title,s.citation].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' · ')+[s.publisher?'发布机构 / 作者：'+s.publisher:'',s.publishedAt?'发布日期：'+s.publishedAt:'',s.checkedAt?'访问 / 核对日期：'+s.checkedAt:''].filter(Boolean).map(x=>'；'+x).join('');}
 function markdownExport(p){const refs=references(p),body=refs.markdown.replace(/^#{1,6}\s+(?:References|参考文献)\s*$/gmi,'').trim();return '# '+(p.title||p.name)+'\n\n'+body+'\n\n## References\n\n'+refs.ordered.map(c=>'[^'+c.displayNumber+']: '+citationText(c)).join('\n');}
 const csv=rows=>'\ufeff'+rows.map(r=>r.map(v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}).join(',')).join('\r\n');
 function evidenceCSV(p){const used=new Set([...references(p).expanded.matchAll(/\[\^([a-zA-Z0-9-]+)\]/g)].map(m=>(p.citations.find(c=>c.id===m[1])||p.citations.find(c=>String(c.number)===m[1]))?.savedEvidenceId));return csv([['证据 ID','来源类型','标题','定位 / 页码','发布机构 / 作者','发布日期','来源网址','文本版本','核实状态','用户备注','是否引用'],...p.evidence.map(e=>[e.id,types[evidenceType(e)],e.snapshot.title,e.snapshot.location,e.snapshot.publisher||'',e.snapshot.publishedAt||'',e.snapshot.officialSource,e.snapshot.version,e.verificationStatus||'原数据库记录',e.note,used.has(e.id)?'已引用':'未引用'])]);}
 function matrixCSV(m){return csv([[...m.columns.map(c=>c.label),'证据 ID','原来源定位','原来源网址','完整引用','已编辑维度'],...m.rows.map(r=>[...m.columns.map(c=>r.cells[c.id]),r.evidenceId,r.source.location,r.source.url,r.source.citation,r.editedCells.map(id=>m.columns.find(c=>c.id===id)?.label||id).join('；')])]);}
 function check(p){
  const refs=references(p),issues=[],used=new Set(),Sx=S();
  const docs=window.LEGAL_LIBRARY?.documents||[],registered={...window.ATLAS?.sources,...window.RESEARCH_UPDATE?.sources};
  const tokenMap=new Map(p.citations.flatMap(c=>[[c.id,c],[String(c.number),c]]));
  const issue=(code,message,action,c,extra={})=>issues.push({code,message,action,ref:c?.id,eid:c?.savedEvidenceId,level:'review',...extra});
  for(const token of refs.unresolved)issue('broken-marker','正文引用 '+token+' 找不到记录。','replace',null,{ref:token,level:'error'});
  for(const m of refs.expanded.matchAll(/\[\^([a-zA-Z0-9-]+)\]/g)){
    const c=tokenMap.get(m[1]);if(!c||used.has(c.id))continue;used.add(c.id);
    const s=c.snapshot,e=findEvidence(p,c.savedEvidenceId),kind=e?.kind||c.kind;
    const personal=['external','data'].includes(kind)||c.savedEvidenceId.startsWith('n-');
    const legal=['article','paragraph','document'].includes(kind),live=e&&Sx.resolve(e);
    const sid=c.sourceId||e?.sourceId||s.sourceDocumentId;
    const found=personal?Sx.personalSources().find(x=>x.id===sid):docs.find(d=>d.id===sid)||registered[sid];
    const repair=personal&&e?'edit':'replace';
    if(!e)issue('removed','证据已移出项目或被删除，原引用快照仍可查看。','replace',c);
    if((sid&&!found)||personal&&!sid)issue('source','找不到原始来源记录。',repair,c);
    if(!/^https?:\/\/[^\s]+$/i.test(s.officialSource))issue('url','缺少可回看的来源网址。',repair,c);
    if(legal&&!s.legalReference)issue('identifier','缺少法规或文件编号。','replace',c);
    const report=personal&&(found?.sourceType==='research_report'||!!s.attachmentId||kind==='data');
    if((report||legal&&kind!=='document')&&(!s.location||/未填写|^数据卡$/.test(s.location)))issue('location','缺少页码、表号或条文位置。',repair,c);
    if(kind==='data'||c.dataCard){
      if(c.dataCard?.passport&&window.EurostatPassport?.changed(c.dataCard.passport))issue('edition','Eurostat 已修订这项观测，原引用仍保留收录时的数值和统计标记。','replace',c);
      const missing=Sx.missingMetrics(c.dataCard||e?.dataCard).filter(t=>['年份','单位','统计口径'].includes(t));
      if(missing.length)issue('metric','数据缺少'+missing.join('、')+'。',repair,c);
    }
    if(e&&(!live||live.snapshot.fingerprint!==s.fingerprint))issue('changed','来源资料或摘录已变化，请比较原快照并选择要引用的版本。','replace',c);
    const edition=docs.find(d=>d.id===(e?.sourceDocumentId||s.sourceDocumentId)),base=window.LegalSearch?.vocabulary?.base;
    if(edition&&base){
      const date=edition.version?.match(/\d{4}-\d\d-\d\d/)?.[0];
      const newer=date&&docs.find(d=>d.celex?.startsWith('0')&&base(d.celex)===base(edition.celex)&&d.version?.match(/\d{4}-\d\d-\d\d/)?.[0]>date);
      if(newer)issue('edition','库中另有较晚的同一文件合并版本，可按研究时点复核。','replace',c);
    }
    if(personal&&/(?:法律|法定|法规要求|应当|必须|不得|有义务|shall|must|required by|legally|mandatory|prohibit)/iu.test((s.excerpt||'')+' '+(e?.note||''))){
      const checked=p.evidence.find(x=>x.id===c.legalCheck?.evidenceId);
      if(!checked||c.legalCheck.externalFingerprint!==s.fingerprint||Sx.resolve(checked)?.snapshot.fingerprint!==c.legalCheck.lawFingerprint)
        issue('legal-review','外部材料含法律表述，尚未登记对正式条文的核对。','law',c);
    }
    if([c,e,s].some(x=>x&&(x.translationOfficial===true||x.verificationStatus==='official_translation')))
      issue('translation','译文被标记为官方文本，请核实语言和出处。','replace',c,{level:'error'});
  }
  for(const m of p.markdown.matchAll(/\{\{matrix:([a-z0-9-]+)\}\}/g))if(!p.matrices?.some(x=>x.id===m[1]))issue('matrix','正文关联的比较表已移除。','matrix',null,{level:'error'});
  for(const m of p.markdown.matchAll(/\{\{data:([a-z0-9:-]+)\}\}/g))if(!p.evidence.some(e=>e.id===m[1]&&e.kind==='data'))issue('data','正文关联的数据卡已移除。','data',null,{level:'error'});
  return {references:refs.ordered.length,uncited:p.evidence.filter(e=>!p.citations.some(c=>used.has(c.id)&&c.savedEvidenceId===e.id)).length,issues,linkCheck:'检查本机的出处、定位及已知版本。外部网址的当前访问状态需打开核对。'};
 }
 window.ResearchTools=Object.freeze({types,roles,findEvidence,templates,dimensions,hydrate,validate,evidenceType,saveClaim,claimText,removeClaim,makeMatrix,matrix,cell,addColumn,removeColumn,moveColumn,addRow,removeRow,matrixMarkdown,dataMarkdown,expand,references,documentReferences,referenceEntry,citationText,markdownExport,evidenceCSV,matrixCSV,check,uid,commit});
})();
