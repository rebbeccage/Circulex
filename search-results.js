/* Search result model. Uses the existing provision index; never duplicates legal data. */
(() => {
 const S=window.LegalSearch;
 // Each card represents its parent policy, including when the hit is in an amendment.
 function forceEvent(p){
  if(!p||['communication','initiative','official_reference'].includes(p.document_type))return null;
  return window.RESEARCH_UPDATE.events.find(e=>e.dossier_id===p.id&&['confirmed','legal-date'].includes(e.status)&&
   (p.entry_into_force?e.date===p.entry_into_force&&e.title.includes('生效'):e.id.endsWith('-force')))||null;
 }
 function forceDate(p){
  if(!p||['communication','initiative','official_reference'].includes(p.document_type))return '';
  const date=p.entry_into_force||forceEvent(p)?.date||'';
  return /^\d{4}-\d{2}-\d{2}$/.test(date)?date:'';
 }
 // ISO dates sort chronologically; an empty date sorts after every known date.
 const latestFirst=(a,b)=>forceDate(b.policy).localeCompare(forceDate(a.policy));
 function statusBucket(p){
  if(!p||['communication','initiative','official_reference'].includes(p.document_type))return 'other';
  if(['repealed','withdrawn','unknown','unverified'].includes(p.legal_status))return 'other';
  if(p.legal_status==='in_force')return 'in_force';
  if(['adopted_pending_force','not_yet_in_force','proposed','proposal','first_reading','second_reading','negotiation'].includes(p.legal_status))return 'pending';
  return 'other';
 }
 function group(hits,{status='all',law='all'}={}){
  const groups=new Map(),seen=new Set();
  for(const h of hits){
   const p=S.policies.get(h.document.policy_id);if(!p||seen.has(h.id)||law!=='all'&&p.id!==law||status!=='all'&&statusBucket(p)!==status)continue;
   seen.add(h.id);if(!groups.has(p.id))groups.set(p.id,{policy:p,hits:[],score:h.score,articleCount:0,supplementCount:0,positionCount:0});
   const g=groups.get(p.id);g.hits.push(h);g.score=Math.max(g.score,h.score);g.articleCount+=h.kind==='article'?1:0;g.supplementCount+=h.kind==='article'?0:1;g.positionCount+=h.positionCount;
  }
  return [...groups.values()].sort((a,b)=>b.score-a.score);
 }
 // Preserve the engine's order, including ties; versions of the same provision share one row.
 function provisionKey(h,doc){
  const base=String(doc.celex||doc.id).replace(/^0(\d{4}[A-Z]+\d{4})-\d{8}$/,'3$1');
  return JSON.stringify([doc.policy_id,base,h.kind||'article',h.number||h.location||h.id]);
 }
 function partition(groups,ranked,sort){
  const byId=new Map(groups.flatMap(g=>g.hits.map(h=>[h.id,h])));
  if(sort==='effective')groups=[...groups].sort(latestFirst);
  const hits=sort==='effective'?groups.flatMap(g=>g.hits):ranked.filter(h=>byId.has(h.id));
  const units=new Map(),seen=new Set();
  for(const h of hits){
   if(seen.has(h.id))continue;seen.add(h.id);
   const key=provisionKey(h,h.document);
   if(!units.has(key))units.set(key,{hit:h,editions:[]});
   units.get(key).editions.push(h);
  }
  const all=[...units.values()],rest=all.slice(3);
  return {top:all.slice(0,3),count:all.length,groups:groups.map(g=>({policy:g.policy,rows:rest.filter(r=>r.hit.document.policy_id===g.policy.id)})).filter(g=>g.rows.length)};
 }
 const baseId=doc=>String(doc?.celex||'').replace(/^0(\d{4}[A-Z]+\d{4})-\d{8}$/,'3$1');
 const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const catalogues=new Map();
 const numericOrder=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
 const roman=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];
 function annexOrder(number){
  const n=String(number).toUpperCase();
  if(roman.includes(n))return String(roman.indexOf(n));
  // Inserted annexes include IA, IC, IIIA and IVc; IC is not Roman 99.
  const stem=n.slice(0,-1);
  return roman.includes(stem)&&stem?roman.indexOf(stem)+n.slice(-1):n;
 }
 function catalogue(policyId){
  if(catalogues.has(policyId))return catalogues.get(policyId);
  const p=S.policies.get(policyId),editions=new Map();
  for(const unit of window.LEGAL_LIBRARY.articles){
   const doc=S.documents.get(unit.document_id);
   if(doc?.policy_id!==policyId)continue;
   // Excerpts of the same official edition can have distinct stable reader IDs.
   let edition=editions.get(doc.celex);
   if(!edition){edition={doc,parts:{},seen:new Set()};editions.set(doc.celex,edition);}
   const kind=unit.kind||'article',key=kind+'|'+unit.number;
   if(edition.seen.has(key))continue;
   edition.seen.add(key);
   (edition.parts[kind]??=[]).push(unit);
  }
  const ordered=[...editions.values()];
  const preference=({doc})=>baseId(doc)===p?.celex?(/^0/.test(doc.celex)?0:1):2;
  ordered.sort((a,b)=>preference(a)-preference(b)||b.doc.celex.localeCompare(a.doc.celex));
  for(const {parts} of ordered)for(const [kind,units] of Object.entries(parts)){
   const order=u=>kind==='annex'?annexOrder(u.number):u.number;
   units.sort((a,b)=>numericOrder.compare(order(a),order(b)));
  }
  catalogues.set(policyId,ordered);
  return ordered;
 }
 // A discovery question is a catalogue operation only if the entire remaining
 // wording is accounted for. Unrecognised qualifiers stay in full-text search.
 const byArticle=new Map((window.LEGAL_LIBRARY?.articles||[]).map(a=>[a.id,a]));
 function topicPolicyIds(id){
   const t=window.REQUIREMENTS_DATA?.topics.find(t=>t.id===id);
   return [...new Set([...[...S.policies.values()].filter(p=>p.topic_ids?.includes(id)).map(p=>p.id),
     ...(t?.provisionRefs||[]).map(ref=>S.documents.get(byArticle.get(ref)?.document_id)?.policy_id).filter(Boolean)])];
 }
 const fold=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
 const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const phraseRE=s=>new RegExp((/^[a-z\d]/.test(s)?'(?<![a-z0-9])':'')+escapeRE(s)+(/[a-z\d]$/.test(s)?'(?![a-z0-9])':''),'iu');
 let labels;
 function discoveryLabels(){
   if(labels)return labels;
   const values=[];
   const add=(kind,id,words)=>{for(const word of new Set(words.map(fold).filter(Boolean)))values.push({kind,id,word,test:phraseRE(word)});};
   for(const t of window.REQUIREMENTS_DATA?.topics||[]){
     const term=S.dictionary?.entries.find(e=>e.id===t.id||e.id===t.id.replace(/s$/,''));
     const words=[t.name,t.id.replaceAll('-',' '),...(term?.terms||[])];
     if(t.id==='traceability')words.push('supply chain traceability');
     add('topic',t.id,words);
   }
   for(const d of window.PRODUCT_DOMAINS||[])add('product',d.id,[d.name,...d.keywords]);
   labels=values.sort((a,b)=>b.word.length-a.word.length);
   return labels;
 }
 const framing=/请帮我找|我想了解|我想查|我想找|有哪些|哪几项|哪些|欧盟|有什么|涉及|有关|相关|关于|政策|法规|领域|针对|包括|涵盖|的|与|和|中|\b(?:please|help|me|find|list|which|what|are|the|eu|european union|policies|regulations|laws|address|cover|concerning|related to|on|for|and)\b|[\s，,。？?：:]/giu;
 function researchQuestion(raw){
   let rest=fold(raw);
   const exclusions=[],positive=[],constraints={};
   const taken=rest.match(/^(?:不是[^，,。]{1,36}[，,。]\s*(?:我想查|我想找|我要查))(.+)$/u);
   if(taken)rest=taken[1];
   rest=rest.replace(/(?:不包括|不包含|排除)\s*(尚未生效|还未生效|未生效|已生效)的?|\b(?:exclude|excluding)\s+(?:policies\s+)?(not (?:yet )?in force|in force)\b/giu,(_,zh,en)=>{
     (constraints.excludedStatuses??=[]).push(zh==='已生效'||en==='in force'?'in_force':'pending');
     return ' ';
   });
   const statusPhrases=[['pending',/(?:只看|仅限|仅看)?(?:尚未生效|还未生效|未生效)的?|\b(?:only )?not (?:yet )?in force\b/iu],['in_force',/(?:只看|仅限|仅看)?已生效的?|\b(?:only |already )?in force\b/iu]];
   for(const [value,re] of statusPhrases)if(re.test(rest)){constraints.status=constraints.status?'conflict':value;rest=rest.replace(re,' ');}
   rest=rest.replace(/(\d{4})年(以前|之前|以后|之后)生效的?/u,(_,y,op)=>{
     if(['以前','之前'].includes(op))constraints.before=y+'-01-01';else constraints.after=y+'-12-31';
     return ' ';
   });
   // Only a named complete policy can consume an explicit scope operator.
   rest=rest.replace(/\b(?:that |which )?(?:entered|entering) into force (before|after) (\d{4})\b/iu,(_,op,y)=>{
     constraints[op]=y+(op==='before'?'-01-01':'-12-31');return ' ';
   });
   const lawTerms=[...S.policies.values()].flatMap(p=>[p.code,p.name,p.celex].filter(Boolean).map(n=>[fold(n),p.id])).sort((a,b)=>b[0].length-a[0].length);
   for(const [name,id] of lawTerms){
     const re=new RegExp('(?:不包括|不包含|排除|只看|仅限|\\bexcluding\\s+|\\blimited to\\s+)\\s*'+escapeRE(name)+'(?![a-z0-9])','iu');
     const m=rest.match(re);if(!m)continue;
     (/^(?:只看|仅限|limited)/iu.test(m[0])?positive:exclusions).push(id);rest=rest.replace(re,' ');
   }
   if(exclusions.length)constraints.excludedPolicies=exclusions;
   if(positive.length)constraints.onlyPolicies=positive;
   rest=rest.replace(/^[\s,，]+|[\s,，]+$/gu,'').trim();
   rest=rest.replace(/^(?:请帮我(?:查找|找|查)|我想了解|please (?:help me )?find)\s*/iu,'');
   // Strip conversational punctuation, but only consume a preposition directly
   // attached to a recognised subject. Substantive qualifiers stay in full-text search.
   const textQuery=rest,subjects=[],topicFrame=/^(?:[“"'‘「『]\s*)?(?:欧盟|欧洲联盟)\s*对(?:于)?/u.test(rest);
   const explicit=!!taken||topicFrame||/政策|法规|\b(?:policies|regulations|laws)\b/iu.test(rest);
   for(const label of discoveryLabels()){
     if(!label.test.test(rest))continue;
     const match=rest.match(label.test);
     const before=rest.slice(0,match.index).replace(/(?:针对|对于|对)([“"'‘「『]?)\s*$/u,'$1');
     subjects.push(label);rest=before+' '+rest.slice(match.index+match[0].length);
   }
   const exactDocument=lawTerms.some(([name])=>name===textQuery);
   const discovery=subjects.length&&!exactDocument&&(explicit||subjects.length===1&&subjects[0].kind==='product'&&!rest.trim())&&!rest.replace(framing,'').replace(/[“”‘’「」『』"']/gu,'');
   return {textQuery,subjects:discovery?subjects:[],constraints,corrected:!!taken};
 }
 function discoveryPlan(raw){
   const {textQuery,subjects,constraints,corrected}=researchQuestion(raw);
   const topics=subjects.filter(s=>s.kind==='topic'),products=subjects.filter(s=>s.kind==='product');
   const productSets=products.map(s=>new Set(window.PRODUCT_DOMAINS.find(d=>d.id===s.id).links.map(l=>l.policy_id)));
   const associations=[...S.policies.keys()].filter(id=>subjects.length&&topics.every(t=>topicPolicyIds(t.id).includes(id))&&productSets.every(set=>set.has(id)));
   return {textQuery:subjects.length?(topics.length?topics:products).map(s=>s.word).join(' '):textQuery,topics:topics.map(s=>s.id),products:products.map(s=>s.id),associations,constraints,corrected,
     productScope:productSets.length?[...S.policies.keys()].filter(id=>productSets.every(set=>set.has(id))):null};
 }
 function satisfies(policy,{constraints:c,productScope},date){
   if(c.excludedStatuses?.includes(statusBucket(policy))||c.status&&statusBucket(policy)!==c.status||c.excludedPolicies?.includes(policy.id)||c.onlyPolicies&&!c.onlyPolicies.includes(policy.id)||productScope&&!productScope.includes(policy.id))return false;
   if(c.before||c.after){const d=date(policy);if(!d||c.before&&d>=c.before||c.after&&d<=c.after)return false;}
   return true;
 }
 function savedPolicyAllowed(id,discovery){
   if(!discovery||!Object.keys(discovery.constraints).length)return true;
   const policy=S.policies.get(id);
   if(!policy)return !Object.keys(discovery.constraints).some(key=>key!=='excludedPolicies');
   return satisfies(policy,{constraints:discovery.constraints},forceDate);
 }
 function policyResults(query,{scope,status='all',law='all',sort='relevance',senses='',productIds=[]}={}){
  if(!S?.documents?.size||!S.policies?.size||!byArticle.size)return {cards:[],mode:'topic',emptyReason:'index_unavailable'};
  const discovery=discoveryPlan(query);
  const browsing=discovery.topics.length>0||discovery.products.length>0;
  const effective=discovery.textQuery===fold(query)?query:discovery.textQuery;
  const parsed=S.vocabulary?.analyse(effective,senses);
  const plan=parsed&&{...parsed,intent:{...parsed.intent,rawQuery:query,constraints:discovery.constraints}};
  if(browsing&&plan){
    Object.assign(plan.intent,{queryIntent:discovery.topics.length?'topic-discovery':'product-discovery',
      topicIds:discovery.topics,productIds:discovery.products,unparsed:[]});
  }else if(plan?.intent.interpreted&&plan.intent.productIds?.length){
    const domains=(window.PRODUCT_DOMAINS||[]).filter(d=>plan.intent.productIds.includes(d.id));
    if(domains.length)discovery.productScope=[...S.policies.keys()].filter(id=>domains.every(d=>d.links.some(l=>l.policy_id===id&&l.type!=='review')));
  }
  const allowed=p=>satisfies(p,discovery,forceDate)&&(!scope||scope.includes(p.id))&&(law==='all'||law===p.id)&&(status==='all'||statusBucket(p)===status);
  if(plan?.intent?.queryIntent==='institution'&&window.ActorDiscoveryUI?.confirmedRole){
   const {organizationId}=plan.intent;
   const related=[...S.policies.values()].filter(p=>(!plan.intent.policyId||plan.intent.policyId===p.id)&&window.ActorDiscoveryUI.confirmedRole(p.id,organizationId));
   const cards=related.filter(allowed).map(policy=>({policy,organizationId,units:[],score:0}));
   if(sort==='effective')cards.sort(latestFirst);
   if(related.length)return {mode:'institution',plan,cards,filtered:!cards.length};
   // With no documented role, retain ordinary full-text lookup for the original wording.
  }
  const ambiguousLaws=plan?.choices.filter(c=>S.vocabulary.concepts.get(c.conceptId)?.record_type==='policy')||[];
  const q=normalize(effective);
  const named=!senses&&q&&!ambiguousLaws.length?[...S.policies.values()].filter(p=>[p.code,p.id,p.name,p.en,p.celex,p.reference?.split(' · ')[0]].some(v=>v&&normalize(v)===q)):[];
  const pureDocument=!!(plan?.use&&!plan.choices.length&&!plan.dimensions.length&&(plan.docIds.length||plan.unindexed.length));
  const docIds=new Set(pureDocument?plan.docIds:[]);
  const owners=new Set(named.map(p=>p.id));
  for(const id of named.length?[]:docIds){
   const doc=S.documents.get(id);
   if(!doc)continue;
   // Related files can also be registered under another dossier. Prefer their own official dossier.
   const own=[...S.policies.values()].find(p=>p.celex&&p.celex===baseId(doc));
   owners.add(own?.id||doc.policy_id);
  }
  if(pureDocument)for(const p of S.policies.values())if(plan.unindexed.includes(p.name))owners.add(p.id);
  const locator=plan?.locator||(/^(?:article |art\.|第\s*\d|annex |附件)/i.test(q)?q:'');
  const documentOnly=!browsing&&!!owners.size&&!locator;
  if(browsing)owners.clear();
  const mode=!q?'browse':documentOnly?'document':locator?'locator':'topic';
  const hits=documentOnly?[]:S.search(effective,scope,senses);
  // Association-only references remain in the index for research. A policy card
  // that says “出现在” needs an actual textual or provision match.
  const groups=group(mode==='topic'?hits.filter(h=>h.match_kind!=='related'):hits,{status,law}).filter(g=>allowed(g.policy)&&(!owners.size||owners.has(g.policy.id)));
  const cards=new Map();
  for(const g of groups){
   const byProvision=new Map();
   for(const h of g.hits){
    const key=provisionKey(h,h.document);
    if(!byProvision.has(key))byProvision.set(key,{hit:h,editions:[]});
    const u=byProvision.get(key);u.editions.push(h);
    // Choose the latest matching consolidation on a tie, respecting explicit edition filters.
    if(h.score===u.hit.score&&/^0/.test(h.document.celex)&&h.document.celex>=(/^0/.test(u.hit.document.celex)?u.hit.document.celex:''))u.hit=h;
   }
   const units=[...byProvision.values()];
   if(mode==='locator'&&!docIds.size)units.sort((a,b)=>Number(baseId(b.hit.document)===g.policy.celex)-Number(baseId(a.hit.document)===g.policy.celex));
   cards.set(g.policy.id,{policy:g.policy,units,score:g.score});
  }
  if(browsing){
    const witnessIds=new Set((window.REQUIREMENTS_DATA?.topics||[]).filter(t=>discovery.topics.includes(t.id)).flatMap(t=>t.provisionRefs));
    for(const id of witnessIds){
      const a=byArticle.get(id),doc=S.documents.get(a?.document_id),p=doc&&S.policies.get(doc.policy_id);
      if(!p||!allowed(p)||!discovery.associations.includes(p.id))continue;
      let card=cards.get(p.id);
      if(!card){card={policy:p,units:[],score:0};cards.set(p.id,card);}
      if(card.units.some(u=>u.editions.some(h=>h.id===id)))continue;
      const hit={...a,kind:a.kind||'article',document:doc,query,paragraphIndex:null,paragraphMatches:[],needles:[],zhNeedles:[],matched_terms:[],
        match_kind:'topic_reference',match_label:'议题关联条款',positionCount:0,score:0};
      card.units.push({hit,editions:[hit]});
    }
  }
  const supplemental=browsing?discovery.associations:mode==='topic'&&!plan?.choices.length?productIds:[];
  for(const id of [...owners,...supplemental]){
   const p=S.policies.get(id);if(p&&allowed(p)&&!cards.has(id))cards.set(id,{policy:p,units:[],score:0});
  }
  const metric=window.PolicyIndicators?.queryMatch(query);
  const linked=metric?.links.filter(link=>allowed(S.policies.get(link.policyId)))||[];
  if(metric?.kind==='progress'){
    for(const link of linked){
      const a=byArticle.get(link.provisionId),doc=S.documents.get(link.documentId);
      const card=cards.get(link.policyId)||{policy:S.policies.get(link.policyId),units:[],score:0};
      const hit={...a,document:doc,query,paragraphIndex:link.paragraph,paragraphMatches:[{index:link.paragraph}],needles:[],zhNeedles:[],matched_terms:[],
        match_kind:'topic_reference',positionCount:0,score:0};
      const unit=card.units.find(u=>u.hit.id===a.id)||{hit,editions:[hit]};
      card.units=[unit,...card.units.filter(u=>u!==unit)];
      cards.set(link.policyId,card);
    }
  }
  const rows=[...cards.values()];
  if(sort==='effective')rows.sort(latestFirst);
  else if(discovery.topics.length)rows.sort((a,b)=>Number(discovery.associations.includes(b.policy.id))-Number(discovery.associations.includes(a.policy.id)));
  const recommendations=mode==='topic'?S.vocabulary?.recommendations?.(plan,groups)||[]:[];
  const textual=hits.filter(h=>h.match_kind!=='related');
  const filtered=!rows.length&&(owners.size>0||textual.length>0||discovery.associations.length>0);
  const emptyReason=rows.length?null:filtered?'filtered':plan?.missing.length?'policy_missing':
    plan?.unindexed.length?'text_unindexed':hits.length?'association_only':'no_term_match';
  return {cards:rows,metric:linked.length?{...metric,links:linked}:null,emptyReason,mode,discovery,plan:documentOnly&&named.length?null:plan,recommendations,locator,filtered};
 }

 // Presentation only. The bilingual index scores the original query before these helpers run.
 const han=/\p{Script=Han}/u;
 const registryCode=/\b(?:CELEX\s*:?\s*)?[035]\d{4}[A-Z]{1,3}\d{4}(?:-\d{8})?(?:R\(\d+\))?\b/gi;
 const identifier=/\b(?:(?:Commission\s+)?(?:Implementing\s+|Delegated\s+)?(?:Regulation|Directive|Decision)\s*)?(?:\((?:EU|EC|EEC)\)\s*)?(?:No\s*)?\d+\s*\/\s*\d+(?:\/(?:EU|EC|EEC))?\b/gi;
 const locatorPattern=/(?:\b(?:articles?|art\.?|paragraph|point|annex|recital|section)\s+(?:\d+[a-z]?|[ivxlcdm]+)(?:\s*\([\da-z]+\))*(?![a-z0-9])|第\s*[\d一二三四五六七八九十百]+\s*[条款项段](?:\s*[（(][a-z0-9]+[)）]项?)*|附件\s*[\dIVX]+)/gi;
 let lastProfile,acronyms;
 function queryLanguage(query){
   if(lastProfile&&lastProfile.query===query)return lastProfile;
   const raw=String(query||'').normalize('NFKC');
   const rest=raw.replace(registryCode,' ').replace(identifier,' ').replace(locatorPattern,' ');
   if(!acronyms){
     acronyms=new Set([...S.policies.values()].map(p=>p.code).filter(c=>/^[A-Z]{2,}$/.test(c)));
     for(const c of S.vocabulary?.concepts?.values()||[])for(const abbr of c.acronyms||[])acronyms.add(abbr.toUpperCase());
   }
   const hanCount=(rest.match(/\p{Script=Han}/gu)||[]).length;
   const words=(rest.match(/[a-z]+/gi)||[]).filter(w=>!acronyms.has(w.toUpperCase())).length;
   const institution=(window.ATLAS?.organisations||[]).some(o=>o.code?.toUpperCase()===raw.trim().toUpperCase());
   const type=institution?'neutral':hanCount?(/[A-Za-z]/.test(raw)?'mixed':'zh'):words?'en':'neutral';
   const display=type==='en'||type==='mixed'&&words>Math.max(4,hanCount*2)?'en':'zh';
   return lastProfile={query,type,display};
 }
 const detectQueryLanguage=query=>queryLanguage(query).type;
 const displayLanguage=query=>queryLanguage(query).display;
 const policyTitle=(p,lang)=>[...new Set([lang==='en'?p.en:p.name,p.code].filter(Boolean))].join(' · ');
 function locationLabel(a,lang,match){
   const n=a.number||'',k=a.kind||'article';
   const types={article:['第'+n+'条','Article '+n],recital:['序言第'+n+'段','Recital '+n],annex:['附件','Annex'],page:['第'+n+'页','Page '+n],section:['第'+n+'节','Section '+n],preamble:['引言','Preamble'],signature:['签署','Signature'],footnotes:['脚注','Footnotes']};
   const en=lang==='en',prefix=(types[k]||types.article)[Number(en)];
   const annex=k==='annex'&&n&&n!=='annex'&&!(n==='1'&&a.document_id?.startsWith('supd-02019L0904'))?' '+n:'';
   const m=k==='article'&&/^第(\d+[a-z]?)款(?:\(([a-z\d]+)\)项)?$/i.exec(match?.label||'');
   return prefix+annex+(m?(en?'('+m[1]+')':'第'+m[1]+'款')+(m[2]?'('+m[2]+')'+(en?'':'项'):''):'');
 }
 const missingText='该条款暂无中文参考译文';
 let provisions;
 function getLocalizedSearchSnippet(hit,lang,query='',index=hit.paragraphIndex){
   provisions??=new Map(window.LEGAL_LIBRARY.articles.map(a=>[a.id,a]));
   const a=provisions.get(hit.id),zh=lang==='zh';
   const empty={text:zh?missingText:'Original text unavailable',missing:true,literal:false};
   if(!a||hit.document_id!==a.document_id||hit.document&&hit.document.id!==a.document_id)return empty;
   if(hit.match_kind==='content_title'){
     const items=window.PolicyContent;
     const item=[...items.actions,...items.directions].find(x=>x.contentId===hit.contentId&&x.versionId===a.document_id&&x.sourceLocator.articleId===hit.id);
     return {text:(zh?item?.titleZh:item?.titleEn)||'',missing:!item,literal:false};
   }
   if(hit.match_kind==='catalogue'){
     const title=window.AnnexTitles?.[a.id];
     return {text:(zh?title?.shortTitleZh:title?.shortTitleEn)||'',missing:!title,literal:false};
   }
   const reader=window.BilingualReader,paragraphs=reader.paragraphs(a),tr=reader.get(a);
   const m=hit.paragraphMatches?.find(p=>p.index===index);
   const badId=m&&m.id!==a.id+'-p-'+index;
   if((hit.policyId&&S.documents.get(a.document_id)?.policy_id!==hit.policyId)||badId||hit.paragraphId&&hit.paragraphId!==a.id+'-p-'+index)return empty;
   const en=paragraphs[index],pair=tr?.paragraphs[index];
   if(hit.paragraphs&&hit.paragraphs[index]!==en)return empty;
   const hasChinese=s=>han.test(s||'')&&!/(?:\b[a-z][a-z-]+[ ,;:]+){8}/i.test(s);
   const terms=S.pairedTerms(hit,index);
   let text;
   if(en){
     const sourceZh=pair?.en===en?pair.zh:'';
     const rows=reader.alignedUnits(a,index,en,sourceZh).rows;
     const point=hit.requestedParagraph&&m?.label?.match(/款\(([a-z0-9]+)\)项/i)?.[1];
     const selected=hit.unitId?rows.find(r=>r.id===hit.unitId):point?rows.find(r=>r.en.some(u=>u.marker==='('+point+')')):
       rows.find(r=>r[lang].some(u=>normalize(query)&&normalize(u.text).includes(normalize(query))))||
       rows.find(r=>r.en.some(u=>m?.needles?.some(t=>normalize(u.text).includes(normalize(t)))))||
       rows.find(r=>r.zh.some(u=>m?.zhNeedles?.some(t=>u.text.includes(t))));
     if((hit.unitId||point)&&!selected)return empty;
     // A point-level excerpt must belong to the same aligned unit in this edition.
     text=selected&&(!zh||selected.aligned)?selected[lang].map(u=>u.text).join(''):
       zh?(point||selected&&rows.length>1?'':sourceZh):en;
   }else if(index==null){text=zh?tr?.titleZh:a.title;}
   if(zh&&!hasChinese(text)){
     const r=window.REQUIREMENTS_DATA?.requirements.find(r=>r.id===hit.requirement?.id);
     if(!r||r.provisionRefs?.[0]!==a.id||!window.REQUIREMENTS_DATA.publishable(r)||!r.sourceRefs?.some(s=>s.articleId===a.id&&s.documentId===a.document_id)||
        index!=null&&r.paragraphIndex!==index)return empty;
     text=r.summaryZh;
     if(!hasChinese(text))return empty;
   }
   if(!text)return empty;
   const needle=normalize(query);
   const literal=!!needle&&normalize(text).includes(needle);
   const ranges=S.vocabulary?.ranges(text,[...(literal?[query]:[]),...(terms[lang]||[])]);
   const at=literal?text.toLowerCase().indexOf(query.trim().toLowerCase()):ranges?.[0]?.[0]??0;
   let start=Math.max(0,at-(zh?36:52)),end=Math.min(text.length,start+(zh?118:182));
   if(!zh&&start>0&&/\w/.test(text[start-1])&&/\w/.test(text[start])){
     const space=text.indexOf(' ',start);if(space!==-1&&space<at)start=space+1;
   }
   if(!zh&&end<text.length&&/\w/.test(text[end])){
     const space=text.lastIndexOf(' ',end);if(space>Math.max(start,at))end=space;
   }
   if(zh&&!han.test(text.slice(start,end))){
     const first=text.search(han);
     if(first<0)return empty;
     start=first;end=start+118;
   }
   const excerpt=text.slice(start,end).trim();
   return {text:(start?'…':'')+excerpt+(text.length>end?'…':''),literal:literal&&normalize(excerpt).includes(needle),missing:false};
 }
 const englishLabels={
  "检索资料未加载，请刷新重试": "Search data unavailable. Reload to retry.",
  "相关性": "Sort",
  "相关性优先": "Relevance",
  "生效时间优先": "Latest entry into force",
  "法规状态": "Legal status",
  "全部状态": "All statuses",
  "未生效": "Not in force",
  "已生效": "In force",
  "法规范围": "Policy scope",
  "全部法规": "All policies",
  "搜索全部政策": "Search all policies",
  "筛选搜索结果": "Search filters",
  "已应用筛选": "Filters applied",
  "当前限定：": "Scope: ",
  "请选择词义": "Choose a meaning",
  "推荐关键词": "Suggested terms",
  "选择词义": "Select meaning",
  "相关检索": "Related searches",
  "当前筛选条件下暂无匹配内容": "No matches with these filters",
  "无相关结果": "No results",
  "仅找到主题关联，未定位到直接条文依据": "Related topic only; no matching provision",
  "该政策正文尚未入库": "Policy text unavailable",
  "选择词义后查看对应条文": "Choose a meaning to see provisions",
  "本库尚未收录该政策": "Policy outside the collection",
  "未找到对应条款": "Provision not found",
  "清除筛选": "Clear filters",
  "换个词试试": "Try another term",
  "收起更多政策": "Show fewer policies",
  "更多相关政策": "More policies",
  "搜索结果": "Search results",
  "已通过 · 战略文件": "Adopted strategy",
  "已废止": "Repealed",
  "已撤回": "Withdrawn",
  "二读中": "Second reading",
  "一读中": "First reading",
  "谈判中": "In negotiation",
  "已通过·待生效": "Adopted",
  "规划中": "Planned",
  "已提案": "Proposed",
  "查看关键义务总览": "View key requirements",
  "查看政策": "View policy",
  "查看参与记录": "View participation",
  "预览": "Preview",
  "收起条款": "Show fewer provisions",
  "其他更多条款": "More provisions",
  "更多条款": "Show more",
  "政策库": "Policy library",
  "灵感库": "Inspiration library",
  "查看原文": "View source",
  "打开资料": "Open item",
  "部分资料读取失败": "Some materials could not be loaded",
  "重试": "Retry",
  "查看更多": "Show more",
  "没有匹配的收藏": "No matching saved items",
  "还没有收藏资料": "No saved items",
  "我的备注": "My note",
  "摘录": "Excerpt",
  "插入引用": "Insert citation",
  "登记已核对": "Mark as checked",
  "展开更多": "Show more",
  "当前范围未找到匹配内容。": "No matches in this collection.",
  "官方法律依据": "Official legal basis",
  "官方原文": "Official text"
};
 const ui=(label,lang)=>lang==='en'?(englishLabels[label]??label):label;
 window.SearchResults=Object.freeze({topicPolicyIds,discoveryPlan,savedPolicyAllowed,ui,detectQueryLanguage,displayLanguage,getLocalizedSearchSnippet,policyTitle,locationLabel,forceDate,forceEvent,group,statusBucket,partition,provisionKey,policyResults,baseId,catalogue});
})();
