/* Legislative history. Each attributed action has its own documentary basis.
   The target identifies a specific edition in the existing provision library. */
window.ActorContributions=(()=>{
  'use strict';
  const eur=id=>'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:'+id;
  const sources={
    elvLead:['2023/0284(COD) · 提案牵头部门','https://eur-lex.europa.eu/procedure/EN/2023_284'],
    esprLead:['2022/0095(COD) · 提案牵头部门','https://eur-lex.europa.eu/procedure/EN/2022_95'],
    wsrLead:['2021/0367(COD) · 提案牵头部门','https://eur-lex.europa.eu/procedure/EN/2021_367'],
    supdLead:['2018/0172(COD) · 提案牵头部门','https://eur-lex.europa.eu/procedure/EN/2018_172'],
    batteriesLead:['2025/0129(COD) · 修订提案牵头部门','https://eur-lex.europa.eu/procedure/EN/2025_129'],
    ppwrLead:['委员会程序档案 · Leading service','https://eur-lex.europa.eu/procedure/EN/2022_396'],
    ppwrProposal:['COM(2022) 677 · 提案第21条第1款',eur('52022PC0677')],
    ppwrCommittee:['ENVI · 2023-10-24 委员会表决','https://www.europarl.europa.eu/news/en/press-room/20231023IPR08128/packaging-new-eu-rules-to-reduce-reuse-and-recycle'],
    ppwrParliament:['议会全会 · 修正案79','https://eur-lex.europa.eu/eli/C/2024/4250/oj/eng'],
    ppwrMandate:['ST 16946/23 · 第44条第3款(a)，第195页','https://data.consilium.europa.eu/doc/document/ST-16946-2023-INIT/en/pdf#page=195'],
    ppwrCouncil:['理事会 · 2023-12-18 谈判立场','https://www.consilium.europa.eu/en/press/press-releases/2023/12/18/packaging-and-packaging-waste-council-adopts-its-negotiating-position-on-new-rules-for-more-sustainable-packaging-in-the-eu/'],
    ppwrOpinion:['经社委员会意见 · 第1.8点',eur('52022AE6037')],
    elvProposal:['COM(2023) 451 · 提案第6条第1款',eur('52023PC0451')],
    elvCommittees:['ENVI、IMCO · 联合审议记录','https://www.europarl.europa.eu/legislative-train/theme-environment-climate-and-food-safety-envi/file-revision-of-eu-rules-on-end-of-life-vehicles-and-type-approval-of-motor-vehicles'],
    elvCompromise:['议会折中修正案6 · 第30页','https://www.europarl.europa.eu/meetdocs/2024_2029/plmrep/COMMITTEES/ENVI/DV/2025/07-07/FINALConsolidatedCAs1-28_EN.pdf#page=30'],
    esprProposal:['COM(2022) 142 · 提案第8条',eur('52022PC0142')],
    wsrProposal:['COM(2021) 709 · 提案第43条',eur('52021PC0709')],
    batteriesProposal:['COM(2025) 258 · 修订提案第1条',eur('52025PC0258')],
    batteriesAct:['(EU) 2025/1561 · 第1条(a)','https://eur-lex.europa.eu/eli/reg/2025/1561/oj/eng'],
    weeeAct:['(EU) 2024/884 · 第1条','https://eur-lex.europa.eu/eli/dir/2024/884/oj/eng'],
    wfdAct:['(EU) 2025/1892 · 第1条','https://eur-lex.europa.eu/eli/dir/2025/1892/oj/eng'],
    supdProposal:['COM(2018) 340 · 提案第6条第1款',eur('52018PC0340')],
    bottlesAct:['委员会实施决定 (EU) 2026/1425 · 第2条','https://eur-lex.europa.eu/eli/dec_impl/2026/1425/oj/eng'],
    plasticsAct:['委员会法规 (EU) 10/2011 · 第5条','https://eur-lex.europa.eu/eli/reg/2011/10/oj/eng'],
    recyclingAct:['委员会法规 (EU) 2022/1616 · 第3条','https://eur-lex.europa.eu/eli/reg/2022/1616/oj/eng']
  };
  // A leading service is named for a proposal, not as the author of each clause.
  const leads={
    ppwr:['env','ppwrLead','包装法规提案'],elv:['env','elvLead','报废车辆法规提案'],
    espr:['env','esprLead','可持续产品生态设计法规提案'],wsr:['env','wsrLead','废物运输法规提案'],
    supd:['env','supdLead','一次性塑料指令提案'],batteries:['grow','batteriesLead','2025 年尽职调查延期修订案']
  };
  const leadFor=(policyId,org)=>leads[policyId]?.[0]===org?leads[policyId]:null;
  const sourceDates={
    ppwrProposal:'2022-11-30',ppwrParliament:'2023-11-22',ppwrCommittee:'2023-10-24',
    ppwrMandate:'2023-12-18',ppwrCouncil:'2023-12-18',ppwrOpinion:'2023-04-27',elvProposal:'2023-07-13',
    elvCompromise:'2025-07-07',esprProposal:'2022-03-30',wsrProposal:'2021-11-17',
    batteriesProposal:'2025-05-21',batteriesAct:'2025-07-18',weeeAct:'2024-03-13',
    wfdAct:'2025-09-10',supdProposal:'2018-05-28',bottlesAct:'2026-06-30',
    plasticsAct:'2011-01-14',recyclingAct:'2022-09-15'
  };
  const action=(orgs,stage,text,...refs)=>({orgs,stage,text,refs});
  const rows=[
    ['ppwr-space','ppwr-32025R0040-art-24',1,'包装空隙率','最终上限为 50%，适用于填充组合、运输或电商包装的经营者。2030-01-01 与计算方法实施法案生效后满三年，取较晚者。第5款豁免用销售包装开展电商配送以及再使用系统内的可重复使用包装。',[
      action(['ec'],'提出条文','委员会在提案第21条第1款提出 40% 上限，义务指向向最终分销商或最终用户供货的经营者。','ppwrProposal')]],
    ['ppwr-pfas','ppwr-32025R0040-art-5',5,'食品接触包装中的 PFAS','自 2026-08-12 起，食品接触包装达到任一限值即限制投放：靶向检测单项 25 ppb、合计 250 ppb（两者均不计聚合物），或全部 PFAS 合计 50 ppm（含聚合物）。终稿以浓度判定。测量条件和其他欧盟禁令见该款。',[
      action(['envi'],'委员会审议','议会环境委员会通过的报告主张禁止在食品接触包装中故意添加 PFAS。','ppwrCommittee'),
      action(['ep'],'全会修正','议会全会通过修正案79，建议在提案第5条新增第2a款，禁止投放含故意添加 PFAS 的食品接触包装。','ppwrParliament')]],
    ['ppwr-deposits','ppwr-32025R0040-art-50',5,'押金返还制度的豁免','最终第5款将门槛定为 2026 年按重量单独收集率至少 80%，并要求成员国在 2028-01-01 前通知委员会并提交达到 90% 的实施计划。',[
      action(['council'],'谈判立场','理事会在一般立场第44条第3款(a)主张，成员国在 2026 年相关饮料容器单独收集率超过 78% 时，可以申请豁免设立押金返还制度。','ppwrMandate','ppwrCouncil')]],
    ['ppwr-materials','ppwr-32025R0040-art-7',1,'再生材料最低含量','第7条第1款针对塑料部分，按包装类型区分目标；起算取 2030-01-01 或第8款实施法案生效满三年中的较晚日期。',[
      action(['eesc'],'咨询意见','经社委员会建议只对能借此提高再生材料使用量的特定材料设强制目标。','ppwrOpinion')]],
    ['elv-content','elv-32026R1738-art-6',1,'新车型的再生塑料','最终文本分两步：2032-09-01 起获型式批准的新车型至少 15%，2036-09-01 起至少 25%。计算范围还受第3、4款限定。',[
      action(['ec'],'提出条文','委员会在第6条草案中，拟在生效满72个月后的指定起算日，一步要求消费后再生塑料达到 25%。','elvProposal'),
      action(['envi','ep-imco'],'联合审议','环境委员会与内部市场委员会联合审议第6条，支持首阶段 20% 的方案。该数字属于议会委员会阶段。','elvCommittees','elvCompromise')]],
    ['espr-passport','espr-02024R1781-20240628-art-9',1,'数字产品护照','终稿第9条保留护照要求。具体产品上市或投入使用所需护照取决于适用的授权法案，并须符合第10、11条。',[
      action(['ec'],'提出条文','委员会在提案第8条写入产品护照，将提供护照与产品投放市场或投入使用相联系。','esprProposal')]],
    ['wsr-audit','wsr-02024R1157-20260730-art-46',3,'出口前审计境外接收设施','终稿第46条第3款要求拟出口废物的通知人或安排运输者确保接收设施经过审计，并规定第三方的独立性和专业资格。',[
      action(['ec'],'提出条文','委员会在提案第43条提出境外接收设施审计要求，规定由具备资质的独立第三方实施。','wsrProposal')]],
    ['battery-delay','batteries-02023R1542-20260813-art-48',1,'电池尽职调查延期','修订后的第48条第1款将适用的经营者开始履行所列尽职调查义务的日期改为 2027-08-18。',[
      action(['ec'],'提出修订','委员会在 2025 年修订提案中建议将 2025-08-18 延后两年。','batteriesProposal'),
      action(['ep','council'],'共同通过修订','议会和理事会共同通过 (EU) 2025/1561，第1条(a)直接替换第48条第1款的日期。','batteriesAct')]],
    ['weee-pv','weee-02012L0019-20240408-art-12',1,'家用光伏板废弃物的费用','第12条第1款(b)以光伏板投放市场的时间划界：自 2012-08-13 起投放的光伏板纳入该款生产者出资范围。',[
      action(['ep','council'],'共同通过修订','议会和理事会在 2024 年修订指令中重写了第12条第1款，单列光伏板的日期门槛。','weeeAct')]],
    ['wfd-food','wfd-textiles-02008L0098-20251016-art-9a',4,'食品废弃物减量目标','到 2030-12-31，加工和制造环节总量减少 10%，零售、其他食品分销、餐饮和家庭合计人均减少 30%。一般基准为 2021—2023 年平均，替代基准条件见第5款。',[
      action(['ep','council'],'共同通过修订','议会和理事会通过 (EU) 2025/1892，在废物框架指令中增设第9a条，向成员国分环节设定减量目标。','wfdAct')]],
    ['supd-caps','supd-02019L0904-20260812-art-6',1,'饮料容器的连体盖','第6条第1款要求附件C所列产品的塑料盖在预期使用期间保持与容器连接。第2款另行处理带塑料密封件的金属盖。',[
      action(['ec'],'提出条文','委员会第6条草案提出连体盖设计要求，拟涵盖盖子中塑料占显著部分的情形。','supdProposal')]],
    ['supd-method','supd-recycled-content-02026D1425-20260703-art-2',1,'PET 瓶再生塑料占比','按成员国、按年计算，用投放该国市场的 PET 瓶中再生塑料重量除以这些瓶中的塑料总重量，以百分比表示。',[
      action(['ec'],'制定实施规则','委员会通过实施决定，在第2条第1款规定统一的 PET 瓶计算方法。','bottlesAct')]],
    ['fcm-list','fcm-plastics-02011R0010-20260714-art-5',1,'食品接触塑料的授权物质清单','第5条第1款确立附件 I 授权清单，第6条另列例外。所链阅读版为 2026-07-14；10 月修订的物质清单另见本案官方文件。',[
      action(['ec'],'制定法规','委员会在 (EU) 10/2011 第5条确立授权清单制度。','plasticsAct')]],
    ['fcm-tech','fcm-recycled-plastics-02022R1616-20251203-art-3',1,'食品接触再生塑料的适用技术','第3条第1款要求技术能够使再生制品符合 (EC) 1935/2004 第3条，并确保微生物安全。此处对照 2025-12-03 阅读版；2026 年修订另见官方文件。',[
      action(['ec'],'制定法规','委员会在 (EU) 2022/1616 第3条规定回收技术被认定适用的条件。','recyclingAct')]]
  ];
  const articles=new Map(window.LEGAL_LIBRARY.articles.map(a=>[a.id,a]));
  const documents=new Map(window.LEGAL_LIBRARY.documents.map(d=>[d.id,d]));
  const records=rows.map(([id,articleId,paragraph,title,outcome,actions])=>{
    const a=articles.get(articleId),d=documents.get(a?.document_id);
    if(!d)throw Error('机构证据缺少条文 '+id);
    const at=a.text.split(/\n\s*\n/).filter(s=>s.trim()).findIndex(s=>s.trimStart().startsWith(paragraph+'. '));
    return {id,policyId:d.policy_id,articleId,articleNumber:a.number,paragraph,paragraphIndex:at,
      edition:d.version,url:(a.source_html||d.html_url).split('#')[0]+'#'+a.anchor,title,outcome,actions};
  });
  const forOrg=(policyId,org)=>records.filter(r=>r.policyId===policyId).flatMap(r=>r.actions.filter(a=>a.orgs.includes(org)).map(a=>({...r,action:a})));
  function roleFor(policyId,org){
    if(leadFor(policyId,org))return '主牵头制定 · '+leads[policyId][2];
    return [...new Set(forOrg(policyId,org).map(r=>r.action.stage))].join('、');
  }
  function finding(r){
    if(['制定实施规则','制定法规','共同通过修订'].includes(r.action.stage))return '正式通过记录';
    if(r.action.stage==='咨询意见')return '现有文件能确认咨询意见，未证明最终比例取自该意见。';
    if(r.id==='ppwr-space')return '终稿更改了上限。现有记录未指明由谁决定改为 50%。';
    if(r.id==='ppwr-pfas')return '终稿采用浓度限值，未原样采纳故意添加的判断标准。';
    if(r.id==='ppwr-deposits'||r.id==='elv-content')return '终稿所定比例与该阶段文本不同。';
    return '可核对提案和终稿。现有记录未证明具体措辞由单一机构决定。';
  }
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link=(url,text)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(text)+' ↗</a>';
  const loc=r=>'第'+r.articleNumber+'条第'+r.paragraph+'款';
  function card(r,{local=true,inspector=false}={}){
    const a=r.action, label=loc(r);
    if(inspector){
      const dates=[...new Set(a.refs.map(id=>sourceDates[id]).filter(Boolean))];
      return '<article class="actor-contribution" data-contribution="'+esc(r.id)+'"><h5><button type="button" class="text-button" data-impact-jump="true" data-read-article="'+esc(r.articleId)+'" data-paragraph="'+r.paragraphIndex+'">'+esc(label)+'</button> · '+esc(r.title)+'</h5>'+
        '<details><summary>'+esc(a.stage)+'与终稿</summary><dl><dt>'+esc([a.stage,...dates].join(' · '))+'</dt><dd>'+esc(a.text)+'</dd><dt>最终条文 · '+esc(label)+'</dt><dd>'+esc(r.outcome)+'</dd></dl><p class="org-limit">'+esc(finding(r))+'</p></details></article>';
    }
    return '<article class="actor-contribution" data-contribution="'+esc(r.id)+'"><h5>'+
      (local?'<button type="button" class="text-button" data-impact-jump="true" data-read-article="'+esc(r.articleId)+'"'+(r.paragraphIndex>=0?' data-paragraph="'+r.paragraphIndex+'"':'')+'>'+esc(label)+' ↗</button>':link(r.url,label))+' '+esc(r.title)+'</h5>'+
      '<dl><dt>'+esc(a.stage)+'</dt><dd>'+esc(a.text)+'</dd><dt>最终条文</dt><dd>'+esc(r.outcome)+'</dd></dl>'+
      '<details><summary>对照原文</summary>'+a.refs.map(id=>link(sources[id][1],sources[id][0])).join('')+link(r.url,'最终条文 · '+r.edition+' · '+label)+'</details></article>';
  }
  function policyAction(policyId,orgId,{links=true}={}){
    const sources=window.RESEARCH_UPDATE.sources;
    if(policyId==='ceap-2020'&&orgId==='ec'){
      return '<p>委员会在行动计划第3.3节提出审查包装规则，重点包括减少过度包装、提高再使用和可回收性。这是后续立法的政策方向。</p>'+(links?link(sources['r-ceap-communication'].url,'COM(2020) 98 · 第3.3节'):'');
    }
    if(policyId==='cea'&&['ec','env'].includes(orgId)){
      const activity=orgId==='env'?'环境总司发布了公众咨询与高层对话记录。现有资料未指明其起草了哪一条。':'委员会于2025-08-01启动公众咨询，为影响评估征集意见。本库尚无可与其逐条对照的定稿。';
      if(!links)return '<p>'+activity+'</p>';
      return '<p>'+activity+'</p>'+link(sources['r-cea-consultation'].url,'2025-08-01 公众咨询')+(orgId==='env'?' '+link(sources['r-cea-dialogue'].url,'2026-04-30 高层对话'):'');
    }
    return '';
  }
  function boundary(state,policyId){
    if(state==='declined')return '该机构决定不出具意见。';
    if(state==='unknown')return '未找到参与的公开证据';
    if(state==='review')return '现有资料不足以确认本案角色。';
    if(policyId==='ceap-2020')return '这是委员会行动计划。相关记录按政策行动核对。';
    if(policyId==='cea'||state==='planned')return '本库仅收录倡议或咨询记录，尚无可对照的最终条文。';
    return '案卷记录了该机构的程序角色。尚未找到可归于该机构的具体条文修改。';
  }
  function exportRows(policyId){
    return records.filter(r=>r.policyId===policyId).flatMap(r=>r.actions.flatMap(a=>a.orgs.map(orgId=>({
      id:r.id,orgId,policyId,articleId:r.articleId,location:loc(r),stage:a.stage,action:a.text,outcome:r.outcome,
      sources:a.refs.map(id=>({title:sources[id][0],url:sources[id][1],date:sourceDates[id]||null})),attribution:finding({...r,action:a}),officialUrl:r.url,edition:r.edition
    }))));
  }
  function articleLinks(articleId,at=null){
    const links=new Map();
    for(const r of records.filter(r=>r.articleId===articleId&&(at===null||at===r.paragraphIndex))){
      for(const a of r.actions)for(const id of a.orgs){
        const code=window.ATLAS.organisations.find(o=>o.id===id)?.code||({envi:'ENVI','ep-imco':'IMCO'}[id])||id;
        links.set(id+'|'+a.stage,'<a href="#/'+esc(r.policyId)+'/map?org='+esc(id)+'">'+esc(code)+' · '+esc(a.stage)+' ↗</a>');
      }
    }
    return [...links.values()];
  }
  return {records,sources,sourceDates,leads,leadFor,roleFor,forOrg,loc,card,boundary,exportRows,articleLinks,policyAction};
})();
