/* Interpret question wording before searching the existing edition-specific provision index. */
(() => {
  'use strict';
  const unique=values=>[...new Set(values.filter(Boolean))];
  const hasHan=s=>/\p{Script=Han}/u.test(s);
  const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  function phrases(words){
    const alternatives=unique(words).sort((a,b)=>b.length-a.length).map(s=>
      (/^[a-z0-9]/i.test(s)?'(?<![a-z0-9])':'')+escape(s)+(/[a-z0-9]$/i.test(s)?'(?![a-z0-9])':''));
    return new RegExp(alternatives.join('|'),'giu');
  }
  function rule(id,terms,en=[],zh=[]){
    return {id,test:phrases(terms),en,zh};
  }
  const contains=(s,re)=>s.search(re)!==-1;
  const fields=[
    rule('applicationDate',['什么时候','何时','哪一年','哪年','几月','开始实施','开始适用','实施日期','实施时间','适用日期','适用时间','何日起','从哪天','when','application date','implementation date','from which date','from what date','deadline']),
    rule('entryIntoForce',['生效','entry into force','enter into force','enters into force','entered into force']),
    rule('amount',['比例','比率','占比','含量','多少','百分之几','百分比','percentage','proportion','how much','share','minimum content','minimum recycled content','content targets']),
    rule('scope',['适用范围','适用于哪些','哪些产品','哪些类别','哪些种类','种类','类型','涵盖哪些','上位概念','所属大类','scope','which products','types of','kinds of','which types','which categories','broader category','broader concepts','who is covered']),
    rule('exceptions',['例外','豁免','exceptions','exception','exemptions','exemption','exempt','derogations','derogation']),
    rule('definition',['如何认定','怎么认定','如何界定','怎么界定','如何定义','是什么','定义','define','defined','defines','definition','what counts as','what qualifies as']),
    rule('comparison',['有何区别','有什么区别','区别','比较','差异','有何不同','有何关联','相关技术','compare','difference between','differences between','versus','distinguish between','related techniques']),
    rule('obligation',['相关规定','有哪些规定','规定','要求','责任','义务','承担','需要','应当','applicable rules','requirements','requirement','responsibilities','responsibility','obligations','obligation','duties','duty','require','requires','required','must'])
  ];
  const actors=[
    rule('producer',['生产者','producer','producers'],['producer','producers'],['生产者']),
    rule('manufacturer',['制造商','制造企业','制造者','manufacturer','manufacturers'],['manufacturer','manufacturers'],['制造商','制造者']),
    rule('importer',['进口商','进口者','importer','importers'],['importer','importers'],['进口商','进口者']),
    rule('distributor',['经销商','分销商','distributor','distributors'],['distributor','distributors'],['经销商','分销商']),
    rule('supplier',['供应商','supplier','suppliers'],['supplier','suppliers'],['供应商']),
    rule('economic-operator',['经济运营者','经济经营者','economic operator','economic operators'],['economic operator','economic operators'],['经济运营者','经济经营者'])
  ];
  const obligations=[
    rule('registration',['登记','注册','register','registered','registration'],['register','registered','registration'],['登记','注册']),
    rule('reporting',['报告义务','提交报告','报送','申报','reporting','must report','report on'],['report','reporting','submit a report'],['报送','报告','申报']),
    rule('prohibition',['禁止','禁用','禁令','banned','ban','prohibited','prohibition'],['prohibited','shall not','prohibition','ban'],['不得','禁止','禁用']),
    rule('recycling',['回收','再循环','recycle','recycling']),
    rule('collection',['收集','单独收集','collect','collection']),
    rule('reuse',['再使用','重复使用','reuse','re use'])
  ];
  const fieldTerms={
    applicationDate:[['shall apply','from','as from','by'],['适用','之日起','自']],
    entryIntoForce:[['enter into force','entry into force'],['生效']],
    amount:[['minimum','at least','by weight'],['最低','至少','按重量']],
    scope:[['scope','shall apply to','applies to'],['适用范围','适用于']],
    exceptions:[['exempt','exemption','derogation','shall not apply'],['豁免','例外','不适用']],
    definition:[['definitions','means','for the purposes of'],['定义','是指']],
    obligation:[['shall','must'],['应当','必须']],
    comparison:[[],[]]
  };
  const grammar=phrases(('欧盟 关于 针对 请问 请告诉我 请问一下 对 哪些 哪个 哪种 需要 有什么 有哪些 有 开始 实施 适用 承担 使用 具体 分别 规定 如何 什么 时候 最低 的 是 为 和 及 与 中 从 要 吗 呢 了 对于 法规 法律 条款 方面 '+
    'what which how who does do did is are was were should will would can the a an of in on for at to from by with as under according eu european union law laws and it its their there apply applies applicable applying take effect start implemented have has carry bear contain contains use used using set').split(/\s+/));
  const question=/[?？]|请问|哪些|如何|什么|何时|要求|责任|义务|实施|认定|适用范围|豁免|禁止|登记|申报|区别|比较|差异|\b(?:please|what|when|which|how|who|must|compare|versus|requirements?|duties|obligations?|responsibilities|registration|exemptions?)\b/i;
  const dates=/\b(?:(?:from|by|after|before|until|on|as of)\s+(?:(?:the|at least)\s+)?(?:\d|january|february|march|april|may|june|july|august|september|october|november|december)|\d{1,2}\s+[a-z]+\s+20\d{2}|\d+\s+(?:months?|years?)\s+after)\b/i;
  const categories={
    'recycled material':'recycled-materials','recycled plastic':'recycled-materials','recycled content':'recycled-materials',
    'extended producer responsibility':'epr','digital product passport':'traceability','battery passport':'traceability',
    'ecodesign':'ecodesign','remanufacturing':'remanufacturing','waste management':'waste-management','traceability':'traceability'
  };
  const broadProducts={cars:['汽车','车辆','car','cars','vehicle','vehicles','motor vehicle','motor vehicles','automobile','automobiles','automotive'],
    batteries:['电池','battery','batteries'],packaging:['包装','packaging']};
  const dim=(en,zh,terms,zhTerms)=>({en,zh,terms:unique(terms),zhTerms:unique(zhTerms),displayZh:unique(zhTerms)});
  function reference(locator){
    if(!locator)return null;
    const [kind,position]=locator.split(' '),[number,...subparts]=position.replace(/\)/g,'').split('(');
    return {kind:kind.toLowerCase(),number,paragraph:subparts[0]||null,point:subparts[1]||null};
  }
  function addDimension(dims,d){
    if(!dims.some(x=>x.en===d.en))dims.push(d);
  }

  window.createQueryUnderstanding=({policies,documents,legacyAliases,concepts,norm,base})=>{
    const domains=(window.PRODUCT_DOMAINS||[]).map(d=>({...d,test:phrases([d.name,...d.keywords].map(norm))}));
    const topics=window.REQUIREMENTS_DATA?.topics||[];
    const explicitLaws=new Map();
    for(const p of policies.values())for(const name of [p.code,p.name,p.en,p.id,p.celex,p.reference?.split(' · ')[0],...(p.aliases||[])])
      if(name)explicitLaws.set(norm(name),p.id);
    // Bind bare act numbers only when the catalogue gives a unique legal identity.
    const actNumbers=new Map();
    for(const p of policies.values()){
      const number=p.reference?.split(' · ')[0].match(/\b\d{4}\/\d+\b/)?.[0];
      if(number)actNumbers.set(number,actNumbers.has(number)?null:p.id);
    }
    for(const [number,id] of actNumbers)if(id)explicitLaws.set(number,id);
    const topicRefs=new Map(topics.map(t=>[t.id,new Set(t.provisionRefs)]));
    const obligationRefs=new Set((window.REQUIREMENTS_DATA?.requirements||[]).filter(r=>r.verificationStatus==='source_located')
      .flatMap(r=>r.subjectRefs||r.provisionRefs.slice(0,1)));
    let orgNames;
    const roleWording=phrases(['扮演','担任','角色','参与','哪些政策','的职责','作用','起草','牵头','政策','在','过','role','roles','play','played','participate in','participated in','participate','work on','policies','draft','drafted','led','involvement']);
    function institution(text,policyId){
      if(!orgNames)orgNames=(window.ATLAS?.organisations||[]).map(o=>{
        const terms=[o.code,o.name,o.en].filter(Boolean).map(norm);
        return {id:o.id,terms,pattern:phrases(terms)};
      });
      const name=text.replace(/[?？。]+$/,'').trim();
      const exact=orgNames.filter(o=>o.terms.includes(name));
      if(exact.length)return exact.length===1?exact[0].id:null;
      if(!contains(text,roleWording))return null;
      const matches=orgNames.filter(o=>{
        if(!contains(text,o.pattern))return false;
        let rest=text.replace(o.pattern,' ');
        if(policyId)rest=rest.replace(phrases([...explicitLaws].filter(([,id])=>id===policyId).map(([alias])=>alias)),' ');
        return !rest.replace(roleWording,' ').replace(grammar,' ').replace(/[\s?？。]+/g,'');
      });
      return matches.length===1?matches[0].id:null;
    }
    function interpret(raw,plan){
      const q=norm(raw);
      const documentName=q.replace(/^(?:请(?:帮我)?(?:打开|查找|查看)|能帮我找到|(?:please )?(?:open|find|show me)|where can i find)\s*(?:the )?/,'').replace(/(?:吗)?[?？。]+$/,'').trim();
      const explicit=explicitLaws.get(documentName);
      const product=domains.filter(d=>contains(q,d.test));
      let requested=fields.filter(r=>contains(q,r.test)).map(r=>r.id);
      // “When” alone does not ask for both commencement and general application.
      if(requested.includes('entryIntoForce')&&!/适用|实施|\b(?:apply|application|implementation)\b/.test(q))requested=requested.filter(f=>f!=='applicationDate');
      const actor=actors.filter(r=>contains(q,r.test));
      const duties=obligations.filter(r=>contains(q,r.test));
      const docs=plan.docIds.map(id=>documents.get(id)).filter(Boolean);
      const owners=unique(docs.map(d=>[...policies.values()].find(p=>p.celex===base(d.celex))?.id||d.policy_id));
      const ambiguousLaw=plan.choices.some(m=>concepts.get(m.conceptId)?.record_type==='policy');
      // "under ELV" names a law; "ELV" in a technical sentence can also mean emission limit value.
      const formalName=/\b(?:under|according to)\s+(?:the\s+)?([a-z0-9]{2,10})\b|(?:根据|依据)\s*([a-z0-9]{2,10})\b|\b([a-z]{2,10})\s*(?:法规|指令|条例)/i.exec(q);
      const formalAlias=formalName&&formalName.slice(1).find(Boolean);
      const contextualLaw=!ambiguousLaw&&formalAlias&&explicitLaws.get(formalAlias);
      const policyId=(!ambiguousLaw&&explicit)||(owners.length===1?owners[0]:contextualLaw||null);
      if(contextualLaw&&!owners.length){
        const law=policies.get(contextualLaw);
        plan.docIds=[...documents.values()].filter(d=>d.policy_id===law.id&&base(d.celex)===law.celex).map(d=>d.id);
        plan.choices=plan.choices.filter(m=>!['regulation','directive'].includes(m.en)&&![m.en,...concepts.get(m.conceptId)?.acronyms||[]].some(s=>norm(s)===formalAlias));
      }
      if(explicit&&(documentName!==q||actNumbers.has(documentName))&&!ambiguousLaw&&!plan.locator){
        const law=policies.get(explicit);
        plan.use=true;plan.dimensions=[];plan.choices=[];
        plan.docIds=[...documents.values()].filter(d=>d.policy_id===explicit&&base(d.celex)===law.celex).map(d=>d.id);
        if(!plan.docIds.length)plan.unindexed=[law.name];
      }
      const org=institution(q,policyId);
      const rawDims=plan.dimensions.filter(d=>!d.residual);
      const residual=plan.dimensions.filter(d=>d.residual);
      const recognised=rawDims.map(d=>d.en);
      const recycled=recognised.some(s=>/^(?:recycled (?:plastic|material|content)|plastic recyclate)/.test(s));
      const content=recycled&&requested.includes('amount')&&!/(?:回收率|recycling rate)/i.test(q);
      const epr=recognised.includes('extended producer responsibility');
      const producerDuty=epr||actor.some(a=>a.id==='producer')&&requested.includes('obligation');
      const topicIds=unique([...topics.filter(t=>q.includes(t.name)).map(t=>t.id),...recognised.map(s=>categories[s]||legacyAliases.get(norm(s))?.category),
        producerDuty?'epr':'',content?'recycled-materials':'']);
      const intent=plan.intent={rawQuery:raw,policyId,provisionRef:reference(plan.locator),productIds:product.map(d=>d.id),topicIds,
        obligationConcepts:unique([...duties.map(r=>r.id),...recognised.filter(s=>/^(chemical|mechanical) recycling$/.test(s)).map(s=>legacyAliases.get(s)?.id),content?'minimum-recycled-content':'',producerDuty?'producer-responsibility':'']),
        actorConcepts:actor.map(a=>a.id),requestedFields:requested,organizationId:org,unparsed:residual.map(d=>d.residual),interpreted:false,
        queryIntent:org?'institution':ambiguousLaw?'ambiguous':plan.locator?'provision':policyId&&(explicit||!plan.dimensions.length)?'document':
          plan.choices.length?'ambiguous':recognised.length||product.length||actor.length||duties.length?'thematic':'ambiguous'};
      // Request for exceptions. A negative in the source is the evidence being sought.
      const exceptionQuestion=policyId?q.replace(norm(policies.get(policyId).code),'').trim():q;
      if(/^(?:哪些(?:情形|情况|条款)?不适用|有哪些(?:例外|豁免)|what (?:exceptions|exemptions) apply)[?？]?$/iu.test(exceptionQuestion)){
        plan.dimensions=[dim('exception','不适用',['shall not apply','does not apply','exemption','derogation'],['不适用','豁免','例外'])];
        plan.use=true;plan.choices=[];Object.assign(intent,{requestedFields:['exceptions'],unparsed:[],queryIntent:'thematic',interpreted:true});return;
      }
      if(org){intent.unparsed=[];return;}
      if(intent.queryIntent==='document'||!q)return;
      // An actor name inside a complete term (e.g. 生产者责任延伸) is not a second query constraint.
      if(!plan.locator&&!policyId&&!plan.choices.length&&rawDims.length===1&&!residual.length&&
          [...rawDims[0].terms,...rawDims[0].zhTerms].includes(q))return;
      if(!plan.locator&&!policyId&&!rawDims.length&&actor.length===1&&[...actor[0].en,...actor[0].zh].includes(q)){
        const r=actor[0];plan.dimensions=[dim(r.en[0],r.zh[0],r.en,r.zh)];plan.use=true;intent.unparsed=[];return;
      }
      if(policyId&&plan.locator&&!plan.choices.length){
        // Scope and location are authoritative. Keep the rest as research context.
        plan.dimensions=[];plan.use=true;return;
      }
      if(!question.test(q)&&!requested.some(f=>['scope','comparison','obligation'].includes(f))&&!((recycled||epr)&&product.length))return;
      if(/(?:不包括|不包含|排除|除.{1,28}以外)|\b(?:not|without|excluding|other than|instead of)\b/.test(q)){
        intent.queryIntent='ambiguous';return;
      }
      // Keep explicit alternatives and product/chemical qualifications. In a producer-duty
      // question 回收 can mean collection or recycling; search both, never declare them synonyms.
      const recoveryChoice=producerDuty&&plan.choices.length&&plan.choices.every(m=>['collection','recycling'].includes(m.en));
      if(plan.choices.length&&!recoveryChoice||plan.missing.length||plan.unindexed.length)return;
      if(!recognised.length&&!product.length&&!policyId&&!actor.length&&!duties.length&&!plan.locator)return;
      let dims=contextualLaw?rawDims.filter(d=>!['regulation','directive'].includes(d.en)&&!concepts.get(d.id)?.acronyms?.some(a=>norm(a)===formalAlias)):[...rawDims];
      const remove=[...fields,...actor,...duties.filter(r=>r.en.length),...product];
      const leftovers=[];
      for(const d of residual){
        let rest=d.residual;
        for(const r of remove)rest=rest.replace(r.test,' ');
        if(content)rest=rest.replace(/\bminimum\b/gi,' ');
        // A generic business label supplies no particular legal capacity.
        if(actor.length||duties.length||product.length)rest=rest.replace(/企业|公司|\b(?:firms?|business(?:es)?|compan(?:y|ies))\b/gi,' ');
        rest=rest.replace(grammar,' ').replace(/[\s,，;；:：?？!！。]+/g,' ').trim();
        if(rest)leftovers.push(rest);
      }
      intent.unparsed=leftovers;
      if(recoveryChoice){
        dims.push(dim('collection / recycling','回收',['collection','collect','recycling','recycle'],['收集','回收','再循环']));
        intent.obligationConcepts=unique([...intent.obligationConcepts,'collection']);
        plan.choices=[];
      }
      for(const d of product){
        const core=broadProducts[d.id]||[d.name,...d.keywords];
        const generic=dims.find(x=>core.includes(x.en)||core.includes(x.zh));
        if(generic){
          dims=dims.map(x=>x===generic?{...x,terms:unique([...x.terms,...core.filter(s=>!hasHan(s))]),zhTerms:unique([...x.zhTerms,...core.filter(hasHan)])}:x);
        }else if(!dims.some(x=>contains(x.en||'',d.test)||contains(x.zh||'',d.test))){
          const match=q.match(d.test)[0],specific=!core.includes(match);
          const terms=specific?(legacyAliases.get(norm(match))?.terms||[match]):core;
          addDimension(dims,dim(match,d.name,terms.filter(s=>!hasHan(s)),terms.filter(hasHan)));
        }
      }
      for(const r of [...actor,...duties.filter(r=>r.en.length)]){
        if(epr&&r.id==='producer'&&!residual.some(d=>contains(d.residual,r.test)))continue;
        addDimension(dims,dim(r.en[0],r.id,r.en,r.zh));
      }
      if(recycled&&product.length){
        // EU texts also use a postpositive participle ("materials recycled from ...").
        // A content declaration is a related retrieval candidate, not a synonym for the material.
        dims=dims.map(d=>d.en==='recycled material'?{...d,terms:unique([...d.terms,'materials recycled','material recycled','recycled plastic','plastic recycled']),zhTerms:unique([...d.zhTerms,'再生塑料'])}:d);
      }
      if(content){
        const material=dims.find(d=>d.en==='recycled plastic');
        if(material)dims=dims.map(d=>d===material?{...d,terms:unique([...d.terms,'plastic recycled','plastics recycled'])}:d);
        if(!dims.some(d=>d.en==='recycled content'))dims.push(dim('recycled content','再生含量',['recycled content','recycled plastic content','shall contain a minimum','minimum percentage','minimum content'],['再生含量','再生塑料含量','最低含量','最低比例']));
        plan.quantitative=true;
      }
      // Context-specific retrieval of the dedicated passport, not a global DPP alias.
      if(product.some(d=>d.id==='batteries'))dims=dims.map(d=>d.en==='digital product passport'?{...d,terms:unique([...d.terms,'battery passport','battery passports']),zhTerms:unique([...d.zhTerms,'电池护照'])}:d);
      if(!dims.length&&policyId&&!plan.locator&&requested.length){
        const field=requested.find(f=>f!=='obligation')||requested[0],[en,zh]=fieldTerms[field];
        if(en.length||zh.length)dims.push(dim(field,field,en,zh));
      }
      if(!dims.length&&!plan.locator)return;
      for(const qualifier of leftovers){
        const e=legacyAliases.get(qualifier),terms=e?.terms||[qualifier];
        dims.push(dim(qualifier,qualifier,terms.filter(t=>!hasHan(t)),terms.filter(hasHan)));
      }
      plan.dimensions=dims;plan.use=true;intent.interpreted=true;intent.queryIntent=plan.locator?'provision':'thematic';
    }
    function passageBonus(intent,text){
      let bonus=0;
      if(intent.requestedFields.includes('applicationDate')&&dates.test(text))bonus+=18;
      if(intent.requestedFields.includes('amount')&&/\d\s*%/.test(text))bonus+=16;
      if(intent.requestedFields.includes('entryIntoForce')&&/enter into force|entry into force/.test(text))bonus+=20;
      if(intent.requestedFields.includes('exceptions')&&/derogation|exempt|shall not apply/.test(text))bonus+=18;
      if(intent.requestedFields.includes('definition')&&/\bmeans (?:a|an|the|any)\b|for the purposes of/.test(text))bonus+=12;
      if(intent.requestedFields.includes('obligation')&&/\b(?:shall|must)\b|this (?:regulation|directive|decision) requires|for the purposes of/.test(text))bonus+=7;
      return bonus;
    }
    function provisionBonus(intent,a,best){
      let score=0;
      if(intent.productIds.some(id=>a.policy_name_en&&contains(norm(a.policy_name_en),domains.find(d=>d.id===id).test)))score+=66;
      if(intent.topicIds.some(id=>topicRefs.get(id)?.has(a.id)))score+=100;
      if(obligationRefs.has(a.id))score+=32;
      if(intent.requestedFields.includes('obligation')&&['communication','initiative'].includes(policies.get(a.document.policy_id)?.document_type))score-=125;
      if(intent.obligationConcepts.includes('producer-responsibility')&&/producer responsibility|obligations of producers/.test(a.titleHay))score+=160;
      if(intent.topicIds.includes('recycled-materials')&&intent.productIds.length&&/recycled content/.test(a.titleHay)&&
        intent.productIds.some(id=>(broadProducts[id]||[]).some(t=>!hasHan(t)&&contains(a.titleHay,phrases([t])))))score+=150;
      if(intent.obligationConcepts.includes('minimum-recycled-content')&&/recycled content/.test(a.titleHay))score+=180;
      if(intent.productIds.includes('batteries')&&a.titleHay==='battery passport'&&intent.topicIds.includes('traceability'))score+=180;
      if(intent.policyId&&!intent.productIds.length&&!intent.topicIds.length&&
          intent.requestedFields.some(f=>['applicationDate','entryIntoForce'].includes(f))&&
          /^(?:entry into force|application|date of application)\b/.test(a.titleHay))score+=230;
      return score+(best?passageBonus(intent,best):0);
    }
    // Highlight the answer-bearing dates/percentages only in the selected, aligned
    // paragraph. Never infer a date from another provision or from policy metadata.
    function answerTerms(intent,en,zh=''){
      const result={en:[],zh:[]};
      if(intent.requestedFields.includes('amount')){
        const percentages=text=>[...text.matchAll(/\d+(?:[.,]\d+)?\s*[%％]/g)].map(m=>m[0]);
        const key=t=>t.normalize('NFKC').replace(/\s/g,'').replace(',','.');
        result.en.push(...percentages(en));
        const values=new Set(result.en.map(key));
        result.zh.push(...percentages(zh).filter(t=>values.has(key(t))));
      }
      if(intent.requestedFields.some(f=>['applicationDate','entryIntoForce'].includes(f))){
        const months='january february march april may june july august september october november december'.split(' ');
        const dates=new Set();
        for(const m of en.matchAll(/\b(\d{1,2}) ([a-z]+) (\d{4})\b/gi)){
          const month=months.indexOf(m[2].toLowerCase())+1;
          if(month){dates.add([m[3],month,+m[1]].join('-'));result.en.push(m[0]);}
        }
        for(const m of zh.matchAll(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/g)){
          if(dates.has([m[1],+m[2],+m[3]].join('-')))result.zh.push(m[0]);
        }
      }
      return result;
    }
    return {interpret,passageBonus,provisionBonus,answerTerms};
  };
})();
