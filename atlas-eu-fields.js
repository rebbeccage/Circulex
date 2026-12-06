/* One editor for the Atlas index in both capture and Inbox. Geography and period
   are stored in the evidence's existing metrics; no second location record. */
window.AtlasEUFields=(()=>{
  const A=window.AtlasObservations;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const control=(root,key)=>root.querySelector('[name="eu-'+key+'"]');
  function initial(enabled,metrics={}){
    const raw=metrics.geography||'',geo=A.geography(raw),period=metrics.period||'';
    const level=A.codes.includes(geo.geoId)?'member':geo.geoId===A.EU?'eu':raw?'original':'unknown';
    return {enabled:!!enabled,level,country:level==='member'?geo.geoId:'',raw,period};
  }
  function html(prefix,values=initial(false)){
    return '<div class="eu-index-fields"><label class="eu-check"><input type="checkbox" name="eu-enabled"'+(values.enabled?' checked':'')+'> EU</label>'+
      '<div data-eu-options'+(values.enabled?'':' hidden')+'><label>对应地域<select name="eu-level">'+
      [['unknown','暂不确定'],['eu','欧盟整体'],['member','成员国'],...(values.raw&&values.level==='original'?[['original',values.raw]]:[])].map(([v,label])=>
        '<option value="'+v+'"'+(v===values.level?' selected':'')+'>'+esc(label)+'</option>').join('')+'</select></label>'+
      '<label data-eu-country'+(values.level==='member'?'':' hidden')+'>成员国<input name="eu-country" list="'+prefix+'-countries" type="search" maxlength="100" placeholder="国家名称或代码" value="'+esc(values.country)+'"><datalist id="'+prefix+'-countries">'+
      A.codes.map(id=>'<option value="'+id+'">'+esc(A.countryName(id)+' · '+A.english.of(id))+'</option>').join('')+'</datalist></label>'+
      '<label><span data-eu-period-label>统计年份</span><input type="text" inputmode="numeric" name="eu-period" maxlength="100" placeholder="YYYY" value="'+esc(values.period)+'"></label>'+
      '</div></div>';
  }
  function sync(root,allowPeriods=false){
    const region=control(root,'level');
    root.querySelector('[data-eu-options]').hidden=!control(root,'enabled').checked;
    root.querySelector('[data-eu-country]').hidden=region.value!=='member';
    const p=control(root,'period'),extended=allowPeriods||p.dataset.extended==='true';
    root.querySelector('[data-eu-period-label]').textContent=extended?'统计年份或期间':'统计年份';
    p.placeholder=extended?'YYYY、日期或年份区间':'YYYY';p.inputMode=extended?'text':'numeric';
  }
  function draft(root){
    const level=control(root,'level');
    return {enabled:control(root,'enabled').checked,level:level.value,country:control(root,'country').value,
      raw:level.querySelector('[value=original]')?.textContent||'',period:control(root,'period').value};
  }
  function fill(root,v,allowPeriods=false){
    const level=control(root,'level'),old=level.querySelector('[value=original]');old?.remove();
    if(v.raw&&v.level==='original')level.add(new Option(v.raw,'original'));
    level.value=v.level||'unknown';control(root,'enabled').checked=!!v.enabled;control(root,'country').value=v.country||'';
    const p=control(root,'period');p.value=v.period||'';p.dataset.extended=String(['multi_year','point_in_time'].includes(A.period(p.value).periodType));
    sync(root,allowPeriods);
  }
  function coordinates(root,allowPeriods=false){
    const v=draft(root),geo=A.geography(v.country),period=v.period.trim();
    if(v.level==='member'&&geo.geographicLevel!=='member')throw Error('请选择一项欧盟成员国。');
    const type=A.period(period).periodType;
    if(period&&(type==='unknown'||type!=='annual'&&!allowPeriods&&control(root,'period').dataset.extended!=='true'))throw Error('请核对统计年份或期间。');
    const geography=v.level==='member'?geo.geoId:v.level==='eu'?A.EU:v.level==='original'?v.raw:'';
    return {geography,period:type==='annual'?A.period(period).referenceYear:period};
  }
  return {initial,html,sync,draft,fill,coordinates};
})();
