/* Offer searchable vocabulary while leaving every input open to free text. */
(()=>{
  const selectors='#home-search,#article-search,#global-search';
  const list=document.createElement('div');list.id='provision-suggestions';list.className='provision-suggestions';list.setAttribute('role','listbox');list.setAttribute('aria-label','检索短语');list.hidden=true;
  let input,rows=[],active=-1,index;
  const norm=s=>String(s||'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
  function build(){
    const search=window.LegalSearch,policies=[...(window.Atlas?.data.dossiers||[])].map(p=>({zh:p.name,en:p.en||'',short:p.code,aliases:[p.celex,p.reference,...p.aliases||[]]}));
    const terms=[...(search.vocabulary?.concepts.values()||[])].filter(c=>c.record_type!=='policy').map(c=>({zh:c.zh,en:c.en,short:c.acronyms?.[0],aliases:[...c.aliases_zh||[],...c.aliases_en||[],...c.acronyms||[],...c.query_aliases||[]]}));
    return [...policies,...terms].filter(r=>r.zh&&r.en).map(r=>({...r,keys:[...new Set([r.zh,r.en,r.short,...r.aliases].filter(t=>typeof t==='string'&&t.trim()).map(norm))]}));
  }
  function close(){
    if(input){input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');}
    input=null;active=-1;rows=[];list.hidden=true;list.remove();
  }
  function update(el){
    const q=norm(el.value);close();if(!q||q.length>120||!el.isConnected)return;
    index??=build();
    const matches=[];
    for(const r of index){
      let best=Infinity;
      for(const k of r.keys){
        const p=k.indexOf(q);if(p===-1)continue;
        const rank=(k===q?0:p===0?1:3)+(k===norm(r.en)||k===norm(r.zh)?0:.2);
        best=Math.min(best,rank);
      }
      if(Number.isFinite(best))matches.push({r,best});
    }
    matches.sort((a,b)=>a.best-b.best||a.r.en.length-b.r.en.length||a.r.en.localeCompare(b.r.en));
    if(matches[0]?.r.keys.includes(q))return;
    const seen=new Set();
    for(const {r} of matches){const key=norm(r.en)+'|'+r.zh;if(seen.has(key))continue;seen.add(key);rows.push(r);if(rows.length===3)break;}
    if(!rows.length)return;
    input=el;el.setAttribute('role','combobox');el.setAttribute('aria-autocomplete','list');el.setAttribute('aria-controls',list.id);el.setAttribute('aria-expanded','true');
    list.replaceChildren();rows.forEach((r,i)=>{
      const opt=document.createElement('div');opt.id='phrase-option-'+i;opt.dataset.option=i;opt.setAttribute('role','option');opt.setAttribute('aria-selected','false');
      const title=document.createElement('strong'),en=document.createElement('span');title.textContent=r.zh;en.textContent=r.short&&r.short!==r.en?r.en+' · '+r.short:r.en;
      opt.append(title,en);list.append(opt);
    });
    const box=el.closest('.home-search-box,#global-search-form')||el.parentElement;
    box.classList.add('with-suggestions');box.append(list);list.hidden=false;
  }
  function choose(i){
    const el=input,r=rows[i];if(!el||!r)return;
    const value=/[\u3400-\u9fff]/u.test(el.value)?r.zh:r.en;
    close();el.value=value;el.focus({preventScroll:true});el.dispatchEvent(new Event('input',{bubbles:true}));close();
    if(el.form)el.form.requestSubmit();
  }
  list.addEventListener('pointerdown',e=>{if(e.target.closest('[data-option]'))e.preventDefault();});
  list.addEventListener('click',e=>{const opt=e.target.closest('[data-option]');if(opt)choose(+opt.dataset.option);});
  document.addEventListener('input',e=>{if(e.target.matches?.(selectors)&&document.activeElement===e.target&&!e.isComposing)update(e.target);});
  document.addEventListener('compositionend',e=>{if(e.target.matches?.(selectors))update(e.target);});
  document.addEventListener('focusout',e=>{if(e.target===input)close();});
  document.addEventListener('pointerdown',e=>{if(input&&e.target!==input&&!list.contains(e.target))close();});
  document.addEventListener('submit',close,true);window.addEventListener('hashchange',close);
  document.addEventListener('keydown',e=>{
    if(!input||e.target!==input||e.isComposing)return;
    if(e.key==='Escape'||e.key==='Tab'){close();if(e.key==='Escape'){e.preventDefault();e.stopPropagation();}return;}
    if(e.key==='Enter'){if(active>=0){e.preventDefault();e.stopPropagation();choose(active);}else close();return;}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();active=e.key==='ArrowDown'?(active+1)%rows.length:active<=0?rows.length-1:active-1;
    Array.from(list.children).forEach((opt,i)=>opt.setAttribute('aria-selected',String(i===active)));
    input.setAttribute('aria-activedescendant',list.children[active].id);
  },true);
})();
