/* Edition-specific editorial relationships. Observations and their saved snapshots
   continue to come exclusively from EurostatPassport. */
window.PolicyIndicators=(()=>{
  const passport=window.EurostatPassport;
  const target=window.PolicyTargets.items.find(t=>t.id==='ceap-2020-material-use');
  const types=Object.freeze({
    direct_monitoring:'战略目标监测',contextual:'研究背景',researcher_defined:'研究员自建'
  });
  const metadata={title:'Eurostat 指标定义与用途',url:passport.methodologyRef};
  const links=[];
  if(target){
    const shared={policyId:target.policyId,documentId:target.documentId,indicatorId:passport.datasetCode,
      datasetCode:passport.datasetCode,verificationStatus:'verified',lastVerified:'2026-12-06'};
    links.push({...shared,linkType:'direct_monitoring',provisionId:target.articleId,paragraph:target.paragraph,targetId:target.id,
      researchUse:'对照欧盟整体的年度观测，跟踪行动计划第 1 节提出的循环材料使用率翻倍目标。',
      limitations:'目标针对欧盟整体。成员国数值可用于比较，不能据此判断企业合规或单项法规的实施效果。',
      evidenceRefs:[{title:'CEAP 2020 第 1 节',url:target.source},metadata]},
    {...shared,linkType:'contextual',topicId:'circular-economy-progress',provisionId:'ceap-52020DC0098-lex-section-8',paragraph:1,
      researchUse:'第 8 节提出更新循环经济监测框架。Eurostat 用该指标观察二次原材料对总体材料需求的贡献。',
      limitations:'该指标的分母为总体材料使用量。包装回收率与产品再生含量各有独立口径。',
      evidenceRefs:[{title:'CEAP 2020 第 8 节',url:window.LegalSearch.documents.get(target.documentId)?.html_url},metadata]});
  }
  const published=links.filter(link=>link.verificationStatus==='verified'&&
    ['direct_monitoring','contextual'].includes(link.linkType)&&link.evidenceRefs.every(ref=>ref.url)&&
    window.LegalSearch.documents.get(link.documentId)?.policy_id===link.policyId&&
    window.LEGAL_LIBRARY.articles.some(a=>a.id===link.provisionId&&a.document_id===link.documentId));
  const forPolicy=(policyId,provisionId)=>published.filter(link=>link.policyId===policyId&&(!provisionId||link.provisionId===provisionId));
  const forIndicator=id=>published.filter(link=>link.indicatorId===id);
  const fold=s=>String(s||'').normalize('NFKC').toLowerCase().trim();
  const metricTerms=[passport.indicatorName,fold(passport.indicatorNameEn),passport.datasetCode,'循环物质使用率','材料循环使用率','circularity rate'];
  const progressTerms=['循环经济总体进展','循环经济进展','循环经济监测进展','circular economy progress','progress towards a circular economy','progress towards the circular economy'];
  function queryMatch(raw){
    let q=fold(raw).replace(/\s+/g,' ');
    // Recognise the whole research subject, so an incidental mention in a
    // different legal question cannot create a new policy–indicator relation.
    const term=[...metricTerms,...progressTerms].find(t=>q.includes(t));
    if(!term)return null;
    const progress=progressTerms.includes(term);
    q=q.replace(term,' ').replace(/(?:\bceap(?:\s*2020)?\b|新循环经济行动计划)/giu,' ')
      .replace(/请问|请帮我(?:查找|找|查)|我想了解|欧盟|欧洲联盟|查看|查询|统计|指标|数据|趋势|是多少|如何|怎样|最新|什么|的|[？?。！，,]/gu,' ')
      .replace(/\b(?:the|eu|european union|eurostat|what|is|show|me|data|for|in|trends?)\b/giu,' ').trim();
    if(q)return null;
    const matches=forIndicator(passport.datasetCode).filter(l=>progress?l.topicId==='circular-economy-progress':true);
    return matches.length?{kind:progress?'progress':'indicator',indicatorId:passport.datasetCode,links:matches}:null;
  }
  function atlasHref(id,policyId){
    const params=new URLSearchParams({indicator:id});
    if(policyId&&forPolicy(policyId).some(l=>l.indicatorId===id))params.set('policy',policyId);
    return '#/workspace/atlas?'+params;
  }
  function provisionHref(link){
    const params=new URLSearchParams({article:link.provisionId,paragraph:String(link.paragraph)});
    if(link.targetId)params.set('target',link.targetId);
    return '#/'+link.policyId+'/articles?'+params;
  }
  return Object.freeze({types,forPolicy,forIndicator,queryMatch,atlasHref,provisionHref});
})();
