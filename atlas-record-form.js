window.AtlasRecordForm=(()=>{
  const A=window.AtlasObservations,root=document.getElementById('capture-observation');
  const el=name=>root.querySelector('[name="obs-'+name+'"]');
  function field(key,label,type='text'){
    return '<label>'+label+'<input name="obs-'+key+'" type="'+type+'" maxlength="500"></label>';
  }
  const opts=A.codes.map(id=>'<option value="'+id+'">'+A.countryName(id)+' · '+id+'</option>').join('');
  root.innerHTML='<div class="obs-fields">'+field('indicatorName','指标名称')+field('value','数值')+field('unit','单位')+
    '<label>地域<select name="obs-geo"><option value="">待补地域</option><option>'+A.EU+'</option>'+opts+'<option value="other">其他欧盟统计范围</option></select></label>'+
    field('historical','统计范围原称')+'<label>统计期间<select name="obs-time"><option value="unknown">年份待补充</option><option value="annual">年度</option><option value="multi_year">跨年</option><option value="point_in_time">时点</option></select></label>'+
    field('year','统计年份')+field('start','起始年份')+field('end','结束年份')+field('date','统计日期','date')+
    '</div>';
  const keys=Array.from(root.querySelectorAll('[name]'),e=>e.name.slice(4));
  const values=()=>Object.fromEntries(keys.map(k=>[k,el(k).value.trim()]));
  function sync(){
    const type=el('time').value;
    for(const [k,visible] of Object.entries({year:type==='annual',start:type==='multi_year',end:type==='multi_year',date:type==='point_in_time',historical:el('geo').value==='other'}))el(k).parentElement.hidden=!visible;
  }
  function fill(input={}){
    for(const k of keys)el(k).value=input[k]||(k==='time'?'unknown':'');
    sync();
  }
  function initial(o={}){
    const mapped=o.geoId,other=mapped&&!A.codes.includes(mapped)&&mapped!==A.EU;
    return {indicatorName:o.indicatorName,value:o.value,unit:o.unit,geo:other?'other':mapped,historical:other?mapped.replace(/^EU: /,''):'',
      time:o.periodType,year:o.referenceYear,start:o.startYear,end:o.endYear,date:o.referenceDate};
  }
  function indexed(on){
    for(const key of ['geo','historical','time','year','start','end','date'])el(key).parentElement.style.display=on?'none':'';
    sync();
  }
  function coordinates(v){
    const period={annual:v.year,point_in_time:v.date,multi_year:v.start+'—'+v.end}[v.time]||'';
    const geography=v.geo==='other'?(A.geography(v.historical).geographicLevel==='eu'?v.historical:'EU: '+v.historical):v.geo;
    return {geography,period};
  }
  function fields(coords){
    const v=values();
    if(!v.indicatorName||!v.value||!v.unit)throw Error('请填写指标、数值和单位。');
    if(!A.numericValue(v.value))throw Error('请填写数值或数值区间。');
    if(!coords&&v.geo==='other'&&!v.historical)throw Error('请填写来源中的欧盟统计范围。');
    const {geography,period}=coords||coordinates(v);
    if(!coords&&A.period(period).periodType!==v.time)throw Error('请核对统计年份、区间或日期。');
    return {metrics:{indicatorName:v.indicatorName,value:v.value,unit:v.unit,period,geography},evidenceKind:'data'};
  }
  root.addEventListener('change',sync);
  return {values,fill,initial,coordinates,fields,indexed,focus:()=>el('indicatorName').focus({preventScroll:true})};
})();

