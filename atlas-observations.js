/* Read-only index of personal evidence. Original records and citation snapshots remain authoritative. */
window.AtlasObservations=(()=>{
  const codes='AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');
  const names=new Intl.DisplayNames(['zh-CN'],{type:'region'}),english=new Intl.DisplayNames(['en'],{type:'region'});
  const countryName=id=>codes.includes(id)?names.of(id):id;
  const norm=s=>String(s??'').normalize('NFKC').trim().toLowerCase();
  const aliases=new Map([['el','GR'],['czech republic','CZ']]);
  for(const id of codes)for(const term of [id,names.of(id),english.of(id)])aliases.set(norm(term),id);
  const EU='EU27_2020',historical=/^EU(?:\d{1,2}(?:_\d{4})?|: .+)$/i;
  function geography(raw){
    const input=String(raw||'').trim(),id=aliases.get(norm(input));
    if(id)return {geoId:id,geographicLevel:'member'};
    if(input.toUpperCase()===EU)return {geoId:EU,geographicLevel:'eu'};
    if(historical.test(input)||/^(欧盟|EU|European Union)$/i.test(input))return {geoId:input,geographicLevel:'eu'};
    return {geoId:'',geographicLevel:'unknown'};
  }
  function period(input){
    const raw=String(input||'').trim();
    if(/^\d{4}年?$/.test(raw))return {periodType:'annual',referenceYear:raw.slice(0,4)};
    const range=/^(\d{4})\s*[–—~至/-]\s*(\d{4})年?$/.exec(raw);
    if(range&&range[1]<=range[2])return {periodType:'multi_year',startYear:range[1],endYear:range[2]};
    if(/^\d{4}-\d{2}-\d{2}$/.test(raw)&&Number.isFinite(Date.parse(raw))&&new Date(raw).toISOString().startsWith(raw+'T'))return {periodType:'point_in_time',referenceDate:raw};
    return {periodType:'unknown'};
  }
  function numericValue(input){
    const decimal=String.raw`(?:\d+(?:[.,]\d+)?|[.,]\d+)`;
    const grouped=String.raw`(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d{1,3}(?: \d{3})+(?:[.,]\d+)?)`;
    const number='[+-]?(?:'+decimal+'|'+grouped+')(?:[eE][+-]?\\d+)?';
    return new RegExp('^(?:[<>≤≥≈~]=?\\s*)?'+number+'(?:\\s*(?:[–—~至-]|to)\\s*'+number+')?$','i').test(String(input).normalize('NFKC').trim());
  }
  function from(record,source,projectId=''){
    const personal=record.kind==='personal',m=(personal?record.metrics:record.dataCard)||{},s=record.snapshot||{};
    const typed=personal?record.evidenceKind==='data':record.kind==='data';
    const value=String(m.value??'').trim();
    const isObservation=typed&&!!String(m.indicatorName||(!personal&&s.title)||'').trim()&&!!String(m.unit||'').trim()&&numericValue(value);
    const o={isObservation,dataObservationId:isObservation?record.id:null,kind:personal?record.evidenceKind:record.kind,userNote:record.userNote||record.note||'',dataId:record.id,evidenceId:record.id,sourceId:record.sourceId||s.sourceDocumentId||null,
      indicatorName:m.indicatorName||(personal?record.body:s.title)||'',value:typed?value:'',unit:m.unit||'',
      ...geography(m.geography),geographyText:m.geography||'',...period(m.period),referencePeriod:m.period||'',
      definition:m.definition||'',scope:m.scope||'',methodologyNote:m.method||'',
      originalExcerpt:personal?record.body:s.excerpt,sourceUrl:record.sourceLocationUrl||source?.url||s.officialSource||'',
      publicationDate:source?.publicationDate||s.publishedAt||'',sourceTitle:source?.title||s.title||'',
      pageOrSection:[record.pageNumber,record.sectionOrLocation].filter(Boolean).join(' · ')||s.location||'',
      topicIds:record.topics||'',verificationStatus:record.verificationStatus||'unverified',
      createdAt:record.createdAt,updatedAt:record.updatedAt||record.createdAt,projectId};
    if(record.passport){
      const p=record.passport;
      Object.assign(o,{...p,value:String(p.value),geographicLevel:p.geoId===EU?'eu':'member',
        scope:countryName(p.geoId),methodologyNote:p.methodology,sourceTitle:'Eurostat · Circular material use rate'});
    }
    return o;
  }
  function records(store){
    const unique=new Map();
    const personal=new Set(store.inbox().map(n=>n.id));
    for(const n of store.inbox())if(!n.inboxRemoved&&(n.isEURelevant??n.evidenceKind==='data'))unique.set(n.id,from(n,store.sourceFor(n)));
    for(const p of store.projects())for(const e of p.evidence)if(!e.inboxRemoved&&e.kind==='data'&&!personal.has(e.id)&&!unique.has(e.id))unique.set(e.id,from(e,store.sourceFor(e),p.id));
    return [...unique.values()];
  }
  const timeKey=o=>o.referenceYear||o.periodType;
  function derive(all,{level,country,year,query}){
    const terms=norm(query).split(/\s+/).filter(Boolean);
    const scope=all.filter(o=>o.geographicLevel===level&&terms.every(t=>norm([o.indicatorName,o.originalExcerpt,o.userNote,o.sourceTitle,o.topicIds,o.definition,o.methodologyNote,o.scope,o.unit,o.value].join(' ')).includes(t)));
    const periods=new Map(),counts=new Map(),visible=[];
    for(const o of scope){
      const key=timeKey(o),entry=periods.get(key)||{count:0,countries:new Set()};
      entry.count++;if(o.geographicLevel==='member')entry.countries.add(o.geoId);periods.set(key,entry);
      if(year!=='all'&&year!==key)continue;
      if(o.isObservation&&o.geoId)counts.set(o.geoId,(counts.get(o.geoId)||0)+1);
      if(!country||country===o.geoId)visible.push(o);
    }
    return {periods,counts,visible};
  }
  const bucket=n=>n>=5?3:n>=2?2:n===1?1:0;
  function comparable(rows){
    if(rows.length<2||rows.some(o=>o.geographicLevel!=='member'||o.periodType!=='annual')||new Set(rows.map(o=>o.geoId)).size!==rows.length)return '请选择不同成员国的年度数据。';
    const labels={indicatorName:'指标',referenceYear:'统计年份',unit:'单位',definition:'指标定义',scope:'统计范围',methodologyNote:'计算方法'};
    const diff=Object.entries(labels).filter(([key])=>rows.some(o=>!norm(o[key])||norm(o[key])!==norm(rows[0][key]))).map(([,s])=>s);
    return diff.length?'请核对'+diff.join('、')+'；当前记录尚不可直接比较。':'';
  }
  return {codes,countryName,english,EU,geography,period,numericValue,from,records,timeKey,derive,bucket,comparable};
})();

