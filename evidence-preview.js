/* Shared, on-demand source reader. Stored citations always use their own snapshot. */
window.EvidencePreview=(()=>{
  const S=window.WorkspaceStore,el=()=>document.getElementById('ws-preview');
  const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  let view=null;
  function marked(text,terms=[]){
    let end=0,html='';
    for(const [a,b] of window.LegalSearch.vocabulary?.ranges(text,terms)||[]){
      html+=esc(text.slice(end,a))+'<mark>'+esc(text.slice(a,b))+'</mark>';end=b;
    }
    return html+esc(text.slice(end));
  }
  function safe(raw){try{const u=new URL(raw);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}}
  function sourceLink(raw,page){
    const href=safe(raw);
    if(href&&/\.pdf$/i.test(new URL(href).pathname)&&/^[1-9]\d{0,5}$/.test(String(page||''))&&!new URL(href).hash)return href+'#page='+page;
    return href;
  }
  function hitIndex(h){
    const pos=h?.paragraphMatches?.find(m=>m.index===h.paragraphIndex);
    if(!pos||['identity','browse'].includes(h.match_kind)||/^(条文编号|附件编号)$/.test(h.match_field)&&!h.requestedParagraph)return null;
    return pos.index;
  }
  function resolve({hit,ref,evidence:e,note:n,citation:c,terms=hit?.needles||[]}){
    const k=c?.savedEvidenceId||'';
    const reqId=ref?.requirementId||e?.requirementId;
    const kr=reqId&&window.REQUIREMENTS_DATA.requirements.find(v=>v.id===reqId&&v.verificationStatus!=='needs_review');
    const src=n&&S.sourceFor(n),snap=c?.snapshot||e?.snapshot||(!hit&&ref&&S.resolve(ref)?.snapshot)||{};
    const legacy=/^(article|paragraph):([^:]+)(?::(\d+))?$/.exec(k);
    const captured=!c&&n?.captureContext;
    const id=c?.articleId||legacy?.[2]||hit?.id||ref?.articleId||e?.articleId||kr?.provisionRefs?.[0]||captured?.articleId;
    const a=id&&window.LEGAL_LIBRARY.articles.find(v=>v.id===id),d=a&&window.LegalSearch.documents.get(a.document_id);
    const parts=hit?.paragraphs||(a?window.BilingualReader.paragraphs(a):[]);
    const at=hit?hitIndex(hit):c?(c.paragraphIndex??(legacy?.[3]!==undefined?Number(legacy[3]):null)):(ref?.paragraphIndex??e?.paragraphIndex??kr?.paragraphIndex??captured?.paragraphIndex);
    const i=Number.isInteger(at)&&at>=0&&at<parts.length?at:null;
    const loc=a&&(a.location||'Article '+a.number);
    const segment=i!==null?(/^(\d+[a-z]?)\.\s/.test(parts[i])?'第'+parts[i].match(/^(\d+[a-z]?)\./)[1]+'款':'文本段 '+(i+1)):'';
    const url=sourceLink(c?snap.officialSource:n?(n.sourceLocationUrl||src?.url):a?(a.source_html||(a.indexed_annex?d.download_html:d.html_url)).split('#')[0]+(a.anchor?'#'+a.anchor:''):snap.officialSource,n?.pageNumber);
    const type=c?(k.startsWith('n-')&&!url?'引用快照 · 个人记录':'引用快照'):n?n.evidenceKind==='personal_insight'?'个人记录':({news:'新闻',research_report:'研究报告',dataset:'统计数据',stakeholder_statement:'机构立场',official_document:'个人收录文件'}[src?.sourceType]||'研究资料'):kr?'关键规定':a?'法规原文':e?.verificationStatus==='unverified'?'个人收录 · 未核对来源':ref?.kind==='document'?'官方文件':'资料摘录';
    const title=a?[window.LegalSearch.policies.get(d.policy_id)?.code,loc,segment].filter(Boolean).join(' · '):src?.title||snap.title||(n?'个人记录':'资料');
    const body=c?snap.excerpt:n?n.body:e?.kind==='requirement'?snap.excerpt:kr?kr.summaryZh:a?(parts[i??0]||a.title):snap.excerpt||snap.title||'';
    const note=c?c.dataNote||e?.note||n?.userNote:e?.note||n?.userNote;
    const context={...(hit?.query?{term:hit.query,senses:hit.querySenses||''}:{}),policyId:d?.policy_id||e?.policyId||ref?.policyId||'',articleId:a?.id||'',paragraphIndex:i,
      version:c?snap.version||'':d?.version||snap.version||'',url,sourceId:n?.sourceId||e?.sourceId||c?.sourceId||'',evidenceId:n?.id||e?.id||c?.savedEvidenceId||'',pageNumber:n?.pageNumber||'',location:[loc,segment].filter(Boolean).join(' · ')||snap.location||n?.sectionOrLocation||'',route:location.hash};
    const meta=[type,c?snap.policyName:src?.title||snap.policyName,c?snap.version:src?.publicationDate||d?.version||snap.publishedAt||snap.version,n?.pageNumber&&'p. '+n.pageNumber,n?.sectionOrLocation||(!a&&snap.location)].filter((v,i,all)=>v&&v!==title&&all.indexOf(v)===i);
    return {title,context,meta,note,body,url,a,d,i,parts,terms,kr,src,c,n,ref:ref||(a?{kind:i===null?'article':'paragraph',articleId:a.id,...(i===null?{}:{paragraphIndex:i})}:null),
      citation:[title,...meta,context.location,url].filter((v,i,all)=>v&&all.indexOf(v)===i).join(' · ')};
  }
  function clip(text,terms,max=780){
    if(text.length<=max)return text;
    const start=Math.max(0,(window.LegalSearch.vocabulary?.ranges(text,terms)[0]?.[0]||0)-160);
    return (start?'…':'')+text.slice(start,start+max)+(start+max<text.length?'…':'');
  }
  function open(input,actions={}){
    const dialog=el(),m=resolve(input);
    // A saved paragraph keeps its own location, even when a different paragraph
    // in that article ranked highest for the library filter.
    const hit=input.hit||(!m.c&&!m.n&&m.a&&input.query&&window.LegalSearch.search(input.query,[m.d.policy_id]).find(h=>h.id===m.a.id));
    if(hit){
      m.terms=window.LegalSearch.pairedTerms(hit,m.i??0).en;
      m.context.term=hit.query||input.query||'';
      m.context.senses=hit.querySenses||'';
    }
    view={...m,actions,trigger:document.activeElement,hash:location.hash,x:scrollX,y:scrollY};
    const evidence=input.evidence,stats=input.citation?.dataCard||input.note?.metrics||evidence?.dataCard;
    const passport=stats?.passport||m.n?.passport;
    if(passport)view.citation=[passport.indicatorName,passport.datasetCode,passport.observationDimensions.geo,passport.referenceYear,passport.value+'%',passport.statisticalFlags,'Eurostat '+passport.sourceUpdatedAt,passport.sourceUrl].filter(Boolean).join(' · ');
    const data=!passport&&stats&&[stats.value,stats.unit,stats.period,stats.geography,stats.method].filter(Boolean).join(' · ');
    const dataId=input.note?.id||evidence?.id||input.citation?.savedEvidenceId;
    const atlasLink=!location.hash.startsWith('#/workspace/atlas')&&dataId&&['eu','member'].includes(window.EUDataAtlas?.record(dataId)?.geographicLevel)?'<button data-at-locate="'+esc(dataId)+'">在数据看板中查看</button>':'';
    const canRead=m.a&&actions.read;
    const snapshot=input.citation?.snapshot||input.evidence?.snapshot;
    const pdfId=m.n?.attachmentId||(snapshot?.attachmentName&&snapshot.attachmentId);
    const zhTerms=hit?window.LegalSearch.pairedTerms(hit,m.i??0).zh:(input.zhTerms||[]);
    const translation=!m.c&&m.a&&window.BilingualReader.get(m.a)?.paragraphs[m.i??0]?.zh;
    const alignedContext=translation&&m.a&&!m.n&&!m.c?window.BilingualReader.alignedUnits(m.a,m.i??0,m.parts[m.i??0]||'',translation).rows:null;
    const contextCell=(units,lang,terms)=>'<div class="bilingual-cell" lang="'+lang+'">'+units.map(u=>
      '<p class="'+(u.marker?'numbered-unit':'legal-unit')+'" style="--legal-depth:'+u.depth+'">'+(u.marker?'<span class="legal-marker">'+esc(u.marker)+'</span>':'')+'<span>'+marked(u.text.slice(u.marker.length),terms)+'</span></p>').join('')+'</div>';
    const nearby=!m.c&&!m.n&&m.i!==null?[m.parts[m.i-1],m.parts[m.i+1]].filter(Boolean):[];
    const participationId=input.evidence?.participationId||input.ref?.participationId||(input.citation?.savedEvidenceId||'').replace(/^participation:/,'');
    const participation=participationId&&window.RESEARCH_UPDATE.participation.find(r=>r.id===participationId);
    let current=participation?window.ActorContributions?.forOrg(participation.dossier_id,participation.org_id):[];
    if(m.a&&!m.n&&!current?.length){
      current=(window.ActorContributions?.records||[]).filter(r=>r.articleId===m.a.id&&(m.i===null||m.i===r.paragraphIndex)).flatMap(r=>r.actions.map(a=>({
        ...r,action:{...a,stage:a.orgs.map(id=>window.ATLAS.organisations.find(o=>o.id===id)?.code||id.toUpperCase()).join(' / ')+' · '+a.stage}
      })));
    }
    const latest=current?.length?'<details class="ep-actor-history"><summary>当前条款对照</summary>'+current.map(r=>window.ActorContributions.card(r,{local:false})).join('')+'</details>':'';
    dialog.innerHTML='<header><div><small>'+esc(m.meta.join(' · '))+'</small><h2 id="ep-heading">'+esc(m.title)+'</h2></div><button type="button" data-ep-close data-ws-action="close-preview" aria-label="关闭预览">×</button></header>'+
      '<p class="evidence-original" '+(m.a&&!m.kr&&!m.c&&!m.n?'lang="en"':'')+'>'+marked(clip(m.body,m.terms),m.terms)+'</p>'+
      (m.kr&&m.a?'<p lang="en">'+marked(clip(m.parts[m.i??0]||'',m.terms),m.terms)+'</p>':'')+
      latest+(passport?'<details><summary>数据详情</summary>'+window.EurostatPassport.details(passport,esc)+'</details>':'')+(data?'<p>'+esc(data)+'</p>':'')+(m.note?'<p class="ep-note">我的备注　'+esc(m.note)+'</p>':'')+
      (nearby.length||translation||m.body.length>780?'<details><summary>查看上下文</summary>'+(!alignedContext&&m.body.length>780?'<button data-ep-long>展开本段</button>':'')+
        (alignedContext?'<div class="legal-paragraph preview-legal-context">'+alignedContext.map(r=>'<div class="bilingual-pair">'+contextCell(r.zh,'zh-CN',zhTerms)+contextCell(r.en,'en',m.terms)+'</div>').join('')+'</div>':translation?'<p lang="zh-CN">中文参考译文（非官方译文）　'+marked(clip(translation,zhTerms),zhTerms)+'</p>':'')+
        nearby.map(t=>'<p lang="en">'+marked(clip(t,m.terms,420),m.terms)+'</p>').join('')+'</details>':'')+
      '<div class="ep-actions">'+(canRead?'<button data-ep-read>定位条文</button>':'')+(m.url?'<a target="_blank" rel="noopener noreferrer" href="'+esc(m.url)+'">查看完整来源 ↗</a>':'')+
      (pdfId?'<button data-read-pdf="'+esc(pdfId)+'">查看附件</button>':'')+(actions.insert?'<button data-ep-insert>插入引用</button>':'')+
      atlasLink+'<button data-ep-copy>复制引用</button>'+(actions.edit?'<button data-ep-edit>编辑资料</button>':'')+'</div>'+
      (actions.more||'')+'<p class="ep-status" role="status"></p>';
    if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
    dialog.querySelector('[data-ep-close]').focus({preventScroll:true});
    const recalled=actions.recalled&&(m.n?.id||input.evidence?.id||m.a?.id);
    if(recalled && dialog.open && m.body?.trim()){
      document.dispatchEvent(new CustomEvent('circulex-evidence-opened',{detail:{id:recalled}}));
    }
  }
  function close(restore=true){
    const v=view;if(!v)return;view=null;if(el().open)el().close();
    if(restore&&location.hash===v.hash){v.trigger?.focus?.({preventScroll:true});window.scrollTo({left:v.x,top:v.y,behavior:'instant'});v.actions.restore?.();}
  }
  document.addEventListener('click',async ev=>{
    const b=ev.target.closest?.('#ws-preview button');if(!view||!b)return;
    const v=view;
    if(b.hasAttribute('data-ep-close')){ev.stopImmediatePropagation();close();return;}
    if(b.hasAttribute('data-ep-copy')){
      const status=el().querySelector('.ep-status');
      try{await window.CircuLexMotion.copyText(v.citation,b,'已复制引用',status);}catch{
        if(view!==v)return;
        const out=el().querySelector('.ep-status');out.textContent='未能自动复制，请手动复制。';const text=document.createElement('span');text.textContent=v.citation;out.append(text);const r=document.createRange();r.selectNodeContents(text);getSelection().removeAllRanges();getSelection().addRange(r);
      }
    }else if(b.hasAttribute('data-ep-long')){const node=document.createElement('p');node.innerHTML=marked(v.body,v.terms);b.replaceWith(node);}
    else if(b.hasAttribute('data-ep-read')){close(false);v.actions.read(v.context);}
    else if(b.hasAttribute('data-ep-insert')){close();v.actions.insert();}
    else if(b.hasAttribute('data-ep-edit')){close(false);v.actions.edit();}

  },true);
  document.addEventListener('circulex-captured',()=>{
    if(!el()?.open||!view?.n||view.c||el().querySelector('#capture-evidence:not([hidden])'))return;
    const previous=view,scroll=el().scrollTop,id=view.n.id;
    const n=window.WorkspaceStore.inbox().find(r=>r.id===id);
    if(!n){close();return;}
    if(location.hash.startsWith('#/workspace/atlas')){
      if(!window.EUDataAtlas.record(id)){close();return;}
      window.EUDataAtlas.openCard(id);
    }else open({note:n},previous.actions);
    view.trigger=previous.trigger;view.x=previous.x;view.y=previous.y;el().scrollTop=scroll;
  });
  document.addEventListener('cancel',ev=>{if(ev.target===el()){ev.preventDefault();close();}},true);
  return {open,close,resolve,hitIndex,context:()=>el()?.open&&view?.context};
})();
