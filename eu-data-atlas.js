window.EUDataAtlas=(()=>{
  const A=window.AtlasObservations,S=window.WorkspaceStore,storage='circulex.atlas.view.v1';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels={all:'全部年份',multi_year:'跨年数据',point_in_time:'时点数据',unknown:'年份待补充'};
  const defaults={scopeVersion:2,mapMode:'official',level:'eu',country:A.EU,year:'all',query:'',selected:'',zoom:1,x:0,y:0,scroll:0};
  const official=window.EurostatPassport;
  let officialReady=false,officialError='',checking=false;
  let state={...defaults},cached=[],revision=-1,checked=new Set(),comparisonApproval='',drag=null,hush=false;
  try{
    const v=JSON.parse(localStorage.getItem(storage));
    if(v&&['member','eu','unknown'].includes(v.level)){
      Object.assign(state,v);
      const oldDefault=!v.scopeVersion&&v.level==='member'&&!v.country&&v.year==='all'&&!v.query;
      if(v.level==='unknown'||oldDefault)Object.assign(state,{level:'eu',country:A.EU,selected:''});
    }
  }catch{}
  const ordinaryState=state;
  let linkedVisit=false;
  const persist=()=>{
    try{
      if(linkedVisit)history.replaceState({...history.state,indicatorAtlasView:{...state}},'');
      else localStorage.setItem(storage,JSON.stringify(state));
    }catch{}
  };
  function enterAtlas(){
    const params=new URLSearchParams(location.hash.split('?')[1]);
    linkedVisit=params.get('indicator')===official?.datasetCode;
    state=ordinaryState;
    if(!linkedVisit)return;
    const prior=history.state?.indicatorAtlasView;
    state=prior?{...prior}:{...ordinaryState,mapMode:'official',selected:''};
    if(!prior){
      if(state.country&&state.country!==A.EU&&!A.codes.includes(state.country)){state.country=A.EU;state.level='eu';}
      if(!matchesOfficialQuery(state.country||A.EU))state.query='';
    }
  }
  function matchesOfficialQuery(geo){
    const text=[official?.indicatorName,official?.indicatorNameEn,official?.datasetCode,'Eurostat',name(geo),geo].join(' ').toLowerCase();
    return state.query.trim().toLowerCase().split(/\s+/).every(t=>text.includes(t));
  }
  const root=()=>document.getElementById('data-atlas');
  const $=id=>root()?.querySelector('#'+id);
  function records(){if(revision!==S.revision()){cached=A.records(S);revision=S.revision();}return cached;}
  function record(id){return records().find(o=>o.dataId===id);}
  const name=id=>id===A.EU?'欧盟27国 · EU27_2020':A.countryName(id)||'';
  let pin=null,timeline,cardDrag,lastCardMarkup;
  const cardRegion=id=>id===A.EU||A.codes.includes(id);
  function selectCountry(id){
    state.country=id;state.selected='';
    if(state.mapMode==='official'&&cardRegion(id)&&!state.cardRegions.includes(id)){
      state.cardRegions=[...state.cardRegions,id];
    }
    update();
    const list=$('atlas-card-list'),card=list?.querySelector('[data-card-geo="'+CSS.escape(id)+'"]');
    if(card&&!list.parentElement.hidden){
      const bounds=list.getBoundingClientRect(),item=card.getBoundingClientRect();
      if(item.right>bounds.right)list.scrollLeft+=item.right-bounds.right+3;
      else if(item.left<bounds.left)list.scrollLeft+=item.left-bounds.left-3;
    }
  }
  function selectedObservation(series){
    return state.year==='all'?series.findLast(row=>row.value!==null):series.find(row=>row.referenceYear===state.year);
  }
  const colors=['#e1ede2','#bdd5c1','#8cb399','#598971','#285e4b'];
  let coverage=new Map();
  function mapYear(){return state.year==='all'?official?.scale()?.years.at(-1):state.year;}
  function mapLabel(id,withYear){
    let value;
    const year=state.mapMode==='mine'?state.year:mapYear();
    if(state.mapMode==='mine')value=(coverage.get(id)||0)+' 项';
    else{
      const row=officialReady&&official.find(id,year);
      value=row?.value!=null?row.value+row.unit:officialReady?'暂无数据':officialError?'暂不可用':'载入中';
    }
    return [A.countryName(id),value,withYear&&(labels[year]||year)].filter(Boolean).join(' · ');
  }
  function drawMap(all){
    const mine=state.mapMode==='mine',scale=official?.scale(),year=mapYear();
    coverage=A.derive(all,{...state,level:'member',country:''}).counts;
    const steps=scale&&scale.max!==scale.min?colors.length:1;
    const boundary=i=>scale.min+(scale.max-scale.min)*i/steps;
    const legend=mine?['0 项','1 项','2–4 项','≥5 项']:(scale?Array.from({length:steps},(_,i)=>{
      const number=n=>Number(n.toFixed(3));
      return steps===1?number(scale.min)+scale.unit:number(boundary(i))+'–'+(i===steps-1?'':'<')+number(boundary(i+1))+scale.unit;
    }):[]);
    for(const path of $('atlas-map').querySelectorAll('[data-geo]')){
      const id=path.dataset.geo,value=officialReady&&official.find(id,year)?.value;
      const band=value==null||!scale||!officialReady?-1:Math.min(steps-1,Math.max(0,Math.floor((value-scale.min)/(scale.max-scale.min||1)*steps)));
      path.dataset.bucket=mine?A.bucket(coverage.get(id)||0):band;
      if(mine)path.style.removeProperty('--country');
      else path.style.setProperty('--country',colors[band]||'var(--atlas-missing)');
      path.setAttribute('aria-pressed',String(state.country===id));path.setAttribute('aria-controls','atlas-official atlas-list');
      path.setAttribute('aria-label',mapLabel(id,true));
    }
    $('atlas-legend').innerHTML='<span>'+esc(mine?'收录数量':official.indicatorName+(year?' · '+year:''))+'</span>'+legend.map((label,i)=>
      '<span><i '+(mine?'data-bucket="'+i+'"':'style="--country:'+colors[i]+'"')+'></i>'+esc(label)+'</span>').join('')+
      (mine?'':'<span><i style="--country:var(--atlas-missing)"></i>无数据</span>');
  }
  function positionTip(text,x,y){
    const tip=$('atlas-country-tip'),bounds=tip.parentElement.getBoundingClientRect();
    tip.textContent=text;tip.hidden=false;
    tip.style.left=Math.max(4,Math.min(bounds.width-tip.offsetWidth-4,x-bounds.left+12))+'px';
    const below=y-bounds.top+14;
    tip.style.top=Math.max(4,Math.min(bounds.height-tip.offsetHeight-4,below+tip.offsetHeight<=bounds.height?below:y-bounds.top-tip.offsetHeight-6))+'px';
  }
  function showPin(){
    const tip=$('atlas-country-tip');if(!tip)return;
    if(!pin){tip.hidden=true;return;}
    const path=pin.path,b=path.getBoundingClientRect();
    positionTip(mapLabel(path.dataset.geo,false),b.left+b.width*pin.x,b.top+b.height*pin.y);
  }
  function pickMapCountry(path,event){
    const b=path.getBoundingClientRect(),point=event.type==='click'&&event.detail>0;
    pin={path,x:point&&b.width?(event.clientX-b.left)/b.width:0.5,y:point&&b.height?(event.clientY-b.top)/b.height:0.5};
    state.level='member';selectCountry(path.dataset.geo);
  }
  function setYear(k){if(k&&state.year!==k){state.year=k;update();}}
  function viewport(save=true){
    state.zoom=Math.max(1,Math.min(5,Number(state.zoom)||1));
    const w=560/state.zoom,h=550/state.zoom;
    state.x=Math.max(0,Math.min(560-w,Number(state.x)||0));state.y=Math.max(0,Math.min(550-h,Number(state.y)||0));
    $('atlas-map')?.setAttribute('viewBox',[state.x,state.y,w,h].join(' '));if($('atlas-map'))$('atlas-map').dataset.zoomed=String(state.zoom>1);if(pin)showPin();if(save)persist();
  }
  function zoom(by){
    const old=state.zoom;state.zoom=Math.min(5,Math.max(1,old*by));
    state.x+=280/old-280/state.zoom;state.y+=275/old-275/state.zoom;viewport();
  }
  function mount(){
    const el=root();if(!el)return;
    cardDrag?.destroy();lastCardMarkup=null;enterAtlas();pin=null;
    const regions=Array.isArray(state.cardRegions)?state.cardRegions:[A.EU,state.country];
    state.cardRegions=[...new Set(regions.filter(cardRegion))];
    const origin=linkedVisit&&history.state?.indicatorOrigin;
    const back=origin&&/^#\/[a-z0-9-]+\//.test(origin.hash)?'<a class="back-link" data-indicator-back href="'+esc(origin.hash)+'">← '+(origin.hash.startsWith('#/home/')?'返回搜索':'返回政策')+'</a>':'';
    el.innerHTML='<div class="atlas-heading"><h1 class="sr-only">数据看板</h1>'+back+'<button class="daily-primary" data-at-add>添加数据</button></div>'+
      '<div class="atlas-filters"><label><span class="sr-only">地图数据来源</span><select id="atlas-mode"><option value="official">Eurostat 官方数据</option><option value="mine">我的收录</option></select></label><div class="atlas-switch"><button data-level="eu">EU整体</button><button data-level="member">成员国</button></div>'+
      '<input id="atlas-query" aria-label="数据搜索" type="search" placeholder="搜索指标或关键词"><label class="atlas-region"><span class="sr-only">选择地域</span><input type="search" list="atlas-regions" id="atlas-region" aria-label="查找国家或地区" placeholder="查找国家或代码"><datalist id="atlas-regions"></datalist></label></div>'+
      '<section id="atlas-cards" aria-labelledby="atlas-cards-title" hidden><h2 id="atlas-cards-title">'+esc(official.indicatorName)+'<span lang="en">'+esc(official.indicatorNameEn)+'</span></h2><div id="atlas-card-list"></div></section>'+
      '<div class="atlas-layout"><section class="atlas-chart" aria-label="地域和年份"><div class="atlas-canvas">'+
      '<svg id="atlas-map" role="group" aria-label="欧盟成员国，可按国家选择" viewBox="0 0 560 550">'+
      A.codes.map(id=>'<path tabindex="0" role="button" data-geo="'+id+'" fill-rule="evenodd" d="'+window.AtlasBoundaries[id]+'"></path>').join('')+'</svg><span id="atlas-country-tip" role="tooltip" hidden></span>'+
      '<div class="atlas-zoom"><button aria-label="放大地图" data-zoom="in">＋</button><button aria-label="缩小地图" data-zoom="out">−</button><button data-zoom="reset">复位</button></div></div>'+
      '<div id="atlas-legend"></div><div id="atlas-years" role="group" aria-label="统计期间"></div>'+
      '<details class="atlas-credit"><summary>行政边界 © EuroGeographics</summary><a href="https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units/countries" target="_blank" rel="noopener">Eurostat GISCO 2024 · 1:2000万</a> · 欧洲区域，含塞浦路斯。行政边界 © EuroGeographics。<a href="https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units" target="_blank" rel="noopener">非商业使用条件</a></details></section>'+
      '<section class="atlas-results"><div id="atlas-official"></div><header><h2 id="atlas-title"></h2><span id="atlas-count"></span></header><div id="atlas-list"></div><div id="atlas-compare"></div></section></div>';
    cardDrag=window.AtlasCardDrag($('atlas-card-list'),official,collect);
    timeline=window.AtlasTimeline($('atlas-years'),setYear);
    loadOfficial();$('atlas-query').value=state.query;update();viewport(false);
    const map=$('atlas-map');
    const tip=$('atlas-country-tip');
    function hover(path,x,y){
      if(!path)showPin();else positionTip(mapLabel(path.dataset.geo,true),x,y);
    }
    map.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&!e.buttons)hover(e.target.closest('[data-geo]'),e.clientX,e.clientY);});
    map.addEventListener('pointerout',e=>{if(e.target!==e.relatedTarget)showPin();});
    map.addEventListener('focusin',e=>{
      const path=e.target.closest('[data-geo]');if(path){const b=path.getBoundingClientRect();hover(path,b.left+b.width/2,b.top+b.height/2);}
    });
    map.addEventListener('focusout',showPin);
    map.addEventListener('click',e=>{
      if(hush)return;
      const path=e.target.closest('[data-geo]');
      if(path)pickMapCountry(path,e);else{pin=null;tip.hidden=true;}
    });
    map.addEventListener('keydown',e=>{
      if(e.key==='Escape'){pin=null;tip.hidden=true;}
      const path=e.target.closest('[data-geo]');
      if(path&&['Enter',' '].includes(e.key)){e.preventDefault();pickMapCountry(path,e);}
    });

    map.addEventListener('pointerdown',e=>{if(e.button===0&&state.zoom>1)drag={id:e.pointerId,x:e.clientX,y:e.clientY,vx:state.x,vy:state.y};});
    map.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<5)return;
      drag.moved=true;map.setPointerCapture(e.pointerId);const scale=map.getScreenCTM().a;
      state.x=drag.vx-dx/scale;state.y=drag.vy-dy/scale;viewport(false);
    });
    function stop(){if(drag?.moved){hush=true;setTimeout(()=>hush=false,0);persist();}drag=null;}
    map.addEventListener('pointerup',stop);map.addEventListener('pointercancel',stop);map.addEventListener('pointerleave',()=>{if(!drag?.moved)drag=null;});
  }
  async function loadOfficial(){
    if(!official||officialReady)return;
    try{await official.load();officialReady=true;officialError='';}
    catch{officialError='无法读取官方统计数据。';}
    update();
  }
  function trend(series,row){
    const values=series.filter(r=>r.value!==null);
    if(values.length<2)return '';
    const lo=Math.min(...values.map(r=>r.value)),hi=Math.max(...values.map(r=>r.value));
    const first=Number(values[0].referenceYear),last=Number(values.at(-1).referenceYear);
    const x=r=>3+242*(Number(r.referenceYear)-first)/(last-first);
    const y=r=>hi===lo?21:39-36*(r.value-lo)/(hi-lo);
    let path='',previous=0;
    for(const r of values){
      path+=(Number(r.referenceYear)===previous+1?'L':'M')+x(r)+' '+y(r)+' ';previous=Number(r.referenceYear);
    }
    const prior=series.find(r=>Number(r.referenceYear)===Number(row.referenceYear)-1);
    const delta=prior?.value!=null&&row.value!==null?Math.round((row.value-prior.value)*10)/10:null;
    return '<figure class="atlas-trend"><figcaption>年度趋势'+(delta===null?'':' · 较上年'+(delta===0?'持平':(delta>0?'上升 ':'下降 ')+Math.abs(delta)+' 个百分点'))+'</figcaption>'+
      '<svg aria-hidden="true" viewBox="0 0 248 42" preserveAspectRatio="none"><path d="'+path+'" vector-effect="non-scaling-stroke"/>'+
      (row.value===null?'':'<circle cx="'+x(row)+'" cy="'+y(row)+'" r="2.6"/>')+'</svg><small>'+values[0].referenceYear+' — '+values.at(-1).referenceYear+'</small></figure>';
  }
  function linkedPolicies(host,geo){
    const links=window.PolicyIndicators?.forIndicator(official.datasetCode)||[];
    if(!links.length)return '';
    const expanded=host.querySelector('[data-linked-policies]')?.open;
    const byPolicy=new Map();
    for(const link of links){
      if(!byPolicy.has(link.policyId))byPolicy.set(link.policyId,[]);
      byPolicy.get(link.policyId).push(link);
    }
    const rows=[];
    for(const [id,relations] of byPolicy){
      const policy=window.LegalSearch.policies.get(id);
      const origin=history.state?.indicatorOrigin?.hash;
      const fromPolicy=new URLSearchParams(location.hash.split('?')[1]).get('policy')===id&&origin?.startsWith('#/'+id+'/');
      const openPolicy=fromPolicy?'<a data-indicator-back href="'+esc(origin)+'">查看政策</a>':'<a href="#/'+esc(id)+'/overview">查看政策</a>';
      const primary=geo===A.EU?relations[0]:relations.find(l=>l.linkType==='contextual')||relations[0];
      const basis=relations.map(link=>'<p><a href="'+esc(window.PolicyIndicators.provisionHref(link))+'">'+esc(link.evidenceRefs[0].title)+'</a> · '+esc(link.researchUse)+'</p><p>'+esc(link.limitations)+'</p>').join('');
      const refs=new Map(relations.flatMap(link=>link.evidenceRefs.map(ref=>[ref.url,ref.title])));
      const sources=[...refs].map(([url,label])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(label)+' ↗</a>').join(' · ');
      rows.push('<p>'+esc(policy.name)+' · '+esc(window.PolicyIndicators.types[primary.linkType])+
        ' · '+openPolicy+'</p><details data-link-basis '+(host.querySelector('[data-link-basis]')?.open?'open':'')+
        '><summary>关联依据</summary>'+basis+sources+'</details>');
    }
    return '<details data-linked-policies '+(expanded?'open':'')+'><summary>关联政策</summary>'+rows.join('')+'</details>';
  }
  function renderOfficial(series,geo){
    const host=$('atlas-official');
    const detailsOpen=host.dataset.officialGeo===geo&&host.querySelector('[data-observation-details]')?.open;
    host.dataset.officialGeo=geo;
    if(!officialReady){
      host.innerHTML=officialError?'<p role="status">'+esc(officialError)+' <button data-at-retry>重试</button></p>':'';
      return false;
    }
    const eligible=state.year==='all'||/^\d{4}$/.test(state.year);
    const row=state.mapMode==='official'?series.find(r=>r.referenceYear===mapYear()):selectedObservation(series);
    if(!eligible||!series.length){host.replaceChildren();return false;}
    const saved=row&&row.value!==null&&official.saved(row);
    const old=row&&S.inbox().find(n=>!n.inboxRemoved&&n.passport?.geoId===geo&&n.passport.referenceYear===row.referenceYear&&official.changed(n.passport));
    host.innerHTML='<h2>'+esc(name(geo))+' · '+esc(row?.referenceYear||state.year)+'</h2>'+
      '<strong class="atlas-value">'+(row?.value!=null?esc(row.value)+'<small> %</small>':'暂无观测值')+'</strong>'+
      (row?trend(series,row):'')+
      '<div class="atlas-official-actions"><a href="'+esc(official.sourceUrl)+'" target="_blank" rel="noopener">Eurostat 官方来源 ↗</a>'+
      (row?.value==null?'':'<button data-at-save-official data-country="'+esc(geo)+'" data-period="'+row.referenceYear+'" '+'aria-pressed="'+!!saved+'" title="'+(saved?'撤销收录':'收录进素材')+'">'+(saved?'已收录':'收录进素材')+'</button>')+'</div>'+
      (old?'<p role="status">Eurostat 已修订这项观测，可核对已保存的快照。</p>':'')+
      (row?'<details data-observation-details '+(detailsOpen?'open':'')+'><summary>数据详情</summary>'+official.details(row,esc)+'<button data-at-check-official '+(checking?'disabled':'')+'>'+(checking?'正在核对…':'核对最新数据')+'</button><span role="status"> '+esc(officialError)+'</span></details>':'')+linkedPolicies(host,geo);
    return true;
  }
  function collect(row,withdraw=false){
    try{
      if(!row||!official.isIssued(row)||!official.valid(row))throw Error('当前年份没有可收录的官方观测。');
      const already=!!official.saved(row);
      if(withdraw)S.withdrawObservation(row.geoId,row.referenceYear);
      else S.saveObservation(row.geoId,row.referenceYear,row);
      const changed=withdraw?already:!already;
      if(changed)document.dispatchEvent(new Event('circulex-captured'));
      window.CircuLexMotion?.announce(withdraw?'已撤销收录':already?'已收录':'已收录到研究素材库');
    }catch(err){window.CircuLexMotion?.announce(err.message||'收录失败，请重试。');}
  }
  function renderCards(){
    const section=$('atlas-cards'),list=$('atlas-card-list');
    section.hidden=state.mapMode!=='official'||!officialReady;
    if(section.hidden){cardDrag?.cancel();return;}
    const year=mapYear();
    const focused=list.contains(document.activeElement)?document.activeElement:null;
    const html=state.cardRegions.filter(matchesOfficialQuery).map(geo=>{
      const row=official.find(geo,year),valid=Number.isFinite(row?.value),saved=valid&&!!official.saved(row);
      const region=geo===A.EU?'欧盟整体':name(geo);
      return '<article class="atlas-material" data-card-geo="'+esc(geo)+'" data-year="'+esc(year)+'"'+(valid?' data-draggable':'')+'>'+
        '<header><strong>'+esc(region)+'</strong><span>'+esc(year)+'</span><button type="button" class="atlas-card-remove" data-card-remove="'+esc(geo)+'" aria-label="移除'+esc(region)+'数据卡">×</button></header>'+
        '<b>'+(valid?esc(row.value)+esc(row.unit):'暂无数据')+'</b><div class="atlas-card-source"><small>Eurostat</small>'+
        (valid?'<button type="button" data-card-add="'+esc(geo)+'" aria-pressed="'+saved+'" title="'+(saved?'撤销收录':'加入研究')+'">'+(saved?'已收录':'加入研究')+'</button>':'')+'</div></article>';
    }).join('');
    if(lastCardMarkup!==html){
      list.innerHTML=html;lastCardMarkup=html;
      if(focused?.dataset.cardAdd||focused?.dataset.cardRemove){
        const key=focused.hasAttribute('data-card-add')?'data-card-add':'data-card-remove';
        list.querySelector('['+key+'="'+CSS.escape(focused.getAttribute(key))+'"]')?.focus({preventScroll:true});
      }
    }
  }
  async function checkOfficial(){
    if(checking)return;checking=true;officialError='';update();
    try{await official.refresh();officialError='已读取 Eurostat 当前版本。';}
    catch{officialError='当前无法核对，请稍后重试。';}
    finally{checking=false;update();}
  }
  function update(){
    if(!root()||!location.hash.startsWith('#/workspace/atlas'))return;
    const all=records(),agg=state.level==='eu';
    if(agg&&!state.country)state.country=A.EU;
    const pool=agg?all.filter(o=>o.geoId===state.country):all;
    const mine=state.mapMode==='mine';
    const periods=mine?new Set(all.map(A.timeKey)):new Set(officialReady?official.scale()?.years:[]);
    const years=[...periods].filter(k=>/^\d{4}$/.test(k)).sort();
    // Keep the same country and zoom even where the selected annual observation is missing.
    if(!mine&&years.length&&!years.includes(state.year))state.year=years.at(-1);
    if(mine&&!periods.has(state.year))state.year='all';
    const kinds=mine?[['all',labels.all],...(years.length?[['annual','按年份']]:[]),
      ...['multi_year','point_in_time','unknown'].filter(k=>periods.has(k)).map(k=>[k,labels[k]])]:[];
    timeline.render(years,state.year,kinds);
    const result=A.derive(pool,state);
    root().querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.level===state.level)));
    const options=agg?[...new Set([A.EU,...all.filter(o=>o.geographicLevel==='eu').map(o=>o.geoId)])]:['',...A.codes];
    $('atlas-regions').innerHTML=options.map(k=>'<option value="'+esc(!k?'全部成员国':name(k))+'">'+esc(A.codes.includes(k)?k+' · '+A.english.of(k):k)+'</option>').join('');
    $('atlas-region').value=state.country?name(state.country):'';
    $('atlas-mode').value=state.mapMode;
    drawMap(all);renderCards();
    const geo=state.country||A.EU;
    const series=officialReady&&matchesOfficialQuery(geo)?official.series(geo):[];
    const hasOfficial=renderOfficial(state.mapMode==='official'?series:[],geo);
    $('atlas-title').parentElement.hidden=hasOfficial&&!result.visible.length;
    $('atlas-title').textContent=(state.country?name(state.country):'全部成员国')+' · '+(labels[state.year]||state.year);
    $('atlas-count').textContent=result.visible.length+' 项';
    $('atlas-list').innerHTML=result.visible.map(o=>'<article class="atlas-row" data-observation="'+esc(o.dataId)+'"'+(o.dataId===state.selected?' aria-current="true"':'')+'>'+
      '<button class="atlas-open" data-at-open="'+esc(o.dataId)+'"><strong>'+esc(o.indicatorName)+'</strong><b>'+esc([o.value,o.unit].filter(Boolean).join(' '))+'</b><small>'+esc([o.isObservation?'统计数据':o.kind==='personal_insight'?'个人记录':o.kind==='data'?'数据待补充':'研究资料',o.geographyText&&!o.geoId?o.geographyText:name(o.geoId),o.referencePeriod||'年份待补充',o.sourceTitle].filter(Boolean).join(' · '))+'</small></button>'+
      (o.isObservation&&o.geographicLevel==='member'&&o.referenceYear?'<label class="atlas-check"><input type="checkbox" data-at-check="'+esc(o.dataId)+'" '+(checked.has(o.dataId)?'checked':'')+'> 比较</label>':'')+'</article>').join('')||(hasOfficial?'':'<div class="atlas-empty"><p>暂无数据</p><button data-at-add>添加数据</button></div>');
    showPin();compare();persist();
  }
  function compare(){
    const box=$('atlas-compare');if(!box)return;
    for(const id of checked)if(!record(id)?.isObservation)checked.delete(id);
    const rows=[...checked].map(record);
    if(!rows.length){box.replaceChildren();return;}
    const issue=A.comparable(rows),signature=JSON.stringify(rows.map(o=>[o.dataId,o.updatedAt,o.methodologyNote]));
    const sameSeries=rows.length>=2&&new Set(rows.map(o=>o.geoId)).size===rows.length&&rows.every(o=>o.referenceYear&&o.referenceYear===rows[0].referenceYear&&o.indicatorName.trim().toLowerCase()===rows[0].indicatorName.trim().toLowerCase());
    const show=sameSeries&&(!issue||signature===comparisonApproval);
    box.innerHTML='<header><h3>跨国比较 · '+rows.length+'</h3><button data-compare-clear>清除</button></header>'+
      (issue?'<p role="status">'+esc(issue)+'</p>':'')+
      (sameSeries&&issue&&!show?'<button data-compare-confirm>仍并排查看</button>':'')+
      (show?'<div class="atlas-table"><table><thead><tr>'+['国家','指标','数值','统计年','口径与来源'].map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(o=>'<tr><td>'+esc(name(o.geoId))+'</td><td>'+esc(o.indicatorName)+'</td><td>'+esc(o.value+' '+o.unit)+'</td><td>'+esc(o.referenceYear)+'</td><td>'+esc([o.definition,o.scope,o.methodologyNote].filter(Boolean).join(' · '))+' <button data-at-open="'+esc(o.dataId)+'">查看来源</button></td></tr>').join('')+'</tbody></table></div>':'');
  }
  function locate(id){
    const o=record(id);if(!o||o.geographicLevel==='unknown')return;
    linkedVisit=false;state=ordinaryState;
    if(!S.inbox().find(row=>row.id===id)?.passport)state.mapMode='mine';
    state.level=o.geographicLevel;state.country=o.geoId;state.year=o.periodType==='unknown'?'all':A.timeKey(o);state.selected=id;state.query='';
    window.EvidencePreview?.close(false);persist();
    if(location.hash==='#/workspace/atlas'){mount();}else location.hash='#/workspace/atlas';
    requestAnimationFrame(()=>root()?.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'}));
  }
  function openCard(id){
    const o=record(id);if(!o)return;
    const n=S.inbox().find(r=>r.id===id),p=S.projects().find(p=>p.id===o.projectId),e=p?.evidence.find(e=>e.id===id);
    state.selected=id;update();
    const projects=S.projects(),first=projects.find(p=>p.id===S.current()?.id);
    const links=projects.map(p=>'<option value="'+esc(p.id)+'" '+(p===first?'selected':'')+'>'+esc(p.title||p.name)+'</option>').join('');
    const details=n?.passport?'':[['指标',o.isObservation?o.indicatorName:''],['统计范围',o.geographyText],['统计期间',o.referencePeriod],['发布日期',o.publicationDate],['指标定义',o.definition],['统计口径',o.scope],['计算方法',o.methodologyNote]].filter(([,v])=>v).map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('');
    const more=(details?'<dl class="atlas-facts">'+details+'</dl>':'')+'<div class="ep-actions"><select aria-label="研究项目" id="atlas-project">'+links+'<option value="new">新建研究项目</option></select>'+
      '<button data-at-link="'+esc(id)+'">关联项目</button>'+'<button data-at-cite="'+esc(id)+'">插入正文</button>'+
      (n&&!n.passport?'<button data-at-edit="'+esc(id)+'">编辑资料</button>':'')+'</div>';
    window.EvidencePreview.open(n?{note:n}:{evidence:e},{more});
  }
  function projectAction(id,insert){
    const select=document.getElementById('atlas-project');if(!select)return;
    let pid=select.value;if(pid==='new'){pid=S.create('研究草稿').id;}
    const o=record(id);if(!o)return;
    if(!o.projectId)S.linkRecord(id,pid);
    else if(!insert&&o.projectId!==pid){
      const dest=S.projects().find(p=>p.id===pid),original=S.projects().find(p=>p.id===o.projectId)?.evidence.find(e=>e.id===id);
      if(!dest||!original)throw Error('缺少原数据或研究项目。');
      if(!dest.evidence.some(e=>e.id===id)&&!S.restoreEvidence(pid,structuredClone(original),dest.evidence.length))throw Error(S.error()||'未能关联该项目。');
    }
    if(insert){
      window.EvidencePreview.close(false);window.ResearchWorkspace.citeFromAtlas(pid,id,o.projectId);
    }else{
      if(!Array.from(select.options).some(v=>v.value===pid))select.add(new Option('研究草稿',pid),0);select.value=pid;
      document.querySelector('#ws-preview .ep-status').textContent='已关联项目';
    }
  }
  function captureDefaults(){return root()&&location.hash.startsWith('#/workspace/atlas')?{geoId:state.country,periodType:/^\d{4}$/.test(state.year)?'annual':labels[state.year]&&state.year!=='all'?state.year:'unknown',referenceYear:/^\d{4}$/.test(state.year)?state.year:''}:{};}
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    try{
      if(!b.isConnected)return;
      if(d.atLocate){locate(d.atLocate);return;}
      if(d.atCite||d.atLink){projectAction(d.atCite||d.atLink,!!d.atCite);return;}
      if(d.atEdit){const o=record(d.atEdit);if(o){window.EvidencePreview.close();window.QuickCapture.openData(o,true);}return;}
      if(!root()?.contains(b))return;
      if(b.hasAttribute('data-at-retry')){loadOfficial();return;}
      if(b.hasAttribute('data-at-check-official')){checkOfficial();return;}
      if(d.cardRemove){
        const card=b.closest('[data-card-geo]');
        const next=card.nextElementSibling||card.previousElementSibling;
        const focus=b===document.activeElement;
        state.cardRegions=state.cardRegions.filter(id=>id!==d.cardRemove);
        renderCards();persist();
        if(focus){
          const neighbor=next&&$('atlas-card-list').querySelector('[data-card-remove="'+CSS.escape(next.dataset.cardGeo)+'"]');
          (neighbor||$('atlas-region')).focus({preventScroll:true});
        }
        return;
      }
      if(b.hasAttribute('data-at-save-official')||d.cardAdd){
        const row=official.find(d.cardAdd||d.country,d.period||b.closest('[data-year]')?.dataset.year);
        collect(row,b.getAttribute('aria-pressed')==='true');
        if(!d.cardAdd)root()?.querySelector('[data-at-save-official]')?.focus({preventScroll:true});
        return;
      }
      if(d.level){pin=null;state.level=d.level;selectCountry(d.level==='eu'?A.EU:'');}
      else if(d.zoom==='reset'){Object.assign(state,{zoom:1,x:0,y:0});viewport();}
      else if(d.zoom)zoom(d.zoom==='in'?1.5:1/1.5);
      else if(d.atOpen)openCard(d.atOpen);
      else if(b.hasAttribute('data-at-add'))window.QuickCapture.openData(captureDefaults());
      else if(b.hasAttribute('data-compare-confirm')){comparisonApproval=JSON.stringify([...checked].map(record).filter(Boolean).map(o=>[o.dataId,o.updatedAt,o.methodologyNote]));compare();}
      else if(b.hasAttribute('data-compare-clear')){checked.clear();update();}
    }catch(err){const status=document.querySelector('#ws-preview[open] .ep-status');if(status)status.textContent=err.message;else window.alert(err.message);}
  });
  window.addEventListener('resize',()=>{if(root()){timeline?.layoutTicks();if(pin)showPin();}});
  document.addEventListener('input',e=>{if(e.target.id==='atlas-region')e.target.setCustomValidity('');if(e.target.id==='atlas-query'){state.query=e.target.value;update();}});
  document.addEventListener('change',e=>{
    if(e.target.id==='atlas-mode'){state.mapMode=e.target.value;update();return;}
    if(e.target.id==='atlas-region'){pin=null;const raw=e.target.value.trim(),id=raw===name(A.EU)?A.EU:A.geography(raw).geoId;
      if(state.level==='eu'&&(id===A.EU||records().some(o=>o.geographicLevel==='eu'&&o.geoId===id)))selectCountry(id);
      else if(state.level!=='eu'&&(!raw||raw==='全部成员国'||A.codes.includes(id))){state.level='member';selectCountry(id);}
      else{e.target.setCustomValidity('请选择列表中的国家或地区。');e.target.reportValidity();}
      }
    const id=e.target.dataset.atCheck;if(id){if(e.target.checked)checked.add(id);else checked.delete(id);compare();}
  });
  document.addEventListener('circulex-captured',update);

  return {mount,locate,record,openCard,captureDefaults};
})();

