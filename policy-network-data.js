// Edition-specific cross-references supplement the legal history and CEAP action records.
// Each annotation identifies the policy making the reference and the exact source unit.
(() => {
  const clauses = [
    ['ppwr','espr','uses_definitions','ppwr-32025R0040-art-3','2024/1781'],
    ['ppwr','fcm-recycled-plastics','cross_reference','ppwr-32025R0040-art-8','2022/1616'],
    ['wfd-textiles','ppwr','without_prejudice','wfd-textiles-32025L1892-lex-article-1','2025/40'],
    ['wfd-textiles','ceap-2020','strategic_context','wfd-textiles-32025L1892-lex-recital-2','Circular Economy Action Plan'],
    ['supd-recycled-content','supd','implements','supd-recycled-content-32026D1425-recital-1','2019/904'],
    ['supd-recycled-content','fcm-recycled-plastics','uses_definitions','supd-recycled-content-32026D1425-lex-article-1','2022/1616'],
    ['fcm-recycled-plastics','fcm-plastics','applies_requirements','fcm-recycled-plastics-32022R1616-lex-article-4','10/2011'],
    ['wsr','weee','without_prejudice','wsr-02024R1157-20260730-art-61','2012/19/EU'],
    ['wsr','batteries','without_prejudice','wsr-02024R1157-20260730-art-61','2023/1542']
  ];
  const official = url => /^https:\/\/(?:[a-z0-9-]+\.)*europa\.eu\//i.test(url);
  const reviewed = [
    {from:'wsr',to:'ceap-2020',type:'strategic_context',locator:'序言第3段',source:'https://eur-lex.europa.eu/eli/reg/2024/1157/oj/eng#rct_3'},
    {from:'cea',to:'ceap-2020',type:'strategic_context',locator:'Circular Economy Act',source:'https://environment.ec.europa.eu/strategy/circular-economy_en'}
  ].map(row=>({...row,verificationStatus:'source_checked'}));

  function build(policies, additional = []) {
    const history=window.RESEARCH_UPDATE.legalHistory;
    const library=window.LEGAL_LIBRARY;
    const documents=new Map(library.documents.map(d=>[d.id,d]));
    const units=new Map(library.articles.map(a=>[a.id,a]));
    const nodes=new Map(policies.map(p=>[p.id,p]));
    const byAct=new Map(policies.filter(p=>p.celex).map(p=>[p.celex,p.id]));
    const edges=new Map(), neighbors=new Map(policies.map(p=>[p.id,new Set()]));
    function add(row) {
      const {from,to,type,source,verificationStatus}=row;
      if(!nodes.has(from)||!nodes.has(to)||from===to||verificationStatus!=='source_checked'||!type||!official(source))return;
      const [a,b]=[from,to].sort(),key=a+'|'+b;
      if(!edges.has(key))edges.set(key,{a,b,records:[]});
      const records=edges.get(key).records;
      if(records.some(r=>r.from===from&&r.to===to&&r.type===type&&r.source===source&&r.locator===row.locator))return;
      records.push(row);neighbors.get(a).add(b);neighbors.get(b).add(a);
    }
    for(const [celex,id] of byAct){
      const h=history.histories[celex];
      if(!h)continue;
      for(const [amender,effects] of Object.entries(h.amendments)){
        const doc=history.documents[amender];
        if(doc?.publishedAt&&effects.length)add({from:byAct.get(amender),to:id,type:'amends',source:doc.sourceUrl,
          locator:celex,effects,verificationStatus:'source_checked'});
      }
      for(const predecessor of h.predecessorActs)add({from:id,to:byAct.get(predecessor.celex),type:'repeals',
        source:history.documents[celex]?.sourceUrl,locator:predecessor.celex,effects:predecessor,verificationStatus:'source_checked'});
    }
    for(const action of window.PolicyContent.actions){
      const next=action.progress;
      if(next)add({from:action.policyId,to:next.policyId,type:next.relationship,source:next.source,
        locator:next.articleId,actionId:action.contentId,actionSources:action.sourceRefs,verificationStatus:action.verificationStatus});
    }
    for(const [from,to,type,id,reference] of clauses){
      const unit=units.get(id),doc=documents.get(unit?.document_id);
      if(doc?.policy_id===from&&unit.text.includes(reference))add({from,to,type,locator:id,versionId:doc.id,
        source:doc.html_url+(unit.anchor?'#'+unit.anchor:''),verificationStatus:'source_checked'});
    }
    [...reviewed,...additional].forEach(add);
    return {nodes,edges:[...edges.values()],neighbors};
  }
  function label(p){
    if(p.id==='cea')return 'CEA';
    return (p.code||p.name).replace(/^\(EU\)\s*/,'');
  }
  // Scope captions refine the catalogue's document form for the reviewed dossiers.
  const scopeCaptions={ppwr:'产品法规',elv:'产品法规',batteries:'产品法规',espr:'横向框架',wsr:'跨境运输法规',weee:'产品指令',supd:'产品指令','ceap-2020':'战略行动计划'};
  const formCaptions={regulation:'欧盟法规',directive:'欧盟指令',amending_directive:'修订指令',implementing_decision:'实施决定',communication:'委员会通报',initiative:'政策倡议'};
  function caption(p){
    if(scopeCaptions[p.id])return scopeCaptions[p.id];
    if(p.procedure_type==='commission-regulation')return '委员会法规';
    return formCaptions[p.document_type]||({legislation:'法律文件',strategies:'战略文件',initiatives:'政策倡议'})[p.catalogue]||'政策文件';
  }
  function resultHref(p) {
    return '#/home/all?'+new URLSearchParams({q:p.celex||p.name,law:p.id});
  }
  window.PolicyNetworkData=Object.freeze({build,label,caption,resultHref});
})();
