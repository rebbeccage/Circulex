/* Presentation/query adapter. Evidence is imported from official-source snapshots, never invented here. */
(()=>{'use strict';const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),norm=x=>{let v=String(x||'');try{v=decodeURIComponent(v);}catch{}const celex=v.match(/(?:CELEX[:\s]*)?([035]\d{4}[A-Z]{1,2}\d{4})/i);if(celex)return celex[1].toLowerCase();const eli=v.match(/\/eli\/(reg(?:_del|_impl)?|dir|dec)\/(\d{4})\/(\d+)/i);if(eli)return '3'+eli[2]+({reg:'r',dir:'l',dec:'d'})[eli[1].split('_')[0]]+eli[3].padStart(4,'0');const com=v.match(/^\s*(COM|SWD|SEC)\s*\(?(\d{4})\)?\s*(\d+)\s*(?:final)?\s*$/i);if(com)return com[1].toLowerCase()+com[2]+Number(com[3]);return v.toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');};
const chart=window.CircuLexActors,statusLabels={CONFIRMED:'确认参与',REVIEW_REQUIRED:'无可引用依据',FUNCTIONAL_RELEVANCE:'职能相关',REFERRED_NO_OPINION:'决定不出具意见',NOT_YET_VERIFIED:'尚未核实',SOURCE_UNAVAILABLE:'来源无法检查'},auditLabels={CHECKED:'已检查',PARTIAL:'有待查项',EMPTY:'源返回空结果',UNAVAILABLE:'无法访问',BLOCKED:'访问受限',NOT_CHECKED:'尚未检查',NOT_APPLICABLE:'本类程序未启用',LIMIT_REACHED:'达到采集上限',FETCHED:'已下载'};
let root,options={},result=null,backend=false,selected='',nodes=new Map(),query='',runTimer=null,token=0,pendingDiscovery='';
const data=()=>window.ACTOR_DISCOVERY_DATA||{catalog:[],results:{},source_registry:{}};
function matching(input) {
  const key=norm(input);if(!key)return [];
  const indexed=data().catalog.map(p=>({p,terms:[p.policy_id,p.title,p.title_en,...p.aliases,...p.celex,...(p.eli||[]),p.procedure_id,p.reference].filter(Boolean).map(norm)}));
  const exact=indexed.filter(x=>x.terms.includes(key));if(exact.length)return exact.map(x=>x.p);
  return key.length>=2?indexed.filter(x=>x.terms.some(t=>t.includes(key))).map(x=>x.p):[];
}
function usable(r){
  if(r?.previous_snapshot&&!r.evidence?.length)return {...usable(r.previous_snapshot),status:'SOURCE_UNAVAILABLE',coverage:r.coverage,review_queue:r.review_queue||[]};
  if(!r?.participations)return r;
  return {...r,participations:r.participations.map(p=>['CONFIRMED','REFERRED_NO_OPINION'].includes(p.evidence_status)&&!chart.backedRecord(p,r)?{...p,evidence_status:'REVIEW_REQUIRED'}:p)};
}
function snapshot(input){const direct=data().results[input];if(direct)return direct;const list=matching(input);if(list.length===1)return data().results[list[0].policy_id]||{status:'NOT_CHECKED',policy:list[0]};for(const r of Object.values(data().results)){if([r.policy.title,r.policy.official_title,...r.policy.celex,r.policy.procedure_id].some(x=>x&&norm(x)===norm(input))||(r.documents||[]).some(d=>d.document_type==='Legislative proposal'&&norm(d.reference)===norm(input)))return r;}return {status:list.length>1?'AMBIGUOUS':'NOT_CHECKED',candidates:list,input};}
async function api(path,opts){const r=await fetch('./api/actors'+path,opts);if(!r.ok)throw Error(r.status===409?'已有同步正在运行，请稍后重试。':'本页没有可用的本地同步服务。');return r.json();}
function evidence(id){return result.evidence?.find(e=>e.evidence_id===id);}
const marks={confirmed:'✓',declined:'−',unknown:'○',planned:'◷',review:'?'};
function stateMark(state) {
  return `<span class="org-status-mark state-${state}" aria-hidden="true">${marks[state]}</span>`;
}
const branchViews=new Map();
let view, committed='', searchClosed=new Set();
const geometry={width:188,height:75,column:228,row:89,left:16,top:43};
function nodeButton(n,open,hasChildren) {
  const toggleLabel=open?'收起分支':'展开分支';
  const meta=n.relation==='隶属'?n.code:n.code+' · '+n.relation;
  return `<button type="button" class="actor-node state-${n.state}" data-actor="${esc(n.id)}" data-state="${n.state}" aria-pressed="${n.id===selected}" aria-controls="actor-evidence-panel" aria-label="${esc(n.name+'，'+chart.labels[n.state])}" title="${esc(n.name)}">
    <span class="org-code">${stateMark(n.state)}${esc(meta)}</span><strong id="org-name-${esc(n.id)}">${esc(n.name)}</strong></button>${hasChildren?`<button class="org-disclosure" type="button" data-toggle-branch="${esc(n.id)}" aria-expanded="${open}" aria-label="${esc(toggleLabel)}" aria-describedby="org-name-${esc(n.id)}" title="${esc(toggleLabel)}"><span aria-hidden="true">${open?'−':'+'}</span></button>`:''}`;
}
function layoutDiagram(matches) {
  const included=query?new Set(matches.flatMap(n=>chart.path(nodes,n.id).map(p=>p.id))):null;
  const visible=id=>!included||included.has(id), items=[], placed=new Set(), g=geometry;
  let row=0, maxDepth=0;
  function place(n,depth) {
    if(placed.has(n.id)||!visible(n.id))return;
    placed.add(n.id);
    const children=n.children.filter(visible), open=children.length>0 && (query?!searchClosed.has(n.id):view.open.has(n.id));
    items.push({n,open,hasChildren:children.length>0,depth,x:g.left+depth*g.column,y:g.top+row*g.row});
    maxDepth=Math.max(depth,maxDepth);
    if(open)children.forEach(id=>place(nodes.get(id),depth+1));else row++;
  }
  for(const n of nodes.values())if(!n.parent)place(n,0);
  return {items,depth:maxDepth,width:2*g.left+maxDepth*g.column+g.width,height:g.top+row*g.row+4};
}
function drawTree() {
  const matches=chart.lookup(nodes,query), tree=layoutDiagram(matches), g=geometry;
  const activePath=new Set(chart.path(nodes,selected).map(n=>n.id));
  const forest=root.querySelector('#actor-forest'), positions=new Map(tree.items.map(p=>[p.n.id,p]));
  const lines=tree.items.map(p=>{
    const parent=positions.get(p.n.parent);if(!parent)return '';
    const x1=parent.x+g.width,y1=parent.y+g.height/2,y2=p.y+g.height/2,middle=(x1+p.x)/2;
    return `<path data-child="${esc(p.n.id)}" class="${activePath.has(p.n.id)?'on-path':''}" d="M${x1} ${y1} C${middle} ${y1},${middle} ${y2},${p.x} ${y2}"/>`;
  }).join('');
  const captions=['欧盟机构与咨询机构','总司、委员会与理事会机构','司','处'];
  const columns=Array.from({length:tree.depth+1},(_,d)=>`<span class="org-column" style="left:${g.left+d*g.column}px">${esc(captions[d]||'下属机构')}</span>`).join('');
  const cards=tree.items.map(({n,x,y,depth,open,hasChildren})=>
    `<div class="org-card state-${n.state}${hasChildren?' has-branches':''}${n.id===selected?' is-selected':''}" data-branch="${esc(n.id)}" data-parent="${esc(n.parent)}" data-depth="${depth}" style="left:${x}px;top:${y}px;width:${g.width}px;height:${g.height}px">${nodeButton(n,open,hasChildren)}</div>`
  ).join('');
  const z=view.scale;
  forest.innerHTML=cards?`<div class="org-paper" style="width:${Math.ceil(tree.width*z)}px;height:${Math.ceil(tree.height*z)}px"><div class="org-scene" style="width:${tree.width}px;height:${tree.height}px;transform:scale(${z})"><svg class="org-connectors" width="${tree.width}" height="${tree.height}" aria-hidden="true">${lines}</svg>${columns}${cards}</div></div>`:
    '<div class="org-empty"><p>当前组织图未找到匹配机构。</p><button type="button" class="text-button" data-actor-clear>清除搜索</button></div>';
  root.querySelector('#actor-evidence-panel').hidden=!matches.length;
  root.querySelector('#org-search-status').textContent=query?`匹配 ${matches.length} 个机构`:'';
  root.querySelector('#org-clear').hidden=!query;
  root.querySelector('#org-scale').textContent=Math.round(z*100)+'%';
  for(const [action,disabled] of [['less',z<=0.65],['more',z>=1.6]])root.querySelector(`[data-chart-tool="${action}"]`).disabled=disabled;
  const jumps=root.querySelector('#org-jumps');
  jumps.hidden=!!query;
  jumps.innerHTML=[...nodes.values()].filter(n=>!n.parent).map(n=>`<button type="button" data-scroll-org="${esc(n.id)}" title="定位机构">${esc(n.id==='eesc'?'经社委员会':n.name)}</button>`).join('');
}
function revealNode(id,focus=false) {
  const b=[...root.querySelectorAll('[data-actor]')].find(b=>b.dataset.actor===id),v=root.querySelector('#map-viewport');
  if(!b||!v)return;
  if(focus)b.focus({preventScroll:true});
  const el=b.parentElement.getBoundingClientRect(),frame=v.getBoundingClientRect();
  if(el.left<frame.left+8)v.scrollLeft-=frame.left+8-el.left;
  else if(el.right>frame.right-8)v.scrollLeft+=el.right-frame.right+8;
  if(el.top<frame.top+8)v.scrollTop-=frame.top+8-el.top;
  else if(el.bottom>frame.bottom-8)v.scrollTop+=el.bottom-frame.bottom+8;
}
function openPath(id) {
  for(const n of chart.path(nodes,id).slice(0,-1))view.open.add(n.id);
}
function toggleBranch(id) {
  const n=nodes.get(id);if(!n?.children.length)return;
  const isOpen=query?!searchClosed.has(id):view.open.has(id);
  if(query){if(isOpen)searchClosed.add(id);else searchClosed.delete(id);}
  else if(isOpen)view.open.delete(id);else view.open.add(id);
  if(isOpen&&selected!==id&&chart.path(nodes,selected).some(p=>p.id===id)){
    selected=id;committed=id;openPath(id);options.onSelect?.(id);renderPanel();
  }
  drawTree();[...root.querySelectorAll('[data-toggle-branch]')].find(b=>b.dataset.toggleBranch===id)?.focus({preventScroll:true});
  const firstChild=!isOpen&&n.children.find(child=>[...root.querySelectorAll('[data-actor]')].some(b=>b.dataset.actor===child));
  revealNode(firstChild||id);
}
function setFull(on) {
  const block=root.querySelector('.org-diagram');
  block.classList.toggle('org-full',on);
  const b=block.querySelector('[data-chart-tool="full"]');
  b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'退出大图':'查看大图');
  b.title=b.getAttribute('aria-label');
}
function bindPan() {
  const v=root.querySelector('#map-viewport');
  let start=null;
  v.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.pointerType==='touch'||e.target.closest('button,a'))return;
    window.CircuLexMotion?.stopDrag(v);start={x:e.clientX,y:e.clientY,left:v.scrollLeft,top:v.scrollTop};
    v.setPointerCapture(e.pointerId);v.classList.add('dragging');
  });
  v.addEventListener('pointermove',e=>{
    if(!start)return;
    const x=start.left+start.x-e.clientX,y=start.top+start.y-e.clientY;
    if(window.CircuLexMotion)window.CircuLexMotion.dragTo(v,x,y);else {v.scrollLeft=x;v.scrollTop=y;}
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])v.addEventListener(name,()=>{start=null;v.classList.remove('dragging');});
}
function header() {
  if(!options.global)return '';
  const p=result.policy;
  const find=`<form class="actor-search" id="actor-search-form"><label for="actor-query">按政策查机构</label><div class="home-search-box"><input id="actor-query" maxlength="200" type="search" value="${esc(options.input)}" placeholder="政策名称、简称或编号"><button class="button dark" type="submit">查找</button></div></form>`;
  return find+(p?`<div class="actor-summary"><h1>${esc(p.title)}</h1>${p.procedure_id?`<span>${esc(p.procedure_id)}</span>`:''}</div>`:'');
}
function chartHTML() {
  const statuses=['confirmed','unknown',...['declined','planned','review'].filter(s=>[...nodes.values()].some(n=>n.state===s))];
  return `<div class="actor-layout"><section class="org-diagram" aria-label="组织图"><div class="org-tools"><div class="org-lookup"><label for="org-query">查机构</label><div class="org-input"><input id="org-query" type="search" class="actor-search" value="${esc(query)}" maxlength="140" placeholder="名称或缩写" autocomplete="off" aria-controls="actor-forest"><button type="button" class="text-button" id="org-clear" data-actor-clear hidden>清除</button></div></div><div class="org-chart-tools" role="group" aria-label="调整组织图"><button type="button" data-chart-tool="less" aria-label="缩小图谱" title="缩小">−</button><button type="button" data-chart-tool="reset" id="org-scale" title="恢复原始大小" aria-label="恢复原始大小">100%</button><button type="button" data-chart-tool="more" aria-label="放大图谱" title="放大">＋</button><button type="button" data-chart-tool="full" aria-pressed="false" aria-label="查看大图" title="查看大图"><svg viewBox="0 0 20 20" aria-hidden="true" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"/></svg></button></div></div>
    <output id="org-search-status" for="org-query" role="status"></output><nav id="org-jumps" class="org-jumps" aria-label="快速定位机构"></nav><div id="map-viewport" class="org-viewport" tabindex="0" aria-label="横向组织图"><div id="actor-forest" class="org-forest"></div></div><div class="org-legend" aria-label="机构参与状态">${statuses.map(s=>`<span>${stateMark(s)}${chart.labels[s]}</span>`).join('')}</div></section><aside id="actor-evidence-panel" class="actor-evidence-panel" aria-label="机构详情" tabindex="-1"></aside></div>`;
}
function coverage(){const linked=(result.documents||[]).map(d=>({d,e:result.evidence?.find(e=>e.document_id===d.document_id)})).filter(x=>x.e);
const rows=result.coverage||Object.entries(data().source_registry).map(([source_id,s])=>({...s,source_id,status:'NOT_CHECKED',result_count:0,gap_reason:'尚未同步此政策'}));return `<details class="actor-coverage"><summary>来源检查 <span>${rows.filter(x=>x.status==='CHECKED').length} / ${rows.length} 个来源已检查</span></summary><div class="actor-source-grid">${rows.map(c=>`<article><h4><a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.name)} ↗</a></h4><span class="actor-audit-status">${esc(auditLabels[c.status]||c.status)}</span><p>${c.result_count} 条记录 · ${esc(c.phase)}</p>${c.gap_reason?`<p>${esc(c.gap_reason)}</p>`:''}<small>${esc(c.checked_at?.slice(0,10)||'未检查')} · ${esc(c.access_mode==='network'?'本次联网':c.access_mode==='cache'||c.access_mode==='http-304'?'缓存复用':'未执行')}</small></article>`).join('')}</div><details><summary>待核查项 · ${(result.review_queue||[]).length}</summary>${(result.review_queue||[]).map(q=>`<p>${esc(q.entity||'')}${q.entity?'：':''}${esc(q.reason)}${q.url?` <a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">官方入口 ↗</a>`:''}</p>`).join('')||'<p>无待查项。</p>'}</details><details><summary>案卷文件 · ${linked.length}</summary>${linked.map(({d,e})=>`<p><a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(d.reference)} ↗</a> · ${esc(d.document_type)} · ${esc(d.date||'日期未录入')}</p>`).join('')}${(result.relations||[]).filter(r=>!['ORG_PARENT_OF','PARTICIPATED_IN','SUPPORTED_BY'].includes(r.type)).map(r=>`<p>${esc(r.type)} · ${esc(r.to)}</p>`).join('')}</details></details>`;}
function render() {
  if(!root||!result)return;
  const focused=document.activeElement, restore=root.contains(focused)&&['org-query','actor-query'].includes(focused.id)?focused.id:'';
  const typed=restore?focused.value:'';
  nodes=chart.build(result);
  if(!nodes.has(selected))selected=[...nodes.values()].find(n=>n.state==='confirmed')?.id || nodes.keys().next().value;
  const key=result.policy?.policy_id;
  if(!branchViews.has(key))branchViews.set(key,{open:new Set(['ec']),scale:1});
  view=branchViews.get(key);committed=selected;openPath(selected);
  let body='';
  if(result.status==='AMBIGUOUS'){
    body=`<div class="actor-candidates"><p>请选择要查看的政策。</p>${(result.candidates||[]).map(p=>`<button class="button" data-actor-query="${esc(p.policy_id||p.celex||'')}">${esc(p.title||p.celex||p.work)}</button>`).join('')}</div>`;
  }else if(result.policy)body=chartHTML();
  else body=`<div class="zero-results"><p>当前资料未找到这项政策。</p><button class="button" data-actor-query="ppwr">查看包装法规</button></div>`;
  const canExport=(result.participations||[]).some(p=>['CONFIRMED','REFERRED_NO_OPINION'].includes(p.evidence_status))||chart.curated(result.policy?.policy_id).length;
  root.innerHTML=`${header()}${body}<div class="actor-actions"><button class="text-button" id="actor-refresh" ${backend?'':'disabled'}>${backend?'同步官方资料':'离线资料'}</button><button class="text-button" data-actor-export="csv" ${canExport?'':'disabled'}>导出 CSV</button><button class="text-button" data-actor-export="json" ${canExport?'':'disabled'}>导出JSON</button></div><div id="actor-run-state" role="status"></div><div id="actor-live-logs"></div>${coverage()}`;
  if(root.querySelector('#actor-forest')){drawTree();renderPanel();bindPan();revealNode(selected);}
  if(restore){const input=root.querySelector('#'+restore);if(input){input.value=typed;input.focus({preventScroll:true});}}
}
function sourceLink(url,title) {
  return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`;
}
function sourceList(n,profile,contributions,lead){
  const refs=new Map(),add=(url,title)=>{if(url&&!refs.has(url))refs.set(url,title);};
  const impact=window.ActorContributions;
  const addRef=id=>add(impact.sources[id][1],impact.sources[id][0]);
  if(lead)addRef(lead[1]);
  for(const r of contributions){
    r.action.refs.forEach(addRef);
    add(r.url,'最终文本 · '+impact.loc(r)+' · '+r.edition);
  }
  for(const [title,url] of profile.sources)add(url,title);
  for(const p of n.curated)for(const id of p.source_ids){
    const v=chart.publicSource(id);
    if(v&&id.startsWith('fcm-')&&v.url.includes('boe.es')){
      const celex=result.policy?.celex?.[0];
      const base=id==='fcm-2412-oj'?'32026R2412':id==='fcm-2376-oj'?'32026R2376':celex;
      if(base){add('https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:'+base,v.title);continue;}
    }
    if(v)add(v.url,v.title);
  }
  for(const row of n.rows.filter(p=>['CONFIRMED','REFERRED_NO_OPINION'].includes(p.evidence_status))){
    for(const id of row.evidence_ids){
      const e=evidence(id),doc=result.documents?.find(d=>d.document_id===e.document_id);
      const name={oeil:'议会程序档案',cellar:'欧盟出版局 · 文件责任记录','ep-api':'议会公开数据'}[e.source]||'程序文件';
      add(e.url,name+(doc?.reference?' · '+doc.reference:''));
    }
  }
  if(n.edgeProof)add(n.edgeProof.url,'程序案卷 · 机构归属');
  const links=[...refs].map(([url,title])=>sourceLink(url,title));
  return links.length?'<section class="org-detail-section org-official"><h4>官方来源</h4>'+links.slice(0,3).join('')+
    (links.length>3?'<details><summary>更多来源（'+(links.length-3)+'）</summary>'+links.slice(3).join('')+'</details>':'')+'</section>':'';
}
function roleSummary(policyId,n){
  const impact=window.ActorContributions, direct=impact.roleFor(policyId,n.id);
  if(direct)return direct;
  if(n.state==='declined')return '被征询，决定不出具意见';
  const known=n.curated.filter(p=>p.certainty==='confirmed').map(p=>p.role);
  const roles=n.rows.filter(p=>p.evidence_status==='CONFIRMED'&&!p.person_id).map(p=>p.role==='committee_for_opinion'?'受征询委员会':p.role_zh);
  const named=[...new Set([...known,...roles])];
  if(named.length)return named.slice(0,2).join('、');
  if(n.state==='planned')return '仅见程序计划';
  if(n.rows.some(p=>p.evidence_status==='CONFIRMED'&&p.person_id))return '案卷列有本机构报告员';
  return '未发现可核实的直接参与证据';
}
function procedureProof(n){
  const proof=[],seen=new Set();
  for(const p of n.curated){
    const statement=p.evidence;if(!statement||seen.has(statement))continue;
    seen.add(statement);proof.push('<p>'+esc(statement)+'</p>');
  }
  for(const p of n.rows.filter(p=>['CONFIRMED','REFERRED_NO_OPINION'].includes(p.evidence_status))){
    const person=result.actors?.find(a=>a.person_id===p.person_id);
    for(const id of p.evidence_ids){
      if(seen.has(id))continue;
      seen.add(id);
      const e=evidence(id);
      proof.push('<details class="actor-proof"><summary>'+esc([p.role==='committee_for_opinion'&&p.evidence_status==='CONFIRMED'?'受征询委员会':p.role_zh,person?.name,p.start_date].filter(Boolean).join(' · '))+'</summary><p>'+esc(e.page_or_section)+'</p><blockquote lang="en">'+esc(e.original_text)+'</blockquote><small>原文核对 '+esc(e.last_verified_at.slice(0,10))+'</small></details>');
    }
  }
  return proof.length?'<details class="org-procedure"><summary>查看程序记录</summary>'+proof.join('')+'</details>':'';
}
function renderPanel() {
  const el=root.querySelector('#actor-evidence-panel'),n=nodes.get(selected);if(!el||!n)return;
  const chain=chart.path(nodes,n.id),profile=chart.profile(n),id=result.policy.policy_id;
  const path=chain.length>1?'<nav class="org-path" aria-label="机构路径">'+chain.map((v,i)=>i===chain.length-1?'<strong>'+esc(v.code)+'</strong>':'<button type="button" data-actor-jump="'+esc(v.id)+'">'+esc(v.code)+'</button><span aria-hidden="true">›</span>').join('')+'</nav>':'';
  const impact=window.ActorContributions,contributions=impact.forOrg(id,n.id),lead=impact.leadFor(id,n.id);
  const renderCard=r=>impact.card(r,{inspector:true});
  const extra=contributions.slice(1);
  const roles=roleSummary(id,n);
  const policyAction=impact.policyAction(id,n.id,{links:false});
  const roleDetail=lead?'<p class="org-limit">程序档案确认该总司牵头提案，未指明具体条款的执笔部门。</p><button class="text-button" data-actor-jump="ec">查看委员会提案 →</button>':policyAction;
  const related=reverseHTML();
  el.innerHTML='<div class="org-panel-top"><h3>'+esc(n.name)+'</h3><button type="button" class="text-button actor-mobile-back" id="actor-back-nodes">返回组织图</button></div>'+path+
    '<dl class="org-facts"><dt>设立时间</dt><dd>'+esc(profile.established||'暂无可核实资料')+'</dd>'+
    (profile.mandate.length?'<dt>主要职责</dt><dd>'+profile.mandate.map(m=>'<p>'+esc(m)+'</p>').join('')+'</dd>':'')+'</dl>'+
    '<section class="org-detail-section"><h4 id="org-role-title">当前政策角色</h4><p class="org-role-value">'+esc(roles)+'</p>'+roleDetail+procedureProof(n)+'</section>'+
    (contributions.length?'<section class="org-detail-section org-impact"><h4 id="org-impact-title">影响条款</h4>'+renderCard(contributions[0])+(extra.length?'<details><summary>其他更多条款（'+extra.length+'）</summary>'+extra.map(renderCard).join('')+'</details>':'')+'</section>':'')+
    sourceList(n,profile,contributions,lead)+
    (related?'<section class="org-detail-section"><h4 id="org-related-title">其他参与政策</h4>'+related+'</section>':'');
  el.scrollTop=0;
}
function confirmedRole(policyId,id){
  const r=usable(snapshot(policyId));
  const rows=(r.participations||[]).filter(v=>v.institution_id===id&&v.evidence_status==='CONFIRMED');
  const curated=chart.curated(policyId).filter(v=>v.org_id===id&&v.certainty==='confirmed');
  if(!rows.length&&!curated.length&&!window.ActorContributions.roleFor(policyId,id))return '';
  return roleSummary(policyId,{id,rows,curated,state:'confirmed'});
}
function reverseHTML(){
  const policies=window.Atlas?.data?.dossiers||window.RESEARCH_UPDATE?.dossiers||[];
  return policies.filter(p=>p.id!==result.policy?.policy_id).map(p=>{
    const role=confirmedRole(p.id,selected);if(!role)return '';
    return '<button type="button" class="actor-reverse-policy" data-related-policy="'+esc(p.id)+'"><span>'+esc(p.code&&p.name!==p.code?p.code+' · '+p.name:p.name)+'</span><small>'+esc(role)+'</small></button>';
  }).join('');
}
function exportFile(format) {
  const rows=(result.participations||[]).filter(p=>['CONFIRMED','REFERRED_NO_OPINION'].includes(p.evidence_status)).map(p=>({...p,
    institution:result.institutions.find(e=>e.institution_id===p.institution_id),
    actor:result.actors?.find(a=>a.person_id===p.person_id)||null,evidence:p.evidence_ids.map(evidence).filter(Boolean)}));
  const catalog=chart.curated(result.policy.policy_id).map(p=>({...p,official_sources:p.source_ids.map(id=>({id,url:chart.publicSource(id).url}))}));
  const impact=window.ActorContributions, impacts=impact.exportRows(result.policy.policy_id);
  const lead=impact.leads[result.policy.policy_id];
  const service=lead?{institution_id:lead[0],scope:lead[2],role:'提案牵头部门',source:impact.sources[lead[1]][1]}:null;
  let text,mime;
  if(format==='json'){
    text=JSON.stringify({policy:result.policy,participations:rows,provision_actions:impacts,proposal_leading_service:service,catalogue_participations:catalog,coverage:result.coverage,scope_note:result.scope_note},null,2);mime='application/json';
  }else{
    const head=['policy_id','policy_title','procedure_id','institution_id','institution','person','role','role_zh','stage','status','date','source_url','document_reference','locator','original_text','source_sha256','last_verified_at','catalogue_summary'];
    const values=rows.flatMap(p=>p.evidence.map(v=>[p.policy_id,result.policy.title,p.procedure_id,p.institution_id,p.institution?.official_name,p.actor?.name,p.role,p.role_zh,p.stage,p.evidence_status,p.start_date,v.url,result.documents.find(d=>d.document_id===v.document_id)?.reference,v.page_or_section,v.original_text,v.source_sha256,v.last_verified_at,'']));
    for(const p of catalog)for(const s of p.official_sources)values.push([p.dossier_id,result.policy.title,result.policy.procedure_id,p.org_id,nodes.get(p.org_id)?.name,'','',p.role,p.stage,p.certainty,p.time_label,s.url,'',chart.publicSource(s.id).review.locator,'','',p.checked_at,p.evidence]);
    if(service)values.push([result.policy.policy_id,result.policy.title,result.policy.procedure_id,service.institution_id,nodes.get(service.institution_id)?.name,'','proposal_lead',service.role,service.scope,'CONFIRMED','',service.source,'','Leading service','','','','']);
    head.push('provision','action','final_text','action_sources','final_source');
    for(const value of values)value.push('','','','','');
    for(const item of impacts){
      const value=Array(head.length-5).fill('');
      value[0]=result.policy.policy_id;value[1]=result.policy.title;value[3]=item.orgId;value[4]=nodes.get(item.orgId)?.name;value[8]=item.stage;
      values.push([...value,item.location,item.action,item.outcome,item.sources.map(s=>s.url).join(' | '),item.officialUrl]);
    }
    const cell=x=>'"'+String(x??'').replace(/^[=+@-]/,"'"+'$&').replaceAll('"','""')+'"';
    text='\ufeff'+[head,...values].map(row=>row.map(cell).join(',')).join('\r\n');mime='text/csv;charset=utf-8';
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=(result.policy.policy_id||'policy')+'-actors.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function navigate(input,orgId='') {
  if(!input)return;
  const q=new URLSearchParams();
  if(orgId)q.set('org',orgId);
  const published=window.Atlas?.data.dossiers.some(p=>p.id===input);
  let path='#/actors/'+encodeURIComponent(input);
  if(!options.global&&published){path='#/'+encodeURIComponent(input)+'/map';const domain=window.Atlas.getState().domain;if(domain&&domain!=='all')q.set('domain',domain);}
  const hash=path+(q.size?'?'+q:'');
  if(location.hash===hash)mount(root,{...options,input,selectedOrg:orgId});else location.hash=hash;
}
async function sync(){if(!backend)return;const stamp=token;root.querySelector('#actor-run-state').textContent='正在核查官方资料…';try{const job=await api('/discover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({input:options.input,refresh:true})});clearInterval(runTimer);runTimer=setInterval(async()=>{if(stamp!==token){clearInterval(runTimer);return;}try{const j=await api('/jobs/'+job.job_id);const logs=await api('/logs');root.querySelector('#actor-live-logs').innerHTML=`<details><summary>查看采集日志 · 最近请求成功 ${logs.success} / ${logs.logs.length}</summary>${logs.logs.map(x=>`<p>${esc(auditLabels[x.status]||x.status)} · ${esc(x.url)}</p>`).join('')}</details>`;if(j.status==='done'){clearInterval(runTimer);result=usable(j.result);data().results[result.policy?.policy_id||options.input]=result;render();}else if(j.status==='failed'){clearInterval(runTimer);root.querySelector('#actor-run-state').textContent='同步未完成，已保留原有快照。';}}catch{clearInterval(runTimer);root.querySelector('#actor-run-state').textContent='同步连接已中断；再次同步可复用已保存的证据。';}},1800);}catch(e){root.querySelector('#actor-run-state').textContent=e.message;}}
function updateSyncButton() {
  const button=root?.querySelector('#actor-refresh');
  if(button){button.disabled=!backend;button.textContent=backend?'同步官方资料':'离线资料';}
}
async function mount(el,opts) {
  if(root&&root!==el)root.replaceChildren();
  root=el;options={...opts,input:opts.input||opts.policyId};const stamp=++token;
  clearInterval(runTimer);selected=opts.selectedOrg||'';query='';searchClosed=new Set();backend=false;
  result=usable(snapshot(options.input));render();
  try {
    await api('/status');if(stamp!==token)return;
    backend=true;
    if(result.status==='AMBIGUOUS'){updateSyncButton();return;}
    const live=await api('?input='+encodeURIComponent(result.policy?.policy_id||options.input));if(stamp!==token)return;
    const imported=result.policy?.policy_id===live.policy?.policy_id&&result.evidence?.length;
    // Re-use the locally reviewed edition when the server returns the same capture or an older one.
    const sameEmpty=!result.evidence?.length && !live.evidence?.length && result.status===live.status && result.policy?.policy_id===live.policy?.policy_id;
    const newer=live.evidence?.length && (live.generated_at||'')>(result.generated_at||'');
    if(!sameEmpty && (!imported||newer) && (live.policy||!result.policy)){
      result=usable(live);render();
    }else updateSyncButton();
    if(pendingDiscovery===options.input&&result.status==='NOT_CHECKED'){pendingDiscovery='';sync();}
  }catch{if(stamp===token){backend=false;updateSyncButton();}}
}
function select(id,move=false,persist=true) {
  if(!nodes.has(id))return;
  selected=id;
  if(persist){if(query&&!chart.lookup(nodes,query).some(n=>n.id===id)){query='';searchClosed.clear();root.querySelector('#org-query').value='';}committed=id;openPath(id);options.onSelect?.(id);}
  drawTree();renderPanel();revealNode(id,move);
  const panel=root.querySelector('#actor-evidence-panel');
  if(move&&window.matchMedia?.('(max-width:900px)').matches){
    if(root.querySelector('.org-full'))setFull(false);
    panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});
  }
}
function clearQuery() {
  query='';searchClosed.clear();const input=root.querySelector('#org-query');input.value='';
  select(committed,false,false);input.focus({preventScroll:true});
}
document.addEventListener('input',event=>{
  if(event.target.id!=='org-query'||!root?.contains(event.target))return;
  query=event.target.value.trim();searchClosed.clear();
  if(!query){clearQuery();return;}
  const matches=chart.lookup(nodes,query);
  if(matches.length)select(matches.some(n=>n.id===selected)?selected:matches[0].id,false,false);
  else drawTree();
});
document.addEventListener('keydown',event=>{
  if(event.isComposing||!root)return;
  if(event.key==='Escape'&&root.querySelector('.org-full')){
    setFull(false);root.querySelector('[data-chart-tool="full"]').focus();event.preventDefault();return;
  }
  if(!root.contains(event.target))return;
  if(event.target.id==='org-query'){
    if(event.key==='Escape'){event.preventDefault();clearQuery();}
    if(event.key==='Enter'&&query){const first=chart.lookup(nodes,query)[0];if(first){event.preventDefault();select(first.id,true);}}
    return;
  }
  const current=event.target.closest('[data-actor]');if(!current)return;
  const buttons=[...root.querySelectorAll('[data-actor]')],i=buttons.indexOf(current),n=nodes.get(current.dataset.actor);
  const find=id=>buttons.find(b=>b.dataset.actor===id);
  if(event.key==='ArrowRight'&&n.children.length&&!n.children.some(find)){
    const toggle=current.parentElement.querySelector('[data-toggle-branch]');
    if(toggle){event.preventDefault();toggleBranch(n.id);revealNode(n.id,true);}return;
  }
  const next={ArrowDown:buttons[i+1],ArrowUp:buttons[i-1],ArrowLeft:find(n.parent),ArrowRight:n.children.map(find).find(Boolean),Home:buttons[0],End:buttons.at(-1)}[event.key];
  if(next){event.preventDefault();revealNode(next.dataset.actor,true);}
});
document.addEventListener('submit',e=>{if(e.target.id==='actor-search-form'){e.preventDefault();pendingDiscovery=root.querySelector('#actor-query').value.trim();navigate(pendingDiscovery);}});
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!root?.contains(b))return;
  if(b.dataset.actor||b.dataset.actorJump)select(b.dataset.actor||b.dataset.actorJump,true);
  else if(b.dataset.toggleBranch)toggleBranch(b.dataset.toggleBranch);
  else if(b.dataset.chartTool){
    const action=b.dataset.chartTool;
    if(action==='full'){setFull(!root.querySelector('.org-full'));return;}
    view.scale=action==='reset'?1:Math.max(.65,Math.min(1.6,Math.round((view.scale+(action==='more'?.15:-.15))*100)/100));
    drawTree();revealNode(selected);
  }
  else if(b.dataset.scrollOrg)revealNode(b.dataset.scrollOrg,true);
  else if(b.hasAttribute('data-actor-clear'))clearQuery();
  else if(b.dataset.relatedPolicy)navigate(b.dataset.relatedPolicy,selected);
  else if(b.dataset.actorQuery)navigate(b.dataset.actorQuery);
  else if(b.dataset.actorExport)exportFile(b.dataset.actorExport);
  else if(['actor-refresh','actor-start'].includes(b.id))sync();

  else if(b.id==='actor-back-nodes'){const node=root.querySelector('[data-actor][aria-pressed="true"]');node?.focus({preventScroll:true});node?.scrollIntoView({block:'center'});}
});
window.ActorDiscoveryUI=Object.freeze({mount,matching,snapshot,confirmedRole});})();
