/* Compact presentations keep the source text untouched. */
window.EvidenceDisplay=(()=>{
  function excerpt(value,limit=170){
    const text=String(value||'').trim();if(!text)return '';
    const sentence=text.match(/^.*?(?:[。！？](?=\s*[^）”」]|$)|[!?](?=\s|$)|\.(?=\s+[A-Z])|\n)/su)?.[0]?.trim()||text;
    return sentence.length>limit?sentence.slice(0,limit).trimEnd()+'…':sentence;
  }
  const krByArticle=new Map();
  function requirement(id){
    if(!krByArticle.size)for(const r of window.REQUIREMENTS_DATA?.requirements||[]){
      if(!r.lastVerified||!r.summaryZh||r.verificationStatus==='needs_review')continue;
      if(r.overviewFeatured===false&&window.REQUIREMENTS_DATA.requirements.some(other=>other.id.startsWith(r.id+'-')))continue;
      for(const ref of r.sourceRefs||[])if(ref.articleId&&ref.url?.startsWith('https://')&&(r.subjectRefs||r.provisionRefs.slice(0,1)).includes(ref.articleId)&&!krByArticle.has(ref.articleId))krByArticle.set(ref.articleId,r);
    }
    return krByArticle.get(id);
  }
  const sourceTypes={research_report:'研究报告',news:'新闻',dataset:'统计数据',stakeholder_statement:'行业立场',official_document:'个人收录文件',other:'个人资料'};
  function card({note,evidence:e,source:s,at,body,title,type,location,code,metrics,kind,status,url,published}){
    const snap=e?.snapshot||{},n=note||{},data=metrics||n.metrics||e?.dataCard||{};
    const date=published||s?.publicationDate||snap.publishedAt||'';
    const saved=(at||n.createdAt||e?.createdAt||'').slice(0,10);
    const raw=body||n.body||snap.excerpt||title||'';
    const sourceName=s?.title||snap.title||title||s?.authorOrOrganization||'';
    const legal=kind==='law'||['article','paragraph'].includes(e?.kind);
    const privateThought=kind==='thought'||(n.evidenceKind==='personal_insight'||n.evidenceKind==='argument'&&!n.sourceId);
    const isData=kind==='data'||n.evidenceKind==='data'||e?.kind==='data';
    const check=status||n.verificationStatus||e?.verificationStatus;
    const pending=legal||!check?'':check==='needs_review'?'需复核':check==='user_checked'||check==='database_record'?'':'未核对来源';
    if(e?.kind==='participation'){
      const p=window.RESEARCH_UPDATE.participation.find(v=>v.id===e.participationId);
      const first=p&&window.ActorContributions?.forOrg(p.dossier_id,p.org_id)[0];
      if(first)return {head:[snap.policyCode,window.ActorContributions.loc(first),first.title].filter(Boolean).join(' · '),text:first.action.text,meta:[snap.title,'当前条款对照'].filter(Boolean).join(' · '),pending:''};
      return {head:snap.title||sourceName,text:excerpt(raw),meta:'机构程序记录',pending};
    }
    if(legal)return {head:[code||snap.policyCode,location||snap.location].filter(Boolean).join(' · '),text:excerpt(raw),meta:'',pending:''};
    if(n.passport||data.passport){
      const p=n.passport||data.passport;
      return {head:(p.geoId==='EU27_2020'?'欧盟整体':window.AtlasObservations.countryName(p.geoId))+' · '+p.indicatorName+'（'+p.referenceYear+'）',text:p.value+p.unit,meta:'Eurostat · '+p.datasetCode,pending:''};
    }
    if(isData){
      const num=[data.value,data.unit].filter(Boolean).join(' ');
      const measure=excerpt(raw)||sourceName;
      return {head:num||measure,text:[num&&measure,...[data.period,data.geography,data.method]].filter(Boolean).join(' · '),
        meta:['统计数据',sourceName,date].filter(Boolean).join(' · '),pending};
    }
    if(privateThought)return {head:excerpt(raw),text:'',meta:['个人记录',saved].filter(Boolean).join(' · '),pending};
    const label=type||sourceTypes[s?.sourceType]||(e?.evidenceType==='position'?'行业立场':'研究资料');
    return {head:excerpt(raw)||sourceName,text:'',meta:[label,sourceName,date].filter((v,i,a)=>v&&a.indexOf(v)===i).join(' · '),pending};
  }
  return {excerpt,requirement,card};
})();
