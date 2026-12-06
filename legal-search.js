/* Unified, local provision retrieval. Original text is immutable; all expansion
   is explicit in search-dictionary.js. No inferred legal equivalence. */
(() => {
 'use strict';
 const normalize=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ').trim();
 const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const patterns=new Map();
 const cache=new Map();
 const collator=new Intl.Collator('en',{numeric:true});
 const literal=(hay,term)=>{
  if(!term)return false;
  if(!patterns.has(term)&&patterns.size>=1800)patterns.clear();
  if(!patterns.has(term))patterns.set(term,new RegExp((/^[a-z0-9]/.test(term)?'(^|[^a-z0-9])':'')+escape(term)+(/[a-z0-9]$/.test(term)?'(?=$|[^a-z0-9])':''),'u'));
  return patterns.get(term).test(hay);
 };
 const entries=window.SEARCH_DICTIONARY?.entries||[];
 const aliasMap=new Map();
 for(const e of entries){e.terms=[...new Set([e.en,e.zh,...e.aliases,...e.variants].map(normalize))];for(const t of [...e.terms,...(e.query_aliases||[]).map(normalize)])aliasMap.set(t,e);}
 const topics=entries.map(e=>({...e,label:e.zh,groups:e.match_groups||[e.terms],aliases:e.terms}));
 const documents=new Map((window.LEGAL_LIBRARY?.documents||[]).map(d=>[d.id,d]));
 const policies=new Map((window.RESEARCH_UPDATE?.dossiers||[]).map(p=>[p.id,p]));
 const requirements=new Map();
 for(const r of window.REQUIREMENTS_DATA?.requirements||[]){if(r.verificationStatus==='needs_review'||r.overviewFeatured===false&&window.REQUIREMENTS_DATA.requirements.some(other=>other.id.startsWith(r.id+'-')))continue;for(const id of r.subjectRefs||r.provisionRefs.slice(0,1)){const list=requirements.get(id)||[];list.push(r);requirements.set(id,list);}}
 const domains=window.PRODUCT_DOMAINS||[];
 const productsByProvision=new Map();
 for(const d of domains)for(const link of d.links){
  if(!link.provision_scoped)continue;
  for(const id of link.provisionRefs){
   const products=productsByProvision.get(id)||new Set();products.add(d.id);productsByProvision.set(id,products);
  }
 }
 const records=(window.LEGAL_LIBRARY?.articles||[]).map(a=>{
  const document=documents.get(a.document_id),p=policies.get(document?.policy_id),translated=window.BilingualReader?.get(a);
  const paragraphs=a.text.split('\n\n').filter(p=>p.trim());
  return {...a,kind:a.kind||'article',document,policy_name_zh:p?.name||'',policy_name_en:p?.en||'',product_ids:[...new Set([...(a.product_ids||domains.filter(d=>d.links.some(l=>!l.provision_scoped&&l.policy_id===p?.id)).map(d=>d.id)),...(productsByProvision.get(a.id)||[])])],hay:normalize(a.title+' '+a.text),titleHay:normalize(a.title),
   bodyHay:normalize(a.text),paragraphs, paragraphText:paragraphs.map(normalize), translatedText:translated?.paragraphs.map(p=>normalize(p.zh))||[],
   translationRecord:translated,chinese:translated?normalize(translated.titleZh+' '+translated.paragraphs.map(p=>p.zh).join(' ')):'',
   metadata:normalize([document?.title,document?.celex,p?.name,p?.en,p?.code,p?.reference,p?.reference?.replace('(EU) ',''),...(p?.aliases||[])].join(' '))};
 });
 // A car park or a toy racing set is a different concept. Keep the original searchable as a phrase.
 const exclusions=new Map(entries.filter(e=>e.excluded_phrases?.length).map(e=>[e.id,new RegExp('(^|[^a-z0-9])(?:'+e.excluded_phrases.map(normalize).map(escape).join('|')+')(?![a-z0-9])','gu')]));
 function conceptText(hay,entry){
  const exclusion=entry&&exclusions.get(entry.id);
  return exclusion?hay.replace(exclusion,(match,prefix)=>prefix+' '.repeat(match.length-prefix.length)):hay;
 }
 function termMatch(hay,e){
  if(!e)return [];
  hay=conceptText(hay,e);
  if(e.match_groups){
   const groups=e.match_groups.map(g=>g.map(normalize).filter(t=>literal(hay,t)));
   if(groups.some(g=>!g.length))return [];
   if(e.max_distance&&!groups[0].some(t=>{let i=-1;while((i=hay.indexOf(t,i+1))>=0){if(groups[1].some(u=>literal(hay.slice(Math.max(0,i-e.max_distance),i+e.max_distance),u)))return true;}return false;}))return [];
   return groups.flat();
  }
  return e.terms.filter(t=>literal(hay,t));
 }
 // Greedy phrases preserve concepts such as 'recycled content' in mixed queries.
 const aliases=[...aliasMap.keys()].sort((a,b)=>b.length-a.length);
 function tokenize(q){
  const out=[];let rest=q;
  while(rest){const phrase=aliases.find(t=>rest===t||rest.startsWith(t+' '));
   const term=phrase||rest.split(' ')[0];out.push({term,entry:aliasMap.get(term)});rest=rest.slice(term.length).trim();}
  return out;
 }
 function search(query,policyIds){
  const q=normalize(query).replace(/第\s*(\d+[a-z]*)\s*条(?:\s*第\s*(\d+[a-z]*)\s*款)?(?:\s*[(（]([a-z]+)[)）]项?)?/g,
    (_,num,para,point)=>' article '+num+(para?'('+para+')':'')+(point?'('+point+')':'')).trim();
  const entry=aliasMap.get(q),tokens=tokenize(q);
  const key=JSON.stringify([q,policyIds?[...policyIds].sort():null]);
  if(cache.has(key))return cache.get(key);
  const locator=/(?:^|\s)(?:article|art\.?)\s*(\d+[a-z]*)\s*(?:\((\d+[a-z]*)\)(?:\s*\(([a-z]+)\))?)?$/.exec(q);
  const section=/^(section|recital)\s+(\d+(?:\.\d+)*)$/.exec(q);
  const locatorPolicy=locator?q.slice(0,locator.index).trim():'';
  const annex=/(?:^|\s)(?:annex|附件)\s*([ivxlcdm]+[a-z]?|\d+[a-z]?)$/i.exec(q.replace(/([^\s])附件/g,'$1 附件'));
  const annexPolicy=annex?q.replace(/([^\s])附件/g,'$1 附件').slice(0,annex.index).trim():'';
  function samePolicy(a,term){return !term||literal(a.metadata,term)||termMatch(a.metadata,aliasMap.get(term)).length;}
  const romans=['','i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii','xiii','xiv'];
  function annexNumber(value) {
   const n=normalize(value), arabic=/^(\d+)([a-z]?)$/.exec(n);
   if(!arabic)return n;
   const roman=[...romans,'xv','xvi','xvii','xviii','xix','xx'][Number(arabic[1])];
   return roman?roman+arabic[2]:n;
  }
  const paragraphRE=locator?.[2]?new RegExp('^'+locator[2]+'\\.(?:\\s|$)'):null;
  const pointRE=locator?.[3]?new RegExp('(?:^|[;:.]\\s*(?:(?:and|or)\\s+)?)\\('+locator[3]+'\\)(?=\\s|$)','i'):null;
  function locationIndex(a) {
   if(!paragraphRE)return 0;
   const start=a.paragraphs.findIndex(p=>paragraphRE.test(p));
   if(start<0||!locator[3])return start;
   for(let i=start;i<a.paragraphs.length;i++){
    if(i>start&&/^\d+[a-z]*\.(?:\s|$)/i.test(a.paragraphs[i]))break;
    if(pointRE.test(a.paragraphs[i]))return i;
   }
   return -1;
  }
  const exactPolicies=new Set([...policies.values()].filter(p=>[p.name,p.en,p.code,p.reference,p.celex,...(p.aliases||[]),p.reference?.replace(/^(?:Regulation|Directive)\s*/i,''),p.reference?.match(/\b\d{1,4}\/\d{1,4}\b/)?.[0]].some(v=>normalize(v)===q)).map(p=>p.id));
  const hits=[];
  for(const a of records){
   if(!a.document||(policyIds&&!policyIds.includes(a.document.policy_id)))continue;
   let kind='',field='',needles=[],score=0,located=-1;
   const association=entry&&(a.search_associations||[]).find(x=>x.term_id===entry.id&&x.source_url&&x.reason);
   const textQuery=!!q&&!locator&&!annex;
   const direct=textQuery&&literal(conceptText(a.hay,entry),q),syn=textQuery?termMatch(a.hay,entry):[],zhDirect=textQuery&&literal(conceptText(a.chinese,entry),q),zhSyn=textQuery?termMatch(a.chinese,entry):[];
   if(!q){kind='browse';score=1;}
   else if(section){
    if(a.kind===section[1]&&normalize(a.number)===section[2]){kind='direct';field='原文位置';score=2800;located=0;}
   }else if(locator){
    if(samePolicy(a,locatorPolicy)&&a.kind==='article'&&normalize(a.number)===locator[1]&&((located=locationIndex(a))>=0)){kind='direct';field='条文编号';score=1000;}
   }else if(annex){
    if(samePolicy(a,annexPolicy)&&a.kind==='annex'&&annexNumber(a.number)===annexNumber(annex[1])){kind='direct';field='附件编号';score=1000;}
   }else if(direct){kind='direct';field=literal(conceptText(a.bodyHay,entry),q)?'英文原文':'英文条文标题';needles=[q];score=1000;}
   else if(zhDirect){kind='translation';field='已有中文参考译文（非官方）';needles=[q];score=850;}
   else if(syn.length){kind='synonym';field='英文原文';needles=syn;score=700;}
   else if(zhSyn.length){kind='synonym';field='已有中文参考译文（非官方）';needles=zhSyn;score=650;}
   else if(literal(a.metadata,q)||termMatch(a.metadata,entry).length){kind='related';field='政策名称或法规编号';score=300;}
   else if(association){kind='related';field=association.field||'官方说明对应条款';score=280;}
   else if(entry&&a.topic_ids?.includes(entry.id)){kind='related';field='已录入的条文议题关联';score=250;}
   else if(tokens.length>1){
    const parts=tokens.map(t=>{
     if(literal(conceptText(a.hay,t.entry),t.term))return {rank:3,terms:[t.term]};
     const terms=termMatch(a.hay,t.entry);if(terms.length)return {rank:2,terms};
     if(literal(conceptText(a.chinese,t.entry),t.term)||termMatch(a.chinese,t.entry).length)return {rank:2,terms:[t.term]};
     if(literal(a.metadata,t.term)||termMatch(a.metadata,t.entry).length)return {rank:1,terms:[]};
     return null;
    });
    if(parts.every(Boolean)){const rank=Math.min(...parts.map(p=>p.rank));kind=rank===3?'direct':rank===2?'synonym':'related';field=rank===1?'条文与政策信息组合':'条文组合检索';score=rank===3?950:rank===2?600:200;needles=parts.flatMap(p=>p.terms);}
   }
   const kr=(requirements.get(a.id)||[]).find(r=>{const h=normalize([r.titleZh,r.summaryZh,r.obligationZh].join(' '));return q&&(literal(h,q)||termMatch(h,entry).length);});
   if(!score&&kr&&!locator&&!annex&&!section){kind='related';field='已核对的关键规定摘要';score=1;}
   if(!score)continue;
   const reasons=[];
   if(!q)score=1;
   else if(exactPolicies.has(a.document.policy_id)){score=3000;reasons.push('法规名称、简称或编号精确匹配');}
   else if(locator||annex){score=2800;reasons.push('指定条文编号');}
   else {score={direct:2450,translation:1850,synonym:1300,related:650}[kind]||1;reasons.push({direct:'英文原文命中',translation:'中文参考译文命中',synonym:'中英术语映射',related:'有依据的关联'}[kind]);
    if(kr){score+=120;reasons.push('关键规定对应条文');}
    if(kind==='direct'&&literal(conceptText(a.titleHay,entry),q)){score+=100;reasons.push('条文标题命中');}
    else if(kind==='synonym'&&termMatch(a.titleHay,entry).length){score+=70;reasons.push('标题术语映射');}
    if(kind==='direct'&&q.includes(' ')){score+=30;reasons.push('完整短语');}if(entry?.preferred_provisions?.some(r=>r.article_id===a.id)){score+=association?150:120;reasons.push('官方依据对应的具体条款');}
    if(a.kind!=='article'){score-=120;reasons.push(a.kind==='recital'?'序言背景':'附件内容');}
   }
   let paragraphIndex=association?a.paragraphs.findIndex(p=>normalize(p).includes(normalize(association.excerptContains))):-1;
   if(kind==='direct'&&!locator&&!annex)paragraphIndex=a.paragraphText.findIndex(p=>literal(conceptText(p,entry),q));
   if(kind==='translation')paragraphIndex=a.translatedText.findIndex(p=>literal(conceptText(p,entry),q));
   if(located>=0)paragraphIndex=located;
   if(paragraphIndex<0&&entry)paragraphIndex=a.paragraphText.findIndex(p=>termMatch(p,entry).length);
   if(paragraphIndex<0)paragraphIndex=a.paragraphText.findIndex(p=>needles.some(t=>literal(p,t)));
   if(paragraphIndex<0)paragraphIndex=0;
   const paragraph=a.paragraphs[paragraphIndex]||'',at=0;
   const first=needles.map(t=>normalize(paragraph).indexOf(t)).filter(i=>i>=0);let start=Math.max(0,(first.length?Math.min(...first):at)-100);if(start>0)start=paragraph.lastIndexOf(' ',start)+1;
   let end=Math.min(paragraph.length,start+230);if(end<paragraph.length){const boundary=paragraph.lastIndexOf(' ',end);if(boundary>start+150)end=boundary;}
   const snippet=(start?'…':'')+paragraph.slice(start,end)+(paragraph.length>end?'…':'');
   const paragraphMatches=[];
   for(let i=0;q&&i<a.paragraphs.length;i++){
    const text=a.paragraphs[i],h=conceptText(a.paragraphText[i],entry),enDirect=literal(h,q),mapped=termMatch(h,entry),translated=conceptText(a.translatedText[i]||'',entry);
    const isLocator=i===located;
    if((locator||annex) ? (locator?.[2]?isLocator:i===paragraphIndex) : (enDirect||mapped.length||(literal(translated,q)||termMatch(translated,entry).length)||association&&i===paragraphIndex)){
     const terms=enDirect?[q]:mapped.length?mapped:needles;
     const positions=terms.map(t=>h.indexOf(t)).filter(x=>x>=0);let start=Math.max(0,(positions.length?Math.min(...positions):0)-70);if(start)start=text.lastIndexOf(' ',start)+1;
     let end=Math.min(text.length,start+230);if(end<text.length){const b=text.lastIndexOf(' ',end);if(b>start+150)end=b;}
     const prefix=/^(\d+[a-z]?\.)\s/.exec(text);
     if(isLocator&&pointRE){const match=pointRE.exec(text);start=Math.max(0,match.index+match[0].lastIndexOf('('));end=Math.min(text.length,start+225);}
     paragraphMatches.push({zhNeedles:[...new Set([...(literal(translated,q)?[q]:[]),...termMatch(translated,entry)])],id:a.id+'-p-'+i,index:i,label:isLocator&&locator?.[3]?'第'+locator[2]+'款('+locator[3]+')项':prefix?'第'+prefix[1].slice(0,-1)+'款':'文本段 '+(i+1),snippet:(start?'…':'')+text.slice(start,end)+(end<text.length?'…':''),needles:terms,rank:enDirect?3:mapped.length?2:1});
    }
   }
   paragraphMatches.sort((a,b)=>b.rank-a.rank||a.index-b.index);
   if(paragraphMatches.length&&!locator?.[2])paragraphIndex=paragraphMatches[0].index;
   const labels={direct:'原文直接命中',synonym:'同义词命中',related:'主题关联命中',translation:'中文参考译文命中',browse:''};
   hits.push({...a,query:query,displayEn:[...(entry?.terms||[]),...tokens.flatMap(t=>t.entry?.terms||[])].filter(t=>!/[\p{Script=Han}]/u.test(t)),displayZh:[...(entry?.terms||[]),...tokens.flatMap(t=>t.entry?.terms||[])].filter(t=>/\p{Script=Han}/u.test(t)),zhNeedles:[...new Set(paragraphMatches.flatMap(m=>m.zhNeedles))],requestedParagraph:!!locator?.[2],score,rank_reasons:reasons,requirement:kr?{id:kr.id,title:kr.titleZh,summary:kr.summaryZh}:null,paragraphMatches,positionCount:paragraphMatches.length,match_kind:kind,match_label:labels[kind],match_field:field,matched_terms:needles,paragraphIndex,snippet:paragraphMatches.find(p=>p.index===paragraphIndex)?.snippet||snippet,needles,topic:entry?.zh||'',match_source_url:association?.source_url||'',match_note:kind==='related'?(association?association.reason+' 不表示本条原文包含该关键词。':'命中'+field+'；不表示本条原文包含该关键词。'):entry?.id==='mechanical-recycling'&&['物理循环','物理回收'].includes(q)?'按机械回收术语检索，不等同于所有物理处理。':''});
  }
  hits.sort((a,b)=>b.score-a.score||a.document.policy_id.localeCompare(b.document.policy_id)||collator.compare(a.number,b.number)||a.id.localeCompare(b.id));
  if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(key,hits);
  return hits;
 }
 function keyProvisions(query,hits) {
  const term=aliasMap.get(normalize(query));
  if(!term?.preferred_provisions?.length)return [];
  const byId=new Map(hits.map(h=>[h.id,h]));
  return term.preferred_provisions.map(ref=>byId.get(ref.article_id)).filter(h=>h&&(
   h.search_associations?.some(a=>a.term_id===term.id&&a.source_url&&a.reason) ||
   term.source_refs?.some(s=>s.article_id===h.id) || (h.match_kind!=='related'&&h.positionCount>0)));
 }
 // These two translations omit "pre"/"post". Align only within this edition,
 // paragraph and exact English phrase. Do not add them as general legal synonyms.
 const readingAlignments=new Map([['fcm-recycled-plastics-32026R2376-lex-recital-8',[
   {index:0,en:'partially post-processed recycled plastics',zh:'部分加工后的再生塑料'},
   {index:0,en:'partially pre-processed plastic input',zh:'部分加工后的塑料输入'}
 ]]]);
 function pairedTerms(hit,index=null){
   if(!hit)return {en:[],zh:[]};
   const en=new Set([...(hit.needles||[]),...(hit.displayEn||[])]),zh=new Set([...(hit.displayZh||[]),...(hit.zhNeedles||[]),...(hit.query?[hit.query]:[])]);
   for(const pair of readingAlignments.get(hit.id)||[]){
     if(pair.index!==index||!normalize(hit.paragraphs[index]).includes(normalize(pair.en)))continue;
     if([...en].some(t=>normalize(t).replace(/-/g,' ')===normalize(pair.en).replace(/-/g,' ')))zh.add(pair.zh);
     if(zh.has(pair.zh))en.add(pair.en);
   }
   const answer=index===hit.paragraphIndex&&hit.answerTerms;
   if(answer)for(const t of answer.zh)zh.add(t);
   if(answer)for(const t of answer.en)en.add(t);
   // Only resolve the pronoun inside a passage that explicitly names its vehicle antecedent.
   if(en.has('vehicle parts and components')&&/vehicles? and in (?:their|its) parts and components/i.test(hit.paragraphs?.[index]||''))
     en.add('parts and components');
   return {en:[...en],zh:[...zh]};
 }
 const vocabulary=window.createProvisionLexicon?.(records,documents,policies,aliasMap,search);
 // Catalogue headings add navigational candidates only; they are never paragraph quotations.
 const titles=records.flatMap(a=>{
  const t=window.AnnexTitles?.[a.id];
  return t?.verificationStatus==='verified'?[{a,zh:normalize(t.shortTitleZh),en:normalize(t.shortTitleEn)}]:[];
 });
 const primary=vocabulary?.search||search;
 function withAnnexTitles(raw,scope,senses){
  const hits=primary(raw,scope,senses),q=normalize(raw),plan=vocabulary?.analyse(raw,senses);
  if(q.length<2||!titles.length)return hits;
  const scopedIntent=plan?.locator||plan?.choices.length||plan?.missing.length||plan?.unindexed.length||['document','provision','institution'].includes(plan?.intent?.queryIntent);
  const concept=plan?.dimensions.length===1&&!scopedIntent&&plan.dimensions[0];
  const names=concept?.id?[q,...concept.terms,...concept.zhTerms]:[q];
  const seen=new Set(hits.filter(h=>h.match_kind!=='related').map(h=>h.id));
  const extra=[];
  for(const {a,zh,en} of titles){
   if(seen.has(a.id)||scope&&!scope.includes(a.document.policy_id))continue;
   const exact=zh===q||en===q;
   if(!exact&&(scopedIntent||plan?.docIds.length&&!plan.docIds.includes(a.document_id)||!names.some(term=>term&&(literal(zh,term)||literal(en,term)))))continue;
   extra.push({...a,query:raw,score:1,match_kind:'catalogue',match_field:'附件目录名称',match_label:'附件目录名称',paragraphIndex:null,paragraphMatches:[],positionCount:0,needles:[],zhNeedles:[],matched_terms:[],rank_reasons:['附件目录名称']});
  }
  if(!extra.length)return hits;
  const added=new Set(extra.map(h=>h.id));
  return [...hits.filter(h=>!added.has(h.id)),...extra.sort((a,b)=>a.id.localeCompare(b.id))].sort((a,b)=>b.score-a.score);
 }
 const recordById=new Map(records.map(a=>[a.id,a]));
 const contentTerms=[...(window.PolicyContent?.actions||[]),...(window.PolicyContent?.directions||[])].map(item=>({
   item,zh:normalize(item.titleZh),en:normalize(item.titleEn)
 }));
 function contentSearch(query,scope,senses){
   const hits=withAnnexTitles(query,scope,senses),q=normalize(query);
   if(q.length<2)return hits;
   const found=new Map();
   for(const {item,zh,en} of contentTerms){
     if(scope&&!scope.includes(item.policyId)||q!==zh&&q!==en)continue;
     const a=recordById.get(item.sourceLocator.articleId),i=item.sourceLocator.paragraphIndex;
     if(!a||a.document_id!==item.versionId)continue;
     const matched=Number.isInteger(i)?[{id:a.id+'-p-'+i,index:i,label:'文本段 '+(i+1),needles:[item.titleEn],zhNeedles:[item.titleZh],rank:1}]:[];
     found.set(a.id,{...a,query,match_kind:'content_title',contentId:item.contentId,score:3000,needles:[item.titleEn],zhNeedles:[item.titleZh],
       matched_terms:[q],match_label:'已核对的内容标题',paragraphMatches:matched,paragraphIndex:i??null,paragraphId:matched[0]?.id,
       positionCount:matched.length});
   }
   return found.size?[...found.values(),...hits.filter(h=>!found.has(h.id))].sort((a,b)=>b.score-a.score):hits;
 }
 window.LegalSearch=Object.freeze({search:contentSearch,vocabulary,pairedTerms,keyProvisions,topics,documents,normalize,dictionary:window.SEARCH_DICTIONARY,policies});
})();
