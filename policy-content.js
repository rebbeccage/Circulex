/* Editorial navigation is keyed to one official edition. The reader owns the original text,
   translation and paragraph IDs. Action slugs do not change when labels are edited. */
(() => {
 const ceap='ceap-52020DC0098';
 const headings={
  '1':'引言与总体方向','2':'可持续产品政策框架','2.1':'可持续产品设计','2.2':'消费者与公共采购方','2.3':'生产过程循环化',
  '3':'重点产品价值链','3.1':'电子产品与信息通信技术','3.2':'电池与车辆','3.3':'包装','3.4':'塑料','3.5':'纺织品','3.6':'建筑与建成环境','3.7':'食品、水与营养物质',
  '4':'废物预防与资源价值提升','4.1':'以废物政策促进预防与循环','4.2':'无毒环境与材料循环','4.3':'二次原材料市场','4.4':'欧盟废物出口',
  '5':'人员、地区与城市的循环转型','6':'横向支持措施','6.1':'循环经济与气候中和','6.2':'为循环转型创造经济条件','6.3':'研究、创新与数字化',
  '7':'全球循环经济合作','8':'进展监测','9':'结论与实施方向'
 };
 const ceapSections={
  '1':'委员会提出降低消费足迹、提高材料循环利用水平，并将转型与气候中和目标相衔接。',
  '5':'通过技能、社会经济、地区投资和城市合作支持劳动者及地方转型。',
  '7':'推动国际资源管理、塑料治理和贸易合作，将循环经济纳入对外政策。',
  '8':'更新监测框架，跟踪材料和消费足迹以及循环经济转型进展。',
  '9':'委员会邀请欧盟机构、成员国和利益相关方共同推进并落实行动计划。'
 };
 // Distinctive opening words bind editorial titles to actual source rows, not ordinal positions.
 const actionAnnotations=[
  ['sustainable-products','2.1','提出可持续产品政策立法倡议','Legislative proposal for a sustainable product','espr-32024R1781-lex-recital-2'],
  ['consumers','2.2','提出赋能消费者参与绿色转型的立法建议','Legislative proposal empowering consumers'],
  ['right-to-repair','2.2','通过立法及非立法措施建立维修权','Legislative and non-legislative'],
  ['green-claims','2.2','提出绿色声明举证立法建议','Legislative proposal on substantiating'],
  ['green-procurement','2.2','设定行业绿色公共采购标准和目标，分步引入强制报告','Mandatory Green Public Procurement'],
  ['industrial-emissions','2.3','审查工业排放指令，将循环实践纳入最佳可行技术参考文件','Review of the Industrial Emissions'],
  ['industrial-symbiosis','2.3','推出行业主导的工业共生报告与认证制度','Launch of an industry-led'],
  ['electronics','3.1','推进循环电子产品、通用充电器及旧设备交回激励','Circular Electronics Initiative'],
  ['rohs','3.1','审查电子电气有害物质限制规则，厘清与 REACH 和生态设计要求的关系','Review of the Directive on the restriction'],
  ['batteries','3.2','提出新的电池监管框架','Proposal for a new regulatory framework for batteries','batteries-32023R1542-lex-recital-9'],
  ['vehicles','3.2','审查报废车辆规则','Review of the rules on end-of-life vehicles','elv-32026R1738-lex-recital-2'],
  ['waste-oils','3.2','审查废油妥善处理规则','Review of the rules on proper treatment of waste oils'],
  ['packaging','3.3','审查包装基本要求，减少过度包装和包装废物','Review to reinforce the essential requirements for packaging','ppwr-32025R0040-lex-recital-5'],
  ['plastic-content','3.4','为重点产品制定再生塑料含量要求与塑料废物减量措施','Mandatory requirements on recycled plastic content'],
  ['microplastics','3.4','限制有意添加的微塑料，减少意外释放','Restriction of intentionally added microplastics'],
  ['bioplastics','3.4','制定生物基塑料及可生物降解或可堆肥塑料政策框架','Policy framework for bio-based plastics'],
  ['textiles','3.5','制定欧盟纺织品战略','EU Strategy for Textiles'],
  ['buildings','3.6','制定可持续建成环境战略','Strategy for a Sustainable Built Environment'],
  ['food-service','3.7','推动餐饮服务用可重复使用产品替代一次性包装和餐具','Initiative to substitute single-use'],
  ['waste-prevention','4.1','为特定废物流设定减量目标并采取废物预防措施','Waste reduction targets'],
  ['separate-collection','4.1','统一分类收集模式与辅助分类标识','EU-wide harmonised model'],
  ['substances','4.2','制定追踪并减少再生材料及制品中关注物质的方法','Methodologies to track'],
  ['substance-information','4.2','协调关注物质信息系统','Harmonised information systems'],
  ['end-of-waste','4.3','研究制定更多欧盟废物终止与副产品判定标准','Scoping the development'],
  ['waste-shipments','4.4','修订废物运输规则','Revision of the rules on waste shipments'],
  ['skills','5','通过技能议程、社会经济行动计划、技能契约及欧洲社会基金支持转型','Supporting the circular economy transition through the Skills'],
  ['regions','5','以凝聚政策资金、公正转型机制和城市倡议支持转型','Supporting the circular economy transition through Cohesion'],
  ['climate','6.1','改进测量、建模和政策工具，识别循环经济与气候减缓及适应的协同作用','Improving measurement'],
  ['carbon-removals','6.1','建立碳移除认证监管框架','Regulatory framework for the certification'],
  ['state-aid','6.2','将循环经济目标纳入环境与能源国家援助指南修订','Reflecting circular economy objectives'],
  ['corporate-reporting','6.2','将循环目标纳入非财务报告、可持续公司治理和环境核算','Mainstreaming circular economy objectives in the context'],
  ['global-plastics','7','推动达成全球塑料协议','Leading efforts towards reaching'],
  ['global-alliance','7','倡议建立全球循环经济联盟，启动自然资源管理国际协议讨论','Proposing a Global Circular Economy Alliance'],
  ['external-policy','7','将循环目标纳入贸易协定、多边进程及欧盟对外政策融资','Mainstreaming circular economy objectives in free trade'],
  ['monitoring','8','更新循环经济监测框架，增设资源使用、消费足迹和材料足迹指标','Updating the Circular Economy Monitoring Framework']
 ];
 const strategyEditions={
   [ceap]:{headings,summaries:ceapSections,actions:actionAnnotations,annexId:'ceap-52020DC0098-lex-annex-annex'}
 };
 const units=window.LEGAL_LIBRARY.articles,docs=new Map(window.LEGAL_LIBRARY.documents.map(d=>[d.id,d]));
 const byId=new Map(units.map(a=>[a.id,a]));
 const mode=p=>['communication','roadmap','strategy','action_plan'].includes(p.document_type)?'strategy':
   ['proposal','legislative_proposal'].includes(p.document_type)||p.legal_status==='proposed'?'proposal':
   p.document_type==='initiative'?'initiative':p.document_type?.startsWith('amending')?'amendment':
   p.document_type?.startsWith('implementing')?'implementing':p.document_type?.startsWith('delegated')?'delegated':'law';
 function item(a,contentType,key,titleZh,more={}){
   const doc=docs.get(a.document_id);
   return {policyId:doc.policy_id,versionId:doc.id,contentId:doc.id+'/'+key,contentType,titleZh,titleEn:a.title,
     sourceLocator:{articleId:a.id},relatedProvisionIds:[a.id],sourceRefs:[a.source_html||doc.html_url],...more};
 }
 const directions=[],actions=[];
 for(const a of units.filter(a=>a.kind==='section')){
   const reviewed=strategyEditions[a.document_id];
   const title=reviewed?.headings[a.number]||window.BilingualReader.get(a)?.titleZh||a.title;
   directions.push(item(a,'policy_priority','section-'+a.number,title,{number:a.number,summaryZh:reviewed?.summaries[a.number]||'',verificationStatus:reviewed?'source_checked':'source_title'}));
 }
 for(const [version,edition] of Object.entries(strategyEditions)){
   const annex=byId.get(edition.annexId);
   if(!annex||annex.document_id!==version)continue;
   const paragraphs=window.BilingualReader.paragraphs(annex);
   for(const [slug,section,titleZh,opening,followup] of edition.actions){
     const i=paragraphs.findIndex(p=>p.startsWith(opening)),row=paragraphs[i];
     const time=row?.match(/\s+(as of \d{4}|\d{4}(?:\/\d{4})?)$/i);
     if(!time)continue;
     const direction=directions.find(d=>d.versionId===version&&d.number===section);
     const next=followup&&units.find(a=>a.id===followup),nextDoc=next&&docs.get(next.document_id);
     actions.push(item(annex,'planned_action','action-'+slug,titleZh,{section,titleEn:row.slice(0,time.index),plannedDate:time[1],summaryZh:titleZh,
       sourceLocator:{articleId:annex.id,paragraphIndex:i},relatedProvisionIds:[annex.id,direction?.sourceLocator.articleId].filter(Boolean),
       relatedPolicyIds:nextDoc?[nextDoc.policy_id]:[],progress:nextDoc?{policyId:nextDoc.policy_id,articleId:next.id,source:nextDoc.html_url,publishedAt:nextDoc.version?.match(/^(\d{4}-\d{2}-\d{2}) 公报原文$/)?.[1],relationship:'strategic_follow_up'}:null,
       verificationStatus:'source_checked'}));
   }
 }
 const publicRows=id=>window.REQUIREMENTS_DATA.requirements.filter(r=>r.policyId===id&&window.REQUIREMENTS_DATA.publishable(r));
 const instruments={
   'wfd-textiles-32025L1892':{label:'修订《废物框架指令》2008/98/EC',id:'wfd-textiles-32025L1892-lex-article-1'},
   'supd-recycled-content-32026D1425':{label:'实施一次性塑料指令的再生塑料含量核算和报告要求',id:'supd-recycled-content-32026D1425-recital-1'}
 };
 // Preserve the legal identity and effect recorded by the source editor.
 function requirementItem(r,profile){
   const refs=r.provisionRefs.length?r.provisionRefs:r.readingRefs||[];
   const type=profile==='proposal'?'proposed_requirement':profile==='amendment'?'amendment':
     profile==='implementing'?'implementing_measure':r.legalNature==='框架规定'?'framework_provision':
     r.legalNature==='欧委会立法或评估任务'?'institutional_task':'legal_obligation';
   return {policyId:r.policyId,contentId:r.id,versionId:r.documentId||r.sourceRefs[0]?.documentId,
     contentType:type,titleZh:r.titleZh,summaryZh:r.summaryZh,relatedProvisionIds:refs,sourceRefs:r.sourceRefs,
     applicationDates:r.applicationDates,legalNature:r.legalNature,verificationStatus:r.verificationStatus,
     sourceLocator:{articleId:refs[0],readingVersionId:byId.get(refs[0])?.document_id,paragraphIndex:r.paragraphIndex??r.readingParagraphIndex,url:r.sourceRefs[0]?.url}};
 }
 function forPolicy(p){
   const profile=mode(p);
   const document=[...docs.values()].find(d=>d.policy_id===p.id&&d.celex===p.celex);
   const instrument=instruments[document?.id],allRequirements=publicRows(p.id);
   const requirements=allRequirements.filter(r=>r.overviewFeatured!==false),supporting=allRequirements.filter(r=>r.overviewFeatured===false);
   const objectives=(window.PolicyTargets?.items||[]).filter(t=>t.policyId===p.id);
   const priorities=directions.filter(d=>d.policyId===p.id),planned=actions.filter(a=>a.policyId===p.id);
   const items=[...priorities,...planned,...allRequirements.map(r=>requirementItem(r,profile)),...objectives.map(t=>({
     contentId:t.id,policyId:p.id,versionId:t.documentId,titleZh:t.name,contentType:profile==='strategy'?'strategic_objective':'legal_target',
     sourceLocator:{articleId:t.articleId,paragraphIndex:t.paragraph},relatedProvisionIds:[t.articleId],sourceRefs:[t.source]
   }))];
   return {profile,items,instrument:instrument&&byId.has(instrument.id)?instrument:null,directions:priorities,actions:planned,requirements,supporting,objectives,technicalAnnexes:units.filter(a=>{
       const d=docs.get(a.document_id);
       return a.kind==='annex'&&d?.policy_id===p.id&&(/修订文件/.test(d.kind)||
         ['implementing','amendment','delegated'].includes(profile)&&d.celex.replace(/^0(\d{4}[A-Z]+\d{4})-\d{8}$/,'3$1')===p.celex);
     })};
 }
 window.PolicyContent=Object.freeze({mode,forPolicy,actions,directions});
})();
