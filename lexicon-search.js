/* Interpret the supplied vocabulary against edition-specific passages in memory. */
(() => {
  const {bundle,resolve,normalize} = window.CircuLexLexicon;
  const concepts = new Map(bundle.concepts.map(c => [c.id,c]));
  const ambiguous = new Set([...bundle.ambiguities.map(a=>a.normalized_alias),
    ...bundle.search_rules.context_required_expressions.map(normalize)]);
  const escape = t => t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const latin = '[\\p{Script=Latin}\\p{N}\\p{M}_]';
  const isWord = c => c && new RegExp(latin,'u').test(c);
  const reCache = new Map();
  function pattern(term) {
    if (!reCache.has(term)) {
      if(reCache.size>8000)reCache.clear();
      reCache.set(term,new RegExp((isWord(term[0])?'(?<!'+latin+')':'') + escape(term) +
        (isWord(term.at(-1))?'(?!'+latin+')':''),'u'));
    }
    return reCache.get(term);
  }
  const unique = xs => [...new Set(xs.filter(Boolean))];
  // Character offsets in the source are never inferred from positions in collapsed whitespace.
  function ranges(text,terms) {
    const needles=unique(terms.map(normalize)).sort((a,b)=>b.length-a.length);
    if (!needles.length||!text) return [];
    let folded='',offset=0;
    const starts=[],ends=[];
    for(const char of text){
      const end=offset+char.length;
      const normalized=char.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[\s\u00ad\-\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/gu,m=>m==='\u00ad'?'':' ');
      for(let i=0;i<normalized.length;i++){
        if(normalized[i]===' '&&folded.endsWith(' ')){ends[ends.length-1]=end;continue;}
        folded+=normalized[i];starts.push(offset);ends.push(end);
      }
      offset=end;
    }
    if(!needles.some(t=>folded.includes(t)))return [];
    const regex=new RegExp(needles.map(t=>pattern(t).source).join('|'),'gu');
    return Array.from(folded.matchAll(regex),m=>[starts[m.index],ends[m.index+m[0].length-1]]);
  }
  const norm = t=>normalize(String(t||'').replace(/\u00ad/g,''));
  const base = celex=>String(celex||'').toUpperCase().replace(/^0(\d{4}[A-Z]+\d{4})-\d{8}$/,'3$1');
  const locatorRE=/(?:\b(?:article|art\.?)\s*(\d+[a-z]?)\s*((?:\(\s*[a-z\d]+\s*\)\s*)*)|第\s*(\d+[a-z]?)\s*条(?:\s*第\s*(\d+[a-z]?)\s*款)?(?:\s*[（(]([a-z])[）)]项?)?|(?:annex|附件)\s*([ivxlcdm]+[a-z]?|\d+[a-z]?))(?![a-z\d])/iu;
  function create(records,documents,policies,legacyAliases,legacySearch) {
    const docs=[...documents.values()];
    const index=records.map(a=>({a,title:norm(a.title),heading:norm(a.section_heading),en:a.paragraphs.map(norm),
      zh:(a.translationRecord?.paragraphs||[]).map(p=>norm(p.zh)),zhTitle:norm(a.translationRecord?.titleZh)}));
    const exactLaw=new Map();
    for(const p of policies.values())for(const t of [p.code,p.id,p.en,p.name,p.celex,p.reference,...p.aliases||[]].filter(Boolean))exactLaw.set(norm(t),p.id);
    const planCache=new Map(),hitsCache=new Map();
    function remember(map,key,value,limit){if(map.size>=limit)map.delete(map.keys().next().value);map.set(key,value);return value;}
    function stems(c,en) {
      // Reuse established inflections only when the English headword is the same.
      const prior=legacyAliases.get(norm(c.en));
      const plurals=new Set([norm(c.en)+'s',norm(c.en)+'es',norm(c.en).replace(/y$/,'ies'),norm(c.en).replace(/s$/,'')]);
      return unique([...en,...(prior&&norm(prior.en)===norm(c.en)?(prior.variants||[]).filter(t=>plurals.has(norm(t))):[])]
        .map(norm).filter(t=>!ambiguous.has(t)));
    }
    // The WSR corpus already verifies these source-language formulations against the same concept.
    const wsrExport=legacyAliases.get('exports of waste');
    const projectAliases=new Map();
    if(wsrExport?.id==='waste-export'){
      for(const t of wsrExport.terms)projectAliases.set(norm(t),concepts.get('ce_177'));
    }
    function dimension(c) {
      // Display aliases may come from either curated vocabulary. They do not broaden retrieval.
      const prior=legacyAliases.get(norm(c.en));
      const priorZh=prior && norm(prior.en)===norm(c.en)?prior.terms.filter(t=>/\p{Script=Han}/u.test(t)):[];
      const displayZh=unique([c.zh,...c.aliases_zh,...c.acronyms,...priorZh].map(norm).filter(t=>!ambiguous.has(t)));
      return {id:c.id,zh:c.zh,en:c.en,displayZh,policy:c.document?.celex,
        terms:stems(c,[c.en,...c.aliases_en,...c.acronyms,...(c.id==='ce_177'&&wsrExport?wsrExport.terms.filter(t=>/^[a-z]/i.test(t)):[])]),zhTerms:unique([c.zh,...c.aliases_zh].map(norm).filter(t=>!ambiguous.has(t)))};
    }
    // Only resolved, single-hop relationships. A hierarchy is never an alias.
    const children=new Map(),parents=new Map(),associations=new Map(),byEnglish=new Map();
    function link(map,from,to){
      if(from===to)return;
      if(!map.has(from))map.set(from,new Set());
      map.get(from).add(to);
    }
    for(const c of concepts.values()){
      if(c.record_type!=='concept')continue;
      const name=norm(c.en);
      byEnglish.set(name,byEnglish.has(name)?null:c);
      for(const rel of c.relationships){
        if(rel.type==='broader'){link(children,rel.target_id,c.id);link(parents,c.id,rel.target_id);}
        if(rel.type==='related'||rel.type==='not_equivalent')link(associations,c.id,rel.target_id);
      }
    }
    const editorial=new Map((window.SEARCH_DICTIONARY?.entries||[]).map(e=>[e.id,e]));
    for(const e of editorial.values()){
      const c=byEnglish.get(norm(e.en));if(!c)continue;
      for(const id of e.narrower||[]){
        const child=byEnglish.get(norm(editorial.get(id)?.en));
        if(!child||e.related?.some(r=>r.id===id&&r.expand_search===false))continue;
        link(children,c.id,child.id);link(parents,child.id,c.id);
      }
    }
    const indexedById=new Map(index.map(row=>[row.a.id,row]));
    const exploring=/种类|类别|类型|有哪些|包括哪些|涵盖哪些|\b(?:types|kinds|categories|varieties|including)\b/i;
    const comparing=/区别|比较|差异|有何不同|相关技术|\b(?:compare|difference|differences|versus|distinguish|related techniques)\b/i;
    function prepareTerms(plan){
      const intent=plan.intent;
      if(intent?.queryIntent!=='thematic'||!plan.use||plan.locator||plan.choices.length||plan.missing.length||plan.unindexed.length||intent.unparsed.length)return;
      const dims=plan.dimensions.map(d=>concepts.get(d.id)||byEnglish.get(norm(d.en)));
      if(!intent.interpreted&&new Set(dims.filter(Boolean)).size<2)return;
      const candidates=new Map(),query=plan.query;
      function offer(c,priority){
        if(!c||c.record_type!=='concept'||!c.source_ids.length||norm(c.en)===query||ambiguous.has(norm(c.en)))return;
        candidates.set(c.id,Math.max(priority,candidates.get(c.id)??0));
      }
      const browse=exploring.test(query),compare=comparing.test(query);
      plan.termSearch=plan.dimensions.map((d,i)=>{
        const c=dims[i],narrower=[];
        if(c){
          const product=(window.PRODUCT_DOMAINS||[]).some(p=>intent.productIds.includes(p.id)&&[p.name,...p.keywords].some(t=>norm(t)===norm(c.en)||norm(t)===norm(c.zh)));
          // Lead with the legal quantity or mechanism, not the already named generic product.
          if(!product||dims.length===1)offer(c,70+(c.verification==='exact_term_checked'?8:0));
          if(browse){
            for(const id of [...children.get(c.id)||[]].slice(0,6)){
              const child=concepts.get(id);if(!child||child.record_type!=='concept')continue;
              narrower.push(dimension(child));offer(child,90);
            }
          }
          if(/上位概念|所属大类|\bbroader (?:category|concepts)\b/.test(query))
            for(const id of parents.get(c.id)||[])offer(concepts.get(id),95);
          if(compare)for(const id of associations.get(c.id)||[])offer(concepts.get(id),50);
        }
        return {conceptId:c?.id,literalEn:d.terms.filter(t=>pattern(t).test(query)),literalZh:d.zhTerms.filter(t=>pattern(t).test(query)),narrower};
      });
      plan.recommendIds=[...candidates].sort((a,b)=>b[1]-a[1]).map(([id])=>id);
    }
    function recommendations(plan,groups){
      const result=[];
      if(!plan?.recommendIds?.length||!groups.length)return result;
      for(const id of plan.recommendIds){
        const c=concepts.get(id),label=norm(c.en);
        // Recommend only a term actually attested in the filtered English passages.
        if(groups.some(g=>g.hits.some(h=>{
          const row=indexedById.get(h.id);
          return row&&(pattern(label).test(row.title)||row.en.some(s=>s.includes(label)&&pattern(label).test(s)));
        })))result.push({conceptId:id,en:c.en});
        if(result.length===3)break;
      }
      return result;
    }
    const understanding=window.createQueryUnderstanding?.({policies,documents,legacyAliases,concepts,norm,base});
    const requirementsByArticle=new Map();
    for(const r of window.REQUIREMENTS_DATA?.requirements||[]){
      if(!window.REQUIREMENTS_DATA.publishable?.(r)||r.overviewFeatured===false)continue;
      for(const id of r.subjectRefs||r.provisionRefs.slice(0,1)){
        const doc=indexedById.get(id)?.a.document;
        if(!doc||!r.sourceRefs.some(ref=>ref.articleId===id&&ref.documentId===doc.id))continue;
        if(!requirementsByArticle.has(id))requirementsByArticle.set(id,[]);
        requirementsByArticle.get(id).push({r,text:norm([r.titleZh,r.summaryZh,r.responsibleActors].join(' '))});
      }
    }
    function matchedRequirement(a,plan,index){
      if(plan.intent?.queryIntent!=='thematic')return null;
      let best=null,coverage=0;
      for(const {r,text} of requirementsByArticle.get(a.id)||[]){
        const clause=/^Article\s+\d+[a-z]?\s*\((\d+[a-z]?)\)/i.exec(r.paragraph||'');
        if(clause&&!a.paragraphs[index]?.startsWith(clause[1]+'.'))continue;
        const n=plan.dimensions.filter(d=>[...d.zhTerms,...d.terms].some(t=>text.includes(t)&&pattern(t).test(text))).length;
        if(n>coverage&&(n===plan.dimensions.length||n>=2)){best=r;coverage=n;}
      }
      return best;
    }
    function analyse(raw,senses='') {
      const key=JSON.stringify([raw,senses]);if(planCache.has(key))return planCache.get(key);
      const query=norm(raw);
      const section=/(?:\b(section|recital)\s+(\d+(?:\.\d+)*)(?![\w.])|第\s*(\d+(?:\.\d+)*)\s*节|序言第\s*(\d+)\s*段)/iu.exec(query);
      const loc=section||locatorRE.exec(query);
      const rest=(loc?query.slice(0,loc.index)+' '+query.slice(loc.index+loc[0].length):query).trim();
      const locator=section?((section[4]||section[1]==='recital'?'Recital ':'Section ')+(section[2]||section[3]||section[4])):loc?(loc[6]?'Annex '+loc[6]:'Article '+(loc[1]||loc[3])+
        (loc[2]?.replace(/\s/g,'')||'')+(loc[4]?'('+loc[4]+')':'')+(loc[5]?'('+loc[5]+')':'')):'';
      // A compositional Chinese amount query uses the actual PCR-content concept.
      const quantitative=/(?:多少|百分之几|最低.{0,6}(?:比例|含量)|what percentage|how much)/iu.test(rest);
      // Keep qualifiers such as materials, uses, dates and negations. Strip only question framing.
      const topicText=quantitative?rest
        .replace(/^(?:请问\s*)?(?:欧盟(?:对|针对|规定)?\s*)?(?:哪些|哪几类|哪种|什么类型的)?/u,'')
        .replace(/(?:再生材料|再生塑料|再生成分)(?:的)?(?:最低)?(?:含量|占比|比例)/gu,'再生含量')
        .replace(/[,，、\s]*(?:具体|分别|最低|要求)?(?:各)?(?:是|为|有)?多少(?:呢)?[?？。]?$/u,'')
        .replace(/(?:的)?要求[,，\s]*$/u,'').trim():rest;
      const wording=norm(projectAliases.get(rest)?.en||topicText.replace(/^pcr\s*(?:含量|比例)$/iu,'PCR content'));
      const parsed=resolve(wording,{includeSuggestions:true,includeSegments:true});
      const plan={query,quantitative,locator,dimensions:[],choices:[],suggestions:parsed.suggestions,ids:[],docIds:[],missing:[],unindexed:[],use:false,confirmed:false};
      const chosen=new Set(senses.split(',').map(id=>bundle.id_redirects[id]||id).filter(id=>concepts.has(id)));
      const segments=parsed.segments||[];
      const missingText=[];
      const companions=segments.filter(seg=>seg.matches.length===1&&!seg.matches[0].contextRequired).map(seg=>concepts.get(seg.matches[0].conceptId));
      let cursor=0;
      function bindPolicy(c) {
        const identity=c.document?.celex;
        const selected=docs.filter(d=>identity&&base(d.celex)===base(identity));
        if(selected.length)plan.docIds.push(...selected.map(d=>d.id));
        else if([...policies.values()].some(p=>identity&&p.celex&&base(p.celex)===base(identity)||!identity&&[p.en,p.code,p.name,...p.aliases||[]].some(n=>n&&norm(n)===norm(c.en))))plan.unindexed.push(policies.get(exactLaw.get(norm(c.en)))?.name||c.zh);
        else plan.missing.push(c.zh);
      }
      const edition=/^(?:celex\s*:\s*)?([0-9]{5}[a-z]{1,2}\d{4}(?:\s+\d{8}|\(\d{2}\))?)$/i.exec(rest);
      if(edition&&docs.some(d=>norm(d.celex)===edition[1])){
        const consolidated=edition[1].startsWith('0')||edition[1].includes('(');
        plan.docIds=docs.filter(d=>consolidated?norm(d.celex)===edition[1]:norm(base(d.celex))===edition[1]).map(d=>d.id);
        for(const c of bundle.concepts)if(c.document?.celex&&norm(c.document.celex)===edition[1])plan.ids.push(c.id);
        cursor=rest.length;
      }else if(exactLaw.has(rest)&&(
        locator&&!segments.some(s=>s.matches.filter(m=>concepts.get(m.conceptId).record_type==='policy').length>1)||
        !parsed.ambiguous&&!segments.some(s=>s.matches.some(m=>m.contextRequired||concepts.get(m.conceptId).record_type==='policy'))
      )){
        const pid=exactLaw.get(rest),owned=docs.filter(d=>d.policy_id===pid);
        const primary=owned.filter(d=>base(d.celex)===policies.get(pid)?.celex);
        plan.docIds=(locator&&primary.length?primary:owned).map(d=>d.id);
        const law=policies.get(pid);
        if(!plan.docIds.length)plan.unindexed.push(law.name);
        const concept=bundle.concepts.find(c=>c.document?.celex&&base(c.document.celex)===base(law.celex));
        if(concept)plan.ids.push(concept.id);
        cursor=rest.length;
      }else for(const seg of segments){
        missingText.push(wording.slice(cursor,seg.start));cursor=seg.end;
        let matches=seg.matches;
        const selected=matches.filter(m=>chosen.has(m.conceptId));
        const contextual=matches.filter(m=>companions.some(c=>c.domains.includes(concepts.get(m.conceptId).domain)));
        const policyChoices=matches.filter(m=>concepts.get(m.conceptId).record_type==='policy');
        if(selected.length===1){matches=selected;plan.confirmed=true;}
        else if(locator&&policyChoices.length===1)matches=policyChoices;
        else if(matches.length>1&&contextual.length===1){matches=contextual;plan.confirmed=true;}
        else if(matches.length>1||matches.some(m=>m.contextRequired)){
          plan.choices.push(...matches);continue;
        }
        const c=concepts.get(matches[0].conceptId);plan.ids.push(c.id);
        if(c.record_type==='policy')bindPolicy(c);else if(c.id==='pm_077'){
          // This term names a material AND a use. Require both in the same passage for a text hit.
          plan.dimensions.push(dimension(concepts.get('pm_078')),{id:c.id,zh:'食品接触',en:'food contact',terms:['food contact','contact with food','contact with foods'],zhTerms:['食品接触','接触食品']});
        }else plan.dimensions.push(dimension(c));
      }
      missingText.push(wording.slice(cursor));
      const residues=missingText.map(t=>t.replace(/^[\s,，、+]+|[\s,，、+]+$/g,'')).filter(t=>t&&!/^(?:与|及|的|和|and|in|of)$/iu.test(t)&&!(quantitative&&/^(?:有|其|中的?|中有|的|中需要|须含|需含)$/u.test(t)));
      const old=legacyAliases.get(norm(raw));
      // Retain existing precisely curated compound queries when the new vocabulary
      // covers only a substring, e.g. 再生塑料比例.
      plan.use=!!(locator||segments.length||plan.docIds.length)&&!(old&&residues.length&&!plan.choices.length&&!locator);
      for(const t of residues){
        const e=legacyAliases.get(t);
        const product=window.PRODUCT_DOMAINS?.find(d=>d.name===t||d.keywords?.includes(t));
        const productRecord=product&&bundle.concepts.find(c=>c.zh===product.name+'品'||c.zh===product.name);
        if(productRecord){plan.dimensions.push(dimension(productRecord));plan.ids.push(productRecord.id);}
        else plan.dimensions.push({terms:unique([t,...e?[e.en,...e.variants||[]]:[]].map(norm)),zhTerms:[t],zh:t,residual:t});
      }
      if(!segments.length&&!locator&&exactLaw.has(rest)){plan.use=true;plan.dimensions=[];plan.docIds=docs.filter(d=>d.policy_id===exactLaw.get(rest)).map(d=>d.id);if(!plan.docIds.length)plan.unindexed.push(policies.get(exactLaw.get(rest)).name);}
      const candidateCodes=bundle.search_rules.query_presets.filter(p=>p.seed_ids?.some(id=>plan.ids.includes(id))).flatMap(p=>p.candidate_policy_celex||[]);
      if(!candidateCodes.length)for(const id of plan.ids){
        for(const url of concepts.get(id).source_urls||[]){
          const celex=/CELEX(?:%3a|:)([035]\d{4}[a-z]{1,2}\d{4})/i.exec(url);
          const eli=/\/eli\/(reg|dir|dec)(?:_(?:impl|del))?\/(\d{4})\/(\d+)/i.exec(url);
          if(celex)candidateCodes.push(celex[1].toUpperCase());
          else if(eli)candidateCodes.push('3'+eli[2]+({reg:'R',dir:'L',dec:'D'})[eli[1]]+eli[3].padStart(4,'0'));
        }
      }
      plan.candidatesAbsent=candidateCodes.length>0&&candidateCodes.every(code=>!docs.some(d=>base(d.celex)===code));
      if(understanding)understanding.interpret(raw,plan);
      // A literal, edition-bound heading can disambiguate an acronym in context.
      for(const law of policies.values()){
        const code=norm(law.code);
        if(!code||!query.startsWith(code+' ')||locator)continue;
        const heading=query.slice(code.length+1).trim();
        const headings=index.filter(r=>r.a.document.policy_id===law.id&&(r.title===heading||r.zhTitle===heading));
        if(!headings.length)continue;
        plan.use=true;plan.choices=[];plan.missing=[];plan.unindexed=[];
        plan.docIds=unique(headings.map(r=>r.a.document_id));plan.headingIds=headings.map(r=>r.a.id);
        plan.dimensions=[{en:heading,zh:heading,terms:[heading],zhTerms:[heading]}];
        if(plan.intent)Object.assign(plan.intent,{policyId:law.id,queryIntent:'thematic',unparsed:[]});
        break;
      }
      prepareTerms(plan);
      return remember(planCache,key,plan,100);
    }
    function snippet(text,terms){
      const r=ranges(text,terms)[0],start=Math.max(0,(r?.[0]||0)-70);
      return (start?'…':'')+text.slice(start,Math.max(start+235,r?.[1]||0))+(text.length>Math.max(start+235,r?.[1]||0)?'…':'');
    }
    const matchTerms=(text,terms)=>terms.filter(t=>text.includes(t)&&pattern(t).test(text));
    function search(raw,scope,senses=''){
      const key=JSON.stringify([raw,scope,senses]);if(hitsCache.has(key))return hitsCache.get(key);
      const p=analyse(raw,senses),inside=a=>(!scope||scope.includes(a.document.policy_id))&&(!p.docIds.length||p.docIds.includes(a.document_id));
      if(!p.use)return legacySearch(raw,scope);
      if(p.choices.length||p.missing.length||p.unindexed.length)return [];
      let located=null;
      if(p.locator)located=new Map(legacySearch(p.locator,scope).filter(inside).map(h=>[h.id,h]));
      if(located&&!p.dimensions.length)return [...located.values()].map(h=>({...h,query:raw,querySenses:senses,needles:[...(h.needles||[]),...(p.locator.match(/\((\d+)\)/)?[p.locator.match(/\((\d+)\)/)[1]+'.']:[])]}));
      const displayZh=unique(p.dimensions.flatMap(dim=>dim.displayZh||dim.zhTerms));
      const displayEn=unique(p.dimensions.flatMap(dim=>dim.terms));
      // Source wording for pm_100. Keep these reading variants out of relevance scoring.
      if(p.dimensions.some(dim=>dim.id==='pm_100'))displayEn.push(
        'vehicle parts and components','vehicle parts','parts and components of vehicles',
        'automotive components','vehicle parts or components'
      );
      const hits=[];
      for(const row of index){
        const {a}=row;if(!inside(a)||located&&!located.has(a.id)||p.headingIds&&!p.headingIds.includes(a.id))continue;
        const dims=p.dimensions,matched=new Set(),paragraphMatches=[];
        const titleNeedles=unique(dims.flatMap((dim,i)=>{const t=matchTerms(row.title,dim.terms);if(t.length||matchTerms(row.zhTitle,dim.zhTerms).length)matched.add(i);return t;}));
        const titleCoverage=matched.size;
        for(let i=0;i<row.en.length&&dims.length;i++){
          const en=[],zh=[];let coverage=0;
          for(let j=0;j<dims.length;j++){
            const m=matchTerms(row.en[i],dims[j].terms),n=matchTerms(row.zh[i]||'',dims[j].zhTerms);
            if(m.length||n.length){coverage++;matched.add(j);en.push(...m);zh.push(...n);}
          }
          if(!coverage)continue;
          const needles=unique(en),rank=coverage*10+(en.length?4:0)+(en.includes(p.query)?2:0)+(p.quantitative&&/\d\s*%/.test(row.en[i])?3:0);
          paragraphMatches.push({id:a.id+'-p-'+i,index:i,label:'文本段 '+(i+1),needles,zhNeedles:unique(zh),rank});
        }
        const sectionTerms=[];
        for(let j=0;j<dims.length;j++)if(!matched.has(j)){
          const m=matchTerms(row.heading,dims[j].terms);
          if(m.length){matched.add(j);sectionTerms.push(...m);}
        }
        let childMatch=null;
        if(matched.size!==dims.length){
          if(!p.termSearch||matched.size!==dims.length-1)continue;
          const missing=dims.findIndex((_,i)=>!matched.has(i)),children=p.termSearch[missing].narrower;
          if(!children.length)continue;
          // A narrower example must share a passage with ALL the other requested dimensions.
          // Never satisfy two missing concepts by walking a chain of related terms.
          const positions=[];
          for(let i=0;i<row.en.length;i++){
            const child=children.find(d=>matchTerms(row.en[i],d.terms).length);
            if(!child)continue;
            const others=dims.filter((_,j)=>j!==missing);
            const matches=others.map(d=>({en:matchTerms(row.en[i],d.terms),zh:matchTerms(row.zh[i]||'',d.zhTerms)}));
            if(matches.some(m=>!m.en.length&&!m.zh.length))continue;
            positions.push({id:a.id+'-p-'+i,index:i,label:'文本段 '+(i+1),conceptId:child.id,
              needles:unique([...matchTerms(row.en[i],child.terms),...matches.flatMap(m=>m.en)]),
              zhNeedles:unique([...matchTerms(row.zh[i]||'',child.zhTerms),...matches.flatMap(m=>m.zh)]),rank:10*dims.length+4});
          }
          if(!positions.length)continue;
          paragraphMatches.length=0;paragraphMatches.push(...positions);
          childMatch=p.termSearch[missing].conceptId;
        }
        if(p.ids.includes('pm_077')&&!paragraphMatches.some(m=>Math.floor(m.rank/10)===dims.length))continue;
        if(p.intent?.interpreted)for(const m of paragraphMatches){
          const complete=Math.floor(m.rank/10)===dims.length;
          m.rank+=understanding.passageBonus(p.intent,row.en[m.index])+(complete&&dims.length>1?30:0);
        }
        paragraphMatches.sort((x,y)=>y.rank-x.rank||x.index-y.index);
        const best=paragraphMatches[0],paragraphIndex=located?.get(a.id)?.paragraphIndex??best?.index??0;
        const needles=unique([...titleNeedles,...paragraphMatches.flatMap(m=>m.needles)]),zhNeedles=unique(paragraphMatches.flatMap(m=>m.zhNeedles));
        const kind=childMatch?'narrower':sectionTerms.length?'heading':!dims.length?'identity':p.confirmed?'context':needles.includes(p.query)?'direct':needles.length?'synonym':'translation';
        const literalScore=p.termSearch?.reduce((score,d)=>score+(d.literalEn.some(t=>needles.includes(t))||d.literalZh.some(t=>zhNeedles.includes(t))?8:0),0)||0;
        const intentScore=p.intent?.interpreted?understanding.provisionBonus(p.intent,a,best&&row.en[best.index]):0;
        const requirement=!childMatch&&matchedRequirement(a,p,paragraphIndex);
        const legalScore=p.termSearch?((requirement?170:0)+(p.intent.requestedFields.includes('obligation')&&a.kind==='recital'?-85:0)):0;
        const score=childMatch?600+Math.min(200,(best?.rank||0)+intentScore):({heading:900,identity:3000,direct:2350,synonym:1860,context:1550,translation:1150})[kind]+literalScore+intentScore+legalScore+(p.quantitative?titleCoverage*100+(best&&/\d\s*%/.test(row.en[best.index])?60:0):0)+(best?.rank||0)+Math.min(48,paragraphMatches.length)+(titleNeedles.length?105:0)+(a.kind==='article'?24:0)+(/^0/.test(a.document.celex)?16:0)+(dims.length===1&&dims[0].terms.includes(row.title)?75:0);
        for(const m of paragraphMatches){
          m.snippet=snippet(a.paragraphs[m.index],m.needles);
          const numbered=a.kind==='article'&&/^(\d+[a-z]?)\.\s/i.exec(a.paragraphs[m.index]);
          if(numbered)m.label='第'+numbered[1]+'款';
        }
        const answerTerms=p.intent?.interpreted&&best?understanding.answerTerms(p.intent,a.paragraphs[paragraphIndex],a.translationRecord?.paragraphs[paragraphIndex]?.zh):null;
        hits.push({...a,displayEn,displayZh,answerTerms,requirement:requirement?{id:requirement.id,summary:requirement.summaryZh}:null,query:raw,querySenses:senses,sectionTerms,paragraphMatches,paragraphIndex,positionCount:paragraphMatches.length,needles,zhNeedles,matched_terms:needles,
          snippet:paragraphMatches.find(m=>m.index===paragraphIndex)?.snippet||snippet(a.paragraphs[paragraphIndex]||'',needles),score,
          match_kind:kind,match_label:({heading:'章节标题命中',identity:'文件身份匹配',direct:'原文直接命中',synonym:'同义词命中',context:'已选词义',translation:'中文参考译文命中',narrower:'下位概念命中'})[kind],
          match_field:kind==='identity'?'法规编号':kind==='translation'?'中文参考译文':'条文标题或正文',
          rank_reasons:[kind==='identity'?'文件及版本匹配':dims.map(d=>d.en||d.zh).join(' + ')],topic:dims.map(d=>d.zh).join('、')});
      }
      // Existing sourced cross-references are suggestions, never legal text matches.
      if(p.dimensions.length===1&&!p.confirmed&&!located){
        const e=legacyAliases.get(norm(p.dimensions[0].en)),seen=new Set(hits.map(h=>h.id));
        if(e&&records.some(a=>a.search_associations?.some(s=>s.term_id===e.id))){
          for(const h of legacySearch(e.en,scope))if(!seen.has(h.id)&&inside(h)&&h.match_kind==='related'&&h.match_source_url)hits.push({...h,score:300});
        }
      }
      if(!hits.length&&(p.intent?.interpreted||p.intent?.queryIntent==='ambiguous')&&!located&&!p.choices.length){
        return remember(hitsCache,key,legacySearch(raw,scope).filter(inside),36);
      }
      hits.sort((a,b)=>b.score-a.score||a.number.localeCompare(b.number,'en',{numeric:true})||a.id.localeCompare(b.id));
      return remember(hitsCache,key,hits,36);
    }
    return {search,analyse,concepts,ranges,base,recommendations,indexEntries:()=>indexedById.values()};
  }
  window.createProvisionLexicon=create;
})();
