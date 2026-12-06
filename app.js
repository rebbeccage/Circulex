/* CircuLex 循策 2.5 — 无依赖、可直接打开的研究工作台。 */
(() => {
  'use strict';
  const legacy = window.ATLAS;
  const update = window.RESEARCH_UPDATE;
  if (!window.WorkspaceStore || !window.ResearchWorkspace || !legacy || !update || !window.LEGAL_LIBRARY || !window.LegalSearch || !window.PolicyQuality || !window.CATALOG_REVIEW || !window.ReadingState) {
    document.getElementById('policy-description').textContent = '资料文件没有完整加载。请确认 catalog-data.js、policy-quality.js、legal-data.js、legal-search.js、reading-state.js、workspace-store.js、research-workspace.js 和其他网页文件已一起上传，且位于同一个文件夹，然后刷新。';
    return;
  }
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let hintSerial=0;
  function hint(text,label='查看说明') {
    const id='ui-hint-'+(++hintSerial);
    return `<span class="ui-help"><button type="button" class="ui-help-trigger" data-ui-hint="${id}" aria-label="${esc(label)}" aria-controls="${id}" aria-expanded="false">①</button><span class="ui-help-popup" id="${id}" role="note" hidden>${text}</span></span>`;
  }
  window.CircuLexUI=Object.freeze({hint});
  const norm = value => String(value).toLowerCase().replace(/[\s.·_—\-]/g, '');
  const D = {
    sources: {...Object.fromEntries(Object.entries(legacy.sources).map(([id, s]) => [id, {...s, checked_at: legacy.checked_at, legacy: true}])), ...update.sources},
    organisations: legacy.organisations,
    dossiers: update.dossiers.filter(p => window.PolicyQuality.evaluate(p,update.sources,window.CATALOG_REVIEW.policy_as_of?.[p.id]||window.CATALOG_REVIEW.reviewed_at).publishable),
    participation: update.participation,
    events: update.events
  };
  // V1机构记录是历史快照；本次核验的法案证据单独保存，不能给旧资料刷新日期。
  const org = id => D.organisations.find(x => x.id === id);
  const policy = id => D.dossiers.find(x => x.id === id);
  const ids = new Set(D.dossiers.map(x => x.id));
  const domains = window.PRODUCT_DOMAINS || [];
  const domain = id => domains.find(d => d.id === id);
  const browseDomain = id => id==='strategies' ? {id,name:'战略与行动计划',links:D.dossiers.filter(p=>p.catalogue==='strategies').map(p=>({policy_id:p.id,type:'strategy',reason:'委员会战略政策文件；不作为已生效法规展示。'}))} : domain(id);
  const nicknames = {ppwr:'包装与包装废弃物',espr:'可持续产品生态设计',wsr:'废物运输',cea:'循环经济法案倡议'};
  const symbols = {
    search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
    globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
    network:'<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-5h14v5"/>',
    route:'<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h8a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h8"/>',
    files:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
    link:'<path d="m10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0" transform="translate(0 1) scale(.92)"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>',
    book:'<path d="M12 5C9 3 5 3 2 4v16c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1v16"/>',
    building:'<path d="m3 9 9-6 9 6H3Zm2 2v8m7-8v8m7-8v8M3 21h18"/>',
    expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    external:'<path d="M14 3h7v7m-1-6-9 9M10 3H4v17h17v-7"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name] || symbols.files}</svg>`;
  function fillIcons(root = document) { root.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); }); }
  const defaults = () => ({home:true,topic:'',domain:'all',homeQ:'',law:'ppwr',view:'overview',term:'',scope:'policy',article:'',paragraph:'',resultStatus:'all',resultLaw:'all',senses:'',resultSort:'relevance',expanded:{},positions:{},from:'',limit:24,org:'env',method:'ordinary',step:0,event:'all',q:'',type:'all'});
  let state = defaults();
  let toastTimer;
  let currentHash = '';
  let sidebarOpen = false;
  let homeBrowseMode = 'products';
  const compactCatalog = () => !!window.matchMedia?.('(max-width: 1100px)').matches;
  let lastCompact = compactCatalog();

  function syncCatalogNavigation() {
    const landing = state.home && state.domain === 'all' && !state.topic;
    const expanded = sidebarOpen && !landing;
    const overlay = expanded && compactCatalog();
    const toggle = $('sidebar-toggle');
    toggle.hidden = landing;
    toggle.setAttribute('aria-expanded', String(expanded));

    $('site-sidebar').hidden = !expanded;
    if(expanded)window.PolicyNetwork.open(D.dossiers);
    $('app-body').classList.toggle('sidebar-collapsed', !expanded);
    $('app-body').classList.toggle('catalog-menu-open', overlay);
    document.querySelector('main').inert = overlay;
    $('site-footer').inert = overlay;
  }
  function setSidebar(open) {
    sidebarOpen = open;
    syncCatalogNavigation();
  }
  function toast(message) { if(window.CircuLexMotion) {window.CircuLexMotion.announce(message);return;} $('toast').textContent = message; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4200); }
  function serialize() {
    if(state.actorInput)return '#/actors/'+encodeURIComponent(state.actorInput)+(state.actorOrg?'?org='+encodeURIComponent(state.actorOrg):'');
    const q = new URLSearchParams();
    if(state.home&&state.library)q.set('library','1');
    if(state.senses)q.set('sense',state.senses);
    if(state.resultSort!=='relevance')q.set('order',state.resultSort);
    if(state.resultStatus!=='all')q.set('status',state.resultStatus);
    if(state.resultLaw!=='all')q.set('law',state.resultLaw);
    if(state.morePolicies&&!state.article&&(state.home||state.view==='articles'))q.set('more','1');
    if(state.paragraph!=='')q.set('paragraph',String(state.paragraph));
    if(state.from&&state.article)q.set('from',state.from);
    if(state.targetId&&state.view==='articles'&&state.article)q.set('target',state.targetId);
    const expanded=Object.entries(state.expanded).map(([id,n])=>id+':'+n).join(',');if(expanded)q.set('expanded',expanded);
    const positions=Object.entries(state.positions).map(([id,n])=>id+':'+n).join(',');if(positions)q.set('positions',positions);
    if(state.topic)q.set('topic',state.topic);
    if (state.home) { if (state.homeQ) q.set('q', state.homeQ); return `#/home/${state.domain}${q.size ? '?' + q.toString() : ''}`; }
    if (state.domain !== 'all') q.set('domain', state.domain);
    if (state.homeQ) q.set('homeQ', state.homeQ);
    q.set('org', state.org);
    if (state.method !== 'ordinary') q.set('method', state.method);
    if (state.step) q.set('step', String(state.step));
    if (state.event !== 'all') q.set('event', state.event);
    if (state.q) q.set('q', state.q);
    if (state.type !== 'all') q.set('type', state.type);
    if(state.workReturn)q.set('workReturn',state.workReturn);
    if (state.term) q.set('term',state.term);
    if (state.scope !== 'policy') q.set('scope',state.scope);
    if(state.catalogueDoc&&state.view==='articles'&&!state.term&&!state.article)q.set('edition',state.catalogueDoc);
    if (state.article) q.set('article',state.article);
    return `#/${state.law}/${state.view}?${q.toString()}`;
  }
  function writeRoute() {
    const hash = serialize();
    if (location.hash !== hash) history.pushState(null, '', hash);
    currentHash = location.hash;
  }
  function readRoute() {
    if (currentHash && currentHash === location.hash) return;
    window.EvidencePreview?.close(false);
    if(sidebarOpen)setSidebar(false);
    if(location.hash.startsWith('#/workspace/')){window.HomeCover?.show(false,ids);if(sidebarOpen)setSidebar(false);currentHash=location.hash;window.ResearchWorkspace.show(location.hash.split('/')[2]?.split('?')[0]||'');return;}
    window.ResearchWorkspace?.hide();
    if(location.hash.startsWith('#/actors/')){state=defaults();state.home=false;const [input,query='']=location.hash.slice(9).split('?');state.actorOrg=new URLSearchParams(query).get('org')||'';try{state.actorInput=decodeURIComponent(input).slice(0,200)||'ppwr';}catch{state.actorInput='ppwr';}currentHash=location.hash;render();return;}
    let invalid = false;
    const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
    const parts = path.split('/');
    const migrated={'fcm-plastics-2026':'fcm-plastics','fcm-recycled-2026':'fcm-recycled-plastics'};if(migrated[parts[0]]){parts[0]=migrated[parts[0]];parts[1]='process';}
    const q = new URLSearchParams(query);
    state = defaults();
    state.senses=(q.get('sense')||'').split(',').filter(id=>window.LegalSearch.vocabulary?.concepts.has(id)).slice(0,12).join(',');
    state.resultSort=q.get('order')==='effective'?'effective':'relevance';
    state.resultStatus=['in_force','pending'].includes(q.get('status'))?q.get('status'):'all';
    state.resultLaw=ids.has(q.get('law'))?q.get('law'):'all';
    state.morePolicies=q.get('more')==='1';
    state.paragraph=/^\d+$/.test(q.get('paragraph')||'')?Number(q.get('paragraph')):'';
    state.from=/^#\/(?:home|[a-z0-9-]+)\//.test(q.get('from')||'')?q.get('from'):'';
    for(const key of ['expanded','positions'])for(const piece of (q.get(key)||'').split(',')){const [id,n]=piece.split(':');if(id&&/^\d+$/.test(n)&&(key==='expanded'?ids.has(id):window.LEGAL_LIBRARY.articles.some(a=>a.id===id)))state[key][id]=Math.min(10000,Number(n));}
    state.workReturn=window.WorkspaceStore.projects().some(p=>p.id===q.get('workReturn'))?q.get('workReturn'):'';
    state.topic=window.REQUIREMENTS_DATA.topics.some(t=>t.id===q.get('topic'))?q.get('topic'):'';
    if (!parts[0] || parts[0] === 'home') {
      state.domain = browseDomain(parts[1]) ? parts[1] : 'all';
      state.homeQ = (q.get('q') || '').slice(0,200);
      state.library=parts[1]==='all'&&q.get('library')==='1'&&!state.topic;
      currentHash = location.hash; render(); restoreResultScroll(); return;
    }
    state.home = false;
    state.domain = browseDomain(q.get('domain')) ? q.get('domain') : 'all';
    state.homeQ = (q.get('homeQ') || '').slice(0,200);
    if (parts[0]) { if (ids.has(parts[0])) state.law = parts[0]; else invalid = true; }
    if (parts[1]) { if (['overview','articles','map','process','evidence','files'].includes(parts[1])) state.view = parts[1]; else invalid = true; }
    if (!q.has('org')) state.org = D.participation.find(r => r.dossier_id === state.law && r.org_id === 'env') ? 'env' : (D.participation.find(r => r.dossier_id === state.law)?.org_id || 'ec');
    if (q.has('org')) { if (org(q.get('org')) || /^[a-z0-9-]{1,120}$/.test(q.get('org')) && window.ActorDiscoveryUI?.snapshot(state.law).institutions?.some(o=>o.institution_id===q.get('org'))) state.org = q.get('org'); else invalid = true; }
    if (['ordinary','delegated','implementing'].includes(q.get('method'))) state.method = q.get('method');
    state.step = Math.floor(Math.min(4, Math.max(0, Number(q.get('step')) || 0)));
    if (['confirmed','planned','legal-date'].includes(q.get('event'))) state.event = q.get('event');
    if (['confirmed','planned'].includes(q.get('type'))) state.type = q.get('type');
    state.q = (q.get('q') || '').slice(0, 200);
    state.term=(q.get('term')||'').slice(0,200);
    state.catalogueDoc=legalDocuments(state.law).some(d=>d.id===q.get('edition'))?q.get('edition'):'';
    state.scope=q.get('scope')==='all'?'all':'policy';
    state.article=(q.get('article')||'').slice(0,120);
    const target=targetById.get(q.get('target'));
    if(target&&target.policyId===state.law&&target.articleId===state.article&&state.view==='articles')state.targetId=target.id;
    currentHash = location.hash;
    render();
    restoreResultScroll();
    if (invalid) toast('链接中的部分记录未收录，已为你打开可用的默认视图。');
  }
  function change(patch, options = {}) {
    if((patch.homeQ!==undefined&&patch.homeQ!==state.homeQ)||(patch.term!==undefined&&patch.term!==state.term&&!patch.article)){state.senses='';state.morePolicies=false;}
    if(!patch.targetId&&(patch.view||patch.home||'article' in patch||patch.law))delete state.targetId;
    state = {...state, ...patch};
    if(patch.home!==undefined||patch.law){delete state.actorInput;delete state.library;}
    if (patch.law) {
      state.home = false;
      state.view=patch.view||'overview'; state.article=patch.article||''; state.term=patch.term||''; state.scope=patch.scope||'policy'; state.limit=24;
      state.org = D.participation.find(r => r.dossier_id === state.law && r.org_id === 'env') ? 'env' : (D.participation.find(r => r.dossier_id === state.law)?.org_id || 'ec'); state.event = 'all'; state.q = ''; state.type = 'all'; state.step = 0; state.method = 'ordinary';
    }
    writeRoute();
    if (options.render !== false) { render(); if (patch.home !== undefined || patch.law) { $('main').focus({preventScroll:true}); if(!state.article)window.scrollTo?.({top:0,behavior:'instant'}); } }
  }
  function sourceLinks(sourceIds, limit = Infinity) {
    return [...new Set(sourceIds)].slice(0, limit).map(id => {
      const s = D.sources[id];
      if (!s || !/^https:\/\//.test(s.url)) return '';
      const review=window.SOURCE_REVIEWS?.records[id];
      const proof=review?.proof && review.url===s.url && review.proof!==s.url && review.method!=='directory-link-only';
      return `<a class="source-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${icon('files')}<span>${esc(s.title)}</span><span aria-hidden="true">↗</span></a>${proof?`<a class="source-proof-link" href="${esc(review.proof)}" target="_blank" rel="noopener noreferrer">核对版本 ↗</a>`:''}`;
    }).join('');
  }
  function effectiveDate(p) {
    if(p.document_type==='communication') return '通过日期：'+p.adopted_at;
    const date=window.SearchResults.forceDate(p);
    return date?(p.id==='wfd-textiles'?'修订生效：':'正式生效：')+date:'尚无已确认的生效日期';
  }
  function effectiveLink(p) {
    if(p.document_type==='communication')return `<a href="${esc(D.sources[p.source_ids[0]].url)}" target="_blank" rel="noopener noreferrer">${esc(effectiveDate(p))} ↗</a>`;
    const e=window.SearchResults.forceEvent(p);
    const src=e && D.sources[e.source_ids[0]];
    return src?`<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer" title="生效日来源">${esc(effectiveDate(p))} ↗</a>`:esc(effectiveDate(p));
  }
  function checked(item) { return item.checked_at || update.checked_at; }
  function sourceDate(item) { return checked(item).replaceAll('-', '.'); }
  const productIcons = {
    cars:'<path d="m5 7 2-4h10l2 4M3 8h18v10H3zM6 18v3m12-3v3M6 12h2m8 0h2"/>',
    packaging:'<path d="m3 7 9-5 9 5v11l-9 5-9-5zM3 7l9 5 9-5M12 12v11M7 4l10 5"/>',
    batteries:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 1h6M12 8v5m-2.5-2.5h5M9.5 17h5"/>',
    electronics:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4M5 13h14"/>',
    appliances:'<rect x="4" y="2.5" width="16" height="20" rx="2"/><path d="M4.5 7.2h15M7 5h2m6 0h1"/><circle cx="12" cy="14.5" r="4.8"/><path d="M8 15c2-2 4 2 8-1"/>',
    'wind-blades':'<circle cx="12" cy="11.5" r="1.65"/><path d="m11 9.9 1-7.8 1.5-1-.2 9M13.7 11.9l6.1 4.7.3 1.8-7.2-4.9M10.6 12.7l-7.2 3-.9-1.2 7.8-4M11.7 14.1l-.7 9h2.6l-.7-9"/>',
    photovoltaics:'<path d="M6 4h15l-3 13H3zM5 8h15M4 12.5h15M11 4 8 17m8-13-3 13m-2 0v4m-5 1h11"/>',
    textiles:'<path d="m8 3-6 4 3 5 3-2v12h8V10l3 2 3-5-6-4c0 5-8 5-8 0Z"/>'
  };
  function productIcon(id) { return `<svg viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${productIcons[id] || ''}</svg>`; }
  function homeEntries() {
    const selected = state.topic ? {name:topic().name,links:topicPolicies().map(policy_id=>({policy_id,type:'all',reason:''}))} : browseDomain(state.domain);
    const links = selected ? selected.links : D.dossiers.map(p => ({policy_id:p.id,type:'all',reason:''}));
    return links.map(link => ({...link,p:policy(link.policy_id)})).filter(x => x.p);
  }
  const homeSearchHint='试试输入你的研究问题、政策名、关键词或条款号';
  function renderHome() {
    const selected = state.topic ? topic() : browseDomain(state.domain);
    document.title = selected ? `${selected.name}相关政策 | CircuLex 循策` : 'CircuLex 循策';
    $('breadcrumb-policy').textContent = selected ? selected.name : '首页';
    if (!selected) {
      $('home-view').innerHTML = `<h1 id="home-title" class="sr-only">查找欧盟循环经济政策</h1>
        <section class="landing-search" aria-labelledby="landing-search-title">
          <h2 id="landing-search-title">查全部条文</h2>
          <form id="home-search-form" role="search" aria-labelledby="landing-search-title">
            <div class="home-search-box">${icon('search')}
              <div class="home-query-field"><input id="home-search" type="search" aria-labelledby="landing-search-title" value="${esc(state.homeQ)}" placeholder="${homeSearchHint}" maxlength="200" autocomplete="off" enterkeyhint="search"><span aria-hidden="true">${homeSearchHint}</span></div>
              <button type="submit" class="landing-search-submit">搜索 <span aria-hidden="true">→</span></button>
            </div>
          </form>
          <div id="home-article-results" tabindex="-1"></div>
        </section>
        <section class="landing-products home-browse" aria-label="检索方式"><div class="home-browse-switch" role="group" aria-label="找政策的方式"><button id="browse-products" data-browse-mode="products" aria-pressed="${homeBrowseMode==='products'}" aria-controls="home-browse-options">按产品找政策</button><button id="browse-topics" data-browse-mode="topics" aria-pressed="${homeBrowseMode==='topics'}" aria-controls="home-browse-options">按议题找政策</button></div><div id="home-browse-options">${homeBrowseMode==='products'?`<div class="product-grid" role="group" aria-label="选择产品领域">${domains.map(d=>`<button class="product-card" data-domain="${d.id}"><span class="product-icon">${productIcon(d.id)}</span><strong>${esc(d.name)}</strong><span class="product-arrow" aria-hidden="true">→</span></button>`).join('')}</div>`:topicSection()}</div></section>`;
      renderHomeResults();
      return;
    }
    $('home-view').innerHTML = `<button class="back-link" data-domain="all">← 返回首页</button>${state.topic?'<button class="text-button" data-clear-topic="true">清除议题</button>':''}<header class="product-page-heading"><h1 id="home-title"><span>${esc(selected.name)}</span><span id="home-count" aria-live="polite" aria-atomic="true"></span></h1></header><label class="catalog-search-label" for="home-search">搜索政策与条文</label><div class="home-search-box">${icon('search')}<input id="home-search" type="search" value="${esc(state.homeQ)}" placeholder="政策名、关键词或条号" aria-label="查政策和条文"></div><div id="home-article-results" tabindex="-1"></div><div id="home-results" class="policy-results" aria-label="${esc(selected.name)}相关政策"></div>`;
    renderHomeResults();
  }
  function resultNumber(value) {
    return `<strong class="result-number">${value}</strong>`;
  }
  function showPolicyCount(count, filtered = false) {
    $('home-count').innerHTML = `${filtered ? '匹配' : '有'}${resultNumber(count)}项政策`;
  }
  function renderHomeResults() {
    const scoped=state.domain !== 'all' || !!state.topic;
    const entries=homeEntries();
    if (state.homeQ.trim()) {
      const result=policySearch(state.homeQ,scoped?entries.map(e=>e.p.id):undefined);
      $('home-article-results').innerHTML=groupedResults(result);
      if(scoped){
        showPolicyCount(result.cards.length,true);
        $('home-results').hidden = true;
      }
      return;
    }
    $('home-article-results').innerHTML='';
    if(!scoped)return;
    showPolicyCount(entries.length);
    $('home-results').hidden=false;
    const relationLabels={direct:'专门政策',listed:'原文列名',review:'包装评估',component:'零部件',framework:'跨领域规则',scope:'适用边界',exclusion:'排除范围',strategy:'战略文件'};
    $('home-results').innerHTML = entries.length ? entries.map(({p,reason,type}) => {
      const tags = domains.filter(d => d.links.some(l => l.policy_id === p.id));
      const official = D.sources[p.source_ids[0]];
      return `<article class="policy-result" aria-labelledby="catalog-policy-${esc(p.id)}"><div class="policy-status-row"><span class="status-pill">${esc(shortStatus(p))}</span></div><div class="policy-card-body"><div class="policy-card-identity"><div class="policy-result-top"><span class="policy-result-code">${esc(p.code)}</span><span class="relation-label">${relationLabels[type] || (p.id === 'cea' ? '政策倡议' : '政策档案')}</span></div><h2 id="catalog-policy-${esc(p.id)}"><button data-law="${esc(p.id)}">${esc(p.name)}</button></h2>${state.topic?topicEvidence(p.id):''}<p class="card-summary">${esc(reason || p.description.split('。')[0] + '。')}</p><div class="product-tags" aria-label="相关产品">${tags.map(d => `<button data-domain="${d.id}">${esc(d.name)}</button>`).join('')}</div></div><dl class="policy-facts"><div><dt>适用安排</dt><dd class="card-status ${p.status_type === 'plan' ? 'plan' : ''}">${esc(p.status)}${D.events.filter(e=>e.dossier_id===p.id && e.status==='legal-date' && /适用/.test(e.title)).map(e=>`<br>${esc(e.date)} · ${esc(e.title)}`).join('')}</dd></div><div><dt>${p.document_type==='communication'?'通过日期':'生效日期'}</dt><dd class="policy-effective">${effectiveLink(p)}</dd></div><div><dt>官方来源</dt><dd>${official ? `<a href="${esc(official.url)}" target="_blank" rel="noopener noreferrer" title="${esc(official.title)}">${esc(official.publisher || '欧盟官方资料')} ↗</a>` : '暂未收录'}</dd></div></dl></div><div class="policy-card-actions"><button class="button catalog-open" data-law="${esc(p.id)}">查看政策 <span aria-hidden="true">→</span></button></div></article>`;
    }).join('') : `<div class="zero-results"><p>当前数据库未找到匹配内容。</p><button class="button dark" id="home-clear">清除搜索</button></div>`;
  }
  function render() {
    syncReadingControls();
    const globalActors=!!state.actorInput;
    if($('actor-global-view'))$('actor-global-view').hidden=!globalActors;
    $('app-body').classList.toggle('actor-discovery-page',globalActors||!state.home&&state.view==='map'&&!!window.ActorDiscoveryUI);
    const landing=state.home&&state.domain==='all'&&!state.topic&&!state.library;
    $('home-key-visual').hidden = !landing;
    window.HomeCover?.show(landing,ids);
    $('global-search').value = state.library ? state.homeQ : '';
    $('app-body').classList.toggle('landing-page',landing);
    $('header-saved').hidden=state.home;
    $('app-body').classList.toggle('catalog-page', state.home);
    $('app-body').classList.toggle('workspace-page', !state.home);
    $('app-body').classList.toggle('catalog-list-page', state.home && (state.domain !== 'all' || !!state.topic || !!state.library));
    if (landing || compactCatalog()) sidebarOpen = false;
    syncCatalogNavigation();
    // The two search screens reuse filter and result IDs. Keep only the active set mounted.
    if(state.home||globalActors)$('articles-view').innerHTML='';
    if(!state.home||globalActors)$('home-view').innerHTML='';
    $('home-view').hidden = !state.home;
    $('policy-workspace').hidden = state.home;
    $('workspace-return-link').hidden=!state.workReturn;
    $('export-open').hidden = state.home;
    if(globalActors){$('home-view').hidden=true;$('policy-workspace').hidden=true;$('breadcrumb-policy').textContent='参与机构查询';$('export-open').hidden=true;document.title='参与机构查询 | CircuLex 循策';window.ActorDiscoveryUI?.mount($('actor-global-view'),{input:state.actorInput,global:true,selectedOrg:state.actorOrg,onSelect:id=>{state.actorOrg=id;writeRoute();}});fillIcons();return;}
    if(state.library){
      const english=window.SearchResults.displayLanguage(state.homeQ)==='en',heading=english?'Library search':'全库搜索';
      document.title=heading+' | CircuLex 循策';
      $('breadcrumb-policy').textContent=heading;
      $('home-view').innerHTML='<section class="saved-library"><h1>'+heading+'</h1><div id="library-indicator"></div><div id="library-results" aria-live="polite" aria-label="'+(english?'Saved search results':'收藏搜索结果')+'"></div></section>';
      libraryMetricLink(state.homeQ);
      window.UnifiedLibrarySearch.render(state.homeQ);
      return;
    }
    if (state.home) { renderHome(); fillIcons(); return; }
    const p = policy(state.law);
    document.title = `${p.code} · ${({overview:'概览',articles:'查条文',process:'立法进度',map:'参与机构',files:'官方文件',evidence:'参与记录'})[state.view]} | CircuLex 循策`;
    $('policy-title').textContent = p.name;
    $('policy-code').textContent = p.id === 'cea' ? 'CEA' : p.code;
    $('policy-description').innerHTML = hint(esc(p.description)+(p.aliases?.length?' 别名：'+esc(p.aliases.join(' / ')):''),'政策简介');
    $('breadcrumb-policy').textContent = p.id === 'cea' ? 'CEA' : p.code;
    $('policy-status').textContent = p.status;
    $('policy-status').className = `status-pill ${p.status_type === 'plan' ? 'plan' : ''}`;
    $('policy-reference').textContent = p.reference;
    $('checked-date').textContent = effectiveDate(p).replace(/^(?:(正式|修订)生效|通过日期)：/,'');
    $('policy-date-label').textContent=p.document_type==='communication'?'通过日期':'生效日期';
    const progressButton=document.querySelector('#view-nav [data-view="process"]'); if(progressButton)progressButton.textContent=p.document_type==='communication'?'政策进展':'立法进度';
    const source = D.sources[p.source_ids[0]];
    const doc=legalDocuments(state.law).find(d=>d.pdf_url);
    if (doc || source) $('official-link').href = doc?.pdf_url || source.url;
    $('official-link').textContent=doc?(doc.kind.startsWith('合并')?'合并文本 PDF ↗':state.law==='batteries'?'原始法规 PDF ↗':'政策原文 PDF ↗'):'官方倡议介绍 ↗';
    $('record-count').textContent = `${D.participation.filter(x => x.dossier_id === state.law).length} 条参与证据 · ${D.events.filter(x => x.dossier_id === state.law).length} 个时间节点`;
    document.querySelectorAll('#view-nav [data-view]').forEach(button => { button.classList.toggle('active', button.dataset.view === state.view); button.setAttribute('aria-pressed', String(button.dataset.view === state.view)); });
    for (const view of ['overview','articles','map','process','files','evidence']) $(`${view}-view`).hidden = state.view !== view;
    if (state.view === 'overview') {
      renderOverview();
      const related=policyDataLink(state.law);
      if(related)$('overview-view').insertAdjacentHTML('afterbegin',related);
    }
    if (state.view === 'articles') renderArticles();
    if (state.view === 'files') renderFiles();
    if (state.view === 'map') renderMap();
    if (state.view === 'process') renderProcess();
    if (state.view === 'evidence') renderEvidence();
    fillIcons();
  }
  const legalDocuments = law => (window.LEGAL_LIBRARY?.documents || []).filter(d=>d.policy_id===law);
  function documentLinks(law) {
    return legalDocuments(law).map(d=>`<a class="source-link" href="${esc(d.pdf_url||d.html_url)}" target="_blank" rel="noopener noreferrer">${icon('files')}<span>${esc(d.short_title||d.title)} · ${esc(readerEdition(d))} · ${d.pdf_url?"PDF":"网页版"} ↗</span></a>`).join('');
  }
  function topic(){return window.REQUIREMENTS_DATA.topics.find(t=>t.id===state.topic);}
  function topicPolicies(){return window.SearchResults.topicPolicyIds(state.topic);}
  function topicSection(){return `<section class="featured-topics" aria-label="选择政策议题"><div class="topic-grid">${window.REQUIREMENTS_DATA.topics.map(t=>`<button class="product-card topic-card" data-topic="${t.id}"><strong>${esc(t.name)}</strong><span aria-hidden="true">→</span></button>`).join('')}</div></section>`;}
  function shortStatus(p){if(p.document_type==='communication')return '已通过 · 战略文件';const s=p.status||'';for(const x of ['已废止','已撤回','已生效','二读中','一读中','谈判中','已通过·待生效'])if(s.includes(x))return x;if(/已适用/.test(s))return '已生效';if(p.status_type==='plan')return '规划中';if(/已提案/.test(s)&&!s.includes('未'))return '已提案';return '';}
  function topicEvidence(id){
    const links=topic().provisionRefs.map(ref=>window.LEGAL_LIBRARY.articles.find(a=>a.id===ref))
      .filter(a=>a&&window.LegalSearch.documents.get(a.document_id)?.policy_id===id)
      .map(a=>provisionLink(a,'','相关规定见'+citeLocation(a),'text-button'));
    return '<div class="topic-evidence">'+links.join('')+'<button class="text-button" data-law="'+esc(id)+'">查看关键规定</button></div>';
  }
  function requirementDates(r) {
    const labels={application:'适用',conditional:'附条件适用',relative:'相对期限',deadline:'法定期限',transposition:'国内转化期限','scope-cutoff':'产品范围门槛',annual:'年度目标'};
    return (r.applicationDates||[]).map(d=>`${labels[d.kind]||'适用'}${d.date?' '+d.date:''}：${d.condition}`).join('；');
  }
  const publicRule=r=>window.REQUIREMENTS_DATA.publishable(r);
  function requirementCitation(r){
    const a=window.LEGAL_LIBRARY.articles.find(a=>a.id===r.provisionRefs[0]),d=window.LegalSearch.documents.get(a?.document_id||r.documentId);
    if(!publicRule(r))return '';
    return `${d.title}（${d.version}）\n${r.paragraph} · ${r.titleZh}\n${[...new Set([r.summaryZh,r.obligationZh].filter(Boolean))].join('\n')}\n适用范围：${r.scope}\n${requirementDates(r)}\n${r.exemptions?'例外与过渡：'+r.exemptions+'\n':''}${r.legalBasis.join('；')}\n${r.sourceRefs.map(s=>s.url).join('\n')}`;
  }
  const targetItems=window.PolicyTargets?.items||[];
  const targetById=new Map([...targetItems,...(window.PolicyTargets?.related||[])].map(t=>[t.id,t]));
  function targetButton(t,content,style){
    return '<button type="button" class="'+style+'" data-target-id="'+esc(t.id)+'" data-req-jump="true" data-read-article="'+esc(t.articleId)+'" data-paragraph="'+t.paragraph+'">'+content+'</button>';
  }
  function targetMetric(metric){
    if(metric==='翻倍')return '↑ 翻倍';
    if(metric==='减半')return '↓ 减半';
    const match=/^(至少)?(减少|提高)([\d.]+%)$/.exec(metric);
    return match?(match[2]==='减少'?'↓':'↑')+(match[1]?'≥':'')+match[3]:metric.replace(/^至少/,'≥');
  }
  function policyTargets(policyId){
    const rows=targetItems.filter(t=>t.policyId===policyId);
    if(!rows.length)return '';
    const title=window.PolicyContent.mode(policy(policyId))==='strategy'?'战略目标':'关键目标';
    return '<section class="policy-targets" aria-labelledby="target-heading"><h2 id="target-heading">'+title+'</h2><div class="target-grid">'+rows.map(t=>t.kind==='qualitative'?targetButton(t,'<strong class="target-purpose">'+esc(t.name)+'</strong><span class="target-year">'+esc(t.locator)+'</span>','target-circle'):targetButton(t,
      '<span class="target-name">'+esc(t.name)+'</span><span class="target-year">'+esc(t.year)+'</span><strong class="target-metric'+(t.metric.includes(' 或 ')?' compound':'')+'" aria-label="'+esc(t.metric)+'">'+esc(targetMetric(t.metric))+'</strong>','target-circle')).join('')+'</div></section>';
  }
  function targetContext(t){
    const cross=targetById.get(t.related);
    const pdf=t.pdfPage?'<a href="./documents/ceap-2020-com-98.pdf#page='+t.pdfPage+'" target="_blank" rel="noopener noreferrer">本地 PDF 第'+t.pdfPage+'页 ↗</a>':'';
    return '<aside class="target-context"><strong>'+esc(t.locator)+'</strong> '+esc(t.context||'')+' '+pdf+
      (cross?targetButton(cross,'查看 '+esc(cross.locator),'text-button'):'')+'</aside>';
  }
  // The version identity also describes the original verification PDF. The reader
  // can carry a separately sourced English text of that same OJ edition.
  function readerEdition(doc){
    return doc.version?.replace(/ · 西班牙语$/,'')||doc.version;
  }
  function contentLink(id,label,index,slug){
    const unit=window.LEGAL_LIBRARY.articles.find(a=>a.id===id),doc=unit&&window.LegalSearch.documents.get(unit.document_id);
    if(!doc)return esc(label);
    return '<a class="content-reference" data-req-jump="true" data-read-article="'+esc(id)+'"'+
      (Number.isInteger(index)?' data-paragraph="'+index+'"':'')+(slug?' data-action-id="'+esc(slug)+'"':'')+
      ' href="#/'+esc(doc.policy_id)+'/articles?article='+encodeURIComponent(id)+
      (Number.isInteger(index)?'&amp;paragraph='+index:'')+'">'+esc(label)+'</a>';
  }
  function strategyDirections(content){
    const renderAction=a=>{
      const loc=a.sourceLocator,date=a.plannedDate.replace(/^as of (\d{4})$/,'$1年起');
      const progress=a.progress,follow=progress&&policy(progress.policyId);
      return '<li>'+contentLink(loc.articleId,a.titleZh,loc.paragraphIndex,a.contentId)+
       '<span class="planned-date" aria-label="原计划时间">'+esc(date)+'</span>'+
       (follow?'<small>后续政策 · '+contentLink(progress.articleId,follow.code+' 序言')+(progress.publishedAt?' · '+esc(progress.publishedAt)+' 公报公布':'')+'</small>':'')+'</li>';
    };
    const blocks=content.directions.filter(d=>!d.number.includes('.')).map(d=>{
      const subsections=content.directions.filter(s=>s.versionId===d.versionId&&s.number.startsWith(d.number+'.'));
      const sections=[d,...subsections].map(s=>{
        const actions=content.actions.filter(a=>a.versionId===s.versionId&&a.section===s.number);
        return '<div class="direction-section">'+contentLink(s.sourceLocator.articleId,'第'+s.number+'节'+(s===d?'原文':' · '+s.titleZh))+
          (s.summaryZh?'<p>'+esc(s.summaryZh)+'</p>':'')+(actions.length?'<ul class="planned-actions">'+actions.map(renderAction).join('')+'</ul>':'')+'</div>';
      });
      return '<details class="content-direction" data-direction="'+esc(d.contentId)+'"><summary>'+esc(d.number)+' · '+esc(d.titleZh)+'</summary>'+sections.join('')+'</details>';
    });
    return '<section class="strategy-directions"><h2>重点方向与行动</h2><p class="plan-period">行动时间为文件公布时的原计划。</p>'+
      blocks.join('')+'</section>';
  }
  function technicalAppendices(content){
    const editions=window.SearchResults.catalogue(state.law);
    const parts=editions.map(e=>({doc:e.doc,annexes:(e.parts.annex||[]).filter(a=>content.technicalAnnexes.includes(a))})).filter(e=>e.annexes.length);
    return parts.length?'<details class="content-direction technical-annexes"><summary>相关附件与技术要求</summary>'+parts.map(e=>'<div class="direction-section"><h3>'+esc(readerEdition(e.doc))+'</h3><ul>'+
      e.annexes.map(a=>'<li>'+contentLink(a.id,'附件'+(a.number==='annex'?'':' '+a.number)+' · '+(window.AnnexTitles?.[a.id]?.shortTitleZh||a.title))+'</li>').join('')+'</ul></div>').join('')+'</details>':'';
  }
  function supportingLinks(rows){
    if(!rows?.length)return '';
    return '<details class="content-direction"><summary>其他已收录规定</summary><ul>'+
      rows.map(r=>{
        const id=r.provisionRefs[0]||r.readingRefs?.[0];
        return '<li>'+(id?contentLink(id,r.titleZh,r.paragraphIndex??r.readingParagraphIndex):'<a href="'+esc(r.sourceRefs[0].url)+'">'+esc(r.titleZh)+'</a>')+'</li>';
      }).join('')+'</ul></details>';
  }
  function renderOverview(){
    const dossier=policy(state.law),content=window.PolicyContent.forPolicy(dossier);
    if(content.profile==='strategy'){
      $('overview-view').innerHTML=policyTargets(state.law)+strategyDirections(content);return;
    }
    if(['proposal','initiative'].includes(content.profile)){
      const refs=dossier.primary_source_ids?.length?dossier.primary_source_ids:dossier.source_ids;
      $('overview-view').innerHTML='<div class="section-intro"><h2>'+(content.profile==='initiative'?'倡议方向':'提案目标与拟议要求')+'</h2></div>'+
        '<p>'+esc(dossier.description||dossier.status)+'</p><div class="overview-actions">'+(refs||[]).slice(0,1).map(id=>D.sources[id]?
        '<a class="source-link" href="'+esc(D.sources[id].url)+'" target="_blank" rel="noopener">官方来源 ↗</a>':'').join('')+
        '<button class="text-button" data-view="process">查看政策进展</button></div>'+
        (content.profile==='proposal'?supportingLinks(content.requirements)+'<button class="text-button" data-view="articles">查看提案条文</button>':'');return;
    }
    const rows=content.requirements
      .sort((a,b)=>String(a.paragraph||a.legalBasis[0]).localeCompare(String(b.paragraph||b.legalBasis[0]),'en',{numeric:true})||a.displayOrder-b.displayOrder);
    if(!rows.length){
      
      $('overview-view').innerHTML=policyTargets(state.law)+technicalAppendices(content)+'<div class="section-intro"><h2>关键内容</h2></div><p>'+
        '本库尚未整理本文件的关键义务。'+
        '</p><button class="button" data-view="articles">查条文</button>';
      return;
    }
    const columns=['条款序号','义务内容','义务主体','具体适用日期'];
    $('overview-view').innerHTML=policyTargets(state.law)+'<section class="obligations" aria-labelledby="obligations-heading">'+
      '<h2 id="obligations-heading">'+(content.profile==='amendment'?'修订事项':content.profile==='implementing'?'实施要求':'关键义务总览')+'</h2>'+
      (content.instrument?'<p>'+contentLink(content.instrument.id,content.instrument.label)+'</p>':'')+
      '<div class="obligation-scroll" role="region" tabindex="0" aria-labelledby="obligations-heading"><table>'+
      '<colgroup><col><col><col><col></colgroup><thead><tr>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(obligationRow).join('')+'</tbody></table></div></section>'+supportingLinks(content.supporting)+technicalAppendices(content);
  }
  function obligationRow(r){
    const primary=r.provisionRefs[0]||r.readingRefs?.[0];
    const doc=window.LegalSearch.documents.get(r.sourceRefs[0]?.documentId||r.documentId);
    const link=(id,label,at)=>'<button type="button" class="obligation-link" data-req-jump="true" data-read-article="'+esc(id)+'"'+
      (Number.isInteger(at)?' data-paragraph="'+at+'"':'')+'>'+esc(label)+'</button>';
    const articleLabel=r.paragraph||r.legalBasis[0];
    const article=primary?link(primary,articleLabel,r.paragraphIndex??r.readingParagraphIndex):
      '<a href="'+esc(r.sourceRefs[0].url)+'" target="_blank" rel="noopener noreferrer">'+esc(articleLabel)+' ↗</a>';
    const fields=[['适用范围',r.scope],['例外与过渡',r.exemptions],['配套规则',r.secondaryLegislation],
      ['来源版本',doc?.version||r.sourceVersion],['上次核对',r.lastVerified]];
    if(r.readingRefs?.length)fields.push(['阅读版本',window.LegalSearch.documents.get(window.LEGAL_LIBRARY.articles.find(a=>a.id===primary)?.document_id)?.version]);
    const dates=r.applicationDates.map(d=>[d.date,d.condition].filter(Boolean).join(' · '));
    const refs=r.provisionRefs.length?r.provisionRefs:r.readingRefs||[];
    const related=refs.map(id=>{
      const a=window.LEGAL_LIBRARY.articles.find(item=>item.id===id);
      return a?link(id,a.location||'Article '+a.number,id===primary?(r.paragraphIndex??r.readingParagraphIndex):null):'';
    }).join(' ');
    const sources=[...r.sourceRefs,...(r.relatedActs||[]),...(r.guidanceRefs||[])].map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title||'官方原文')+' ↗</a>').join(' ');
    const summary=r.summaryZh;
    return '<tr id="'+esc(r.id)+'"><th scope="row">'+article+'</th><td><details class="obligation-detail"><summary><strong class="obligation-label">'+esc(r.overviewLabel)+'</strong><span class="obligation-summary">'+esc(summary)+'</span></summary>'+
      '<dl>'+fields.filter(([,val])=>val).map(([key,val])=>'<dt>'+key+'</dt><dd>'+esc(val)+'</dd>').join('')+'</dl>'+
      '<div class="obligation-refs">'+related+'</div><div class="obligation-sources">'+sources+'</div>'+
      ('<div class="obligation-actions"><button data-preview-req="'+esc(r.id)+'">预览依据</button><button data-keep-req="'+esc(r.id)+'">存入项目</button><button data-matrix-req="'+esc(r.id)+'">加入比较</button><button data-copy-requirement="'+esc(r.id)+'">复制引用</button></div>')+
      '</details></td><td>'+esc(r.responsibleActors)+'</td><td>'+
      dates.map(t=>'<div>'+esc(t)+'</div>').join('')+'</td></tr>';
  }
  function useRequirement(id,compare,choice){
    const r=window.REQUIREMENTS_DATA.requirements.find(v=>v.id===id&&publicRule(v));
    if(!r)return;
    const store=window.WorkspaceStore,tools=window.ResearchTools;
    try{
      if(compare&&choice===undefined){
        const matrices=store.current()?.matrices||[];
        showModal('加入比较表','<div class="obligation-options">'+[...matrices,{id:'new',title:'新建比较表'}].map(m=>
          '<button class="button" data-matrix-req="'+esc(id)+'" data-matrix-choice="'+esc(m.id)+'">'+esc(m.title)+'</button>').join('')+'</div>');
        return;
      }
      const saved=store.add({kind:'requirement',requirementId:id});
      if(!saved.saved)throw Error('保存失败，请检查浏览器存储空间。');
      if(compare){
        if(choice==='new')tools.makeMatrix([saved.evidence.id],'跨法规比较',{allowFirstRow:true});
        else tools.addRow(choice,saved.evidence.id);
        if(!store.persist())throw Error('比较表保存失败，请检查浏览器存储空间。');
        $('modal').close();
      }
      toast(compare?'已加入比较表':saved.added?'已存入研究项目':'此义务已在项目中');
    }catch(error){toast(error.message);}
  }
  function renderFiles() {
    const p=policy(state.law),docs=legalDocuments(state.law);
    $('files-view').innerHTML=`<div class="section-intro"><div><h2>政策原文和官方介绍</h2></div></div><div class="document-grid">${docs.map(d=>`<article class="document-card"><span class="document-kind">${esc(d.kind)}</span><h3>${esc(d.title)}</h3><p class="document-version">${esc(d.version)} · CELEX ${esc(d.celex)}</p>${d.note?hint(esc(d.note),'文件说明'):''}<div class="document-actions"><button data-preview-doc="${esc(d.id)}">预览文件</button>${d.pdf_url?`<a class="button dark" href="${esc(d.pdf_url)}" target="_blank" rel="noopener noreferrer">打开原文 PDF${d.version?.endsWith(' · 西班牙语')?'（西班牙语）':''} ↗</a>`:""}<a href="${esc(d.html_url)}" target="_blank" rel="noopener noreferrer">在线阅读 ↗</a><a href="${esc(d.history_url||d.html_url)}" target="_blank" rel="noopener noreferrer">查看修订与版本 ↗</a></div></article>`).join('')||'<article class="document-card"><p>尚无已核验的正式法规正文。</p><a class="button" href="${esc(D.sources[p.source_ids[0]].url)}" target="_blank" rel="noopener noreferrer">查看官方介绍 ↗</a></article>'}</div><h3 class="official-heading">官方介绍与立法记录</h3><div class="source-catalog">${collectSourceIds().map(id=>{const s=D.sources[id];return `<article><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a><p>${esc(s.publisher||'欧盟官方')}</p>${s.note?hint(esc(s.note),'来源说明'):''}${s.local_url?`<a href="${esc(s.local_url)}" target="_blank" rel="noopener noreferrer">查看已保存的文档副本 ↗</a>`:''}</article>`;}).join('')}</div>`;
    $('files-view').innerHTML+=renderLegalRelations();
  }
  function renderLegalRelations(){const rows=(window.POLICY_LEGAL_RELATIONS||[]).filter(r=>r.from===state.law||r.to===state.law);return rows.length?'<h3>法律关系与适用时间</h3>'+rows.map(r=>`<article class="document-card"><h4>${esc(({implements:'实施关系',repeals:'废止关系',amends:'修订关系'})[r.type])}</h4><p>${esc(r.basis)}</p><p>${esc(r.time)}</p><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">核对官方条款 ↗</a></article>`).join(''):'';}
  function renderArticles() {
    if(policy(state.law).document_type==='communication'&&!window.LEGAL_LIBRARY.articles.some(a=>a.document_id==='ceap-52020DC0098')){
      $('articles-view').innerHTML=`<div class="section-intro"><div><h2>阅读政策原文</h2>${hint('CEAP 按章节组织，未拆分为法律条文。','文件结构')}</div></div>${documentLinks(state.law)}<button class="button" data-scope="all">全库查条文</button><div id="article-reader"></div><div id="article-results"></div>`;
      if(state.scope==='all')renderArticleResults();return;
    }
    const docs=legalDocuments(state.law);
    if(policy(state.law).fulltext_pending&&state.scope!=='all'){$('articles-view').innerHTML=`<div class="section-intro"><h2>阅读官方条文</h2></div><p>已核对官方公报西班牙语文本；英文全文尚未导入，中文卡片为研究摘要。</p>${documentLinks(state.law)}<div class="overview-actions"><button class="button" data-view="overview">查看关键规定</button><button class="button" data-scope="all">全库查条文</button></div><div id="article-reader"></div><div id="article-results"></div>`;return;}
    $('articles-view').innerHTML=`<div class="section-intro"><div><h2>查条文 ${hint('可搜政策名称、中英文术语、原文及条号；仅覆盖已录入内容，结果区分原文、同义词和主题关联。','检索说明')}</h2></div></div><div class="home-search-box article-search-box">${icon('search')}<input id="article-search" type="search" aria-label="搜索条文" value="${esc(state.term)}" placeholder="关键词、原文或条号"><button id="article-clear" aria-label="清除条文搜索">清除</button></div>${!docs.length?'<p class="search-note">本政策暂未收录正式法规正文，可切换“全部政策”。</p>':''}<div id="article-reader"></div><div id="article-results"></div>`;
    renderArticleResults();
    if(state.article)renderArticleReader(state.article);
  }
  function highlight(text,needles) {
    if(window.LegalSearch.vocabulary){
      let start=0,out='';
      for(const [lo,hi] of window.LegalSearch.vocabulary.ranges(text,needles)){
        out+=esc(text.slice(start,lo))+'<mark>'+esc(text.slice(lo,hi))+'</mark>';start=hi;
      }
      return out+esc(text.slice(start));
    }
    const terms=[...new Set(needles)].filter(t=>/[\u3400-\u9fff]/.test(t)?t.length>=2:t.length>2).sort((a,b)=>b.length-a.length);
    if(!terms.length)return esc(text);
    const re=new RegExp('('+terms.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','ig');
    return text.split(re).map((part,i)=>i%2?`<mark>${esc(part)}</mark>`:esc(part)).join('');
  }
  function bilingualCell(units, language, needles, missing, source, quote, sourceUrl, sharedAnchor) {
    const label=language==='zh-CN'?'中文参考译文（非官方译文）':'English · 官方原文';
    const quoteStart=quote?source.indexOf(quote):-1;
    function content(text,offset){
      if(quoteStart<0)return highlight(text,needles);
      const lo=Math.max(0,quoteStart-offset),hi=Math.min(text.length,quoteStart+quote.length-offset);
      if(lo>=hi)return highlight(text,needles);
      return highlight(text.slice(0,lo),needles)+'<mark class="target-quote">'+esc(text.slice(lo,hi))+'</mark>'+highlight(text.slice(hi),needles);
    }
    const lines=units.map(u=>{
      const body=content(u.text.slice(u.marker.length),u.start+u.marker.length);
      const target=u.anchor||sharedAnchor;
      const href=target?sourceUrl.split('#')[0]+'#'+encodeURIComponent(target):sourceUrl;
      const marker=u.marker?'<a class="legal-marker" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer" title="查看官方原文">'+content(u.marker,u.start)+'</a>':'';
      return `<p data-offset="${u.start}" style="--legal-depth:${u.depth}" class="${missing?'translation-missing ':''}${marker?'numbered-unit':'legal-unit'}">${marker}<span class="unit-text">${body}</span></p>`;
    }).join('');
    return `<div class="bilingual-cell" lang="${language}"><span class="bilingual-cell-label">${label}</span>${lines}</div>`;
  }
  let readingPanel='';
  function bookmarkButton(id){
    const saved=window.ReadingState.isSaved(id);
    return `<button class="article-bookmark ${saved?'is-saved':''}" data-bookmark="${esc(id)}" aria-pressed="${saved}" aria-label="${saved?'已收藏':'收藏条款'}" title="${saved?'已收藏':'收藏条款'}"><span class="bookmark-star" aria-hidden="true">${saved?'★':'☆'}</span><span>${saved?'已收藏':'收藏条款'}</span></button>`; // taste-skill-ignore: functional saved/copy state, including the existing requested yellow star; not decorative emoji.
  }
  function syncReadingControls(){
    const count=window.ReadingState.snapshot().favorites.length;
    document.querySelectorAll('[data-favorites-count]').forEach(el=>{el.textContent=String(count);});
    document.querySelectorAll('[data-bookmark]').forEach(el=>{
      const saved=window.ReadingState.isSaved(el.dataset.bookmark);
      el.classList.toggle('is-saved',saved);el.setAttribute('aria-pressed',String(saved));el.setAttribute('aria-label',saved?'已收藏':'收藏条款');el.title=saved?'移除收藏':'收藏条款';
      el.innerHTML=`<span class="bookmark-star" aria-hidden="true">${saved?'★':'☆'}</span><span>${saved?'已收藏':'收藏条款'}</span>`; // taste-skill-ignore: functional saved/copy state, including the existing requested yellow star; not decorative emoji.
    });
  }
  function readingPanelHTML(kind){
    const entries=window.ReadingState.snapshot().favorites;
    return `${hint(window.ReadingState.isPersistent()?'记录保存在当前浏览器，不跨设备同步。':'当前浏览器无法持久保存，请及时备份。','保存位置')}${entries.length?`<div class="saved-article-list">${entries.map(entry=>{
      const a=window.LEGAL_LIBRARY.articles.find(a=>a.id===entry.articleId),d=a&&window.LegalSearch.documents.get(a.document_id);
      if(!a||!d)return `<article><p>这条收藏对应的文本版本目前未收录。</p><p>${esc(entry.articleId)}</p>${kind==='saved'?`<button class="text-button" data-remove-reading="${esc(entry.articleId)}">移除旧收藏</button>`:''}</article>`;
      const translated=window.BilingualReader.get(a);
      return `<article><p class="article-meta">${esc(policy(d.policy_id)?.code||d.title)} · ${esc(d.version)}</p><h3><button class="text-button" data-preview-article="${esc(a.id)}">${esc(a.location||'Article '+a.number)} · ${esc(translated?.titleZh||a.title)} →</button></h3>${bookmarkButton(a.id)}${kind==='saved'?`<button class="text-button" data-remove-reading="${esc(a.id)}">移除收藏</button>`:''}</article>`;
    }).join('')}</div>`:`<p>${kind==='saved'?'还没有收藏条款。':'还没有查看记录。'}</p><button class="button" data-domain="all" data-close-dialog="true">查找条文</button>`}`;
  }
  function openReadingPanel(kind){readingPanel=kind;showModal('已收藏',readingPanelHTML(kind));}
  const resultMemories=new Map();
  function renderSearchOnly(){state.home?renderHomeResults():renderArticleResults();}
  function rememberResults(hash=serialize()){
    const memo={hash,y:window.scrollY||document.scrollingElement?.scrollTop||0};if(state.view==='overview')memo.openDirections=Array.from(document.querySelectorAll('[data-direction][open]'),el=>el.dataset.direction);
    resultMemories.set(hash,memo);
    try{window.sessionStorage.setItem('circulex.search-return',JSON.stringify(memo));}catch{}
    return hash;
  }
  function restoreResultScroll(){
    const pos=history.state?.indicatorReturn;
    if(pos?.hash===location.hash){
      requestAnimationFrame(()=>{
        if(pos.hash!==location.hash)return;
        if(pos.openDirections)for(const el of document.querySelectorAll('[data-direction]'))el.open=pos.openDirections.includes(el.dataset.direction);
        const reader=document.querySelector('.legal-body');if(reader)reader.scrollTop=pos.readerY;
        window.scrollTo({top:pos.y,behavior:'instant'});
      });
      return;
    }
    if(state.library){
      const scroll=history.state?.libraryScroll,id=history.state?.libraryItem;
      if(Number.isFinite(scroll))requestAnimationFrame(()=>{
        if(!state.library||!$('library-results'))return;
        Array.from($('library-results').querySelectorAll('[data-library-item]')).find(a=>a.dataset.libraryItem===id)?.focus({preventScroll:true});
        window.scrollTo({top:scroll,behavior:'instant'});
      });
      return;
    }
    if(state.article)return;let memo=resultMemories.get(location.hash);
    if(!memo)try{const saved=JSON.parse(window.sessionStorage.getItem('circulex.search-return')||'null');if(saved?.hash===location.hash)memo=saved;}catch{}
    if(memo){
      if(memo.openDirections)for(const el of document.querySelectorAll('[data-direction]'))el.open=memo.openDirections.includes(el.dataset.direction);
      requestAnimationFrame(()=>window.scrollTo?.({top:memo.y,behavior:'instant'}));
    }
  }
  function returnToResults(){
    const hash=state.from;if(!/^#\/(?:home|[a-z0-9-]+)\//.test(hash))return;
    if(history.state?.returnOrigin===hash&&typeof history.back==='function'){history.back();return;}
    history.replaceState(null,'',hash);currentHash='';readRoute();
  }
  function resultLanguage(){return window.SearchResults.displayLanguage(state.home?state.homeQ:state.term);}
  const resultText=label=>window.SearchResults.ui(label,resultLanguage());
  function searchControls(){
    const limited=state.resultStatus!=='all'||state.resultLaw!=='all'||state.topic||state.home&&state.domain!=='all'||!state.home&&state.scope==='policy';
    const selected=state.topic?topic():state.home?browseDomain(state.domain):null;
    const context=selected?(resultLanguage()==='en'?selected.id.replace(/-/g,' '):selected.name):state.scope==='policy'?policy(state.law).code:'';
    return `<div class="provision-tools" aria-label="${resultText('筛选搜索结果')}"><label>${resultText('相关性')}<select id="search-order"><option value="relevance">${resultText('相关性优先')}</option><option value="effective" ${state.resultSort==='effective'?'selected':''}>${resultText('生效时间优先')}</option></select></label><label>${resultText('法规状态')}<select id="search-status"><option value="all">${resultText('全部状态')}</option><option value="in_force" ${state.resultStatus==='in_force'?'selected':''}>${resultText('已生效')}</option><option value="pending" ${state.resultStatus==='pending'?'selected':''}>${resultText('未生效')}</option></select></label><label>${resultText('法规范围')}<select id="search-law"><option value="all">${resultText('全部法规')}</option>${D.dossiers.map(p=>`<option value="${esc(p.id)}" ${state.resultLaw===p.id?'selected':''}>${esc(p.code)} · ${esc(resultLanguage()==='en'?p.en:p.name)}</option>`).join('')}</select></label></div>${limited?`<div class="search-active-filters"><span>${context?resultText('当前限定：')+esc(context):resultText('已应用筛选')}</span><button class="text-button" data-clear-search-filters="true">${resultText('搜索全部政策')}</button></div>`:''}`;
  }
  function citeLocation(a) {
    if(a.kind==='section'||a.kind==='page')return esc(a.location);
    if(a.kind==='annex'&&window.AnnexTitles?.[a.id])return esc(('附件 '+window.AnnexTitles[a.id].annexNumber).trim());
    if(a.kind==='annex')return a.number==='annex'||(a.number==='1'&&a.document_id.startsWith('supd-02019L0904'))?'附件':'附件 '+esc(a.number);
    if(a.kind==='recital')return '序言第'+esc(a.number)+'段';
    if(a.kind==='preamble')return '引言';
    if(a.kind==='signature')return '签署';
    if(a.kind==='footnotes')return '脚注';
    return '第'+esc(a.number)+'条';
  }
  let previewUnits=new Map();
  function policySearch(query,scope,productIds=[]){
    return window.SearchResults.policyResults(query,{scope,productIds,status:state.resultStatus,law:state.resultLaw,sort:state.resultSort,senses:state.senses});
  }
  function dataLink(id,policyId,en=false){
    const href=window.PolicyIndicators.atlasHref(id,policyId);
    const name=en?window.EurostatPassport.indicatorNameEn:window.EurostatPassport.indicatorName;
    return '<a class="source-link" data-indicator-link href="'+esc(href)+'">'+(en?'Related data · ':'相关数据 · ')+esc(name)+' →</a>';
  }
  function policyDataLink(policyId,provisionId){
    const link=window.PolicyIndicators?.forPolicy(policyId,provisionId)[0];
    return link?'<div class="overview-actions">'+dataLink(link.indicatorId,policyId)+'</div>':'';
  }
  function libraryMetricLink(query){
    const match=window.PolicyIndicators?.queryMatch(query);
    $('library-indicator').innerHTML=match?dataLink(match.indicatorId,match.kind==='progress'?match.links[0].policyId:'',window.SearchResults.displayLanguage(query)==='en'):'';
  }
  function groupedResults({cards,mode,plan,locator,discovery,metric,emptyReason,recommendations=[],filtered:outside}){
    const query=state.home?state.homeQ:state.term;
    const filtered=outside||state.resultStatus!=='all'||state.resultLaw!=='all'||state.topic||state.home&&state.domain!=='all'||!state.home&&state.scope==='policy';
    previewUnits=new Map(cards.flatMap(c=>c.units.map(u=>[u.hit.id,u])));
    const choiceButtons=(items,attr)=>items.map(m=>`<button type="button" class="text-button" data-${attr}="${esc(m.conceptId)}">${esc(resultLanguage()==='en'?m.en:m.zh)}</button>`).join('');
    const choices=plan?.choices.length?`<nav class="lex-choices" aria-label="${resultText('选择词义')}"><strong>${resultText('请选择词义')}</strong>${choiceButtons(plan.choices,'lex-sense')}</nav>`:'';
    const suggestions=recommendations.length?`<nav class="lex-choices" aria-label="${resultText('推荐关键词')}"><strong>${resultText('相关检索')}</strong>${recommendations.map(c=>`<button type="button" class="text-button" lang="${resultLanguage()}" data-lex-suggest="${esc(c.conceptId)}">${esc(resultLanguage()==='en'?c.en:window.LegalSearch.vocabulary?.concepts.get(c.conceptId)?.zh||c.en)}</button>`).join('')}</nav>`:'';
    const excluded=emptyReason!=='index_unavailable'&&filtered&&!cards.length&&(outside||window.LegalSearch.search(query,undefined,state.senses).some(h=>h.match_kind!=='related'));
    let empty=excluded?'当前筛选条件下暂无匹配内容':'无相关结果';
    if(emptyReason==='index_unavailable')empty='检索资料未加载，请刷新重试';
    if(!excluded&&emptyReason==='association_only')empty='仅找到主题关联，未定位到直接条文依据';
    if(!excluded&&emptyReason==='text_unindexed')empty='该政策正文尚未入库';
    if(!cards.length&&plan?.choices.length&&!outside)empty='选择词义后查看对应条文';
    if(!cards.length&&plan?.missing.length&&!excluded)empty='本库尚未收录该政策';
    if(locator&&!cards.length&&!filtered&&!plan?.choices?.length)empty='未找到对应条款';
    const emptyBox='<div class="zero-results"><p>'+esc(resultText(empty))+'</p><button class="button" '+(excluded?'data-clear-search-filters="true"':state.home?'id="home-clear"':'id="article-clear-empty"')+'>'+resultText(excluded?'清除筛选':'换个词试试')+'</button></div>';
    const assist=mode==='topic'?choices+suggestions:choices;
    const topicCount=discovery?.topics.length&&state.resultSort==='relevance'?cards.filter(c=>discovery.associations.includes(c.policy.id)).length:0;
    const initialCount=topicCount||3;
    const compact=mode==='topic'&&cards.length>initialCount;
    const visible=compact&&!state.morePolicies?cards.slice(0,initialCount):cards;
    const direct=metric?.kind==='indicator'?dataLink(metric.indicatorId,'',resultLanguage()==='en'):'';

    const more=compact?'<button type="button" class="text-button" data-more-policies="true" aria-expanded="'+!!state.morePolicies+'">'+resultText(state.morePolicies?'收起更多政策':'更多相关政策')+'</button>':'';
    return searchControls()+assist+'<section class="search-summary"><h3>'+resultText('搜索结果')+'</h3></section>'+direct+(cards.length?
      '<div class="policy-matches">'+visible.map(card=>policyMatch(card,mode,metric)).join('')+'</div>'+more:direct?'':emptyBox);
  }
  function resultTarget(hit){
    const i=window.EvidencePreview.hitIndex(hit);
    const legal=hit.paragraphMatches?.find(p=>p.index===i)?.label;
    const label=esc(window.SearchResults.locationLabel(hit,resultLanguage(),{label:legal}));
    return {label,index:i??''};
  }
  function provisionLink(a,index,label,style=''){
    const doc=window.LegalSearch.documents.get(a.document_id);
    const q=new URLSearchParams({article:a.id,from:serialize()});
    if(index!=='')q.set('paragraph',index);
    const term=state.home?state.homeQ:state.term;if(term.trim())q.set('term',term);
    if(state.senses)q.set('sense',state.senses);
    return '<a class="'+style+'" href="'+esc('#/'+doc.policy_id+'/articles?'+q)+'" data-search-result="true" data-read-article="'+esc(a.id)+'" data-paragraph="'+index+'">'+label+'</a>';
  }
  function compactHeading(a){
    if(a.kind&&!['article','section'].includes(a.kind))return '';
    // Some articles are untitled. The numbered locator and the body are not headings.
    const title=(a.title||'').trim();
    if(!title||/^(?:Article|Section)\s+[\d.a-z]+$/i.test(title)||title===a.location||a.text.startsWith(title)&&title.length>95)return '';
    const translated=a.translationRecord||window.BilingualReader.get(a);
    const heading=resultLanguage()==='en'?title:(translated?.titleZh||'');
    return heading.length<=95&&heading!==citeLocation(a)?esc(heading):'';
  }
  function policyMatch({policy:p,units,organizationId},mode,metric){
    const best=units[0]?.hit,pid=esc(p.id),target=best&&resultTarget(best);
    const reference=(p.reference||'').split(' · ')[0];
    const lang=resultLanguage(),en=lang==='en',query=state.home?state.homeQ:state.term;
    const status=resultText(shortStatus(p));
    const excerpt=best&&mode!=='browse'?window.SearchResults.getLocalizedSearchSnippet(best,lang,query,target.index===''?null:target.index):null;
    const summary=excerpt?.text||(en?'':(p.description||'').match(/^[^。]+。?/)?.[0])||'';
    const open='<button class="policy-match-open" data-law="'+pid+'">'+resultText(mode==='document'?'查看关键义务总览':'查看政策')+' →</button>';
    let actions=mode==='institution'?'<a class="policy-match-open" href="#/'+pid+'/map?org='+esc(encodeURIComponent(organizationId))+'">'+resultText('查看参与记录')+' →</a>':open;
    if(best&&mode!=='browse'){
      const docLabel=p.celex&&window.SearchResults.baseId(best.document)!==p.celex?(en?best.document.celex:best.document.short_title)+' · ':'';
      const linkLabel=mode==='locator'?(en?'Read '+target.label:'查看'+target.label+'原文'):excerpt?.missing&&!en?'查看英文原文 · '+target.label:excerpt?.literal?(en?'Appears in '+target.label:'出现在'+target.label+'中'):(en?'See '+target.label:'相关规定见'+target.label);
      actions=provisionLink(best,target.index,esc(docLabel)+linkLabel,'policy-match-open')+
        '<button data-hit-preview="'+esc(best.id)+'" aria-label="'+resultText('预览')+target.label+'">'+resultText('预览')+'</button>';
    }else if(mode==='locator')actions='<span class="match-missing">'+resultText('未找到对应条款')+'</span>'+open;
    const related=mode==='document'?window.PolicyIndicators?.forPolicy(p.id)[0]:metric?.kind==='progress'&&metric.links.find(link=>link.policyId===p.id);
    if(related)actions+=dataLink(related.indicatorId,p.id,en);
    const alternatives=units.slice(1);
    let other='';
    if(alternatives.length&&(mode==='topic'||mode==='browse'||mode==='locator')){
      const n=state.expanded[p.id]||0,listId='search-group-'+pid+'-rows';
      other='<button class="match-other" data-group-toggle="'+pid+'" aria-expanded="'+!!n+'" aria-controls="'+listId+'">'+resultText(n?'收起条款':'其他更多条款')+'</button>'+
        '<div class="match-index" id="'+listId+'" '+(n?'':'hidden')+'>'+alternatives.slice(0,n).map(({hit:h})=>{
          const t=resultTarget(h),where=p.celex&&window.SearchResults.baseId(h.document)!==p.celex?(en?h.document.celex:h.document.short_title)+' · ':'';
          const title=compactHeading(h);
          return '<div>'+provisionLink(h,t.index,esc(where)+t.label+(title?' · '+title:''))+'<button data-hit-preview="'+esc(h.id)+'" aria-label="'+resultText('预览')+t.label+'">'+resultText('预览')+'</button></div>';
        }).join('')+(n&&n<alternatives.length?'<button data-group-more="'+pid+'">'+resultText('更多条款')+'</button>':'')+'</div>';
    }
    const title=esc(window.SearchResults.policyTitle(p,lang));
    return '<article class="policy-match" data-result-policy="'+pid+'"><header><h4>'+(best&&mode!=='browse'?'<button data-law="'+pid+'">'+title+'</button>':title)+'</h4>'+
      (status?'<span class="status-pill">'+esc(status)+'</span>':'')+'</header><p class="match-reference">'+esc(reference)+'</p><p class="match-description">'+esc(summary)+'</p>'+
      '<div class="match-actions">'+actions+other+'</div></article>';
  }
  function percentageTable(hit,query){
    if(hit.id!=='ppwr-32025R0040-art-7')return '';
    const plan=window.LegalSearch.vocabulary?.analyse(query,state.senses);
    if(!plan?.quantitative||!plan.dimensions.some(d=>d.en==='recycled content'))return '';
    const key=window.REQUIREMENTS_DATA.requirements.find(r=>r.provisionRefs[0]===hit.id&&publicRule(r));
    if(!key)return '';
    const years=['2030','2040'];
    const values=years.map((year,i)=>{
      const text=hit.paragraphs[i]||'';
      if(!text.includes('1 January '+year))return [];
      return Array.from(text.matchAll(/\(([a-d])\)\s+(\d+)\s*%/g));
    });
    if(values.some(v=>v.map(m=>m[1]).join('')!=='abcd'))return '';
    const labels=['接触敏感包装，以 PET 为主要成分','接触敏感包装，使用 PET 以外的塑料','一次性塑料饮料瓶','其余塑料包装'];
    const rows=labels.map((s,i)=>'<tr><th scope="row">'+s+'</th><td>'+values[0][i][2]+'%</td><td>'+values[1][i][2]+'%</td></tr>').join('');
    const bottle=window.LEGAL_LIBRARY.articles.find(a=>a.id==='supd-02019L0904-20260812-art-6');
    const bottleParagraph=bottle&&window.BilingualReader.paragraphs(bottle).findIndex(p=>p.includes('from 2025')&&p.includes('25 %'));
    const related=bottleParagraph>=0&&bottle?'<p>饮料瓶另有较早目标。自 2025 年起，附件 F 所列 PET 饮料瓶按成员国投放市场的平均值计，最低为 25%。 <button class="text-button" data-preview-jump="true" data-search-result="true" data-read-article="'+esc(bottle.id)+'" data-paragraph="'+bottleParagraph+'">查看 SUPD 第 6(5) 款</button></p>':'';
    return '<div class="threshold-summary"><table><caption>消费后再生塑料的最低含量</caption><thead><tr><th>包装类别</th><th>第一阶段</th><th>2040 年</th></tr></thead><tbody>'+rows+'</tbody></table>'+
      '<p>前两类均不含一次性塑料饮料瓶。按包装类型和形式，以制造厂每年的平均值计算。</p>'+
      '<p>第一阶段取 2030 年 1 月 1 日与第 8 款实施法案生效满三年两者中的较晚日期。例外见第 4、5 款。</p>'+
      '<a target="_blank" rel="noopener noreferrer" href="'+esc(key.sourceRefs[0].url)+'">核对第 7 条原文 ↗</a>'+related+'</div>';
  }
  function previewHit(id){
    const unit=previewUnits.get(id);if(!unit)return;
    const a=unit.hit,kr=a.requirement?window.REQUIREMENTS_DATA.requirements.find(r=>r.id===a.requirement.id&&publicRule(r)):null;
    const open=(h,i,label)=>'<button class="text-button" data-search-result="true" data-preview-jump="true" data-read-article="'+esc(h.id)+'" data-paragraph="'+i+'">'+esc(label)+'</button>';
    const original=h=>(h.source_html||(h.indexed_annex?h.document.download_html:h.document.html_url))+(h.anchor?'#'+h.anchor:'');
    const editions=unit.editions.filter(h=>h.id!==id).map(h=>'<li>'+open(h,h.paragraphIndex??0,h.document.version+' · 定位原文')+' <a href="'+esc(original(h))+'" target="_blank" rel="noopener noreferrer">官方原文 ↗</a></li>').join('');
    const positions=(a.paragraphMatches||[]).map(m=>'<li>'+open(a,m.index,m.label||'定位此段')+' '+highlight(m.snippet,m.needles||[])+'</li>').join('');
    window.EvidencePreview.open({hit:a,terms:a.needles||[],zhTerms:a.zhNeedles||[]},{
      read:context=>goPreviewArticle(context,true),
      more:percentageTable(a,state.home?state.homeQ:state.term)+(kr?'<details><summary>关键规定</summary><p>'+esc(kr.summaryZh)+'</p></details>':'')+
      (a.match_kind==='related'&&a.match_source_url?'<a href="'+esc(a.match_source_url)+'" target="_blank" rel="noopener noreferrer">查看关联来源 ↗</a>':'')+
      (unit.editions.length>1?'<details><summary>其他文本版本</summary><ul>'+editions+'</ul></details>':'')+
      (positions?'<details><summary>命中段落</summary><ul>'+positions+'</ul></details>':'')});
  }
  function goPreviewArticle(c,fromResults=false){
    const from=fromResults?rememberResults():location.hash;
    if($('modal').open)$('modal').close();
    change({home:false,law:c.policyId,view:'articles',term:state.home?state.homeQ:state.term,article:c.articleId,paragraph:c.paragraphIndex??'',from});history.replaceState({...history.state,returnOrigin:from},'',location.hash);
  }
  const openCatalogueGroups=new Set();
  function renderCatalogue(){
    const editions=window.SearchResults.catalogue(state.law);
    const open=!!state.expanded[state.law];
    const toggle='<button class="catalogue-toggle" data-group-toggle="'+esc(state.law)+'" aria-controls="provision-catalogue" aria-expanded="'+open+'">政策目录</button>';
    if(!open)return toggle+'<div id="provision-catalogue" hidden></div>';
    if(!editions.length)return toggle+'<div id="provision-catalogue"><p>本政策尚无已收录的条文目录。</p></div>';
    const {doc,parts}=editions.find(e=>e.doc.id===state.catalogueDoc)||editions[0];
    const version=e=>e.doc.celex+' · '+e.doc.version;
    const source='<a href="'+esc(doc.html_url)+'" target="_blank" rel="noopener noreferrer">官方原文 ↗</a>';
    const select=editions.length>1?'<select id="catalogue-edition" aria-label="目录文本版本">'+editions.map(e=>'<option value="'+esc(e.doc.id)+'"'+(e.doc===doc?' selected':'')+'>'+esc(version(e))+'</option>').join('')+'</select>':'<span>'+esc(readerEdition(doc))+'</span>';
    const rows=units=>'<ol class="catalogue-entries">'+units.map(a=>{
      const annex=a.kind==='annex'&&window.AnnexTitles?.[a.id];
      const title=annex?esc(annex.shortTitleZh||(!/^annex(?:\s+[\w]+)?$/i.test(annex.officialTitleEn)?annex.officialTitleEn:'')):compactHeading(a);
      if(annex&&title)return '<li>'+provisionLink(a,'','<strong>'+citeLocation(a)+'</strong><span>· '+title+'</span>','catalogue-annex')+'</li>';
      return '<li>'+provisionLink(a,'','<strong>'+citeLocation(a)+'</strong>'+(title?'<span>'+title+'</span>':''))+'</li>';
    }).join('')+'</ol>';
    const groups=[['recital','序言'],['annex','附件'],['preamble','引言'],['footnotes','脚注'],['signature','签署']];
    const other=groups.filter(([kind])=>parts[kind]?.length).map(([kind,label])=>{
      const key=doc.id+'/'+kind;
      return '<details class="catalogue-part" data-catalogue-part="'+esc(key)+'"'+(openCatalogueGroups.has(key)?' open':'')+'><summary>'+label+'</summary>'+rows(parts[kind])+'</details>';
    }).join('');
    return toggle+'<nav id="provision-catalogue" aria-label="政策目录"><div class="catalogue-edition">'+select+source+'</div>'+rows(parts.article||parts.section||parts.page||[])+other+'</nav>';
  }
  function renderArticleResults() {
    const el=$('article-results');
    if(state.article){el.innerHTML='';return;}
    if(!state.term.trim()){
      previewUnits.clear();
      el.innerHTML=renderCatalogue();
      return;
    }
    el.innerHTML=groupedResults(policySearch(state.term,state.scope==='policy'?[state.law]:undefined));
  }
  function renderArticleReader(id) {
    const a=window.LEGAL_LIBRARY.articles.find(a=>a.id===id);if(!a)return;
    const d=window.LegalSearch.documents.get(a.document_id);if(d.policy_id!==state.law)return;
    window.ReadingState.visit(id);
    syncReadingControls();
    const translation=window.BilingualReader.get(a);
    const annex=a.kind==='annex'&&window.AnnexTitles?.[a.id];
    const readerLabel=annex?('Annex '+annex.annexNumber).trim():(a.location||'Article '+a.number);
    const readerZh=annex?.shortTitleZh&&/^annex(?:\s+[\w]+)?$/i.test(annex.officialTitleEn)?annex.shortTitleZh:annex?.officialTitleZh||translation?.titleZh;
    const readerEn=annex?.officialTitleEn||a.title;
    const hit=state.term.trim()?window.LegalSearch.search(state.term,[state.law],state.senses).find(h=>h.id===id):null,needles=window.LegalSearch.pairedTerms(hit).en;
    const pin=targetById.get(state.targetId);
    const parts=window.BilingualReader.paragraphs(a);
    const located=pin&&pin.articleId===a.id&&pin.documentId===d.id&&parts[pin.paragraph]?.includes(pin.quote)?pin:null;
    const target=located?located.paragraph:state.paragraph!==''&&state.paragraph<window.BilingualReader.paragraphs(a).length?state.paragraph:hit&&window.EvidencePreview?.hitIndex(hit);
    const rows=parts.map((en,i)=>{
      const here=located&&i===target?located:null;
      const zh=translation?.paragraphs[i].zh||(i===0?'中文参考译文尚未生成。':'本段暂无中文参考译文。');
      const terms=window.LegalSearch.pairedTerms(hit,i);
      const layout=window.BilingualReader.alignedUnits(a,i,en,zh);
      const sourceUrl=a.source_html||d.html_url;
      const pairs=layout.rows.map(r=>`<div class="bilingual-pair" data-unit-id="${esc(r.id)}">${bilingualCell(r.zh,'zh-CN',terms.zh,!translation,zh,here?.quoteZh,sourceUrl,(r.aligned&&r.en[0].anchor)||a.anchor)}${bilingualCell(r.en,'en',terms.en,false,en,here?.quote,sourceUrl,a.anchor)}</div>`).join('');
      return (here?targetContext(here):'')+`<section class="legal-paragraph ${i===target?'matched-paragraph':''}" id="reader-paragraph-${i}" data-paragraph="${i}" tabindex="-1">${a.sourceParagraphNotes?.[i]?'<small>原文脚注 '+esc(a.sourceParagraphNotes[i])+'</small>':''}${pairs}</section>`;
    }).join('');
    $('article-reader').innerHTML=`${state.from?'<button class="back-link search-return" data-return-search="true">'+(/\/overview(?:\?|$)/.test(state.from)?'返回总览':/\/(map|evidence|actors)\b/.test(state.from)?'返回机构证据':state.targetId&&state.from.includes('/articles')?'返回条文':state.from.includes('/articles')&&!new URLSearchParams(state.from.split('?')[1]).has('term')?'返回目录':'返回结果')+'</button>':''}<article class="article-reader"><div class="reader-top"><span>${esc(d.short_title||d.title)} · ${esc(readerEdition(d))}</span><button id="reader-close" aria-label="关闭条文正文">收起 ×</button></div><h2>${['条文编号','附件编号'].includes(hit?.match_field)?'<mark>'+esc(readerLabel)+'</mark>':esc(readerLabel)}</h2>${a.section_heading?`<p>${highlight(a.section_heading,hit?.sectionTerms||[])}</p>`:''}${readerZh?`<p class="reader-title-zh">${highlight(readerZh,window.LegalSearch.pairedTerms(hit).zh)}</p>`:''}${readerEn.toLowerCase()===readerLabel.toLowerCase()?'':`<h3 lang="en">${highlight(readerEn,needles)}</h3>`}<div class="article-actions"><a href="${esc(annex?.sourceUrl||((a.source_html||(a.indexed_annex?d.download_html:d.html_url))+(a.anchor?'#'+a.anchor:'')))}" target="_blank" rel="noopener noreferrer">${a.has_source_figures?'查看官方图表':a.has_source_tables?'查看官方原表':'官方网页'} ↗</a>${d.pdf_url?`<a href="${esc(d.local_pdf_url||d.pdf_url)}" target="_blank" rel="noopener noreferrer">原文 PDF${d.version?.endsWith(' · 西班牙语')?'（西班牙语）':''} ↗</a>`:""}${bookmarkButton(id)}<button data-cite-article="${esc(id)}">一键引用</button><button data-copy-provision="${esc(id)}"><span class="copy-idle-label">一键复制</span><span class="copy-success-label">已复制</span></button><span class="copy-languages" hidden><button data-copy-lang="zh">复制中文</button><button data-copy-lang="en">复制英文</button></span></div><div class="reader-controls" role="group" aria-label="阅读语言"><button data-reader-language="both" aria-pressed="true">中英对照</button><button data-reader-language="zh">中文</button><button data-reader-language="en">英文</button></div>${a.sections?.length?`<nav class="reader-sections" aria-label="附件分部">${a.sections.map(s=>`<button data-reader-section="${s.startParagraph}">${esc(s.locator)}</button>`).join('')}</nav>`:''}${a.has_source_figures?'<p class="translation-missing">图示和表单请查看官方图表。</p>':''}${!translation?'<p class="translation-missing">暂无中文参考译文。</p>':''}${translation?.retainedSpecialistNames?.length?`${hint(`${translation.retainedSpecialistNames.length} 个复杂化学名称保留英文，待专业核对。`,'化学名称说明')}`:''}<div class="legal-body bilingual-body"><div class="bilingual-head" aria-hidden="true"><span>中文参考译文（非官方译文）</span><span>English · 官方原文</span></div>${rows}</div>${a.sourceNotes?.length?`<details class="source-tables"><summary>原文脚注</summary>${a.sourceNotes.map(n=>`<div class="bilingual-pair">${n.textZh?'<div lang="zh-CN"><p>'+esc(n.textZh)+'</p></div>':''}<div lang="en"><p>${esc(n.textEn)}</p></div></div>${n.note?'<p class="search-note">'+esc(n.note)+'</p>':''}<a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">核对官方脚注 ↗</a>`).join('')}</details>`:''}${a.tables?.length?`<details class="source-tables"><summary>英文表格 <span>${a.tables.length}</span></summary>${a.tableReview?`<p class="search-note">已按2026-07-31官方勘误PDF核对：两张表的数据项(5)—(7)为深灰底，自愿报告；(1)—(4)按原表条件报告。表2的(8)不是自愿报告灰底项。</p>`:''}${a.tables.map(t=>`<div class="source-table-scroll"><table><tbody>${t.rows.map(row=>`<tr>${row.map(cell=>`<td colspan="${cell.colSpan}" rowspan="${cell.rowSpan}" class="${cell.sourceShading==='dark'?'source-cell-dark':cell.sourceShading==='light'?'source-cell-light':''}" data-reporting="${esc(cell.reporting||'')}" ${cell.reporting==='voluntary'?'title="自愿报告 · 官方勘误PDF深灰格"':''}>${esc(cell.textEn)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}<p class="search-note">中文参考译文对应内容见上方同位置段落；表格以官方原文的行列结构核对。</p></details>`:''}</article>`;
    window.ProvisionSupplements?.attach($('article-reader').querySelector('.article-reader'),a,d);
    window.ReaderHighlights?.mount($('article-reader'),id,parts,translation);
    const related=policyDataLink(state.law,id);
    if(related)$('article-reader').insertAdjacentHTML('beforeend',related);
    const actorLinks=window.ActorContributions?.articleLinks(id)||[];
    if(actorLinks.length)$('article-reader').insertAdjacentHTML('beforeend','<details class="org-article-history"><summary>谁参与制定这一条？</summary>'+actorLinks.join(' ')+'</details>');
    requestAnimationFrame(()=>{const el=Number.isInteger(target)?document.getElementById('reader-paragraph-'+target):annex?$('article-reader').querySelector('.article-reader h2'):$('article-reader');(el?.querySelector('mark:not(.personal-highlight)')||el)?.scrollIntoView({block:'center'});el?.focus({preventScroll:true});});
  }

  function renderMap() {
    const p=policy(state.law), ref=window.ActorDiscoveryUI?.snapshot(state.law)?.policy?.procedure_id;
    $('org-policy-label').textContent=[p.name,ref].filter(Boolean).join(' · ');
    $('map-note').innerHTML=hint('连线表示组织位置。淡蓝色表示有本案参与证据，灰色表示尚未收录。组织图日期可在机构栏查看。','组织图说明');
    window.ActorDiscoveryUI?.mount($('actor-discovery-root'),{
      policyId:state.law,selectedOrg:state.org,onSelect:id=>{state.org=id;writeRoute();}
    });
  }
  const mechanisms = {
    ordinary:{name:'普通立法程序',summary:'委员会提出立法建议，欧洲议会与欧盟理事会共同立法。下图是阅读路径；实际程序可能经过多轮读会、谈判和调解。',url:'https://www.consilium.europa.eu/en/council-eu/decision-making/ordinary-legislative-procedure/',steps:[
      ['提案准备','咨询 · 影响评估','委员会收集意见和证据，按适用规则开展评估。咨询公告、工作计划、影响评估与正式提案是不同资料；咨询不等于法律已经提出或通过。',['ec','env']],
      ['委员会提案','正式提交立法文本','负责总司在委员会内部准备工作，正式提案由委员会提出。核对 COM 编号、程序号及提案日期，部门分工应另有案卷证据。',['ec','env']],
      ['审议与协商','议会 ↔ 理事会','议会委员会审议、议会形成立场；理事会准备和形成其立场。三方会谈可以协助达成暂定协议，但暂定协议本身不取代正式通过。并非每项提案走相同次数的读会。',['envi','ep','council']],
      ['正式通过','共同立法者决定','议会与理事会按程序通过同一文本，随后签署、公布。注意区分委员会报告、议会表决、理事会通过、公布和生效日期。',['ep','council']],
      ['实施与监督','配套规则 · 实际适用','基础法规可能授权制定后续授权法案或实施法案。委员会与成员国按各自职责实施和监督；具体义务可能有不同适用日和过渡期。',['ec']]
    ]},
    delegated:{name:'授权法案',summary:'依据《欧盟运行条约》第 290 条，在基础法明确授权的范围内，委员会补充或修改非关键要素。具体条件以基础法授权条款为准。',url:'https://commission.europa.eu/law/law-making-process/adopting-eu-law/implementing-and-delegated-acts_en',steps:[
      ['基础法授权','范围 · 目标 · 期限','先查基础法是否授权，以及授权的目标、内容、范围、期限和监督条件。不能仅因政策需要就认定委员会拥有授权。',['ep','council']],
      ['准备与咨询','专家咨询','委员会准备草案，并按适用安排咨询成员国专家。技术报告或专家意见不能自动当作委员会最终决定。',['ec']],
      ['草案反馈','公开征求意见','按适用规则发布草案并征求反馈；存在例外。反馈期、草案和正式通过的文本应分别记录。',['ec']],
      ['委员会通过','授权法案文本','委员会在基础法授权范围内通过授权法案，并通知议会和理事会。该程序不是重新走一遍普通立法程序。',['ec']],
      ['立法者监督','异议 · 撤回授权','议会或理事会可以按基础法条件提出异议或撤回授权。生效与异议期限等条件取决于基础法和该法案；不能把无异议理解为普通立法程序下的共同通过。',['ep','council']]
    ]},
    implementing:{name:'实施法案',summary:'依据《欧盟运行条约》第 291 条，在需要统一实施条件时授予实施权。委员会的实施行为通常受成员国委员会机制监督，具体程序取决于基础法。',url:'https://commission.europa.eu/law/law-making-process/adopting-eu-law/implementing-and-delegated-acts_en',steps:[
      ['基础法授权','统一实施条件','核对基础法是否授予实施权及适用的委员会程序。实施权通常授予委员会；特定情况下也可授予理事会。',['ec','council']],
      ['准备草案','实施措施','委员会准备统一执行规则。必须在基础法及实施权限内开展，不能用实施法案任意修改基础法。',['ec']],
      ['成员国委员会','咨询 / 审查程序','由成员国代表组成的委员会，按适用的咨询或审查程序发表意见。该委员会机制不等同于欧洲议会委员会，也不是欧盟理事会的一次立法表决。',[]],
      ['委员会通过','按程序处理意见','根据适用程序、委员会意见及法律规定决定下一步；特定情形可能涉及上诉委员会。不是每次表决都直接产生最终法案。',['ec']],
      ['实施与监督','公布 · 执行','对照正式文本核对生效、适用和执行安排。议会与理事会在法定范围内拥有审查等权利，但这不等同于授权法案的异议机制。',['ec']]
    ]}
  };
  function amendmentDetails(law){
    return legalDocuments(law).filter(d=>d.document_role==='amendment').map(d=>`<section class="panel"><h2>${esc(d.short_title)} · ${d.legal_status==="in_force"?"已生效":d.legal_status==="adopted_pending_force"?"已通过·待生效":""}</h2><p>修订生效日 ${esc(d.entry_into_force)}</p><a class="source-link" href="${esc(d.pdf_url)}" target="_blank" rel="noopener noreferrer">修订文件原文 PDF ↗</a>${(d.requirements||[]).filter(publicRule).map(r=>`<details class="requirement-card"><summary><h3>${esc(r.titleZh)}</h3><p>${esc(r.summaryZh)}</p></summary><div class="requirement-content"><p>${esc(r.obligationZh)}</p><p>${esc(r.exemptions)}</p><p>${esc(requirementDates(r))}</p><p>${esc(r.legalBasis.join('；'))}</p>${r.sourceRefs.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a>`).join('')}</div></details>`).join('')}</section>`).join('');
  }
  function renderProcess() {
    if(policy(state.law).document_type==='communication'){
      const events=D.events.filter(e=>e.dossier_id===state.law);
      $('process-view').innerHTML=`<div class="section-intro"><div><h2>政策进展</h2>${hint('委员会通报的通过不等于后续法律义务已经生效。','战略进展说明')}</div></div><div class="timeline">${events.map(e=>`<article class="timeline-event"><span class="date">${esc(e.date)}</span><h3>${esc(e.title)}</h3><p>${esc(e.description)}</p>${sourceLinks(e.source_ids)}</article>`).join('')}</div>`;return;
    }
    if(policy(state.law).procedure_type==='commission-regulation'){$('process-view').innerHTML=`<div class="section-intro"><h2>通过与实施时间</h2></div>${hint('委员会依据授权通过基础法规及其修订，不适用普通立法程序的一读、二读；时间线仅列已收录节点。','程序类型')}<div class="timeline">${D.events.filter(e=>e.dossier_id===state.law).sort((a,b)=>a.date.localeCompare(b.date)).map(e=>`<article class="timeline-event"><span class="date">${esc(e.date)} · ${e.status==='legal-date'?'法定日期':'已发生'}</span><h3>${esc(e.title)}</h3><p>${esc(e.description)}</p>${sourceLinks(e.source_ids)}</article>`).join('')}</div>${amendmentDetails(state.law)}`;return;}
    const m = mechanisms[state.method];
    const s = m.steps[state.step];
    const all = D.events.filter(e => e.dossier_id === state.law).sort((a,b)=>a.date.localeCompare(b.date));
    const events = all.filter(e => state.event === 'all' || e.status === state.event);
    const eventBadge = e => e.status === 'planned' ? '官方计划' : e.status === 'legal-date' ? '法定日期' : '已发生';
    $('process-view').innerHTML = `<div class="section-intro"><div><h2>立法进度</h2></div><button class="text-button" id="process-sources">程序来源</button></div>${state.law === 'cea' ? `<div class="procedure-warning">筹备阶段 ${hint('一般流程不代表 CEA 已进入或完成相关立法阶段。','CEA 进度说明')}</div>` : ''}<div class="process-tabs" aria-label="选择程序类型">${Object.entries(mechanisms).map(([id, item]) => `<button data-method="${id}" class="${state.method === id ? 'active' : ''}" aria-pressed="${state.method === id}">${item.name}</button>`).join('')}</div><div class="process-layout"><aside class="panel"><div class="timeline-head"><h3>${esc(policy(state.law).code)} 时间线</h3><span class="timeline-count">${events.length} / ${all.length} 节点</span></div><div class="timeline-filters" aria-label="筛选时间节点">${[['all','全部'],['confirmed','已发生'],['legal-date','法定日期'],['planned','官方计划']].map(([id,label]) => `<button class="${state.event === id ? 'active' : ''}" data-event="${id}" aria-pressed="${state.event === id}">${label}</button>`).join('')}</div>${events.length ? `<div class="timeline">${events.map(e => `<article class="timeline-event ${e.status === 'planned' ? 'plan' : ''}"><span class="date">${esc(e.date)}</span><span class="evidence-tag ${e.status === 'planned' ? 'plan' : ''}">${eventBadge(e)}</span><h4>${esc(e.title)}</h4><p>${esc(e.description)}</p>${sourceLinks(e.source_ids, 1)}</article>`).join('')}</div>` : '<div class="empty-note"><p>当前筛选下没有收录记录。</p><button class="text-button" data-event="all">显示全部节点</button></div>'}</aside><article class="panel"><div class="panel-caption">程序说明</div><h2 style="margin-top:9px">${m.name}</h2><p class="mechanism-note">${m.summary}</p><div class="flow-diagram">${m.steps.map((step, i) => `<button class="flow-step ${i === state.step ? 'active' : ''}" data-step="${i}" aria-pressed="${i === state.step}"><span class="step-n">0${i + 1}</span><strong>${step[0]}</strong><small>${step[1]}</small></button>`).join('')}</div><div class="step-detail"><span class="step-caption" aria-label="第 ${state.step + 1} 阶段">STEP 0${state.step + 1}</span><h3 style="margin-top:8px">${s[0]}</h3><p>${s[2]}</p><div class="step-actors">${s[3].map(id => `<button class="actor-chip" data-org="${id}" data-open-map="true">${esc(org(id).code)} ↗</button>`).join('')}</div><a class="source-link" href="${m.url}" target="_blank" rel="noopener noreferrer">${icon('book')}<span>欧盟官方：${m.name}的制度说明</span><span>↗</span></a></div>${hint('此流程说明一般决策机制；本政策的实际进度见左侧时间线。','程序说明')}<button class="text-button" data-view="map" style="margin-top:16px">返回组织图</button></article></div>`;
  }
  function renderEvidence() {
    $('evidence-view').innerHTML = `<div class="section-intro"><div><h2>参与记录与来源</h2></div><button class="text-button" id="source-catalog">官方来源</button></div><div class="evidence-toolbar"><label class="evidence-search">${icon('search')}<input id="evidence-search" type="search" value="${esc(state.q)}" placeholder="在本案中检索机构、角色或证据…" aria-label="查参与证据"></label><select id="evidence-type" aria-label="证据状态"><option value="all">全部记录</option><option value="confirmed">官方记录</option><option value="planned">官方计划</option></select><button class="button" id="evidence-clear">清除筛选</button></div><div id="evidence-list" class="evidence-list"></div>`;
    $('evidence-type').value = state.type;
    renderEvidenceList();
  }
  function renderEvidenceList() {
    const records=D.participation.filter(r=>r.dossier_id===state.law&&(state.type==='all'||state.type===r.certainty));
    const impact=window.ActorContributions,groups=new Map();
    for(const r of records){if(!groups.has(r.org_id))groups.set(r.org_id,[]);groups.get(r.org_id).push(r);}
    if(state.type!=='planned')for(const r of impact?.exportRows(state.law)||[])if(!groups.has(r.orgId))groups.set(r.orgId,[]);
    const lead=impact?.leads[state.law];
    if(lead&&state.type!=='planned'&&!groups.has(lead[0]))groups.set(lead[0],[]);
    const html=[];
    for(const [orgId,roles] of groups){
      const o=org(orgId),entries=state.type==='planned'?[]:impact?.forOrg(state.law,orgId)||[];
      const name=o?.name||orgId,code=o?.code||orgId;
      const hay=[name,code,impact?.roleFor(state.law,orgId),...roles.flatMap(r=>[r.role,r.evidence,r.stage,r.time_label,...r.source_ids.map(id=>D.sources[id]?.title)]),...entries.flatMap(r=>[r.title,impact.loc(r),'Article '+r.articleNumber,r.action.text,r.outcome])].join(' ');
      if(state.q&&!norm(hay).includes(norm(state.q)))continue;
      const history=roles.length?'<details><summary>程序角色与案卷</summary>'+roles.map(r=>'<h4>'+esc(r.role)+'</h4><p>'+esc(r.evidence)+'</p>'+sourceLinks(r.source_ids)).join('')+'</details>':'';
      html.push('<article class="evidence-card org-evidence-card"><div><h3><a href="#/'+esc(state.law)+'/map?org='+esc(orgId)+'">'+esc(name)+' · '+esc(code)+'</a></h3>'+
        (entries.length?entries.map(r=>impact.card(r)).join(''):lead?.[0]===orgId&&state.type!=='planned'?'<p>'+esc(impact.roleFor(state.law,orgId))+'</p>':impact?.policyAction(state.law,orgId)||'<p>'+esc(impact?.boundary(roles.some(r=>r.certainty==='confirmed')?'confirmed':'planned',state.law)||'尚无可定位的条文修改。')+'</p>')+
        history+'</div></article>');
    }
    $('evidence-list').innerHTML=html.join('')||'<div class="zero-results"><p>当前条件没有匹配的记录。</p><button class="button" id="evidence-reset">清除筛选</button></div>';
  }
  function showModal(title, html) {
    if(title!=='已收藏')readingPanel='';
    $('modal-content').innerHTML = `<h2 id="modal-title">${title}</h2>${html}`;
    if (!$('modal').open) $('modal').showModal();
  }
  function guide() {
    showModal('使用帮助','<ul><li>按产品或议题找政策，也可以直接用中英文查条文。</li><li>在政策详情查看立法进度和参与机构。</li><li>点右上角书本进入工作台。点「＋」打开或新建文章，最多同时打开三篇。</li></ul>');
  }
  function catalogueReviewHTML(){
    const review=window.CATALOG_REVIEW,audit=window.PolicyQuality.audit(update,review.reviewed_at);
    return `<p>正式目录 ${D.dossiers.length} 项：${D.dossiers.filter(p=>p.catalogue==='legislation').length} 项法律记录、${D.dossiers.filter(p=>p.catalogue==='strategies').length} 项战略文件、${D.dossiers.filter(p=>p.catalogue==='initiatives').length} 项倡议。官方专题目录和研究简报不计入政策数量。</p><h3>官方参考目录</h3>${sourceLinks(review.source_ids)}<p>${esc(review.scope)}</p><h3>本站收录政策的标准</h3><ol><li>至少一项与该政策对应的官方法律或政策来源可读取。</li><li>文档类型与法律状态有具体官方证据。</li><li>至少一项产品、材料、议题或横向关联有依据。</li><li>有最后核对日期、后续核对期限和更新判断。</li></ol><p>可读的委员会政策说明可以作为官方政策来源，但仍标为说明页，不转换成法规文本。通用目录、研究简报和本地附件不能单独满足第一项标准。</p><div class="catalog-quality-table"><table><caption>政策记录检查</caption><thead><tr><th>记录</th><th>来源</th><th>类型／状态</th><th>关联</th><th>更新</th></tr></thead><tbody>${audit.records.map(r=>`<tr><th scope="row">${esc(update.dossiers.find(p=>p.id===r.id).code)}</th>${r.gates.map(g=>`<td>${g.passed?'通过':'待补齐'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><details class="catalog-gap-group"><summary>需要人工复核的链接与版本问题</summary>${review.known_access_issues.map(x=>`<p>${esc(x.issue)} <a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">对应链接 ↗</a></p>`).join('')}</details>`;
  }
  function methodology() {
    showModal('官方来源与收录说明', catalogueReviewHTML());
  }
  function collectSourceIds() {
    const p = policy(state.law);
    return [...new Set([...p.source_ids, ...D.participation.filter(r => r.dossier_id === p.id).flatMap(r => r.source_ids), ...D.events.filter(e => e.dossier_id === p.id).flatMap(e => e.source_ids)])];
  }
  function sourceCatalog() {
    const sourceIds = collectSourceIds();
    showModal(`${esc(policy(state.law).code)} · 官方来源`, `<div class="source-catalog">${sourceIds.map(id => { const s = D.sources[id]; return `<article><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a><p>${esc(s.publisher || '欧盟官方资料')}</p>${s.note ? `<p>${esc(s.note)}</p>` : ''}</article>`; }).join('')}</div>`);
  }
  async function copyText(text, label, trigger) {
    try {
      await window.CircuLexMotion.copyText(text,trigger||document.activeElement,label||'已复制');
    } catch (_) {
      showModal('手动复制', `<p>浏览器没有开放自动复制权限。请选中下面的内容并复制。</p><textarea class="manual-copy" id="manual-copy" readonly>${esc(text)}</textarea>`);
      $('manual-copy').focus(); $('manual-copy').select();
    }
  }
  function download(filename, content, type) {
    const url = URL.createObjectURL(new Blob([content], {type}));
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(`已生成 ${filename}`);
  }
  function researchNotes() {
    const p = policy(state.law), roles = D.participation.filter(r => r.dossier_id === p.id), events = D.events.filter(e => e.dossier_id === p.id);
    const lines = [`# ${p.code} · ${p.name}`, '', p.reference, '', `资料核对日期：${checked(policy(state.law))}`, `当前页面：${location.protocol === 'file:' ? '本机文件（尚未发布）' : location.href}`, '', `状态：${p.status}`, '', p.description, '', '## 参与记录', ''];
    roles.forEach(r => { lines.push(`### ${org(r.org_id).code} — ${r.role}`, `${r.time_label} | ${r.stage} | ${r.certainty === 'planned' ? '官方计划' : '官方记录'}`, '', r.evidence, '', ...r.source_ids.map(id => `- [${D.sources[id].title}](${D.sources[id].url})`), ''); });
    const impact=window.ActorContributions?.exportRows(p.id)||[];
    if(impact.length)lines.push('## 机构与具体条款','',...impact.flatMap(r=>['### '+(org(r.orgId)?.code||r.orgId)+' · '+r.location,r.stage+' · '+r.action,'最终条文 · '+r.outcome,...r.sources.map(s=>'['+s.title+']('+s.url+')'),'[法规原文]('+r.officialUrl+')','']));
    const requirements=window.REQUIREMENTS_DATA.requirements.filter(r=>r.policyId===p.id&&publicRule(r));
    if(requirements.length)lines.push('## 关键规定', '', ...requirements.flatMap(r=>['### '+r.titleZh, requirementCitation(r), '']));
    const content=window.PolicyContent.forPolicy(p);
    if(content.profile==='strategy'){
      lines.push('## 战略目标','',...content.objectives.map(t=>t.name+' · '+t.year+' · '+t.metric+' · '+t.locator+' '+t.source),'','## 重点方向与行动','');
      for(const section of content.directions){
        const unit=window.LEGAL_LIBRARY.articles.find(a=>a.id===section.sourceLocator.articleId);
        lines.push('### 第'+section.number+'节 '+section.titleZh,section.sourceRefs[0]+(unit?.anchor?'#'+unit.anchor:''),'');
        for(const action of content.actions.filter(a=>a.versionId===section.versionId&&a.section===section.number)){
          lines.push(action.titleZh+' · 原计划时间 '+action.plannedDate,action.titleEn,action.sourceRefs[0],'');
        }
      }
    }
    lines.push('## 时间节点', '');
    events.forEach(e => { lines.push(`### ${e.date} — ${e.title}`, `类型：${e.status === 'planned' ? '官方计划' : e.status === 'legal-date' ? '法定日期' : '已发生'}`, e.description, ...e.source_ids.map(id => `- [${D.sources[id].title}](${D.sources[id].url})`), ''); });
    lines.push('## 政策原文', '', ...legalDocuments(p.id).map(d=>`- ${d.title}（${d.version}）：${d.html_url}${d.pdf_url?' | PDF: '+d.pdf_url:''}`), '');
    lines.push('## 研究边界', '', `参与者为有来源的选录，未收录不等于未参与。机构层级沿用V1 ${legacy.checked_at}快照，不能倒推历史机构。计划不是通过，法定适用日不是全面落实的证明。使用前请打开原始资料核对后续变化。`, '', 'Generated with CircuLex 循策 2.5');
    return lines.join('\n');
  }
  function relationshipRows(p) {
    const identity=id=>{
      const o=org(id);
      return [p.name,p.reference,o?.name||'',o?.code||id,o?.kind||'',org(o?.parent_id)?.name||''];
    };
    const rows=[['政策','文件编号','机构名称','机构简称','机构层级','上级机构','参与角色','阶段','记录类型','时间','证据说明','涉及条款','最终条文','归因说明','官方依据','条文网址']];
    for(const r of D.participation.filter(r=>r.dossier_id===p.id)){
      rows.push([...identity(r.org_id),r.role,r.stage,r.certainty==='planned'?'官方计划':r.certainty,r.time_label,r.evidence,'','','',r.source_ids.map(id=>D.sources[id]?.url).filter(Boolean).join(' | '),'']);
    }
    for(const r of window.ActorContributions?.exportRows(p.id)||[]){
      rows.push([...identity(r.orgId),'',r.stage,'条款对照','',r.action,r.location,r.outcome,r.attribution,r.sources.map(s=>s.url).join(' | '),r.officialUrl]);
    }
    return rows;
  }
  async function exportData(format, trigger) {
    const p=policy(state.law);
    if(trigger.disabled)return;
    trigger.disabled=true;
    try {
      if(format==='docx'){
        const notes=researchNotes()+'\n'+collectSourceIds().map(id=>D.sources[id]?.url).filter(Boolean).join('\n');
        const file=await window.CircuLexEditor.policyWord(notes,legalDocuments(p.id),window.LEGAL_LIBRARY.articles,window.BilingualReader);
        download(p.id+'-政策资料.docx',file,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      }
      if(format==='xlsx')download(p.id+'-组织关系.xlsx',window.CircuLexEditor.relationWorkbook(relationshipRows(p)),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    } catch {toast('导出失败，请重试。');} finally {trigger.disabled=false;}
  }
  function exportModal() {
    showModal('下载政策资料', `<p>导出 ${esc(policy(state.law).code)} 的已收录资料及来源。</p><div class="modal-grid" style="margin-top:18px"><button class="export-card" data-export="docx">导出 Word（.docx）</button><button class="export-card" data-export="xlsx">导出组织关系Excel</button></div>`);
  }
  function copyProvision(button, language) {
    const reader=button.closest('.article-reader');
    const id=button.dataset.copyProvision;
    const a=window.LEGAL_LIBRARY.articles.find(unit=>unit.id===id);
    if(!a||id!==state.article)return;
    const choices=reader.querySelector('.copy-languages');
    const lang=language||(reader.dataset.language==='both'||!reader.dataset.language?reader.dataset.copyLanguage:reader.dataset.language);
    if(!lang){choices.hidden=false;choices.querySelector('button').focus();return;}
    choices.hidden=true;
    const paragraphs=window.BilingualReader.paragraphs(a);
    const selected=reader.dataset.copyParagraph??(state.paragraph!==''?state.paragraph:null);
    const indices=selected===null?paragraphs.map((_,i)=>i):[Number(selected)];
    const translation=lang==='zh'&&window.BilingualReader.get(a);
    const parts=indices.map(i=>lang==='en'?paragraphs[i]:translation?.paragraphs[i]?.zh);
    if(!parts.length||parts.some(p=>!p)){toast('当前所选条款没有可复制的正文。');return;}
    if(language)button.focus({preventScroll:true});
    copyText(parts.join('\n\n'),'已复制',button);
  }
  document.addEventListener('toggle',event=>{
    const group=event.target.dataset?.cataloguePart;
    if(group)event.target.open?openCatalogueGroups.add(group):openCatalogueGroups.delete(group);
  },true);
  document.addEventListener('change',event=>{
    if(event.target.id!=='catalogue-edition')return;
    state.catalogueDoc=event.target.value;writeRoute();renderArticleResults();
    $('catalogue-edition')?.focus({preventScroll:true});
  });
  document.addEventListener('click', event => {
    const b = event.target.closest('button,a[data-search-result],a[data-req-jump],a[data-indicator-link],a[data-indicator-back]');
    if (!b) return;
    if(b.tagName==='A'){
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button>0)return;
      event.preventDefault();
    }
    if(b.dataset.indicatorLink!==undefined){
      const pos={hash:location.hash||serialize(),y:window.scrollY,readerY:document.querySelector('.legal-body')?.scrollTop||0,
        openDirections:[...document.querySelectorAll('[data-direction][open]')].map(el=>el.dataset.direction)};
      history.replaceState({...history.state,indicatorReturn:pos},'');
      history.pushState({workspaceOrigin:pos,indicatorOrigin:pos},'',b.hash);
      currentHash='';readRoute();window.scrollTo({top:0,behavior:'instant'});return;
    }
    if(b.dataset.indicatorBack!==undefined&&history.state?.indicatorOrigin){history.back();return;}
    if (b.dataset.openSaved) openReadingPanel('saved');

    else if (b.dataset.bookmark) {
      window.ReadingState.toggle(b.dataset.bookmark);syncReadingControls();
      if($('modal').open&&readingPanel)openReadingPanel('saved');
    }
    else if(b.dataset.lexSense){state.senses=[...new Set([...state.senses.split(',').filter(Boolean),b.dataset.lexSense])].join(',');state.positions={};state.expanded={};writeRoute();renderSearchOnly();}
    else if(b.dataset.lexSuggest){const c=window.LegalSearch.vocabulary.concepts.get(b.dataset.lexSuggest);if(c)change({...(state.home?{homeQ:c[resultLanguage()]}:{term:c[resultLanguage()],article:''}),senses:c.id,expanded:{},positions:{}});}
    else if(b.dataset.morePolicies){state.morePolicies=!state.morePolicies;writeRoute();renderSearchOnly();document.querySelector('[data-more-policies]')?.focus({preventScroll:true});}

    else if(b.dataset.removeReading){window.ReadingState.toggle(b.dataset.removeReading);syncReadingControls();openReadingPanel('saved');}
    else if(b.dataset.returnSearch){returnToResults();}
    else if(b.dataset.hitPreview)previewHit(b.dataset.hitPreview);
    else if(b.dataset.groupToggle){const id=b.dataset.groupToggle;if(state.expanded[id])delete state.expanded[id];else state.expanded[id]=12;writeRoute();renderSearchOnly();document.querySelector('[data-group-toggle="'+id+'"]')?.focus({preventScroll:true});}
    else if(b.dataset.groupMore){state.expanded[b.dataset.groupMore]=(state.expanded[b.dataset.groupMore]||3)+12;writeRoute();renderSearchOnly();}
    else if(b.dataset.groupLess){state.expanded[b.dataset.groupLess]=3;writeRoute();renderSearchOnly();$('search-group-'+b.dataset.groupLess)?.scrollIntoView({block:'start'});}
    else if(b.dataset.matchMore){state.positions[b.dataset.matchMore]=(state.positions[b.dataset.matchMore]||0)+3;writeRoute();renderSearchOnly();}
    else if(b.dataset.matchLess){state.positions[b.dataset.matchLess]=0;writeRoute();renderSearchOnly();}
    else if(b.dataset.clearSearchFilters){state.resultStatus='all';state.resultLaw='all';state.expanded={};state.positions={};state.topic='';state.domain='all';if(!state.home)state.scope='all';writeRoute();render();}
    else if (b.dataset.keepReq||b.dataset.matrixReq) useRequirement(b.dataset.keepReq||b.dataset.matrixReq,!!b.dataset.matrixReq,b.dataset.matrixChoice);
    else if (b.dataset.readArticle) {const a=window.LEGAL_LIBRARY.articles.find(a=>a.id===b.dataset.readArticle);if(a){if(b.dataset.previewJump)window.EvidencePreview.close(false);if(b.dataset.closeDialog){$('modal').close();readingPanel='';}const doc=window.LegalSearch.documents.get(a.document_id);const origin=b.dataset.searchResult||b.dataset.reqJump||b.dataset.impactJump;
      const from=origin?rememberResults(b.dataset.targetId||state.view==='overview'?location.hash:undefined):state.from;change({law:doc.policy_id,view:'articles',targetId:b.dataset.targetId||'',term:b.dataset.reqJump||b.dataset.impactJump?'':state.home?state.homeQ:state.term,article:a.id,paragraph:/^\d+$/.test(b.dataset.paragraph||'')?Number(b.dataset.paragraph):'',from});if(origin)history.replaceState({...history.state,returnOrigin:from},'',location.hash);}}
    else if (b.dataset.scope) change({scope:b.dataset.scope,article:'',limit:24});
    else if ((b.id==='article-clear'||b.id==='article-clear-empty')) {change({term:'',article:'',limit:24,expanded:{}});$('article-search')?.focus();}
    else if (b.id==='reader-close') change({article:''});
    else if (b.id==='home-more') {state.limit+=24;renderHomeResults();}
    else if (b.id==='article-more') {state.limit+=24;renderArticleResults();}
    else if (b.dataset.copyProvision) copyProvision(b);
    else if (b.dataset.copyLang) copyProvision(b.closest('.article-reader').querySelector('[data-copy-provision]'),b.dataset.copyLang);
    else if (b.dataset.citeArticle) {const a=window.LEGAL_LIBRARY.articles.find(a=>a.id===b.dataset.citeArticle),d=window.LegalSearch.documents.get(a?.document_id);if(a&&d)copyText(`${d.title}, ${a.location||"Article "+a.number}, ${d.version}. ${a.source_html||(a.indexed_annex?d.download_html:d.html_url)}${a.anchor?'#'+a.anchor:''}（查阅 ${window.LEGAL_LIBRARY.checked_at}）`,'已复制条文引用', b);}
    else if (b.dataset.topic) change({home:true,domain:'all',topic:b.dataset.topic,homeQ:''});
    else if (b.dataset.browseMode) { homeBrowseMode=b.dataset.browseMode==='topics'?'topics':'products'; renderHome(); $('browse-'+homeBrowseMode).focus(); }
    else if (b.dataset.clearTopic) change({home:true,domain:'all',topic:''});
    else if(b.dataset.previewReq||b.dataset.previewDoc||b.dataset.previewArticle){
      const ref=b.dataset.previewReq?{kind:'requirement',requirementId:b.dataset.previewReq}:b.dataset.previewDoc?{kind:'document',sourceDocumentId:b.dataset.previewDoc}:{kind:'article',articleId:b.dataset.previewArticle};
      window.EvidencePreview.open({ref},{read:c=>goPreviewArticle(c)});
    }
    else if (b.dataset.copyRequirement) { const r=window.REQUIREMENTS_DATA.requirements.find(x=>x.id===b.dataset.copyRequirement); if(publicRule(r))copyText(requirementCitation(r),'已复制规定引用',b); }
    else if (b.dataset.domain) { if(b.dataset.closeDialog){$('modal').close();readingPanel='';}change({home:true,topic:'',domain:b.dataset.domain,homeQ:'',limit:24}); }
    else if (b.dataset.home) { change({home:true}); }
    else if (b.id === 'home-clear') { change({homeQ:''}); $('home-search').focus(); }
    else if (b.dataset.law && ids.has(b.dataset.law)) {if(b.closest?.('.policy-match')?.classList?.contains('policy-match'))rememberResults(); if(b.dataset.closeDialog)$('modal').close(); change({law:b.dataset.law,view:b.dataset.openFiles?'files':'overview'}); setSidebar(false); }
    else if (b.dataset.org && (org(b.dataset.org) || b.dataset.fromSearch && window.ActorDiscoveryUI?.snapshot(state.law).institutions?.some(o=>o.institution_id===b.dataset.org))) {
      change({home:false,org:b.dataset.org,view:b.dataset.openMap ? 'map' : state.view});
    }
    else if (b.dataset.referenceInfo) methodology();
    else if (b.dataset.view) change({view:b.dataset.view});

    else if (b.dataset.method) change({method:b.dataset.method,step:0});
    else if (b.dataset.step !== undefined) change({step:Number(b.dataset.step)});
    else if (b.dataset.event) change({event:b.dataset.event});
    else if (b.dataset.export) exportData(b.dataset.export, b);
    else if (b.id === 'evidence-clear' || b.id === 'evidence-reset') change({q:'',type:'all'});
    else if (b.id === 'source-catalog') sourceCatalog();
    else if (b.id === 'process-sources') showModal('决策程序说明来源', `<p>以下来源解释制度通则。具体政策的实际参与和时间节点请回到该政策案卷。</p><div class="source-catalog"><article><a target="_blank" rel="noopener noreferrer" href="${mechanisms.ordinary.url}">欧盟理事会：普通立法程序 ↗</a><p>提案、读会、协商和共同立法。</p></article><article><a target="_blank" rel="noopener noreferrer" href="${mechanisms.delegated.url}">欧盟委员会：授权法案与实施法案 ↗</a><p>第290条与第291条的机制区别，具体权限须查基础法。</p></article></div>`);
  });
  document.addEventListener('input', event => {
    if (event.isComposing) return;
    if (event.target.id === 'article-search') {state.morePolicies=false;state.senses='';state.term=event.target.value.slice(0,200);state.article='';state.limit=24;state.expanded={};state.positions={};history.replaceState(null,'',serialize());currentHash=location.hash;renderArticleResults();$('article-reader').innerHTML='';}
    if (event.target.id === 'home-search') { state.morePolicies=false;state.senses='';state.limit=24;state.expanded={};state.positions={}; state.homeQ = event.target.value.slice(0,200); history.replaceState(null,'',serialize()); currentHash = location.hash; renderHomeResults(); }
    if (event.target.id === 'evidence-search') { state.q = event.target.value.slice(0,200); history.replaceState(null,'',serialize()); currentHash = location.hash; renderEvidenceList(); }
  });
  let libraryInputTimer;
  function updateLibraryInput(el){
    clearTimeout(libraryInputTimer);
    if(!state.library||!$('library-results'))return;
    const origin=location.hash;
    libraryInputTimer=setTimeout(()=>{
      if(location.hash!==origin||!$('library-results')||!state.library)return;
      state.homeQ=el.value.slice(0,200);
      history.replaceState(null,'',serialize());currentHash=location.hash;
      libraryMetricLink(state.homeQ);
      window.UnifiedLibrarySearch.render(state.homeQ);
    },150);
  }
  $('global-search').addEventListener('input',e=>{if(!e.isComposing)updateLibraryInput(e.target);});
  $('global-search').addEventListener('compositionend',e=>updateLibraryInput(e.target));
  window.addEventListener('circulex-open-library-item',e=>{
    const {hash,from,y}=e.detail;
    history.pushState({returnOrigin:from,workspaceOrigin:{hash:from,y}},'',hash);currentHash='';readRoute();
    if(!state.article)window.scrollTo?.({top:0,behavior:'instant'});
  });
  document.addEventListener('submit', event => {
    const global = event.target.id === 'global-search-form';
    if (!global && event.target.id !== 'home-search-form') return;
    event.preventDefault();
    const input = $(global ? 'global-search' : 'home-search');
    const query = input.value.trim().slice(0,200);
    if (!query) { input.focus(); return; }
    if (global) {
      clearTimeout(libraryInputTimer);
      if (window.ResearchWorkspace.canLeave?.() === false) return;
      const hash = '#/home/all?' + new URLSearchParams({library:'1',q:query});
      if (location.hash !== hash) history.pushState(null,'',hash);
      currentHash = '';
      readRoute();
      window.scrollTo?.({top:0,behavior:'instant'});
      return;
    } else {
      state.homeQ = query;
      writeRoute();
      renderHomeResults();
    }
    const results = $('home-article-results');
    results.focus({preventScroll:true});
    results.scrollIntoView({block:'start'});
  });
  document.addEventListener('change', event => { if(event.target.id==='search-order'){state.resultSort=event.target.value==='effective'?'effective':'relevance';writeRoute();renderSearchOnly();$('search-order')?.focus();} if(event.target.id==='search-status'||event.target.id==='search-law'){state[event.target.id==='search-status'?'resultStatus':'resultLaw']=event.target.value;state.expanded={};state.positions={};writeRoute();renderSearchOnly();$(event.target.id)?.focus({preventScroll:true});} if (event.target.id === 'evidence-type') change({type:event.target.value}); });
  document.addEventListener('pointerdown', e => {
    if(sidebarOpen && !$('modal').open && !e.target.closest('.directory-control'))setSidebar(false);
  });
  $('sidebar-toggle').addEventListener('click', () => setSidebar(!sidebarOpen));
  window.addEventListener('resize', () => {
    const compact = compactCatalog();
    if (compact !== lastCompact) {
      lastCompact = compact;
      setSidebar(false);
    }
  });
  window.addEventListener('storage', event=>{if(event.key===window.ReadingState.key||event.key===null){window.ReadingState.load();syncReadingControls();if($('modal').open&&readingPanel)openReadingPanel(readingPanel);}});
  document.addEventListener('keydown', event => { if(event.key === 'Escape' && sidebarOpen && !$('modal').open) { setSidebar(false); $('sidebar-toggle').focus(); } });
  $('skip-to-main').addEventListener('click', event => { event.preventDefault(); $('main').focus(); });
  $('export-open').addEventListener('click', exportModal);
  $('footer-resources').addEventListener('click', event => {
    const link = event.target.closest('a[data-footer-dialog]');
    if (!link) return;
    event.preventDefault();
    if (link.dataset.footerDialog === 'guide') guide();
    else methodology();
  });
  $('modal-close').addEventListener('click', () => $('modal').close());
  $('modal').addEventListener('click', event => { if (event.target === $('modal')) { const r = $('modal').getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) $('modal').close(); } });
  document.addEventListener('keydown', e => {
    if(location.hash.startsWith('#/workspace/'))return;
    const editing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    if (e.key === '/' && !editing && !$('modal').open) {
      e.preventDefault();
      if (state.home) $(state.library?'global-search':'home-search').focus();
      else if (state.view === 'articles') $('article-search').focus();
      else {
        setSidebar(false); $('global-search').focus();
      }
    }
  });
  document.addEventListener('click',event=>{
    const home=event.target.closest?.('a[aria-label="循策首页"]');
    if(home?.tagName!=='A'||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    if(!window.ResearchWorkspace.canLeave()){event.preventDefault();return;}
    if(location.hash==='#/home/all'){event.preventDefault();window.scrollTo({top:0,behavior:'instant'});}
  });
  window.addEventListener('hashchange', readRoute);
  window.addEventListener('popstate', readRoute);
  // A deliberately small read-only interface supports data and browser verification.
  window.Atlas = Object.freeze({version:'2.5',data:D,domains,getState:() => ({...state}),researchNotes});
  window.ResearchWorkspace?.configure({
    toast,syncReading:syncReadingControls,
    openArticle:(e,pid,origin)=>{if(!e?.articleId)return;const q=new URLSearchParams({article:e.articleId,workReturn:pid});if(e.term)q.set('term',e.term);if(e.senses)q.set('sense',e.senses);if(Number.isInteger(e.paragraphIndex))q.set('paragraph',e.paragraphIndex);history.pushState({workspaceOrigin:origin,returnDraft:pid},'','#/'+e.policyId+'/articles?'+q);currentHash='';readRoute();},
    capture:()=>({hash:location.hash||serialize(),y:window.scrollY||0,readerY:document.querySelector('.legal-body')?.scrollTop||0,mapX:$('map-viewport')?.scrollLeft||0,mapY:$('map-viewport')?.scrollTop||0}),
    replaceWorkspace:id=>{const hash='#/workspace/'+id;if(location.hash!==hash)history.replaceState(history.state,'',hash);currentHash=hash;},
    navigate:(hash,meta={})=>{history.pushState(meta,'',hash);currentHash='';readRoute();window.scrollTo?.({top:0,behavior:'instant'});},
    restore:target=>{const hash=/^#\/(?!workspace)[a-z0-9-]+(?:\/|$)/.test(target.hash)?target.hash:'#/home/all';history.pushState(null,'',hash);currentHash='';readRoute();requestAnimationFrame(()=>{window.scrollTo?.({top:target.y||0,behavior:'instant'});const reader=document.querySelector('.legal-body');if(reader)reader.scrollTop=target.readerY||0;const map=$('map-viewport');if(map){map.scrollLeft=target.mapX||0;map.scrollTop=target.mapY||0;}});}
  });
  $('workspace-return-link').addEventListener('click',()=>{if(history.state?.returnDraft===state.workReturn)history.back();else window.ResearchWorkspace.resume(state.workReturn);});
  readRoute();
})();
