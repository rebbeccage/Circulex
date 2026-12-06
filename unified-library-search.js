/* A read-only projection of the saved objects in this browser. */
window.UnifiedLibrarySearch=(()=>{
  const S=window.WorkspaceStore,R=window.ReadingState,L=window.LegalSearch;
  const normalize=s=>window.CircuLexLexicon.normalize(String(s??''));
  const personal=e=>['external','data'].includes(e.kind);
  const detail=id=>'#/workspace/inbox?'+new URLSearchParams({item:id});
  const scopeNames={policy:'政策库',inspiration:'灵感库'};
  const batchSize=8;
  const formatter=()=>window.SearchResults;
  let articles,cache={},refreshTimer;
  function article(id){
    if(!articles)articles=new Map(window.LEGAL_LIBRARY.articles.map(a=>[a.id,a]));
    return articles.get(id);
  }
  function field(key,value,index=null){
    const text=String(value??'').trim();
    return {key,text,folded:normalize(text),index};
  }
  function personalRow(id,type,title,body,note,source,extra,deepLink){
    return {id,recordType:type,libraryType:'inspiration',sourceRecordId:id,title,
      fields:[field('title',title),field('body',body),field('note',note),...extra.map(v=>field('metadata',v)),
        ...[source?.title,source?.authorOrOrganization,source?.url,source?.publicationDate,source?.documentIdentifier].map(v=>field('source',v))],deepLink};
  }
  function policyRow(id,kind,policyId,a,index,snapshot,body,note,key){
    const policy=L.policies.get(policyId);
    const doc=L.documents.get(a?.document_id||snapshot.sourceDocumentId);
    const fields=[field('identity',policy?.code),field('identity',policy?.name),field('identity',policy?.reference),
      field('identity',doc?.celex),field('title',snapshot.title),field('note',note),field('source',snapshot.officialSource),
      field('source',snapshot.publisher),field('metadata',snapshot.location)];
    if(a&&['article','paragraph','quotation'].includes(kind)){
      const translation=window.BilingualReader.get(a);
      const paragraphs=a.text.split('\n\n').filter(t=>t.trim());
      if(kind==='quotation'){
        // A personal observation about an article is not a quotation from it.
        if(!body)return null;
        const positions=paragraphs.flatMap((p,i)=>(index==null||i===index)&&[p,translation?.paragraphs[i]?.zh].some(t=>t?.includes(body))?[i]:[]);
        if(!positions.length)return null;
        if(positions.length===1)index=positions[0];
        fields.push(field('body',body,index));
      }else{
        paragraphs.forEach((p,i)=>{
          if(index!=null&&index!==i)return;
          fields.push(field('body',translation?.paragraphs[i]?.zh,i),field('body',p,i));
        });
        fields.push(field('title',translation?.titleZh));
      }
    }else fields.push(field('body',body));
    const title=policy?[policy.code,policy.name].filter(Boolean).join(' · '):snapshot.policyName||snapshot.title;
    const location=snapshot.location||a?.location||(a?.number?'Article '+a.number:'');
    let deepLink=a?'#/'+policyId+'/articles':detail(key);
    if(kind==='document'&&doc){
      const edition=window.SearchResults.catalogue(policyId).find(e=>e.doc.id===doc.id||doc.celex&&e.doc.celex===doc.celex);
      if(edition)deepLink='#/'+policyId+'/articles?'+new URLSearchParams({edition:edition.doc.id,expanded:policyId+':1'});
    }
    return {id,recordType:kind,sourceRecordId:id,libraryType:'policy',title,policyId,documentId:doc?.id,
      articleId:a?.id,requirementId:kind==='requirement'?id.replace(/^requirement:/,''):null,index,location,deepLink,fields,savedVersion:snapshot.version,savedDocumentId:snapshot.sourceDocumentId};
  }
  function collect(scope){
    const rows=new Map(),failures=[];
    function read(fn){try{fn();}catch{failures.push(true);}}
    function put(row){
      if(!row)return;
      const old=rows.get(row.id);
      if(!old){rows.set(row.id,row);return;}
      // A saved policy object may have different annotations in different projects.
      for(const f of row.fields.filter(f=>f.key==='note'&&f.text)){
        if(!old.fields.some(o=>o.key===f.key&&o.text===f.text))old.fields.push(f);
      }
    }
    if(scope==='policy')read(()=>{
      if(R.readFailed())throw Error();
      for(const f of R.snapshot().favorites){
        const a=article(f.articleId),d=L.documents.get(a?.document_id);
        if(d)put(policyRow('article:'+a.id,'article',d.policy_id,a,null,{title:a.title,location:a.location,officialSource:a.source_html||d.html_url},a.text,''));
      }
    });
    read(()=>{
      if(S.loadFailed())throw Error();
      for(const project of S.projects())for(const e of project.evidence){
        const s=e.snapshot,source=S.sourceFor(e);
        if(scope==='policy'&&!personal(e)){
          put(policyRow(e.id,e.kind,e.policyId,article(e.articleId),e.paragraphIndex,s,s.excerpt,e.note,'e:'+e.id));
        }else if(scope==='inspiration'&&personal(e)){
          const row=personalRow(e.id,e.kind,s.title,s.excerpt,e.note,source,
            [s.officialSource,s.publisher,s.legalReference,s.location,...Object.values(e.dataCard||{})],detail('e:'+project.id+':'+e.id));
          // Independently edited project copies can have their own contents.
          row.id=e.id+'|'+s.fingerprint;put(row);
        }
      }
    });
    read(()=>{
      if(S.loadFailed())throw Error();
      for(const n of S.inbox()){
        if(n.inboxRemoved)continue;
        const s=S.sourceFor(n),ctx=n.captureContext;
        if(scope==='inspiration'){
          const doc=ctx?.articleId&&L.documents.get(article(ctx.articleId)?.document_id);
          const policy=doc&&L.policies.get(doc.policy_id);
          put(personalRow(n.id,n.evidenceKind,s?.title||n.metrics?.indicatorName||n.attachmentName||'',n.body,n.userNote,s,
            [n.topics,n.sourceLocationUrl,n.sectionOrLocation,n.pageNumber,n.attachmentName,...Object.values(n.metrics||{}),ctx?.location,policy?.code,policy?.name,policy?.reference,doc?.celex],detail(n.id)));
        }else if(n.evidenceKind==='quotation'&&ctx?.articleId){
          const a=article(ctx.articleId),d=L.documents.get(a?.document_id);
          if(d)put(policyRow(n.id,'quotation',d.policy_id,a,ctx.paragraphIndex,{title:a.title,location:ctx.location,officialSource:ctx.url},n.body,n.userNote,n.id));
        }
      }
    });
    return {rows:[...rows.values()],error:!!failures.length};
  }
  function index(scope){
    // Never cache a failed read. Keep independent results from sources that did load.
    const favorites=scope==='policy'?R.snapshot().favorites.map(f=>f.articleId).join('|'):'';
    const stamp=[S.revision(),S.loadFailed(),scope==='policy'&&R.readFailed(),favorites].join('|');
    if(cache[scope]?.stamp===stamp)return cache[scope].index;
    const result=collect(scope);
    if(!result.error)cache[scope]={stamp,index:result};
    return result;
  }
  function excerpt(text,term='',max=108){
    const chars=Array.from(text.replace(/\s+/g,' ').trim());
    const pos=term?normalize(chars.join('')).indexOf(term):-1,start=Math.max(0,pos-24);
    return (start?'…':'')+chars.slice(start,start+max).join('')+(chars.length>start+max?'…':'');
  }
  function queryPlan(q){
    const {parsed,terms,confirmed,discovery}=window.WorkspaceFinder.plan(q);
    const aliases=[...new Set([...confirmed,...(parsed?.intent?.interpreted?parsed.dimensions.filter(d=>!d.id):[])].flatMap(d=>[...d.terms,...d.zhTerms]).map(normalize))];
    const policy=L.policies.get(parsed?.intent?.policyId);
    const policyTerms=policy?[policy.code,policy.name,policy.reference,policy.celex,...(policy.aliases||[]),...(parsed.docIds||[]).map(id=>L.documents.get(id)?.celex)].filter(Boolean).map(normalize):[];
    const locators=parsed?.locator?new Map(L.search(parsed.locator).map(h=>[h.id,h])):null;
    return {q,discovery,phrase:normalize(q),terms:terms.map(normalize),aliases,parsed,locators,policyTerms};
  }
  function match(row,plan){
    if(!window.SearchResults.savedPolicyAllowed(row.policyId||row.note?.captureContext?.policyId,plan.discovery))return;
    const {parsed,locators,phrase,terms,aliases}=plan,law=row.libraryType==='policy';
    const located=law&&locators?.get(row.articleId),identity=law&&parsed?.intent?.policyId===row.policyId;
    if(law&&((parsed?.docIds.length&&!parsed.docIds.includes(row.documentId))||(locators&&!located)))return;
    if(located?.requestedParagraph&&row.index!=null&&located.paragraphIndex!==row.index)return;
    const hasSaved=term=>row.fields.some(f=>window.WorkspaceFinder.has(f.folded,term));
    if(!law&&locators){
      const ref=parsed.intent.provisionRef;
      const bases=ref.kind==='article'?['article '+ref.number,'第'+ref.number+'条']:['annex '+ref.number,'附件'+ref.number];
      const candidates=bases.map((b,i)=>b+(ref.paragraph?(i?'第'+ref.paragraph+'款':'('+ref.paragraph+')'):'')+(ref.point?'('+ref.point+')':''));
      if(!candidates.some(hasSaved)||plan.policyTerms.length&&!plan.policyTerms.some(hasSaved))return;
    }
    const personalIdentity=!law&&parsed?.intent?.queryIntent==='document'&&plan.policyTerms.some(hasSaved);
    if(!law&&parsed?.intent?.queryIntent==='document'&&!personalIdentity&&!hasSaved(phrase))return;
    let best=0,winning=null,needle='';
    const weights=law?{identity:560,title:520,body:500,note:410,metadata:370,source:350}:{title:560,body:510,note:420,metadata:400,source:360};
    for(const f of row.fields){
      if(!f.text)continue;
      const has=t=>window.WorkspaceFinder.has(f.folded,t);
      const direct=has(phrase);
      const tokens=direct?[]:terms.filter(has);
      const alias=!direct&&aliases.find(has);
      // Complete phrases outrank partial words. Synonyms outrank isolated query fragments.
      const score=direct?weights[f.key]:tokens.length&&tokens.length===terms.length?310+weights[f.key]/10:
        alias?220+weights[f.key]/10+Math.min(terms.length,tokens.length):tokens.length>=Math.max(2,Math.ceil(terms.length/2))?75+80*tokens.length/terms.length+weights[f.key]/100:0;
      if(score>best){best=score;winning=f;needle=direct?phrase:alias||tokens[0];}
    }
    const exact=located||personalIdentity||identity&&parsed.intent.queryIntent==='document';
    if(!exact&&!best)return;
    let position=row.index??(located?.requestedParagraph?located.paragraphIndex:winning?.index);
    const body=row.fields.find(f=>f.key==='body'&&f.text&&(position==null||f.index===position))||row.fields.find(f=>f.key==='body'&&f.text);
    const lead=winning&&['body','note','metadata','source'].includes(winning.key)?winning:body;
    let title=row.title||excerpt(body?.text||'', '',52),snippet=excerpt(lead?.text||'',needle),location=row.location;
    const lang=plan.lang,format=formatter();
    if(law){
      const policy=L.policies.get(row.policyId),a=article(row.articleId);
      if(policy)title=format.policyTitle(policy,lang);
      if(a){
        if(position==null&&Number.isInteger(body?.index))position=body.index;
        const h={...a,policyId:row.policyId,requirement:row.requirementId?{id:row.requirementId}:null,paragraphId:position==null?null:a.id+'-p-'+position,needles:[needle],query:plan.q};
        const doc=L.documents.get(a.document_id);
        const editionMatches=(!row.savedDocumentId||row.savedDocumentId===doc.id)&&(!row.savedVersion||row.savedVersion===doc.version);
        const shown=editionMatches?format.getLocalizedSearchSnippet(h,lang,plan.q,position??null):{text:lang==='en'?'Saved edition unavailable':'该版本暂无可用译文'};
        snippet=shown.text;
        const number=Number.isInteger(position)&&window.BilingualReader.paragraphs(a)[position]?.match(/^(\d+[a-z]?)\.\s/i)?.[1];
        location=format.locationLabel(a,lang,{label:number?'第'+number+'款':''});
      }else if(row.recordType==='document'){
        const d=L.documents.get(row.documentId);
        location=lang==='en'?'Document':'文件整体';snippet=d?.celex||'';
      }else if(lang==='en'&&/[\u3400-\u9fff]/u.test(snippet)){
        snippet='English excerpt unavailable';
      }else if(lang==='zh'&&!/[\u3400-\u9fff]/u.test(snippet)){
        snippet='该条款暂无中文参考译文';
      }
    }
    let link=row.deepLink;
    if(row.articleId){
      const params=new URLSearchParams({article:row.articleId,term:plan.q});
      if(Number.isInteger(position))params.set('paragraph',position);
      link+='?'+params;
    }
    return {...row,deepLink:link,title,snippet,location,
      matchedField:winning?.key,relevanceScore:best+(exact?1000:0)};
  }
  function search(q){
    S.syncForLibrarySearch();
    const plan={...queryPlan(q),lang:formatter().displayLanguage(q)},result={};
    for(const scope of Object.keys(scopeNames)){
      try{
        const {rows,error}=index(scope);
        const hits=plan.phrase?rows.map(r=>match(r,plan)).filter(Boolean):[];
        hits.sort((a,b)=>b.relevanceScore-a.relevanceScore||a.id.localeCompare(b.id));
        result[scope]={total:rows.length,hits,error};
      }catch{result[scope]={total:0,hits:[],error:true};}
    }
    return result;
  }
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let activeQuery='',results=null;
  const view=()=>!document.body.classList.contains('research-open')&&document.getElementById('library-results');
  const lang=()=>formatter().displayLanguage(activeQuery);
  const t=label=>formatter().ui(label,lang());
  function link(row){
    let target=row.deepLink;
    target+=(target.includes('?')?'&':'?')+new URLSearchParams({from:location.hash});
    const text=t(row.libraryType==='policy'?'查看原文':'打开资料');
    return '<a href="'+esc(target)+'" data-library-item="'+esc(row.id)+'" aria-label="'+esc([text,row.location||row.title].join(' · '))+'">'+text+' →</a>';
  }
  function card(row){
    const law=row.libraryType==='policy';
    let label=law?row.location||row.fields.find(f=>f.key==='title')?.text:row.title;
    if(law&&!row.articleId&&row.recordType==='requirement'&&lang()==='zh')label=[label,row.fields.find(f=>f.key==='title')?.text].filter(Boolean).join(' · ');
    if(law&&row.recordType==='quotation')label=[label,t('摘录')].filter(Boolean).join(' · ');
    const snippet=(!law&&row.matchedField==='note'?t('我的备注')+' · ':'')+row.snippet;
    return '<article class="library-item"><strong>'+esc(label)+'</strong>'+
      (snippet&&snippet!==label?'<p>'+esc(snippet)+'</p>':'')+link(row)+'</article>';
  }
  function section(scope){
    const {hits,total,error}=results[scope],limit=history.state?.libraryLimits?.[scope]||batchSize;
    const visible=hits.slice(0,limit),label=t(scopeNames[scope]);
    let content='';
    if(scope==='policy'){
      const groups=new Map();
      for(const row of visible){const key=row.policyId||row.title;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
      for(const group of groups.values())content+='<div class="library-policy"><h3>'+esc(group[0].title)+'</h3>'+group.map(card).join('')+'</div>';
    }else content=visible.map(card).join('');
    if(error)content+='<p role="status">'+t('部分资料读取失败')+' <button data-library-retry="'+scope+'">'+t('重试')+'</button></p>';
    if(!hits.length&&!error)content='<p class="library-empty-line">'+(lang()==='en'?(total?'No matches':'No saved items'):(total?label+'暂无匹配内容':label+'暂无收藏'))+'</p>';
    if(hits.length>limit)content+='<button class="text-button" data-library-more="'+scope+'">'+t('查看更多')+'</button>';
    return '<section aria-labelledby="library-heading-'+scope+'" data-library="'+scope+'"><h2 id="library-heading-'+scope+'">'+label+' <span>（'+hits.length+'）</span></h2>'+content+'</section>';
  }
  function paint(){
    const root=view();if(!root||!results)return;
    const {policy,inspiration}=results;
    if(!activeQuery.trim()){root.replaceChildren();return;}
    if(!policy.hits.length&&!inspiration.hits.length&&!policy.error&&!inspiration.error){
      root.innerHTML='<p class="library-empty-line">'+t(policy.total||inspiration.total?'没有匹配的收藏':'还没有收藏资料')+'</p>';return;
    }
    root.innerHTML=Object.keys(scopeNames).map(section).join('');
  }
  function render(q){
    clearTimeout(refreshTimer);
    activeQuery=q;
    results=search(q);paint();
  }
  function refresh(){
    if(!view())return;
    clearTimeout(refreshTimer);
    refreshTimer=setTimeout(()=>{if(view())render(activeQuery);},90);
  }
  document.addEventListener('click',e=>{
    const back=e.target.closest?.('a[data-library-back]');
    if(back&&back.hash===history.state?.returnOrigin&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){
      e.preventDefault();history.back();return;
    }
    const root=view(),button=e.target.closest?.('[data-library-more],[data-library-retry],a[data-library-item]');
    if(!button||!root?.contains(button)||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
    if(button.dataset.libraryMore){
      const key=button.dataset.libraryMore,limits={...history.state?.libraryLimits};
      limits[key]=(limits[key]||batchSize)+batchSize;
      history.replaceState({...history.state,libraryLimits:limits},'');paint();
      const rows=root.querySelectorAll('[data-library="'+key+'"] .library-item a');
      rows[Math.min(rows.length-1,limits[key]-batchSize)]?.focus({preventScroll:true});
    }else if(button.dataset.libraryRetry){
      R.load();
      if(S.loadFailed())S.retryRead();
      cache={};render(activeQuery);
    }else{
      e.preventDefault();const from=location.hash,y=window.scrollY;
      history.replaceState({...history.state,libraryScroll:y,libraryItem:button.dataset.libraryItem},'');
      window.dispatchEvent(new CustomEvent('circulex-open-library-item',{detail:{hash:button.hash,from,y}}));
    }
  });
  document.addEventListener('circulex-library-changed',refresh);
  document.addEventListener('circulex-captured',refresh);
  document.addEventListener('circulex-favorites-changed',refresh);
  window.addEventListener('storage',e=>{if(e.key===R.key||e.key===S.key||e.key===null){cache={};refresh();}});
  return {search,render};
})();
