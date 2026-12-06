// Product navigation and dated legal checks. Provision IDs and saved citations are unchanged.
(() => {
  'use strict';
  const data = window.RESEARCH_UPDATE;
  const library = window.LEGAL_LIBRARY;
  const checked = '2026-11-30';
  const policies = new Map(data.dossiers.map(p => [p.id, p]));
  const documents = new Map(library.documents.map(d => [d.id, d]));
  const provisions = new Map(library.articles.map(a => [a.id, a]));
  const products = new Map(window.PRODUCT_DOMAINS.map(d => [d.id, d]));
  function connect(product, policy, type, reason, refs, sourceIds, locator) {
    const links = products.get(product).links;
    const link = links.find(l => l.policy_id === policy) || {policy_id: policy};
    Object.assign(link, {type, reason, provisionRefs: refs, source_ids: sourceIds, locator});
    if (!links.includes(link)) links.push(link);
    const associations = policies.get(policy).associations;
    const association = associations.find(a => a.kind === 'product' && a.id === product);
    const fields = {kind:'product', id:product, locator, source_ids:sourceIds, provisionRefs:refs, checked_at:checked};
    if (association) Object.assign(association, fields);
    else associations.push(fields);
  }
  function regulation(product, policy, type, reason, refs, locator) {
    const sourceIds = refs.map(ref => {
      const a = provisions.get(ref), doc = documents.get(a.document_id);
      const id = 'source-' + a.id;
      if (!data.sources[id]) data.sources[id] = {
        title:doc.short_title + ' · Article ' + a.number, url:(doc.download_html || doc.html_url) + '#' + a.anchor,
        publisher:'欧盟出版局', checked_at:checked, source_kind:'legal_document', note:doc.version + ' · ' + a.title
      };
      return id;
    });
    connect(product, policy, type, reason, refs, sourceIds, locator);
  }
  regulation('cars','elv','direct','车辆设计、再利用与报废处理。',['elv-32026R1738-art-1','elv-32026R1738-art-2'],'第1、2条');
  regulation('cars','batteries','component','涵盖电动汽车电池和启动、照明、点火电池。',['batteries-02023R1542-20260813-art-1'],'第1(3)条');
  regulation('cars','wsr','framework','报废车辆或处理产生的废物运往境外时，须符合废物运输规则。',['elv-32026R1738-art-35','wsr-02024R1157-20260730-art-2'],'ELV第35条；WSR第2条');
  regulation('cars','espr','scope','车辆已有行业法规要求的产品特性被排除。轮胎列入首个工作计划的优先产品。',['espr-02024R1781-20240628-art-1','espr-02024R1781-20240628-art-18'],'第1(2)(h)、18(5)(e)条');
  regulation('cars','weee','exclusion','载人或载货的交通工具排除在外；未经型式批准的电动两轮车例外。',['weee-02012L0019-20240408-art-2'],'第2(4)(d)条');
  regulation('batteries','elv','component','规定电动汽车电池及其电池包的拆换设计和拆卸信息。',['elv-32026R1738-art-7','elv-32026R1738-art-11'],'第7、11条');
  regulation('batteries','espr','framework','产品护照登记系统须保存《电池法规》第77(3)条所指的电池唯一标识符。',['espr-02024R1781-20240628-art-13'],'第13(1)条');
  connect('batteries','weee','component','分类收集的废弃电器须按附件 VII 进行选择性处理，包括移除电池。',['weee-02012L0019-20240408-art-8'],['p-weee-law'],'第8(2)条、附件VII第1项');
  for (const [product,section,subject] of [
    ['cars','3.2','车辆设计与报废管理'], ['batteries','3.2','电池价值链'],
    ['electronics','3.1','电子产品与信息通信技术'], ['packaging','3.3','包装减量与循环设计'], ['textiles','3.5','纺织品']
  ]) connect(product,'ceap-2020','strategy','第'+section+'节提出'+subject+'的政策方向。',[],['r-ceap-communication'],'第'+section+'节');
  // OEIL's Commission DG column identifies a directorate without assigning exclusive drafting responsibility.
  for (const role of data.participation) {
    if (role.org_id==='env' && /^案卷列明的负责\s*DG$/.test(role.role)) role.role='案卷列名的委员会总司';
  }
  if (library.articles.some(a=>a.indexed_annex)) {
    library.coverage='已收录版本的条文、附件及部分版本的序言和脚注。图像表单可在官方原件中查看。';
    const source=data.sources['wsr-official-text-review'];
    if (source) source.note='2026-07-30英文合并版，第1至86条及17份附件。图片表单见官方原件。';
    const wsr=policies.get('wsr');
    wsr.publication.review_scope='已核对2026-07-30合并版的86条正文、17份附件和塑料废物运输适用日期。';
  }
  // Publish and audit the secondary instruments already cited by the requirements.
  const extras = [
    ['espr-kr-24','espr-disclosure-format','欧盟官方公报','legal_document'],
    ['espr-kr-25','espr-destruction-derogations','欧盟官方公报','legal_document'],
    ['batteries-kr-48','batteries-due-diligence-amendment','欧盟官方公报','legal_document'],
    ['batteries-kr-77','batteries-passport-faq','欧盟委员会','official_policy_explanation'],
    ['weee-kr-12','weee-financing-amendment','欧盟官方公报','legal_document']
  ];
  for (const [requirement, key, publisher, kind] of extras) {
    const ref=window.REQUIREMENTS_DATA.requirements.find(r=>r.id===requirement).sourceRefs.find(r=>!r.documentId);
    data.sources[key]={title:ref.title,url:ref.url,publisher,source_kind:kind,checked_at:'2026-12-01',note:ref.supports};
    ref.sourceId=key;
  }
  for (const requirement of window.REQUIREMENTS_DATA.requirements) {
    for (const ref of requirement.sourceRefs) {
      if (ref.url.endsWith('CELEX:32025L1892#art_2')) ref.sourceId='p-wfd-law';
    }
  }
  const dictionary = window.SEARCH_DICTIONARY;
  dictionary.entries.find(t=>t.id==='vehicles').excluded_phrases=['car parks','car park','car racing sets','car racing set'];
  const materialContent=dictionary.entries.find(t=>t.id==='recycled-content');
  materialContent.aliases=materialContent.aliases.filter(x=>!['再生塑料含量','recycled plastic content'].includes(x));
  for (const [id, words] of [['vehicles',['car','cars','automobile','automobiles','automotive']],['electronics',['electronics','electronic products','电子电气产品']]]) {
    const term = dictionary.entries.find(e => e.id === id);
    term.aliases = [...new Set([...term.aliases, ...words])];
    term.note = '产品检索别名。每项法规的产品范围以该文件的定义和排除条款为准。';
    term.checked_at = checked;
  }
  for (const [id,words] of [['cars',['car','cars','vehicle','automobile','automobiles']],['electronics',['electronics','EEE']]]) {
    const d=products.get(id); d.keywords=[...new Set([...(d.keywords||[]),...words])];
  }
  // Read the bases and the amending OJ acts separately. Existing translated reading editions are dated editions.
  for (const [id,number,article,nextDate] of [
    ['fcm-plastics','2412','2','2027-02-28'],['fcm-recycled-plastics','2376','3','2027-02-18']
  ]) {
    const p=policies.get(id), base=data.sources[id+'-original'], amendment=data.sources['fcm-'+number+'-oj'];
    for (const source of [base,amendment]) {
      source.checked_at=checked;
      source.access={status:'accessible',checked_at:checked,method:'BOE 转载欧盟公报，按编号与条款核对西班牙语正文',
        evidence:source===base ? base.access.evidence : '2026-10-29 公报，第'+article+'条规定公布后第20天生效。'};
    }
    p.checked_at=checked;
    p.publication.last_checked_at=checked;
    p.publication.review_scope='基础法规身份、适用范围及本次修订的生效与过渡安排。英文阅读文本按所列版本日期提供。';
    p.publication.update_assessment={decision:'monitor',reason:'2026年修订已生效，继续跟踪合并文本、勘误及适用期限。',next_review_at:nextDate,triggers:['更新合并文本','过渡期限','勘误']};
    window.CATALOG_REVIEW.policy_as_of[id]=checked;
    const doc=documents.get(id+'-32026R'+number);
    doc.legal_status='in_force'; doc.kind='修订文件 · 已生效'; doc.checked_at=checked;
    for (const r of doc.requirements) r.legalNature='委员会修订法规 · 已生效'; doc.note='2026-11-18 生效。适用条件见本修订及其过渡条款。';
    const event=data.events.find(e=>e.id===id+'-2026-11-18');
    Object.assign(event,{status:'confirmed',checked_at:checked,description:'修订第'+article+'条规定自公布后第20天起生效。'});
  }
  // Separate this review from the catalogue snapshots used by the November audits.
  const cea=policies.get('cea');
  const reviewed='2026-12-02';
  const consultation=data.sources['r-cea-consultation'];
  const tracker=data.sources['r-cea-tracker'];
  consultation.checked_at=reviewed;
  consultation.access={status:'accessible',checked_at:reviewed,method:'委员会公开咨询公告正文',evidence:'2025年8月1日咨询公告说明拟议目标及二次原材料市场。'};
  Object.assign(tracker,{title:'委员会竞争力实施追踪',published_at:'2026-11-25',checked_at:reviewed,note:'Legislative items → Planned → Q3 2026 → Circular economy act。时间为指示性安排。'});
  cea.checked_at=reviewed;
  cea.description='委员会2026年11月25日更新的实施追踪页仍将该倡议列在计划栏。咨询公告说明其目标包括发展二次原材料市场。';
  cea.identity_evidence={...cea.identity_evidence,source_ids:['r-cea-tracker','r-cea-strategy','r-cea-consultation'],basis:'核对委员会11月25日的实施追踪页、环境总司的咨询公告及循环经济专题页。'};
  cea.publication.last_checked_at=reviewed;
  cea.publication.update_assessment={...cea.publication.update_assessment,next_review_at:'2027-01-02'};
  window.CATALOG_REVIEW.policy_as_of.cea=reviewed;
  // The cited FCM originals are Spanish OJ editions. Offer the corresponding
  // numbered articles in the indexed English edition without relabelling the source.
  const readingEditions={
    'fcm-plastics':'fcm-plastics-02011R0010-20260714',
    'fcm-recycled-plastics':'fcm-recycled-plastics-02022R1616-20251203'
  };
  const readingArticles={
    'fcm-plastics-core-scope':[1,2],'fcm-plastics-core-substances':[5,6,9],
    'fcm-plastics-core-migration':[11,12,15,16],'fcm-recycled-plastics-core-technology':[3,4],
    'fcm-recycled-plastics-core-safety':[4],'fcm-recycled-plastics-core-registration':[4,24]
  };
  for(const r of window.REQUIREMENTS_DATA.requirements){
    if(!readingArticles[r.id])continue;
    r.readingRefs=readingArticles[r.id].map(n=>readingEditions[r.policyId]+'-art-'+n);
    if(r.id==='fcm-recycled-plastics-core-registration'){
      const a=window.LEGAL_LIBRARY.articles.find(a=>a.id===r.readingRefs[0]);
      const i=a?.text.split('\n\n').findIndex(p=>p.startsWith('6. '));
      if(i>=0)r.readingParagraphIndex=i;
    }
  }

  // Keep the user-facing compliance dates separate from the date of the parent act.
  const bottleTargets=window.REQUIREMENTS_DATA.requirements.find(r=>r.id==='supd-kr-6-content');
  bottleTargets.summaryZh='以成员国市场相关瓶类的平均值计算：自2025年起PET瓶至少25%；自2030年起附件F饮料瓶至少30%，后者仅在第6(5)(b)仍适用期间有效。';
  bottleTargets.obligationZh=bottleTargets.summaryZh;
  bottleTargets.applicationDates=[
    {date:null,kind:'annual',condition:'自2025年起，附件F中的PET瓶适用25%的市场平均目标。'},
    {date:null,kind:'conditional',condition:'自2030年起适用30%目标，限该规定仍有效期间。第6(5)(a)、(b)自2030-01-01或PPWR第7(8)款实施法案生效满三年之日删除，取较晚者。'}
  ];
  bottleTargets.relatedActs=[{title:'PPWR 第67条第2项 · SUPD目标删除条件',url:'https://eur-lex.europa.eu/eli/reg/2025/40/oj/eng#art_67'}];
  bottleTargets.lastVerified='2026-12-04';
  const indexedArticles=new Map(window.LEGAL_LIBRARY.articles.map(a=>[a.id,a]));
  const editions=new Map(window.LEGAL_LIBRARY.documents.map(d=>[d.id,d]));
  for(const r of window.REQUIREMENTS_DATA.requirements){
    const d=editions.get(r.documentId||indexedArticles.get(r.provisionRefs[0])?.document_id);
    r.sourceVersion ||= d?.version;
    if(r.paragraphIndex==null){
      const num=/^Article \w+\((\d+)\)/.exec(r.paragraph)?.[1],a=indexedArticles.get(r.provisionRefs[0]);
      const i=num&&a?a.text.split(/\n\s*\n/).findIndex(t=>t.startsWith(num+'. ')):-1;
      if(i>=0)r.paragraphIndex=i;
    }
    if(!r.provisionRefs.length){
      r.verificationStatus='needs_review';
      r.auditIssues=['需对照后续修订逐款确认责任主体和适用时间。所列英文阅读版早于2026年10月修订。'];
    }else{
      r.verificationStatus ||= 'source_located';
      r.auditIssues ||= [];
    }
  }
  // Paragraphs in the indexed English editions. October amendments have their own
  // legal identities. In particular 2026/2376 replaces Art. 4(8), not 4(2)–(7).
  const plastic='fcm-plastics',recycled='fcm-recycled-plastics';
  const market='将相关材料或制品投放市场的经营者';
  function checkedRow(policy,key,numbers,locator,clause,title,summary,party,when,exceptions){
    const r=window.REQUIREMENTS_DATA.requirements.find(item=>item.id===policy+'-core-'+key);
    const doc=editions.get(readingEditions[policy]);
    const articles=numbers.map(n=>provisions.get(doc.id+'-art-'+n));
    const refs=articles.map(a=>a.id);
    const index=clause?articles[0].text.split(/\n\s*\n/).findIndex(p=>p.startsWith(clause+'. ')):null;
    const change=policy===plastic?'32026R2412':'32026R2376';
    Object.assign(r,{documentId:doc.id,sourceVersion:doc.version,titleZh:title,paragraph:locator,paragraphIndex:index,
      summaryZh:summary,obligationZh:summary,scope:policy===plastic?'第2条所列食品接触塑料材料和制品。':'第1条适用范围内的食品接触再生塑料材料和制品。',
      responsibleActors:party,exemptions:exceptions,secondaryLegislation:'',legalNature:'欧盟委员会法规',
      legalBasis:[doc.celex+' · '+locator],provisionRefs:refs,readingRefs:refs,readingParagraphIndex:index,
      applicationDates:[{kind:'relative',condition:when}],lastVerified:'2026-12-04',verificationStatus:'source_checked',auditIssues:[],
      sourceRefs:articles.map(a=>({articleId:a.id,documentId:doc.id,title:'EUR-Lex · Article '+a.number,version:doc.version,url:doc.html_url+'#'+a.anchor,supports:a.title})),
      relatedActs:[{title:policy===plastic?'2026/2412 · 附件 I 修订':'2026/2376 · 后续修订及过渡规定',url:'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:'+change}]});
  }
  checkedRow(recycled,'safety',[4], 'Article 4(2)',2,'食品接触安全',
    '再生塑料须符合 (EU) 10/2011 第二、三及五章。脱污投入物和产出物的质量与纯度适用再生塑料法规。',market,
    '投放市场前，制造过程须满足第4(2)款。','(EU) 10/2011 第8(1)款不适用于脱污投入物和产出物中的污染物。投入物和产出物本身的质量与纯度适用本法规。');
  checkedRow(recycled,'technology',[4,3,31], 'Article 4(3)–(5)',3,'回收技术与工艺授权',
    '使用附件 I 所列适宜技术，或按第四章开发的新技术。适宜技术要求单独授权时，所用工艺须获授权。',market,
    '投放市场前；满足第31(1)款条件的申请，可延续至撤回申请或委员会作出授权决定。',
    '适宜技术按第4(4)款适用工艺与回收方案条件；新技术须满足第10至13条。第31条另规定既有工艺的过渡安排。');
  checkedRow(recycled,'registration',[4,24], 'Article 4(6)',6,'欧盟登记册',
    '登记册须列明脱污装置、回收设施地址及运营回收商。需要授权工艺、使用回收方案或使用新技术时，还须登记相应信息。',market,
    '作为投放市场条件，相关制造信息须已列入欧盟登记册。',
    '第4(6)(b)至(d)项分别对应授权工艺、回收方案及新技术。每批次生产时的装置状态另见 2026/2376 第1条第2项修订的第4(8)款。');
  checkedRow(plastic,'scope',[4,2], 'Article 4',null,'投放市场条件',
    '投放市场须满足食品接触安全、标签、可追溯、良好生产规范、成分及声明要求；属于再生塑料法规范围的还须符合该法规。',market,
    '在欧盟投放市场时，按所涉材料及对应条款的适用安排执行。','第2(2)款排除离子交换树脂、橡胶和硅酮。');
  checkedRow(plastic,'substances',[5,6,9,23], 'Article 5(1)',1,'授权物质',
    '制造塑料材料和制品原则上仅可使用附件 I 清单中的授权物质，并遵守使用限制。', '食品接触塑料材料和制品的制造经营者',
    '2011-05-01 起；第23条所列盖、封口塑料层中的特定添加剂及玻纤浸润剂用添加剂自 2015-12-31 起。',
    '第6条规定加工助剂、着色剂、溶剂等例外及相应条件。物质清单须结合后续修订使用。');
  checkedRow(plastic,'migration',[11,12,15,16], 'Article 11(1)',1,'特定迁移限量',
    '材料和制品向食品迁移的组分不得超过附件 I 对相关物质规定的特定迁移限量（mg/kg 食品）。',market,
    '作为投放市场条件，适用相应物质的有效限量。','兼作食品添加剂或香料的物质适用第11(3)款。总迁移限量及符合性文件另见第12、15、16条。');
  for(const d of editions.values())for(const r of d.requirements||[]){
    r.verificationStatus='needs_review';
    r.auditIssues=['保留原公报页码，具体义务与过渡条件待逐条复核英文公报。'];
  }
})();
