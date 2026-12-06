/* Organisational placement comes from a dated chart or the case file.
   Participation is evaluated independently for each institution and policy. */
(() => {
  'use strict';
  const labels = Object.freeze({
    confirmed: '有参与记录', declined: '被征询·未出具意见', unknown: '未收录参与记录',
    planned: '官方计划', review: '待核查'
  });
  const committeeNames = {
    'ep-itre':'工业、研究与能源委员会', 'ep-imco':'内部市场与消费者保护委员会',
    'ep-agri':'农业与农村发展委员会', 'ep-juri':'法律事务委员会', 'ep-pech':'渔业委员会',
    'ep-budg':'预算委员会', 'ep-tran':'交通与旅游委员会', 'ep-econ':'经济与货币事务委员会',
    coreper:'常驻代表委员会', eesc:'欧洲经济和社会委员会'
  };
  const configurations = {
    'Transport, Telecommunications and Energy':['TTE','交通、电信与能源'],
    'General Affairs':['GAC','一般事务'], 'Justice and Home Affairs (JHA)':['JHA','司法与内政'],
    'Agriculture and Fisheries':['AGRIFISH','农业与渔业'], Environment:['ENVI','环境']
  };
  // DG ENV, organisation chart of 1 September 2026, page 1, columns A–F.
  // These are organisational placements. Case roles are read separately in build().
  const envBranches = [
    ['A','战略与综合事务','Strategy and General Affairs',[
      ['战略规划、简报与文件管理','Strategic Planning, Briefings and Document Management'],
      ['机构间事务、沟通与活动','Interinstitutional, Communication and Events'],
      ['数字战略与信息技术','Digital Strategy and IT Solutions'],
      ['预算、财务与内部合规','Budget, Finance and Internal Compliance']]],
    ['C','零污染、水韧性与城市绿色转型','Zero Pollution, Water Resilience & Green Urban Transition',[
      ['淡水可持续管理','Sustainable Freshwater Management'],
      ['海洋环境与清洁水务','Marine Environment & Clean Water Services'],
      ['清洁空气、噪声、城市政策与新欧洲包豪斯','Clean Air, Noise, Urban Policy and New European Bauhaus'],
      ['安全与可持续化学品','Safe & Sustainable Chemicals']]],
    ['D','生物多样性','Biodiversity',[
      ['土地利用与管理','Land Use & Management'],
      ['自然资本与生态系统健康','Natural Capital & Ecosystems Health'],
      ['自然保护','Nature Conservation']]],
    ['E','合规、治理与欧盟计划','Compliance, Governance and EU Programmes',[
      ['多年期财政框架、欧盟计划与欧洲学期','MFF, EU Programmes and European Semester'],
      ['环境合规实施','Environmental Compliance – Implementation'],
      ['环境合规执法','Environmental Compliance – Enforcement'],
      ['环境法治与治理','Environmental Rule of Law & Governance']]],
    ['F','绿色外交与多边事务','Green Diplomacy & Multilateralism',[
      ['全球公域、普世价值与环境安全','Planetary Common Goods, Universal Values & Environmental Security'],
      ['区域与双边环境合作','Regional & Bilateral Environmental Cooperation'],
      ['全球环境合作与多边事务','Global Environmental Cooperation & Multilateralism']]]
  ];
  const organisations = window.ATLAS?.organisations || [];
  const existingIds = new Set(organisations.map(o=>o.id));
  function addPlacement(id,code,name,en,parent_id,kind) {
    if (existingIds.has(id)) return;
    organisations.push({id,code,name,en,parent_id,kind,source_ids:['chart'],snapshot_date:'2026-09-01',
      description:name+'。见欧盟委员会环境总司组织图（2026-09-01）。'});
    existingIds.add(id);
  }
  for (const [letter,name,en,units] of envBranches) {
    const id='env-'+letter.toLowerCase(), code='ENV.'+letter;
    addPlacement(id,code,name,en,'env','Directorate · 司');
    units.forEach(([unit,english],i)=>addPlacement(id+(i+1),code+'.'+(i+1),unit,english,id,'Unit · 处'));
  }
  const fold = x => String(x ?? '').normalize('NFKC').toLowerCase().replace(/[\s.·_&,／/-]+/g,'');
  const registered = id => window.RESEARCH_UPDATE?.sources?.[id] || window.ATLAS?.sources?.[id];
  function publicSource(id) {
    const source = registered(id), review = window.SOURCE_REVIEWS?.records[id];
    return source && review?.url === source.url && review.locator ? {...source, review} : null;
  }
  const directory='https://european-union.europa.eu/institutions-law-budget/institutions-and-bodies/search-all-eu-institutions-and-bodies/';
  const institutions={
    ec:['european-commission','1958 年','提出欧盟立法建议，监督欧盟法律实施，执行政策与预算。'],
    ep:['european-parliament','1952 年设共同议会，1962 年改称欧洲议会','与理事会共同立法和决定预算，并监督欧盟委员会。'],
    council:['council-european-union','1958 年以欧洲经济共同体理事会名义设立','由成员国部长协商、修订和通过欧盟法律，并协调成员国政策。'],
    'european-council':['european-council','1974 年开始会晤，2009 年成为欧盟机构','由成员国领导人确定欧盟的总体政治方向和优先事项。'],
    eesc:['european-economic-and-social-committee-eesc','1957 年','汇集雇主、劳动者和其他社会团体的意见，向欧盟立法机构和委员会提供咨询。']
  };
  const departments={
    env:'制定欧盟环境政策并推动实施，覆盖自然保护、资源利用与污染防治。',
    grow:'负责单一市场、产业、创业和中小企业政策。',
    sg:'协调委员会各部门的政策工作，支持委员会集体决策。'
  };
  const committeeMandates={
    envi:'审议环境政策、污染防治、废物管理与食品安全事项。',
    'ep-itre':'审议产业、研究、能源政策及相关立法。',
    'ep-imco':'审议单一市场运行、产品流通与消费者保护事项。',
    'ep-agri':'审议共同农业政策、农业生产与农村发展事项。',
    'ep-juri':'审议欧盟法律解释、法律依据和立法质量等事项。',
    'ep-pech':'审议共同渔业政策、渔业资源管理与保护事项。',
    'ep-budg':'审议欧盟预算、多年度财政框架及相关财政事项。',
    'ep-tran':'审议共同运输政策、运输安全和旅游事项。',
    'ep-econ':'审议经济货币政策、金融服务和竞争政策。'
  };
  const envDirectorates={
    a:['战略规划、简报与文件管理。','机构间联络、沟通与活动。','数字战略、信息技术、预算与内部合规。'],
    b:['生物经济、可持续材料与产品。','工业排放与安全、循环经济与二次原材料。'],
    c:['水与海洋环境管理。','清洁空气、噪声、城市绿色转型和化学品安全。'],
    d:['土地利用与生态系统健康。','自然资本及自然保护。'],
    e:['环境治理、合规实施与执法。','欧盟计划、多年度财政框架与欧洲学期。'],
    f:['全球环境安全与多边环境事务。','区域及双边环境合作。']
  };
  // Scope follows the portfolios named on the dated chart; it confers no case-specific role.
  const unitMandates={
    a1:'编制战略规划和简报，管理文件。',a2:'联络其他欧盟机构，开展沟通与活动。',
    a3:'规划数字战略与信息技术方案。',a4:'处理预算、财务与内部合规事务。',
    b1:'处理生物经济和材料可持续性事务。',b2:'处理工业排放与工业安全事务。',
    b3:'处理循环经济及二次原材料政策事务。',b4:'处理产品可持续性政策事务。',
    c1:'处理淡水资源的可持续管理事务。',c2:'处理海洋环境保护与清洁水务。',
    c3:'处理空气质量、噪声、城市政策及新欧洲包豪斯相关事务。',c4:'处理化学品安全和可持续性事务。',
    d1:'处理土地利用及其管理事务。',d2:'处理自然资本与生态系统健康事务。',d3:'处理自然保护事务。',
    e1:'处理多年期财政框架、欧盟计划与欧洲学期相关事务。',e2:'处理环境合规措施的实施。',e3:'处理环境合规执法事务。',e4:'处理环境领域的法治和治理事务。',
    f1:'处理全球公域、普世价值和环境安全事务。',f2:'开展区域及双边环境合作。',f3:'处理全球环境合作及多边事务。'
  };
  function profile(n){
    const info=institutions[n.id];
    if(info)return {established:info[1],mandate:[info[2]],sources:[[n.name+' · 欧盟机构名录',directory+info[0]+'_en']]};
    if(departments[n.id]){
      const source=publicSource(n.id);
      const profile={mandate:[departments[n.id]],sources:source?[[source.title,source.url]]:[]};
      if(n.id==='env'){
        profile.established='1981 年组建环境与消费者保护总司（前身）';
        profile.sources.push(['欧洲审计院 · 环境部门沿革','https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:31992Y0923(01)']);
      }
      return profile;
    }
    if(n.placement?.source_ids?.includes('chart')){
      const source=publicSource('chart');
      const unit=n.id.slice(4);
      return {mandate:envDirectorates[unit]||(unitMandates[unit]?[unitMandates[unit]]:[]),sources:source?[[source.title,source.url]]:[]};
    }
    if(committeeMandates[n.id])return {mandate:[committeeMandates[n.id]],sources:[['议会议事规则 · 附件 VI','https://www.europarl.europa.eu/rules/rules20240716/Rules20240716_EN.pdf#page=162']]};
    if(n.id==='coreper')return {mandate:['预审理事会议程、协调成员国立场，并将折中方案提交部长决定。'],sources:[['理事会 · 常驻代表委员会职责','https://www.consilium.europa.eu/en/council-eu/how-the-work-in-the-council-is-organised/what-is-coreper/']]};
    if(n.id.startsWith('council-configuration-'))return {mandate:['由各成员国主管部长在'+n.name+'领域协商政策、审议议程并作出理事会决定。'],sources:[['理事会 · 部长会议的工作方式','https://www.consilium.europa.eu/en/council-eu/how-the-work-in-the-council-is-organised/']]};
    return {mandate:[],sources:[]};
  }
  // An authentic quote can still belong to a different actor or procedural step.
  function supportsRole(record,result,quotes){
    if(!record.role)return !record.participation_id;
    const id=record.institution_id,org=result.institutions?.find(o=>o.institution_id===id);
    if(!org)return false;
    const actor=record.person_id&&result.actors?.find(p=>p.person_id===record.person_id);
    const code=org.code?.toUpperCase(),name=org.official_name;
    const roleWords={
      committee_responsible:/Committee responsible|COMMITTEE_LEAD/i,
      associated_committee:/Associated committee/i,
      committee_for_opinion:/Committee opinion|Committee for opinion|COMMITTEE_OPINION/i,
      rapporteur:/Committee responsible|ep-roles\/RAPPORTEUR"/i,
      shadow_rapporteur:/Shadow rapporteur|SHADOW_RAPPORTEUR|RAPPORTEUR_SHADOW/i,
      opinion_rapporteur:/Committee for opinion|OPINION_RAPPORTEUR|RAPPORTEUR_OPINION|RAPPORTEUR_FOR_OPINION/i
    };
    return quotes.some(e=>{
      const t=e.original_text,locator=e.page_or_section;
      if(record.role==='final_act_author'){
        try{const data=JSON.parse(t),key={ec:'COM',ep:'EP',council:'CONSIL'}[id];
          return !!key&&data.predicate?.value?.endsWith('#work_created_by_agent')&&data.value?.value?.endsWith('/corporate-body/'+key);
        }catch{return false;}
      }
      if(record.role==='proposal_author')return id==='ec'&&/Legislative proposal\s+COM/i.test(t);
      if(record.role==='plenary_vote')return id==='ep'&&/Text adopted by Parliament/i.test(t);
      if(record.role==='coreper_review')return id==='coreper'&&/coreper/i.test(t);
      if(record.role==='advisory_opinion')return id==='eesc'&&/EESC.*opinion/i.test(t);
      if(record.role==='commission_dg')return locator.startsWith('Key players / Commission DG')&&t.includes(name);
      if(record.role==='council_meeting')return locator.startsWith('Key players / Council configuration')&&(id==='council'||t.includes(name));
      const mentionsOrg=code&&(locator+' '+t).toUpperCase().split(/[^A-Z0-9]+/).includes(code);
      const matchesRole=roleWords[record.role]?.test(locator+' '+t);
      if(!matchesRole||!mentionsOrg)return false;
      if(record.person_id&&(!actor||!(fold(t).includes(fold(actor.name.split(' (')[0]))||t.includes('"person/'+record.person_id.replace(/^mep-/,'')+'"'))))return false;
      return record.evidence_status!=='REFERRED_NO_OPINION'||/decided not to give an opinion/i.test(t);
    });
  }
  function backedRecord(record, result) {
    if (!record.evidence_ids?.length || (record.policy_id && record.policy_id!==result.policy?.policy_id) ||
        (record.procedure_id && result.policy?.procedure_id && record.procedure_id!==result.policy.procedure_id)) return false;
    const quotes = record.evidence_ids.map(id => result.evidence?.find(item => item.evidence_id === id));
    if (record.evidence_status === 'REFERRED_NO_OPINION' && !quotes.some(e =>
      /decided not to give an opinion/i.test(e?.original_text || ''))) return false;
    return quotes.every(e => {
      if (!e || !['A','B'].includes(e.strength) || e.verification_status !== 'rule_verified_exact_source' ||
          !e.original_text || !e.page_or_section || !/^\d{4}-\d{2}-\d{2}/.test(e.last_verified_at||'') || !/^[a-f0-9]{64}$/.test(e.source_sha256) ||
          !/^[a-f0-9]{64}$/.test(e.quote_sha256)) return false;
      try {
        const u = new URL(e.url);
        return u.protocol === 'https:' && u.hostname.endsWith('.europa.eu') && !u.username && !u.password &&
          result.documents?.some(d => d.document_id === e.document_id);
      } catch { return false; }
    }) && supportsRole(record,result,quotes);
  }
  function curated(policyId) {
    return (window.RESEARCH_UPDATE?.participation || []).filter(p =>
      p.dossier_id === policyId && p.source_ids?.length && p.source_ids.every(id => publicSource(id)) &&
      p.source_ids.some(id => publicSource(id).review.method !== 'directory-link-only'));
  }
  function nodeState(rows, catalogRows) {
    if (rows.some(p => p.evidence_status === 'CONFIRMED') || catalogRows.some(p => p.certainty === 'confirmed')) return 'confirmed';
    if (rows.some(p => p.evidence_status === 'REFERRED_NO_OPINION')) return 'declined';
    if (catalogRows.some(p => p.certainty === 'planned')) return 'planned';
    return rows.length || catalogRows.length ? 'review' : 'unknown';
  }
  function build(result) {
    const nodes = new Map(), catalog = curated(result?.policy?.policy_id);
    for (const o of window.ATLAS?.organisations || []) {
      nodes.set(o.id,{id:o.id,code:({ec:'EC',ep:'EP',council:'Council of the EU','european-council':'European Council'})[o.id]||o.code,
        name:o.name,en:o.en,parent:o.parent_id||'',placement:o,relation:'隶属',rows:[],curated:[],children:[]});
    }
    for (const org of result?.institutions || []) {
      const id = org.institution_id, existing = nodes.get(id), configuration = id.startsWith('council-configuration-');
      const meeting = configuration && configurations[org.official_name];
      const historicalENVI = id === 'envi' && /Public Health/i.test(org.official_name);
      const caseName = historicalENVI ? '环境、公共卫生与食品安全委员会' : committeeNames[id];
      const edge = result.relations?.find(r => r.type === 'ORG_PARENT_OF' && r.from === org.parent_id && r.to === id);
      const edgeProof = edge?.provenance?.flat(Infinity).map(key => result.evidence?.find(e => e.evidence_id === key)).find(e => e &&
        backedRecord({evidence_ids:[e.evidence_id]}, result));
      nodes.set(id,{...existing,id,caseOrg:org,edgeProof,
        code:meeting?.[0] || existing?.code || org.code, name:meeting?.[1] || caseName || existing?.name || org.official_name,
        en:org.official_name===org.code && existing?.en ? existing.en : org.official_name,parent:edgeProof ? org.parent_id : existing?.parent || '',
        relation:configuration?'会议配置':id==='coreper'?'准备机构':'隶属',rows:[],curated:[],children:[]});
    }
    for (const p of result?.participations || []) {
      const state = ['CONFIRMED','REFERRED_NO_OPINION'].includes(p.evidence_status) && !backedRecord(p,result) ? 'REVIEW_REQUIRED' : p.evidence_status;
      nodes.get(p.institution_id)?.rows.push({...p,evidence_status:state});
    }
    for (const p of catalog) nodes.get(p.org_id)?.curated.push(p);
    for (const n of nodes.values()) {
      n.state = nodeState(n.rows,n.curated);
      if(window.ActorContributions?.roleFor(result?.policy?.policy_id,n.id))n.state='confirmed';
      if (n.parent && nodes.has(n.parent)) nodes.get(n.parent).children.push(n.id);
      else n.parent = '';
      n.terms = [n.id,n.code,n.name,n.en,n.placement?.en,n.placement?.code,n.placement?.name,n.caseOrg?.code].filter(Boolean).map(fold);
    }
    // Keep branches in the official A–F / numbered order after extending the snapshot.
    for (const n of nodes.values()) if (n.id==='env' || n.parent==='env') {
      n.children.sort((a,b)=>nodes.get(a).code.localeCompare(nodes.get(b).code,'en',{numeric:true}));
    }
    return nodes;
  }
  function path(nodes,id) {
    const seen = new Set(), chain = [];
    while (nodes.has(id) && !seen.has(id)) {
      seen.add(id);chain.unshift(nodes.get(id));id = nodes.get(id).parent;
    }
    return chain;
  }
  function lookup(nodes,query) {
    const q = fold(query);
    return [...nodes.values()].filter(n => !q || n.terms.some(t => t.includes(q)))
      .sort((a,b) => Number(b.terms.includes(q)) - Number(a.terms.includes(q)));
  }
  window.CircuLexActors = Object.freeze({build,lookup,path,profile,curated,publicSource,backedRecord,labels});
})();
