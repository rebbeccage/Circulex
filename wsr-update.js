/* WSR retrieval additions, verified against official 02024R1157-20260730 and Commission references on 2026-11-30.
   Stable policy/provision IDs and original/translated text are unchanged. */
(()=>{'use strict';
 const D=window.RESEARCH_UPDATE,L=window.LEGAL_LIBRARY,V=window.SEARCH_DICTIONARY,p=D.dossiers.find(x=>x.id==='wsr'),checked_at='2026-11-30';
 window.CATALOG_REVIEW.policy_as_of={...window.CATALOG_REVIEW.policy_as_of,wsr:checked_at};
 if(!p||!L||!V)throw Error('WSR update requires existing catalogue and provision index');
 p.aliases=[...new Set([...(p.aliases||[]),'废物运输条例','欧盟废物运输条例','废弃物运输条例','废物跨境运输条例','Waste Shipment Regulation','Waste Shipments Regulation','WSR','2024/1157','(EU) 2024/1157','32024R1157'])];
 p.description='规范废物在欧盟境内及进出口、过境运输。2024-05-20生效，2026-05-21起多数规定适用；向不适用OECD决定国家出口塑料废物的禁令自2026-11-21适用，多数新出口规则自2027-05-21适用。';
 p.status='已生效 · 出口规则分阶段适用';p.checked_at=checked_at;
 p.publication={...p.publication,last_checked_at:checked_at,review_scope:'复核已收录的2026-07-30合并版86条正文、检索映射及塑料出口适用日期；未穷尽附件、后续修订与最终接收国名单。',update_assessment:{...p.publication.update_assessment,next_review_at:'2026-12-30'}};
 const doc=L.documents.find(d=>d.policy_id==='wsr');doc.checked_at=checked_at;
 const sources={
  'wsr-official-text-review':{title:'WSR 官方英文合并文本 · 2026-07-30',url:doc.download_html,publisher:'Publications Office / EUR-Lex',source_kind:'legal_document',checked_at,note:'复核86条正文，保留原有条文与译文。序言及其他附件未新增索引；合并文本是阅读工具，法律效力以公报为准。',access:{status:'accessible',checked_at,method:'重新下载官方HTML并核对86条正文；SHA-256见本地核对记录',evidence:'CELEX 02024R1157-20260730 · Articles 1–86'}},
  'wsr-plastic-exports':{title:'欧盟委员会 · 塑料废物运输与出口规则',url:'https://environment.ec.europa.eu/topics/waste-and-recycling/waste-shipments/plastic-waste-shipments_en',publisher:'European Commission / DG ENV',source_kind:'official_reference',checked_at,note:'分别说明OECD与非OECD目的地、2026-11-21禁令和2027-05-21设施审计要求。'},
  'wsr-country-list-draft':{title:'欧盟委员会 · 非OECD接收国名单草案公告',url:'https://environment.ec.europa.eu/news/commission-publishes-draft-list-countries-authorised-import-eu-waste-2026-09-18_en',publisher:'European Commission / DG ENV',source_kind:'official_reference',published_at:'2026-09-18',checked_at,note:'仅证明公布名单草案及咨询，不作为最终授权名单；本轮未核定最终名单。'}
 };
 Object.assign(D.sources,sources);p.primary_source_ids=[...new Set([...p.primary_source_ids,'wsr-official-text-review'])];p.source_ids=[...new Set([...p.source_ids,...Object.keys(sources)])];
 const plastic=D.events.find(e=>e.id==='r-e-wsr-plastic');Object.assign(plastic,{status:'confirmed',description:'Article 39(1)(d) 与86(3)(c)：不适用OECD决定国家的B3011塑料废物出口禁令开始适用；危险及其他塑料废物另受相应禁令约束。',checked_at,source_ids:[...new Set([...plastic.source_ids,'wsr-plastic-exports'])]});
 if(!D.events.some(e=>e.id==='wsr-event-country-list-draft'))D.events.push({id:'wsr-event-country-list-draft',dossier_id:'wsr',date:'2026-09-18',status:'confirmed',title:'委员会公布接收国名单草案',description:'属于公开咨询草案，不是最终获准国家或品类名单。',org_ids:['ec'],source_ids:['wsr-country-list-draft'],checked_at});
 const url=n=>doc.html_url+'#art_'+n;
 const add=(id,zh,en,aliases,numbers,extra={})=>{
  if(V.entries.some(e=>e.id===id))throw Error('Duplicate WSR term '+id);
  V.entries.push({id,zh,en,aliases,variants:[],category:'waste-management',broader:[],narrower:[],related:[],checked_at,mapping_status:'editorial-search-mapping',note:'中英文检索辅助表达，非官方中文定义；原文直接、术语映射与主题关联分别标记。',source_refs:numbers.map(n=>({article_id:doc.id+'-art-'+n,url:url(n)})),coverage_status:'attested-in-index',...extra});
 };
 add('wsr-policy-title','废物运输条例','Waste Shipments Regulation',['废物运输法规','欧盟废物运输条例','欧盟废物运输法规','废弃物运输条例','废物跨境运输条例','Waste Shipment Regulation','WSR'],['1']);
 add('waste-shipment','废物运输','shipment of waste',['废弃物运输','废物跨境运输','跨境废物运输','跨境转移废物','waste shipments','shipments of waste','waste shipment','transboundary movements of wastes'],['1','2','3']);
 add('waste-export','废物出口','exports of waste',['废弃物出口','出口废物','waste exports','export of waste'],['37','39','40','44','46']);
 add('non-oecd-destination','非OECD国家','countries to which the OECD Decision does not apply',['非 OECD 国家','非经合组织国家','非经合组织成员国','non-OECD countries','non OECD countries'],['39','40','41','42']);
 add('waste-export-ban','废物出口限制','prohibition of exports',['废物出口禁令','废弃物出口限制','waste export restrictions','waste export ban','waste export bans'],['37','39','40']);
 add('plastic-waste-export-ban','废塑料出口禁令','plastic waste export ban',['塑料废物出口禁令','废塑料出口限制','plastic waste export restrictions'],['39','86']);
 add('green-listed-waste','绿色清单废物','green-listed waste',['绿名单废物','green listed waste','green-listed wastes','green-list waste'],['4','40']);
 add('prior-notification-consent','事先书面通知和同意','prior written notification and consent',['事先通知和同意','事先通知与同意','事先知情同意','prior notification and consent','prior informed consent','PIC'],['4','5','9','44'],{note:'PIC作为通知同意程序的检索入口；本条例准确表述为prior written notification and consent，具体程序以条文为准。'});
 add('waste-facility-audit','境外设施审计','audit',['回收设施审计','境外回收厂审核','独立环保审核','境外回收设施审计','independent audits','independent audit','audits'],['46'],{preferred_provisions:[{article_id:doc.id+'-art-46'}],note:'此处audit为检索词，命中其他政策审计条款不表示适用同一审计制度。'});
 add('waste-authorised-country-list','废物接收国名单','list of countries to which exports are authorised',['接收国名单','非OECD接收国名单','废物出口白名单','authorised country list','authorized country list'],['41','42','43']);
 const annotate=(number,term_id,source_id,excerptContains,reason)=>{
  const a=L.articles.find(a=>a.id===doc.id+'-art-'+number);if(!a.text.includes(excerptContains))throw Error('Unlocated WSR annotation');
  a.search_associations=[...(a.search_associations||[]),{term_id,source_ids:[source_id],source_url:D.sources[source_id].url,locator:'Article '+number,excerptContains,reason,checked_at}];
 };
 annotate('39','plastic-waste-export-ban','wsr-plastic-exports','1. Exports','第39(1)(d)条禁止向不适用OECD决定国家出口B3011塑料废物；其他禁运类别见同款。');
 annotate('86','plastic-waste-export-ban','wsr-plastic-exports','3. However','第86(3)(c)条规定第39(1)(d)条自2026-11-21适用。');
 annotate('4','green-listed-waste','r-wsr-topic','4. Shipments','绿色清单是检索辅助称呼；第4(4)条规定所列附件非危险废物回收运输的一般信息程序及条件。');
 annotate('40','green-listed-waste','r-wsr-topic','1. Exports','第40条规定向不适用OECD决定国家出口非危险废物的禁令和例外。');
 V.checked_at=checked_at;
})();
