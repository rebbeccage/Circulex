/* Local reference translations; never match a translation to a different version. */
(() => {
  'use strict';
  const paragraphs = article => article.text.split('\n\n').filter(p => p.trim());
  function get(article) {
    const record = window.LEGAL_TRANSLATIONS?.entries?.[article.id];
    if (!record || record.sourceTitle !== article.title) return null;
    const source = paragraphs(article);
    if (source.length !== record.paragraphs.length || source.some((p, i) => p !== record.paragraphs[i].en)) return null;
    return record;
  }
  function excerpt(article, query = '') {
    const source = paragraphs(article), translation = get(article);
    const normalize = text => String(text).normalize('NFKC').toLowerCase();
    const needles = (article.needles || []).filter(Boolean).map(normalize);
    // A topic hit can have several terms: choose a paragraph containing all groups
    // where possible, then fall back to a literal term. Both columns use one index.
    const topic = window.LegalSearch?.topics.find(t => t.label === article.topic);
    let index = Number.isInteger(article.paragraphIndex) ? article.paragraphIndex : topic ? source.findIndex(p => topic.groups.every(g => g.some(t => normalize(p).includes(t)))) : -1;
    if (index < 0 && query && translation) index = translation.paragraphs.findIndex(p => normalize(p.zh).includes(normalize(query)));
    if (index < 0) index = source.findIndex(p => needles.some(t => normalize(p).includes(t)));
    if (index < 0) index = 0;
    return { en: !translation && query && article.snippet ? article.snippet : source[index] || '', zh: translation?.paragraphs[index]?.zh || '', index, translation };
  }
  // Coordinates always refer to UTF-16 offsets in the immutable stored paragraph.
  const cnNumbers='零一二三四五六七八九十';
  const romans='i ii iii iv v vi vii viii ix x xi xii xiii xiv xv xvi xvii xviii xix xx'.split(' ');
  const markerPattern=/[（(][ \t\u00a0]*([0-9]{1,4}|[a-z]{1,5}|[一二三四五六七八九十]+)[ \t\u00a0]*[)）]|(?<![\d.])(\d{1,3})\.(?!\d)|([a-z])\)|([一二三四五六七八九十]+)、/giu;
  function ordinal(label){
    if(/^\d+$/.test(label))return Number(label);
    if(cnNumbers.includes(label))return cnNumbers.indexOf(label);
    const parts=label.split('十');
    return parts.length===2?(cnNumbers.indexOf(parts[0])||1)*10+cnNumbers.indexOf(parts[1]):0;
  }
  // Conjunctions belong to the preceding text slice. They can separate the last
  // two points in both languages, including "；或(b)" and "; and, (b)".
  const boundary=/(?:[:：;；。.!?]|\n)\s*(?:(?:and\/or|and|or|和[／/]或|或者|或是|并且|以及|及|或|且|和|并)\s*[,，]?\s*)?(?:◄\s*)?$/iu;
  const commaBoundary=/[,，]\s*(?:(?:and|or|及|或|并)\s*[,，]?\s*)?$/iu;
  const quotations=text=>[...text.matchAll(/“[^”]*”|‘[^’]*’|「[^」]*」|「[^」]*$|"[^"\n]+"/gu)];
  function candidates(text,official,allowCommas){
    const result=[];
    const quotes=quotations(text);
    let quote=0;
    for(const m of text.matchAll(markerPattern)){
      const pos=m.index, raw=m[0], after=text.slice(pos+raw.length,pos+raw.length+24);
      const source=official.get(pos);
      if(source&&source[2]!==raw)continue;
      while(quote<quotes.length&&quotes[quote].index+quotes[quote][0].length<=pos)quote++;
      if(!source&&quote<quotes.length&&quotes[quote].index<pos)continue;
      const prefix=text.slice(Math.max(0,pos-18),pos);
      // Paragraph/list introductions end in punctuation. Citations and inline parentheses do not.
      if(!source&&(pos&&!boundary.test(prefix)&&!(allowCommas&&m[1]&&commaBoundary.test(prefix))||
        !after.trim()||/^\s*(?:[),，）、;；:=+×÷/]|(?:and|or|of)\b|项所|项和)/iu.test(after)))continue;
      if(!source&&m[2]&&pos&&/\d\s*\.\s*$/.test(prefix))continue;
      const label=(m[1]||m[2]||m[3]||m[4]).toLowerCase();
      let family=m[2]||m[4]?'paragraph':/^\d/.test(label)?'number':/^[一二三四五六七八九十]+$/.test(label)?'cn':'alpha';
      let n=ordinal(label);
      if(family==='alpha'){
        const lastAlpha=result.findLast(t=>t.family==='alpha');
        if(romans.includes(label)&&!(label.length===1&&lastAlpha?.n===label.charCodeAt(0)-97)){
          family='roman';n=romans.indexOf(label)+1;
        }else if(label.length===1)n=label.charCodeAt(0)-96;
        else continue;
      }
      if(n>0)result.push({pos,raw,label,family,n,depth:source?.[3],anchor:source?.[4]});
    }
    for(let i=1;i+1<result.length;i++){
      const m=result[i],before=result[i-1],after=result[i+1];
      if(m.family==='roman'&&m.label.length===1&&before.family==='alpha'&&after.family==='alpha'&&after.n===m.label.charCodeAt(0)-95){
        m.family='alpha';m.n=after.n-1;
      }
    }
    return result;
  }
  function structure(text,official=[],allowCommas=false){
    const marks=candidates(text,new Map(official.map(m=>[m[1],m])),allowCommas);
    const siblings=new Map(),stack=[],units=[];
    let uncertain=false;
    for(let i=0;i<marks.length;i++){
      const m=marks[i];
      // A singleton inside prose needs a source boundary or corroborating sibling.
      const next=marks.slice(i+1).find(t=>t.family===m.family);
      const prev=siblings.get(m.family);
      if(m.pos&&m.depth==null&&!(next?.n===m.n+1||prev?.n===m.n-1)){uncertain=true;continue;}
      let level=stack.findIndex(t=>t.family===m.family);
      if(level<0){
        // EUR-Lex table nesting sometimes includes layout-only wrappers or
        // flattens roman subpoints. A continuing sibling keeps its rank.
        const subpoint=m.family==='roman'&&stack.at(-1)?.family==='alpha';
        level=subpoint||m.depth==null?stack.length:Math.min(stack.length,m.depth);
      }
      stack.length=level;stack.push(m);siblings.set(m.family,m);
      const key=stack.map(t=>t.family+'-'+t.n).join('/');
      units.push({start:m.pos,marker:m.raw,key,depth:level,anchor:m.anchor,parent:key.split('/').slice(0,-1).join('/')});
    }
    if(!units.length||units[0].start!==0)units.unshift({start:0,marker:'',key:'lead',depth:0,parent:''});
    return {units,uncertain};
  }
  // A quoted amending provision may itself contain lists. Only open quotes
  // backed by official list boundaries and a unique matching translated outline.
  function quotedLists(en,zh,official){
    const within=(q,m)=>m[1]>q.index&&m[1]<q.index+q[0].length-1;
    function inside(q,markers){
      const start=q.index+1;
      const local=markers.map(m=>[m[0],m[1]-start,m[2],m[3],m[4]]);
      const units=structure(q[0].slice(1,-1),local).units;
      if(units.length<2||!units[0].marker)return null;
      return {start,units,signature:JSON.stringify(units.map(u=>u.key))};
    }
    const originals=quotations(en).flatMap(q=>{
      const markers=official.filter(m=>within(q,m));
      const list=markers.length&&inside(q,markers);
      return list?[{q,list}]:[];
    });
    if(!originals.length)return null;
    const translations=quotations(zh).map(q=>inside(q,[])).filter(Boolean);
    const pairs=[];
    for(const {q,list} of originals){
      const matches=translations.filter(t=>t.signature===list.signature);
      if(matches.length===1&&originals.filter(x=>x.list.signature===list.signature).length===1&&
        (!pairs.length||matches[0].start>pairs.at(-1).zh.start))pairs.push({q,en:list,zh:matches[0]});
    }
    if(!pairs.length)return null;
    function merge(text,side,markers){
      const base=structure(text,markers),units=[...base.units];
      for(const [i,pair] of pairs.entries()){
        const list=pair[side],outer=base.units.findLast(u=>u.start<list.start);
        if(!outer)continue;
        const prefix=outer.key+'/quote-'+i+'/';
        for(const u of list.units)units.push({...u,start:list.start+u.start,key:prefix+u.key,
          parent:u.parent?prefix+u.parent:outer.key,depth:outer.depth+1+u.depth});
      }
      return {...base,units:units.sort((a,b)=>a.start-b.start)};
    }
    return {right:merge(en,'en',official.filter(m=>!pairs.some(p=>within(p.q,m)))),left:merge(zh,'zh',[])};
  }
  function fingerprint(text){
    let hash=2166136261;
    for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
    return text.length+'.'+(hash>>>0).toString(36);
  }
  function alignedUnits(article,index,en,zh){
    const record=article.structure?.[index]||window.ReaderStructureSources?.articles[article.id]?.[index];
    const explicit=record?.fingerprint===fingerprint(en)?record.markers:[];
    let left=structure(zh),right=structure(en,explicit);
    const samePaths=(a,b)=>a.length===b.length&&a.every((u,i)=>u.key===b[i].key);
    // Commas can also introduce citations. Accept weaker boundaries only if
    // the other language independently confirms the entire ordered outline.
    if(left.units.length!==right.units.length){
      if(left.units.length<right.units.length){
        const candidate=structure(zh,[],true);
        if(samePaths(candidate.units,right.units))left=candidate;
      }else{
        const candidate=structure(en,explicit,true);
        if(samePaths(candidate.units,left.units))right=candidate;
      }
    }
    if(explicit.length&&!samePaths(left.units,right.units)){
      const quoted=quotedLists(en,zh,explicit);
      if(quoted){left=quoted.left;right=quoted.right;}
    }
    const enUnits=right.units,zhUnits=left.units;
    const counts=units=>{const m=new Map();for(const u of units)m.set(u.key,(m.get(u.key)||0)+1);return m;};
    const ec=counts(enUnits),zc=counts(zhUnits),byKey=new Map(zhUnits.map((u,i)=>[u.key,i]));
    // Identical ordered paths also disambiguate repeated lists within one paragraph.
    const sameOutline=samePaths(enUnits,zhUnits);
    const anchors=[[0,0]];
    for(let i=1;i<enUnits.length;i++){
      const k=enUnits[i].key,j=byKey.get(k);
      if(sameOutline)anchors.push([i,i]);
      else if(ec.get(k)===1&&zc.get(k)===1&&j>anchors.at(-1)[1])anchors.push([i,j]);
    }
    anchors.push([enUnits.length,zhUnits.length]);
    const rows=[];
    let review=left.uncertain||right.uncertain||Boolean(record&&!explicit.length);
    const reasons=[];
    if(review)reasons.push('序列或来源边界需核对');
    const slice=(text,units,a,b)=>units.slice(a,b).map((u,j)=>({...u,end:units[a+j+1]?.start??text.length,text:text.slice(u.start,units[a+j+1]?.start??text.length)}));
    for(let i=0;i<anchors.length-1;i++){
      const [e,z]=anchors[i],[ee,zz]=anchors[i+1];
      const exact=ee===e+1&&zz===z+1&&enUnits[e].key===zhUnits[z].key;
      if(!exact){review=true;if(!reasons.includes('双语编号不一致'))reasons.push('双语编号不一致');}
      const id=article.id+'-p-'+index;
      const key=enUnits[e].key, rowId=id+'-'+key.replaceAll('/','_')+(ec.get(key)>1?'-at-'+enUnits[e].start:'');
      rows.push({id:rowId,parentId:enUnits[e].parent?id+'-'+enUnits[e].parent.replaceAll('/','_'):id,
        unitType:enUnits[e].depth>1?'subpoint':enUnits[e].depth===1?'point':'paragraph',
        bilingualAlignmentId:exact?rowId:null,aligned:exact,
        en:slice(en,enUnits,e,ee),zh:slice(zh,zhUnits,z,zz)});
    }
    return {rows,review,reasons};
  }
  window.BilingualReader = Object.freeze({ get, paragraphs, excerpt, alignedUnits, fingerprint });
})();
