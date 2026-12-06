/* Interpret one official series. Saved observations live in the normal evidence store. */
window.EurostatPassport=(()=>{
  const indicatorId='circular_material_use_rate';
  const issued=new WeakSet();
  const datasetCode='cei_srm030',indicatorName='循环材料使用率',indicatorNameEn='Circular Material Use Rate';
  const sourceUrl='https://ec.europa.eu/eurostat/databrowser/view/cei_srm030/default/map?lang=en&category=cei.cei_srm';
  const methodologyRef='https://ec.europa.eu/eurostat/cache/metadata/en/cei_srm030_esmsip2.htm';
  const api='https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/cei_srm030?lang=en';
  const definition='再循环后重新进入经济系统的材料占材料使用总量的比例。分母为国内材料消费量与循环使用材料量之和。';
  const method='循环使用材料量按境内再循环量减去供回收的进口废物量、加上出口后在境外回收的废物量估算。';
  const sourceName='Eurostat · Circular material use rate';
  const version=globalThis.document?.currentScript?.src.split('?')[1];
  const bundle='./eurostat-release.js'+(version?'?'+version:'');
  const cacheKey='circulex.eurostat.cei_srm030.v1';
  let release,loading,refreshing;
  function cached(){
    try{
      const raw=localStorage.getItem(cacheKey);
      if(raw){const b=JSON.parse(raw);return parse(b.dataset,b.retrievedAt);}
    }catch{/* A damaged or unavailable public cache does not affect evidence. */}
  }
  const validDate=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
  function parse(dataset,retrievedAt){
    const {id,size,dimension,value,status,updated,extension}=dataset;
    if(dataset.class!=='dataset'||extension?.id?.toLowerCase()!==datasetCode||dataset.source!=='ESTAT'||
       !validDate(updated)||!validDate(retrievedAt)||!Array.isArray(id)||[...id].sort().join()!=='freq,geo,time,unit'||
       !Array.isArray(size)||size.length!==id.length||!value)throw Error('无法确认 Eurostat 数据版本或维度。');
    const indices=id.map((key,i)=>{
      const raw=dimension[key]?.category?.index;
      const index=Array.isArray(raw)?new Map(raw.map((v,j)=>[v,j])):new Map(Object.entries(raw||{}));
      if(index.size!==size[i]||new Set(index.values()).size!==size[i]||[...index.values()].some(n=>!Number.isInteger(n)||n<0||n>=size[i]))throw Error('Eurostat 维度索引无效。');
      return index;
    });
    const indexFor=key=>indices[id.indexOf(key)];
    if(!indexFor('freq').has('A')||!indexFor('unit').has('PC'))throw Error('缺少年度百分比系列。');
    const byGeo=new Map();
    for(const geoId of [...window.AtlasObservations.codes,window.AtlasObservations.EU]){
      const geo=geoId==='GR'?'EL':geoId;
      if(!indexFor('geo').has(geo))continue;
      const rows=new Map();byGeo.set(geoId,rows);
      for(const year of [...indexFor('time').keys()].sort()){
        if(!/^\d{4}$/.test(year))continue;
        const dimensions={freq:'A',unit:'PC',geo,time:year};
        const at=id.reduce((a,key,i)=>a*size[i]+indices[i].get(dimensions[key]),0);
        const v=value[at]??null;
        if(v!==null&&!Number.isFinite(v))throw Error('Eurostat 数值无效。');
        const raw=typeof status==='string'?status:status?.[at]??'';
        if(typeof raw!=='string')throw Error('Eurostat 统计标记无效。');
        rows.set(year,Object.freeze({indicatorId,datasetCode,indicatorName,geoId,geographicLevel:geoId===window.AtlasObservations.EU?'eu':'member',referenceYear:year,value:v,unit:'%',
          observationDimensions:Object.freeze(dimensions),statisticalFlags:raw,flagMeaning:extension.status?.label?.[raw]||'',
          definition,methodology:method,methodologyRef,sourceUrl,apiUrl:api,sourceUpdatedAt:updated,retrievedAt}));
      }
    }
    const memberRows=window.AtlasObservations.codes.flatMap(geo=>[...(byGeo.get(geo)?.values()||[])]).filter(r=>r.value!==null);
    const values=memberRows.map(r=>r.value);
    const years=[...new Set([...memberRows,...(byGeo.get(window.AtlasObservations.EU)?.values()||[])].filter(r=>r.value!==null).map(r=>r.referenceYear))].sort();
    return {byGeo,updated,scale:values.length?{min:Math.min(...values),max:Math.max(...values),years,unit:'%'}:null};
  }
  async function read(url){const r=await fetch(url,{cache:'no-cache',referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('数据读取失败');return r.json();}
  function load(){
    if(release)return Promise.resolve(release);
    return loading??=(async()=>{
      const prior=cached();
      try{
        const {default:b}=await import(bundle),bundled=parse(b.dataset,b.retrievedAt);
        return release=prior&&Date.parse(prior.updated)>=Date.parse(bundled.updated)?prior:bundled;
      }catch(err){if(prior)return release=prior;throw err;}
    })().finally(()=>{loading=null;});
  }
  function refresh(){
    return refreshing??=(async()=>{
      const prior=await load(),dataset=await read(api),retrievedAt=new Date().toISOString(),next=parse(dataset,retrievedAt);
      if(Date.parse(next.updated)<Date.parse(prior.updated))throw Error('接口版本早于当前数据。');
      try{localStorage.setItem(cacheKey,JSON.stringify({dataset,retrievedAt}));}catch{/* Session data remains available. */}
      release=next;return next;
    })().finally(()=>{refreshing=null;});
  }
  const series=geo=>[...(release?.byGeo.get(geo)?.values()||[])];
  function find(geo,year){
    const row=release?.byGeo.get(geo)?.get(String(year));
    if(row)issued.add(row);
    return row;
  }
  const same=(p,q)=>!!p&&!!q&&['freq','unit','geo','time'].every(k=>p.observationDimensions?.[k]===q.observationDimensions?.[k])&&p.datasetCode===q.datasetCode&&p.geoId===q.geoId&&p.referenceYear===q.referenceYear&&
    p.value===q.value&&p.statisticalFlags===q.statisticalFlags&&p.definition===q.definition&&p.methodology===q.methodology&&p.unit===q.unit;
  function saved(row,store=window.WorkspaceStore){return store.inbox().find(n=>!n.inboxRemoved&&n.passport&&same(n.passport,row));}
  function changed(p){const q=find(p.geoId,p.referenceYear);return release&&Date.parse(release.updated)>Date.parse(p.sourceUpdatedAt)&&(!q||!same(p,q));}
  function valid(p){
    const d=p?.observationDimensions;
    return p?.datasetCode===datasetCode&&[indicatorId,datasetCode].includes(p.indicatorId)&&p.indicatorName===indicatorName&&Number.isFinite(p.value)&&
      p.unit==='%'&&/^\d{4}$/.test(p.referenceYear)&&d?.freq==='A'&&d.unit==='PC'&&d.time===p.referenceYear&&d.geo===(p.geoId==='GR'?'EL':p.geoId)&&
      /^(?:[A-Z]{2}|EU27_2020)$/.test(p.geoId)&&p.sourceUrl===sourceUrl&&p.methodologyRef===methodologyRef&&
      [p.statisticalFlags,p.flagMeaning,p.definition,p.methodology].every(s=>typeof s==='string'&&s.length<=1200)&&validDate(p.sourceUpdatedAt)&&validDate(p.retrievedAt);
  }
  function details(p,esc){
    const facts=[['指标定义',p.definition],['计算口径',p.methodology],['数据来源','Eurostat'],['数据集',p.datasetCode],['数据集更新',p.sourceUpdatedAt]];
    return (changed(p)?'<p>Eurostat 已更新这项观测，引用保留收录时的快照。</p>':'')+'<dl class="atlas-facts">'+facts.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+
      '<a href="'+methodologyRef+'" target="_blank" rel="noopener">Eurostat 指标定义 ↗</a>';
  }
  return {indicatorId,datasetCode,isIssued:row=>issued.has(row),methodologyRef,scale:()=>release?.scale,parse,load,refresh,series,find,saved,changed,same,valid,details,sourceUrl,sourceName,indicatorName,indicatorNameEn,api};
})();
