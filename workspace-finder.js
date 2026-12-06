/* Search local research objects. Official results are supplied by the existing provision index. */
window.WorkspaceFinder=(()=>{
  const store=()=>window.WorkspaceStore;
  const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const types={news:'新闻',research_report:'研究报告',official_document:'个人收录的官方文件',dataset:'统计数据',stakeholder_statement:'利益相关方立场',other:'个人资料'};
  const segmenter=new Intl.Segmenter('zh',{granularity:'word'});
  const stop=new Set('对于 是否 怎么 如何 哪些 什么 影响 我们 进行 可能 有关 相关 哪个 through whether about from this that with into have which what could would should does the and are for of to in is'.split(' '));
  const fields=[['body','摘录',8],['note','备注',6],['title','来源标题',5],['metrics','数据',7],['topics','研究议题',5],['publisher','发布机构',4],['location','原文位置',3],['project','项目',2]];
  const metricsText=m=>m&&[m.value,m.unit,m.period,m.geography,m.method].filter(Boolean).join(' · ')||'';
  let revision=-1,rows=[];
  function index(){
    const S=store();
    if(revision===S.revision())return rows;
    rows=[];
    for(const n of S.inbox()){
      if(n.inboxRemoved&&!n.projectIds.length)continue;
      const s=S.sourceFor(n),projects=S.projects().filter(p=>n.projectIds.includes(p.id));
      rows.push({origin:'inbox',policyId:n.captureContext?.policyId,id:n.id,sourceId:s?.id,type:n.evidenceKind==='data'?'统计数据':!s||n.evidenceKind==='personal_insight'?'个人想法':types[s.sourceType],
        title:s?.title||'',publisher:s?.authorOrOrganization,body:n.body,note:n.userNote,topics:n.topics,location:[n.pageNumber&&'p. '+n.pageNumber,n.sectionOrLocation].filter(Boolean).join(' · '),
        url:n.sourceLocationUrl||s?.url,noteRecord:n,sourceRecord:s,metrics:metricsText(n.metrics),project:projects.map(p=>p.title||p.name).join(' '),at:n.updatedAt});
    }
    for(const p of S.projects()){
      const project=p.title||p.name;
      for(const e of p.evidence){
        const s=e.snapshot,source=S.sourceFor(e);
        const official=['article','paragraph'].includes(e.kind);
        rows.push({origin:'project',policyId:e.policyId,owner:p.id,id:e.id,sourceId:e.sourceId||e.sourceDocumentId,
          type:official?'官方原文':e.kind==='data'?'统计数据':e.evidenceType==='position'?'利益相关方立场':types[source?.sourceType]||'项目资料',
          evidence:e,sourceRecord:source,title:s.title,body:s.excerpt,note:e.note,publisher:s.publisher,location:s.location,metrics:metricsText(e.dataCard),project,
          topics:[s.policyCode,s.legalReference].join(' '),url:s.officialSource,at:e.createdAt,attachment:s.attachmentId});
      }
      for(const c of p.claims||[])rows.push({origin:'claim',id:c.id,owner:p.id,type:'个人想法',title:'研究论点',body:c.text,note:c.limitations,project,at:p.updatedAt});
    }
    for(const r of rows)r.index=fields.map(([key])=>norm(r[key]));
    revision=S.revision();return rows;
  }
  function has(text,needle){
    if(!needle)return false;
    if(!/^[a-z0-9]/.test(needle))return text.includes(needle);
    for(let i=text.indexOf(needle);i>=0;i=text.indexOf(needle,i+1)){
      if(!/[a-z0-9]/.test(text[i-1]||'')&&!/[a-z0-9]/.test(text[i+needle.length]||''))return true;
    }
    return false;
  }
  function plan(q){
    const discovery=window.SearchResults?.discoveryPlan(q);
    const wording=discovery?.textQuery??q;
    const v=window.LegalSearch?.vocabulary,parsed=v?.analyse(wording);
    const terms=[...new Set([...segmenter.segment(norm(wording))].filter(s=>s.isWordLike).map(s=>s.segment)
      .filter(s=>s.length>1&&!stop.has(s)||/^\d$/.test(s)))];
    const confirmed=(parsed?.dimensions||[]).filter(d=>d.id&&['exact_term_checked','document_supported'].includes(v.concepts.get(d.id)?.verification));
    return {terms,confirmed,parsed,discovery};
  }
  function personal(q,candidates=index()){
    const phrase=norm(q);if(!phrase)return [];
    const {terms,confirmed,discovery}=plan(q),matches=[];
    for(const r of candidates){
      if(!window.SearchResults.savedPolicyAllowed(r.policyId,discovery))continue;
      let phraseScore=0,tokenScore=0,covered=0,context=0;
      const reasons=new Set();
      r.index.forEach((v,i)=>{if(has(v,phrase)){phraseScore=Math.max(phraseScore,fields[i][2]);reasons.add(fields[i][1]);}});
      for(const t of terms){
        let best=0;
        r.index.forEach((v,i)=>{if(has(v,t)){best=Math.max(best,fields[i][2]);reasons.add(fields[i][1]);}});
        if(best){covered++;tokenScore+=best;}
      }
      for(const d of confirmed){
        const aliases=[...d.terms,...d.zhTerms].filter(t=>t.length>1);
        if(r.index.some(v=>aliases.some(t=>has(v,t)))){context++;reasons.add('政策术语 · '+d.zh);}
      }
      if(phraseScore||covered||context)matches.push({...r,reason:[...reasons].join('、'),
        score:1000*Number(!!phraseScore)+phraseScore*10+(covered/Math.max(1,terms.length))*100+tokenScore+context*12});
    }
    matches.sort((a,b)=>b.score-a.score||String(b.at).localeCompare(String(a.at))||a.id.localeCompare(b.id));
    const seen=new Set(),first=[],rest=[],sources=new Set();
    for(const r of matches){
      const source=r.sourceId||r.url?.split('#')[0]||r.id;
      const exact=r.materialKey||JSON.stringify([source,norm(r.body),r.metrics||'']);
      if(seen.has(exact))continue;seen.add(exact);
      if(first.length<3&&!sources.has(source)){first.push(r);sources.add(source);}else rest.push(r);
    }
    return first.concat(rest).map(row=>{
      const e=row.evidence;
      if(!e?.articleId||!['article','paragraph','requirement'].includes(e.kind))return row;
      const doc=window.LegalSearch.documents.get(e.sourceDocumentId),format=window.SearchResults,lang=format.displayLanguage(q);
      if(!doc||e.snapshot.version&&doc.version!==e.snapshot.version)
        return {...row,snippet:lang==='en'?'Saved edition unavailable':'该版本暂无可用译文'};
      const index=e.paragraphIndex;
      const h={id:e.articleId,document_id:doc.id,policyId:e.policyId,paragraphId:e.paragraphId,
        requirement:e.requirementId?{id:e.requirementId}:null,query:q};
      const snippet=format.getLocalizedSearchSnippet(h,lang,q,index??null).text;
      return {...row,snippet,location:lang==='en'?row.location:row.location.replace(/^Article (\d+[a-z]?)(?:\((\d+)\))?/i,(_,a,p)=>'第'+a+'条'+(p?'第'+p+'款':''))};
    });
  }
  function materials(q=''){
    const cached=index(),notes=new Map(),evidence=new Map();
    for(const r of cached){
      if(r.origin==='inbox')notes.set(r.id,r);
      if(r.origin==='project')evidence.set(JSON.stringify([r.owner,r.id]),r);
    }
    const rows=[];
    for(const item of window.WorkspaceDaily.materials()){
      let r=item.note?notes.get(item.note.id):item.evidence?evidence.get(JSON.stringify([item.projectId,item.evidence.id])):null;
      if(!r&&!item.note&&!item.evidence&&item.articleId){
        const ref={kind:'article',articleId:item.articleId};
        r={...item,origin:'favorite',id:item.articleId,ref,type:'官方原文',sourceId:item.articleId};
        r.index=fields.map(([key])=>norm(r[key]));
      }
      if(r)rows.push({...r,materialKey:item.key});
    }
    return q?personal(q,rows):rows;
  }
  function policies(q,sense=''){
    const search=window.LegalSearch;
    const L=window.SearchResults,lang=L.displayLanguage(q);
    const result=L.policyResults(q,{senses:sense});
    // Use the public catalogue's constrained candidates. This panel can insert only
    // passages, so a document-name lookup resolves its units in the same document.
    const hits=result.mode==='document'?search.search(q,result.cards.map(c=>c.policy.id),sense):
      result.cards.flatMap(c=>c.units.flatMap(u=>u.editions));
    return {choices:result.plan?.choices||[],hits:hits.map(h=>{
      const i=h.paragraphIndex??0,body=h.paragraphs?.[i]||h.text;
      const matched=window.EvidencePreview.hitIndex(h);const ref=matched===null?{kind:'article',articleId:h.id}:{kind:'paragraph',articleId:h.id,paragraphIndex:matched};
      const doc=h.document,location=h.paragraphMatches?.find(m=>m.index===i)?.label;
      return {origin:'law',ref,hit:h,id:h.id,sourceId:doc.id,type:/^[03]\d{4}[RLD]\d{4}(?:-|$)/.test(doc.celex)&&['article','annex'].includes(h.kind)?'官方法律依据':'官方原文',
        title:L.policyTitle(search.policies.get(doc.policy_id),lang),location:L.locationLabel(h,lang,{label:location}),body,
        snippet:L.getLocalizedSearchSnippet(h,lang,q,matched).text,
        url:(h.source_html||doc.html_url).split('#')[0]+(h.anchor?'#'+h.anchor:''),reason:h.match_label||'条文命中'};
    })};
  }
  // Materialize only the item the writer selected, through the original project's collection API.
  function attach(r){
    const S=store(),p=S.current();
    if(r.origin==='law'||r.origin==='favorite'){const a=S.add(r.ref);if(!a.saved)throw Error(S.error());return a.evidence.id;}
    if(r.origin==='inbox'){S.linkRecord(r.id,p.id);return r.id;}
    if(r.origin==='claim')return S.captureClaim(r.owner,r.id);
    const source=S.projects().find(p=>p.id===r.owner)?.evidence.find(e=>e.id===r.id);
    if(!source)throw Error('资料已移除，请重新检索。');
    const same=p.evidence.find(e=>e.id===source.id);
    if(same&&same.snapshot.fingerprint===source.snapshot.fingerprint)return same.id;
    const copy=JSON.parse(JSON.stringify(source));
    if(same)copy.id=r.owner+':'+r.id+':'+source.snapshot.fingerprint;
    if(!p.evidence.some(e=>e.id===copy.id)&&!S.restoreEvidence(p.id,copy,p.evidence.length))throw Error(S.error()||'未能关联这条资料。');
    return copy.id;
  }
  return {personal,materials,policies,attach,plan,has};
})();
