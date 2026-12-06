/* V2.1 产品领域与新增政策。保留既有 ID；每条新增记录单独标注核验日期。 */
(() => {
  'use strict';
  const d = window.RESEARCH_UPDATE;
  const checked_at = '2026-10-29';
  const source = (title,url,publisher,note,published_at) => ({title,url,publisher,note,checked_at,...(published_at ? {published_at} : {})});
  Object.assign(d.sources, {
    'p-batteries-topic':source('欧盟委员会 · 电池法规概述','https://environment.ec.europa.eu/topics/waste-and-recycling/batteries_en','欧盟委员会','支持电池分类、全生命周期范围、生效及一般适用日期；不代表每项义务同日适用。'),
    'p-batteries-council':source('理事会通过电池与废电池法规','https://www.consilium.europa.eu/en/press/press-releases/2023/07/10/council-adopts-new-regulation-on-batteries-and-waste-batteries/','欧盟理事会','支持委员会提案、议会批准、理事会通过的日期，以及车辆和设备内电池的范围。','2023-07-10'),
    'p-batteries-delay':source('电池尽职调查规则延期修订','https://www.consilium.europa.eu/en/press/press-releases/2025/07/18/simplification-council-adopts-law-to-stop-the-clock-on-due-diligence-rules-for-batteries/','欧盟理事会','支持理事会通过延期修订；仅涉及相应尽职调查义务，不是整部法规延期。','2025-07-18'),
    'p-elv-topic':source('欧盟委员会 · 报废车辆与车辆循环设计','https://environment.ec.europa.eu/topics/waste-and-recycling/end-life-vehicles_en','欧盟委员会','支持新规范围、2026-08-13生效及2028-09-01适用；原有两项指令有过渡安排。'),
    'p-elv-art-6':{title:'车辆循环设计与报废车辆法规 · 第6条',url:'https://eur-lex.europa.eu/eli/reg/2026/1738/oj/eng#art_6',publisher:'欧盟官方公报',note:'再生含量、来源、核验、期限和目标。',checked_at:'2026-12-06'},
    'p-elv-art-56':{title:'车辆循环设计与报废车辆法规 · 第56条',url:'https://eur-lex.europa.eu/eli/reg/2026/1738/oj/eng#art_56',publisher:'欧盟官方公报',note:'第3、4款规定审查期限及可能的立法后续。',checked_at:'2026-12-06'},
    'p-elv-oeil':source('欧洲议会程序档案 · ELV 最终法规摘要','https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1910752','欧洲议会','支持2023/0284(COD)、2026/1738及议会18六月和理事会29六月2026年的决定；摘要不穷尽范围和例外。','2026-07-24'),
    'p-elv-history':source('EUR-Lex · ELV 立法过程','https://eur-lex.europa.eu/legal-content/EN/HIS/?sortOrder=asc&uri=oj%3AL_202601738','EUR-Lex','支持COM(2023)451委员会提案及最终法规签署、公布的程序记录。'),
    'p-elv-ep':source('欧洲议会 · ELV 正式批准','https://www.europarl.europa.eu/committees/en/end-of-life-vehicles/product-details/20250710CDT14445','欧洲议会','支持2026-06-18议会正式批准；本版不据网页归属推断委员会或下属部门的独占角色。'),
    'p-weee-topic':source('欧盟委员会 · 废弃电气电子设备','https://environment.ec.europa.eu/topics/waste-and-recycling/waste-electrical-and-electronic-equipment-weee_en','欧盟委员会','支持WEEE范围、2012年生效和2019年实施决定记录。2012年基础指令早于2020年CEAP，作为相关既有法规收录。'),
    'p-weee-law':source('WEEE 指令 2012/19/EU · 原始公报','https://eur-lex.europa.eu/eli/dir/2012/19/oj/eng/pdf','EUR-Lex','支持2012-07-04议会与理事会共同制定指令。此链接为原始文本，后续修订应另查合并文本。','2012-07-24'),
    'p-wfd-ep':source('欧洲议会批准纺织品和食品废物新规则','https://www.europarl.europa.eu/news/en/press-room/20250905IPR30172/','欧洲议会','支持2025-09-09二读通过及纺织品生产者责任。转化为国内法和责任计划建立另有期限。','2025-09-09'),
    'p-wfd-agreement':source('理事会与议会就纺织品和食品废物达成临时协议','https://www.consilium.europa.eu/en/press/press-releases/2025/02/19/council-and-parliament-agree-to-reduce-food-waste-and-set-new-rules-on-waste-textile/','欧盟理事会','支持两机构参与谈判及临时协议；临时协议不等于正式通过。','2025-02-19'),
    'p-wfd-force':source('欧盟委员会 · 废物框架指令修订生效','https://environment.ec.europa.eu/news/revised-waste-framework-directive-enters-force-2025-10-16_en','欧盟委员会','支持2025-10-16修订生效、纺织品生产者责任和食品废物减量的范围。','2025-10-16'),
    'p-wfd-law':source('指令 (EU) 2025/1892 · 废物框架指令修订','https://eur-lex.europa.eu/eli/dir/2025/1892/oj/eng','EUR-Lex','支持正式编号、2025-09-10文本日期及对2008/98/EC的修订关系。','2025-09-26'),
    'p-espr-scope':source('欧盟理事会 · 生态设计规则涉及哪些产品','https://www.consilium.europa.eu/en/policies/ecodesign-requirements-for-more-sustainable-products/','欧盟理事会','支持电子电器、纺织品与ESPR的关联；不能据框架或示例认定所有产品要求已经适用。'),
    'p-textiles':source('欧盟委员会 · 可持续与循环纺织品战略','https://environment.ec.europa.eu/strategy/textiles-strategy_en','欧盟委员会','支持纺织品、ESPR及废物规则的政策关联。战略与约束性法规分开理解。')
  });
  const added = [
    {id:'elv',code:'ELV',name:'车辆循环设计与报废车辆法规',en:'Circularity requirements for vehicle design and management of end-of-life vehicles',reference:'Regulation (EU) 2026/1738 · 2023/0284(COD)',status:'新规已生效 · 2028年起适用',status_type:'done',description:'涵盖车辆设计、再利用、回收和报废管理。新规于2026-08-13生效，2028-09-01开始适用；不同车辆类别和条款另有范围及过渡安排。',source_ids:['p-elv-oeil','p-elv-topic','p-elv-history','p-elv-ep']},
    {id:'batteries',code:'Batteries',name:'电池与废电池法规',en:'Regulation concerning batteries and waste batteries',reference:'Regulation (EU) 2023/1542',status:'法规已生效 · 义务分阶段适用',status_type:'done',description:'覆盖电池设计、使用、回收和废电池管理，包括车辆及电子设备内的电池。一般适用始于2024-02-18；部分义务另有期限，尽职调查规则已有延期修订。',source_ids:['p-batteries-topic','p-batteries-council','p-batteries-delay']},
    {id:'weee',code:'WEEE',name:'废弃电气电子设备指令',en:'Waste Electrical and Electronic Equipment Directive',reference:'Directive 2012/19/EU · 相关既有法规',status:'既有指令 · 有后续修订与评估',status_type:'done',description:'规定电子电器废物的收集、处理与回收。2012年基础指令早于CEAP，本版将其作为相关既有法规收录；评估报告不等于已通过新的替代法规。',source_ids:['p-weee-topic','p-weee-law']},
    {id:'wfd-textiles',code:'WFD',name:'废物框架指令：纺织品与食品废物修订',en:'Waste Framework Directive amendment textiles and food waste',reference:'Directive (EU) 2025/1892 · 修订 2008/98/EC',status:'修订已生效 · 国内转化另有期限',status_type:'done',description:'增加纺织品生产者责任和食品废物减量规则。2025-10-16生效；成员国转化及责任计划另有期限，不等于所有国内制度已经建立。',source_ids:['p-wfd-law','p-wfd-force','p-wfd-ep','p-wfd-agreement']}
  ];
  d.dossiers.push(...added.map(p => ({...p,checked_at})));
  const participation = (id,law,org,role,date,evidence,source_ids) => ({id:'p-role-'+id,dossier_id:law,org_id:org,role,time_label:date,stage:role,certainty:'confirmed',evidence,source_ids,checked_at});
  d.participation.push(
    participation('elv-ec','elv','ec','提出立法提案','COM(2023)451','EUR-Lex程序记录列明委员会的车辆循环设计及报废管理提案。',['p-elv-history']),
    participation('elv-ep','elv','ep','议会正式批准','2026-06-18','议会程序摘要与委员会专题文件确认正式批准。',['p-elv-oeil','p-elv-ep']),
    participation('elv-council','elv','council','理事会通过','2026-06-29','最终法规摘要列明理事会决定日期。',['p-elv-oeil']),
    participation('batteries-ec','batteries','ec','提出立法提案','2020-12-10','理事会的立法背景记录委员会提出电池法规提案。',['p-batteries-council']),
    participation('batteries-ep','batteries','ep','议会批准谈判文本','2023-06-14','理事会记录确认议会全体会议批准协议文本。',['p-batteries-council']),
    participation('batteries-council','batteries','council','理事会正式通过','2023-07-10','理事会通过基础法规，随后进入签署与公布环节。',['p-batteries-council']),
    participation('weee-ep','weee','ep','共同制定基础指令','2012-07-04','原始公报载明该指令由欧洲议会和欧盟理事会共同制定。',['p-weee-law']),
    participation('weee-council','weee','council','共同制定基础指令','2012-07-04','原始指令列明理事会为共同立法者。',['p-weee-law']),
    participation('weee-ec','weee','ec','制定数据报告实施规则','2019-12-17','委员会专题页时间线列明实施决定2019/2193，涉及数据计算、核验和报告。',['p-weee-topic']),
    participation('wfd-ep','wfd-textiles','ep','二读正式批准','2025-09-09','议会公告确认依二读程序宣布法案获通过。',['p-wfd-ep']),
    participation('wfd-council','wfd-textiles','council','参与机构间谈判','2025-02-19','理事会主席国与议会代表达成临时协议，后续仍须正式批准。',['p-wfd-agreement'])
  );
  const event = (id,law,date,status,title,description,org_ids,source_ids) => ({id:'p-event-'+id,dossier_id:law,date,status,title,description,org_ids,source_ids,checked_at});
  d.events.push(
    event('elv-ep','elv','2026-06-18','confirmed','议会正式批准','议会批准新车辆循环规则。',['ep'],['p-elv-ep']),
    event('elv-council','elv','2026-06-29','confirmed','理事会通过','最终法规摘要列明理事会的通过决定。',['council'],['p-elv-oeil']),
    event('elv-sign','elv','2026-07-08','confirmed','最终法规签署','Regulation (EU) 2026/1738。',['ep','council'],['p-elv-history']),
    event('elv-force','elv','2026-08-13','legal-date','新规生效日','生效与开始适用分开记录。',[],['p-elv-topic']),
    {...event('elv-method','elv','2028-08-31','legal-date','塑料含量核算方法制定期限','委员会须通过计算与核验实施法案。第10条的塑料申报按方法实际通过满12个月后的次月首日起算。',[],['p-elv-art-6']),checked_at:'2026-12-06'},
    {...event('elv-trade','elv','2028-09-30','legal-date','全球贸易和产业影响报告期限','委员会须评估对全球贸易、欧盟回收业和汽车业的预期影响，并向欧洲议会与理事会报告。',[],['p-elv-art-6']),checked_at:'2026-12-06'},
    {...event('elv-audit','elv','2030-08-14','legal-date','第三国回收设施条件及审计开始适用','符合附件 XIII，制造商须确保每家相关设施至少每五年按附件 XIV 接受一次独立审计。',[],['p-elv-art-6']),checked_at:'2026-12-06'},
    {...event('elv-target15','elv','2032-09-01','legal-date','新车型再生塑料最低含量15%','对自本日起获型式批准的适用新车型，按所含塑料重量计算。闭环来源至少满足目标量的20%。',[],['p-elv-art-6']),checked_at:'2026-12-06'},
    {...event('elv-review','elv','2033-12-31','legal-date','生物基塑料与轮胎再加工弹性体审查期限','委员会须审查技术发展、环境和经济表现及可获得性。若审查结果支持，可提出立法建议。',[],['p-elv-art-56']),checked_at:'2026-12-06'},
    {...event('elv-target25','elv','2036-09-01','legal-date','新车型再生塑料最低含量25%','对自本日起获型式批准的适用新车型，按所含塑料重量计算。闭环来源仍须至少满足目标量的20%。',[],['p-elv-art-6']),checked_at:'2026-12-06'},
    event('elv-apply','elv','2028-09-01','legal-date','新规开始适用','旧指令有过渡安排，具体条款应查正式文本。',[],['p-elv-topic']),
    event('batteries-proposal','batteries','2020-12-10','confirmed','委员会提出提案','提出新的电池全生命周期规则。',['ec'],['p-batteries-council']),
    event('batteries-ep','batteries','2023-06-14','confirmed','议会批准','议会全体会议批准谈判结果。',['ep'],['p-batteries-council']),
    event('batteries-council','batteries','2023-07-10','confirmed','理事会正式通过','基础法规完成通过程序。',['council'],['p-batteries-council']),
    event('batteries-force','batteries','2023-08-17','legal-date','法规生效日','具体义务另有分阶段安排。',[],['p-batteries-topic']),
    event('batteries-apply','batteries','2024-02-18','legal-date','一般适用日','不表示所有电池义务在同一天开始适用。',[],['p-batteries-topic']),
    event('batteries-delay','batteries','2025-07-18','confirmed','理事会通过尽职调查延期修订','只涉及相应义务，基础法规其他规则不因此全部延期。',['council'],['p-batteries-delay']),
    event('weee-sign','weee','2012-07-04','confirmed','基础指令签署','2012/19/EU；属于CEAP之前的既有立法。',['ep','council'],['p-weee-law']),
    event('weee-force','weee','2012-08-13','legal-date','指令生效日','后续修订及成员国实施另行追踪。',[],['p-weee-topic']),
    event('weee-implementation','weee','2019-12-17','confirmed','委员会通过数据报告实施决定','实施决定2019/2193；与基础指令的普通立法程序不同。',['ec'],['p-weee-topic']),
    event('wfd-agreement','wfd-textiles','2025-02-19','confirmed','理事会与议会达成临时协议','临时协议仍须正式批准。',['ep','council'],['p-wfd-agreement']),
    event('wfd-ep','wfd-textiles','2025-09-09','confirmed','议会二读批准','议会宣布法案获通过。',['ep'],['p-wfd-ep']),
    event('wfd-sign','wfd-textiles','2025-09-10','confirmed','修订指令签署','Directive (EU) 2025/1892。',['ep','council'],['p-wfd-law']),
    event('wfd-force','wfd-textiles','2025-10-16','confirmed','修订生效','委员会当日发布生效公告。',[],['p-wfd-force'])
  );
  const link = (policy_id,type,reason,source_ids) => ({policy_id,type,reason,source_ids});
  const waste = reason => link('wsr','framework',reason,['r-wsr-law','r-wsr-topic']);
  window.PRODUCT_DOMAINS = [
    {id:'cars',name:'汽车',keywords:['车辆','报废车辆','电动汽车','automotive','vehicles'],links:[
      link('elv','direct','车辆设计、再利用、回收及报废管理的专门规则。',['p-elv-topic','p-elv-oeil']),
      link('batteries','framework','涉及电动汽车电池、启动及点火电池；适用对象是电池。',['p-batteries-topic','p-batteries-council']),
      waste('车辆及零部件成为废物后的跨境运输，需结合废物分类判断。')
    ]},
    {id:'packaging',name:'包装',keywords:['包装废物','包装废弃物','packaging'],links:[
      link('ppwr','direct','包装设计、重复使用、回收及包装废弃物管理。',['r-ppwr-law','r-ppwr-topic']),
      waste('涉及包装废物的跨境运输；规则取决于材料、分类和目的地。')
    ]},
    {id:'batteries',name:'电池',keywords:['蓄电池','废电池','battery','batteries'],links:[
      link('batteries','direct','覆盖电池全生命周期，包括可持续性要求和废电池管理。',['p-batteries-topic']),
      waste('废电池跨境运输适用的通用框架，具体程序依废物分类判断。')
    ]},
    {id:'electronics',name:'电子产品',keywords:['电子电器','家电','手机','电器','electronics'],links:[
      link('weee','direct','电子电器废物的收集、处理与回收规则。',['p-weee-topic']),
      link('espr','framework','电子电器产品的生态设计框架；具体要求与适用时间需按产品核对。',['p-espr-scope']),
      link('batteries','framework','设备内电池的专门规则；不代表电子设备的所有部件均适用。',['p-batteries-topic','p-batteries-council']),
      waste('电子废物跨境运输；须区分二手产品与废物。')
    ]},
    {id:'textiles',name:'纺织',keywords:['纺织品','服装','服饰','鞋','textiles','clothing'],links:[
      link('wfd-textiles','direct','新增纺织品生产者责任制度；该修订也涉及食品废物。',['p-wfd-force','p-wfd-ep']),
      link('espr','framework','纺织品的生态设计框架及相关措施；工作计划不等于产品规则已全部适用。',['p-textiles','p-espr-scope']),
      waste('纺织废物的跨境运输；需结合废物认定和分类核对。')
    ]}
  ];
})();
