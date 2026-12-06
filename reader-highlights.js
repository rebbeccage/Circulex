// Personal annotations are separate from the versioned legal text and search marks.
window.ReaderHighlights=(()=>{
  const prefix='circulex.reader.marks.v1/';
  const paragraphs='.bilingual-cell > p:not(.translation-missing)';
  const read=id=>JSON.parse(localStorage.getItem(prefix+id)||'[]');
  const write=(id,rows)=>rows.length?localStorage.setItem(prefix+id,JSON.stringify(rows)):localStorage.removeItem(prefix+id);
  function snapshot(){
    return Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>[k.slice(prefix.length),read(k.slice(prefix.length))]));
  }
  function validate(data){
    const valid=r=>r&&['en','zh-CN'].includes(r.lang)&&Number.isSafeInteger(r.index)&&r.index>=0&&
      Number.isSafeInteger(r.start)&&Number.isSafeInteger(r.end)&&r.start>=0&&r.end>r.start&&
      typeof r.quote==='string'&&r.quote.length===r.end-r.start&&typeof r.revision==='string';
    if(!data||typeof data!=='object'||Array.isArray(data)||Object.entries(data).some(([id,rs])=>
      !/^[\w.-]{1,180}$/.test(id)||!Array.isArray(rs)||!rs.every(valid)))throw Error('条文高亮备份无效。');
  }
  function mergeBackup(data){
    validate(data);
    for(const [id,items] of Object.entries(data)){
      const rows=read(id),seen=new Set(rows.map(r=>JSON.stringify(r)));
      for(const r of items)if(!seen.has(JSON.stringify(r))){rows.push(r);seen.add(JSON.stringify(r));}
      write(id,rows);
    }
    repaint();
  }
  function restore(data){
    for(const k of Object.keys(localStorage))if(k.startsWith(prefix))localStorage.removeItem(k);
    for(const [id,rows] of Object.entries(data))write(id,rows);
    repaint();
  }
  let root=null,articleId='',bar=null,active=[];
  let cells=new Map(),originalEn=[],originalZh=null;
  const same=(a,b)=>a.index===b.index&&a.lang===b.lang&&a.revision===b.revision;
  const overlaps=(a,b)=>a.start<b.end&&b.start<a.end;
  function revision(text){
    let hash=2166136261;
    for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
    return text.length+'.'+(hash>>>0).toString(36);
  }
  function cell(p){
    if(!cells.has(p)){
      const index=Number(p.closest('[data-paragraph]').dataset.paragraph),lang=p.parentElement.lang;
      const text=(lang==='en'?originalEn[index]:originalZh?.paragraphs[index]?.zh)??p.textContent;
      cells.set(p,{text,index,lang,base:Number(p.dataset.offset||0),revision:revision(text)});
    }
    return cells.get(p);
  }
  function segment(c,start,end){return {index:c.index,lang:c.lang,revision:c.revision,start,end,quote:c.text.slice(start,end)};}
  function textNodes(p){
    const it=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[];
    while(it.nextNode())nodes.push(it.currentNode);
    return nodes;
  }
  function paint(p,rows){
    for(const m of p.querySelectorAll('mark.personal-highlight'))m.replaceWith(...m.childNodes);
    p.normalize();
    const c=cell(p),matches=rows.filter(r=>same(r,c)&&c.text.slice(r.start,r.end)===r.quote).sort((a,b)=>a.start-b.start);
    if(!matches.length)return;
    let offset=c.base;
    for(const node of textNodes(p)){
      const next=offset+node.length,fragment=document.createDocumentFragment();let pos=offset;
      for(const r of matches){
        const a=Math.max(pos,r.start),b=Math.min(next,r.end);if(b<=a)continue;
        fragment.append(c.text.slice(pos,a));
        const mark=document.createElement('mark');mark.className='personal-highlight';
        mark.textContent=c.text.slice(a,b);mark.dataset.start=r.start;mark.dataset.end=r.end;fragment.append(mark);pos=b;
      }
      if(pos>offset){fragment.append(c.text.slice(pos,next));node.replaceWith(fragment);}
      offset=next;
    }
  }
  function repaint(){
    if(!root?.isConnected)return;
    let rows;try{rows=read(articleId);}catch{return;}
    for(const p of root.querySelectorAll(paragraphs))if(rows.length||p.querySelector('.personal-highlight'))paint(p,rows);
  }
  const element=n=>n?.nodeType===1?n:n?.parentElement;
  function selection(){
    const s=getSelection();if(!root?.isConnected||!s.rangeCount||s.isCollapsed)return [];
    const range=s.getRangeAt(0),first=element(range.startContainer)?.closest(paragraphs),last=element(range.endContainer)?.closest(paragraphs);
    if(!first||!last||!root.contains(first)||!root.contains(last))return [];
    const list=[],lang=first.parentElement.lang===last.parentElement.lang?first.parentElement.lang:null;
    for(const p of first===last?[first]:root.querySelectorAll(paragraphs)){
      if(lang&&p.parentElement.lang!==lang||!range.intersectsNode(p))continue;
      const c=cell(p),part=document.createRange();part.selectNodeContents(p);
      let start=0,end=p.textContent.length;
      if(p===first){part.setEnd(range.startContainer,range.startOffset);start=part.toString().length;}
      if(p===last){part.selectNodeContents(p);part.setEnd(range.endContainer,range.endOffset);end=part.toString().length;}
      if(end>start)list.push({p,...segment(c,c.base+start,c.base+end)});
    }
    return list;
  }
  function show(items,rect,onlyErase=false){
    active=items;bar.hidden=!items.length;if(bar.hidden)return;
    bar.firstElementChild.hidden=onlyErase;
    let rows=[];try{rows=read(articleId);}catch{/* Reading still works when local storage is unavailable. */}
    bar.lastElementChild.disabled=!items.some(item=>rows.some(r=>same(item,r)&&overlaps(item,r)));
    bar.style.left=Math.max(8,Math.min(innerWidth-bar.offsetWidth-8,rect.left))+'px';
    bar.style.top=Math.max(8,Math.min(innerHeight-bar.offsetHeight-8,rect.top>=bar.offsetHeight+10?rect.top-bar.offsetHeight-6:rect.bottom+6))+'px';
  }
  function hide(){if(bar)bar.hidden=true;active=[];}
  function apply(erase){
    if(!active.length)return;
    let rows;try{rows=read(articleId);}catch{window.alert('无法读取已存高亮，请检查浏览器存储设置。');return;}
    for(const item of active){
      const c=cell(item.p),kept=[];let {start,end}=item;
      for(const r of rows){
        if(!same(r,item)||!overlaps(r,item)&&!( !erase&&(r.end===start||r.start===end))){kept.push(r);continue;}
        if(erase){
          if(r.start<start)kept.push(segment(c,r.start,start));
          if(r.end>end)kept.push(segment(c,end,r.end));
        }else{start=Math.min(start,r.start);end=Math.max(end,r.end);}
      }
      if(!erase)kept.push(segment(c,start,end));
      rows=kept;
    }
    try{write(articleId,rows);}catch{window.alert('保存高亮失败，请检查浏览器存储空间。');return;}
    getSelection().removeAllRanges();
    repaint();
    hide();
  }
  function mount(container,id,source=[],translation=null){
    originalEn=source;originalZh=translation;
    hide();root=container.querySelector('.legal-body');articleId=id;cells=new Map();if(!root)return;
    if(!bar){
      bar=document.createElement('div');bar.className='reader-highlight-tools';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','条文高亮');
      for(const [label,erase] of [['标黄',false],['清除高亮',true]]){
        const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>apply(erase);bar.append(b);
      }
      bar.addEventListener('mousedown',e=>e.preventDefault());
      document.body.append(bar);
    }
    root.addEventListener('click',e=>{
      const mark=e.target.closest('.personal-highlight');if(!mark||!getSelection().isCollapsed)return;
      const p=mark.closest('p');show([{p,...segment(cell(p),Number(mark.dataset.start),Number(mark.dataset.end))}],mark.getBoundingClientRect(),true);
    });
    repaint();
  }
  document.addEventListener('selectionchange',()=>{
    if(!bar||bar.contains(document.activeElement))return;
    const items=selection();if(items.length)show(items,getSelection().getRangeAt(0).getBoundingClientRect());
    else if(!bar.firstElementChild.hidden)hide();
  });
  document.addEventListener('pointerdown',e=>{if(bar&&!bar.contains(e.target))hide();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
  window.addEventListener('hashchange',hide);window.addEventListener('resize',hide);
  document.addEventListener('scroll',hide,true);
  window.addEventListener('storage',e=>{if(e.key===prefix+articleId)repaint();});
  return {mount,snapshot,validate,mergeBackup,restore};
})();
