/* Product navigation and bilingual search share the same versioned provisions. */
(() => {
  'use strict';
  const checked = '2026-12-01';
  const domains = window.PRODUCT_DOMAINS;
  const entries = window.SEARCH_DICTIONARY.entries;
  const library = window.LEGAL_LIBRARY;
  const data = window.RESEARCH_UPDATE;
  const provisions = new Map(library.articles.map(a => [a.id, a]));
  const documents = new Map(library.documents.map(d => [d.id, d]));
  const policies = new Map(data.dossiers.map(p => [p.id, p]));
  const electronics = domains.find(d => d.id === 'electronics');
  const equipmentTerm = entries.find(t => t.id === electronics.id);
  equipmentTerm.aliases = [...new Set([equipmentTerm.zh, ...equipmentTerm.aliases,
    '电气电子设备', '电气和电子设备', '电器电子设备', '电气电子产品', '电气与电子设备', '电子电气', 'electrical and electronic products', 'electrical & electronic equipment'])];
  equipmentTerm.zh = electronics.name = '电气电子';
  equipmentTerm.checked_at = checked;
  electronics.keywords = [...new Set([...electronics.keywords.filter(k => k !== '家电'),
    equipmentTerm.en, ...equipmentTerm.aliases])];

  const WEEE = 'weee-02012L0019-20240408-';
  const ESPR = 'espr-02024R1781-20240628-';
  const WSR = 'wsr-02024R1157-20260730-art-2';
  const vehiclePanel = 'elv-32026R1738-annex-VIII';
  const vehicleRemoval = 'elv-32026R1738-art-29';
  const BATTERIES = 'batteries-02023R1542-20260813-art-1';
  const scope = ESPR + 'art-1';
  const transition = ESPR + 'art-79';
  const categories = WEEE + 'annex-III';
  const examples = WEEE + 'annex-IV';
  const panelRefs = ['annex-IV','art-12','art-13','art-5','art-7','art-15','art-24a','annex-I','annex-II'].map(k => WEEE + k);

  function sourceUrl(a) {
    return documents.get(a.document_id).html_url + '#' + a.anchor;
  }
  function term(id, zh, en, aliases, refs, note, broader = []) {
    const source_refs = refs.map(id => ({article_id:id, url:sourceUrl(provisions.get(id))}));
    const record = {id, zh, en, aliases, variants:[], category:'products', broader, narrower:[], related:[],
      checked_at:checked, mapping_status:'editorial-search-mapping', note, source_refs,
      coverage_status: id === 'wind-blades' ? 'contextual-associations' : 'attested-in-index'};
    record.preferred_provisions = source_refs.map(ref => ({article_id:ref.article_id}));
    entries.push(record);
    for (const parent of broader) entries.find(e => e.id === parent).narrower.push(id);
    return record;
  }
  function domain(t) {
    return {id:t.id, name:t.zh, keywords:[t.en, ...t.aliases], links:[]};
  }
  function link(d, policyId, type, reason, refs, sources, locator) {
    d.links.push({policy_id:policyId, type, reason, provisionRefs:refs, source_ids:sources, locator, provision_scoped:true});
    policies.get(policyId).associations.push({kind:'product', id:d.id, locator, source_ids:sources, provisionRefs:refs, checked_at:checked});
  }
  function associate(t, id, excerptContains, reason) {
    const a = provisions.get(id);
    (a.search_associations ||= []).push({term_id:t.id, field:'条文适用范围', source_url:sourceUrl(a), excerptContains, reason});
  }
  const home = term('appliances','家电','household appliances',
    ['家用电器','家用电器设备','家用电气设备','household electrical appliances','household electrical appliance','domestic electrical appliances','household appliance','home appliance','home appliances','domestic appliance','domestic appliances'],
    [categories, examples, transition], '家电是产品类别。具体器具按原文列举或适用条件关联。', ['electronics']);
  home.excluded_phrases = ['国家电子系统'];
  equipmentTerm.preferred_provisions = [WEEE+'art-2', WEEE+'art-3'].map(article_id => ({article_id}));
  equipmentTerm.source_refs.push(...equipmentTerm.preferred_provisions.map(({article_id}) => ({article_id,url:sourceUrl(provisions.get(article_id))})));
  const wind = term('wind-blades','风机叶片','wind turbine blades',
    ['风电叶片','风力发电机叶片','风电机组叶片','风力涡轮机叶片','wind turbine blade','wind-turbine blade','wind-turbine blades','wind turbine rotor blade','wind turbine rotor blades'],
    [scope, WSR], '仅关联作为实物部件上市或成为废物后跨境运输的适用范围。');
  const pv = term('photovoltaics','光伏设备','photovoltaic equipment',
    ['光伏发电设备','太阳能光伏设备','solar photovoltaic equipment','PV equipment','photovoltaics'],
    [examples, WEEE+'art-12', transition, vehiclePanel], '设备类别按条款列名的光伏板及其适用场景检索。');
  pv.query_aliases = ['PV','光伏','photovoltaic'];
  const panels = term('photovoltaic-panels','光伏板','photovoltaic panels',
    ['光伏组件','光伏面板','太阳能光伏板','photovoltaic panel','photovoltaic module','photovoltaic modules',
      'PV panel','PV panels','PV module','PV modules','solar PV panel','solar PV panels','solar photovoltaic panels','solar photovoltaic panel','photo-voltaic panels','photo-voltaic (PV) panels'],
    [examples, WEEE+'art-12', transition, vehiclePanel], '限太阳能光伏组件。', [pv.id]);
  const appliances = domain(home), blades = domain(wind), solar = domain(pv);
  domains.splice(domains.indexOf(electronics) + 1, 0, appliances);
  domains.push(blades, solar);
  solar.keywords.push(...pv.query_aliases, panels.zh, panels.en, ...panels.aliases);

  const weeeSources = ['p-weee-law','weee-financing-amendment'];
  link(appliances,'weee','listed','附件 III、IV 将家电列入设备类别，并列举冰箱、洗衣机和吸尘器等器具。',[categories,examples],['p-weee-law'],'附件 III、IV');
  link(appliances,'espr','scope','第79条的生态设计过渡安排列举吸尘器、烹饪器具和空调等产品。',[transition],['r-espr-law'],'第79(1)(a)(i)条');
  link(appliances,'batteries','component','家电配有电池时，电池本身属于本法规的适用对象。',[BATTERIES],['source-batteries-02023R1542-20260813-art-1'],'第1(3)条');
  link(blades,'espr','framework','作为实物部件上市或投入使用时，可查第1条的生态设计框架范围。叶片的具体要求须另查相应措施。',[scope],['source-espr-02024R1781-20240628-art-1'],'第1(2)条');
  link(solar,'weee','listed','附件 IV 点名光伏板。第12、13条分别规定家庭和非家庭来源废光伏板的费用承担条件。',
    panelRefs,weeeSources,'附件 IV 及第5、7、12、13、15、24a条等');
  link(solar,'espr','scope','光伏板列入第79条的生态设计过渡安排。',[transition],['r-espr-law'],'第79(1)(a)(i)条');
  const vehicleSource = 'source-'+vehiclePanel;
  const vehicleAnnex = provisions.get(vehiclePanel);
  const vehicleDoc = documents.get(vehicleAnnex.document_id);
  data.sources[vehicleSource] = {title:'报废车辆法规 · 附件 VIII C 部第19项',
    url:vehicleDoc.download_html+'#'+vehicleAnnex.anchor, publisher:'欧盟出版局', source_kind:'legal_document', checked_at:checked,
    note:'第19项列举电气电子部件，第(c)项规定车载光伏板的面积条件，拆除条件连同第29条阅读。'};
  link(electronics,'elv','component','报废车辆的拆除清单列举特定逆变器、电路板、车载光伏板和控制模块。具体条件见附件 VIII C 部第19项及第29条。',
    [vehiclePanel,vehicleRemoval],[vehicleSource],'附件 VIII C 部第19项、第29条');
  associate(equipmentTerm, vehicleRemoval, 'listed in Part C of Annex VIII', '第29条适用于附件 VIII C 部清单所列的电气电子部件。');
  link(electronics,'ppwr','review','第24(6)条要求委员会在 2032 年 2 月 12 日前评估为电子产品等的销售包装设定空隙率的可行性。',
    ['ppwr-32025R0040-art-24'],['r-ppwr-law'],'第24(6)条');
  const vehicleReason = '附件 VIII C 部第19(c)项列出面积大于 0.2 平方米的车载光伏板。拆除的适用时间与例外见第29条。';
  link(solar,'elv','component',vehicleReason,[vehiclePanel,vehicleRemoval],[vehicleSource],'附件 VIII C 部第19(c)项、第29条');
  associate(pv, vehiclePanel, 'photo-voltaic (PV) panels', vehicleReason);
  associate(pv, vehicleRemoval, 'listed in Part C of Annex VIII', vehicleReason);
  for (const [d,product] of [[appliances,'家电'],[blades,'叶片'],[solar,'光伏设备']]) {
    const reason = product+'被认定为废物，且运输符合第2条所列跨境情形时，须按该条范围和例外判断。';
    link(d,'wsr','framework',reason,[WSR],['source-wsr-02024R1157-20260730-art-2'],'第2条');
    associate(entries.find(t=>t.id===d.id), WSR, 'shipments of waste between Member States', reason);
  }
  associate(wind, scope, 'including components and intermediate products', blades.links[0].reason);
  associate(home, BATTERIES, 'incorporated into', appliances.links.find(l=>l.policy_id==='batteries').reason);
  associate(home, examples, 'Washing machines', '附件 IV 第4类列举洗衣机等家电。');
  associate(home, transition, 'vacuum cleaners', '第1款(a)(i)项列举吸尘器及烹饪器具。');
  for (const id of [...panelRefs, transition]) {
    associate(pv, id, 'photovoltaic panels', '本条所列的光伏设备是光伏板。');
  }
  for (const [id, zh, en, aliases] of [
    ['refrigerators','冰箱','refrigerators',['电冰箱','冷藏箱','refrigerator','fridge','fridges']],
    ['washing-machines','洗衣机','washing machines',['washing machine']],
    ['dishwashers','洗碗机','dish washing machines',['dish washing machine','dishwasher','dishwashers']],
    ['vacuum-cleaners','吸尘器','vacuum cleaners',['vacuum cleaner']],
    ['electric-kettles','电水壶','electric kettles',['电热水壶','electric kettle']],
    ['freezers','冷冻柜','freezers',['冰柜','家用冷冻柜','freezer']]
  ]) term(id,zh,en,aliases,[examples], 'WEEE 附件 IV 的设备名称。', [home.id]);
})();
