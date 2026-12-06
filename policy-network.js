// The directory is mounted once, on first open. The camera and dragged points are local to it.
(() => {
  const ns='http://www.w3.org/2000/svg';
  const svgEl=(tag,attrs,parent)=>{
    const el=document.createElementNS(ns,tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    parent.append(el);
    return el;
  };
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const side=(p,a,b)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);

  // Distribute labelled nodes in staggered rows, then shorten edges and remove crossings.
  // A bounded deterministic pass keeps the layout still and repeatable on every opening.
  function layout(ids,edges,width,height){
    const count=ids.length;
    if(!count)return new Map();
    const cols=clamp(Math.round(Math.sqrt(count*width/height)),1,count);
    const rows=Math.ceil(count/cols),slots=[];
    for(let row=0;row<rows;row++){
      const n=Math.ceil((count-slots.length)/(rows-row));
      for(let i=0;i<n;i++)slots.push({
        x:width*(i+.5+(row%2===0?.08:-.08))/n,
        y:(height-32)*(row+.5)/rows-3
      });
    }
    const indices=new Map(ids.map((id,i)=>[id,i]));
    const pairs=edges.map(e=>[indices.get(e.a),indices.get(e.b)]);
    function cost(){
      let value=0;
      for(let e=0;e<pairs.length;e++){
        const [i,j]=pairs[e],a=slots[i],b=slots[j],length=distance(a,b);
        value+=length;
        for(let k=0;k<slots.length;k++)if(k!==i&&k!==j){
          const p=slots[k],t=((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/(length*length);
          if(t>0&&t<1&&Math.abs(side(p,a,b))/length<29)value+=width;
        }
        for(let f=0;f<e;f++){
          const [u,v]=pairs[f],c=slots[u],d=slots[v];
          if(side(c,a,b)*side(d,a,b)<0&&side(a,c,d)*side(b,c,d)<0)value+=width;
        }
      }
      return value;
    }
    if(count<=32){
      let best=cost();
      for(let pass=0;pass<6;pass++){
        let changed=false;
        for(let i=0;i<count;i++)for(let j=0;j<i;j++){
          [slots[i],slots[j]]=[slots[j],slots[i]];
          const score=cost();
          if(score<best-.1){best=score;changed=true;}
          else [slots[i],slots[j]]=[slots[j],slots[i]];
        }
        if(!changed)break;
      }
    }
    return new Map(ids.map((id,i)=>[id,slots[i]]));
  }

  function mount(policies){
    const {build,label,caption,resultHref}=window.PolicyNetworkData;
    const {nodes,edges,neighbors}=build(policies,window.RESEARCH_UPDATE.policyLinks);
    const root=document.getElementById('site-sidebar'),svg=document.getElementById('policy-network');
    const selection=document.getElementById('network-selection'),list=document.getElementById('network-neighbors');
    const world=svgEl('g',{},svg),lines=svgEl('g',{'aria-hidden':'true'},world);
    const edgeEls=edges.map(({a,b})=>svgEl('line',{'data-a':a,'data-b':b},lines));
    const nodeEls=new Map();
    let selected='',width=0,height=0,points=new Map(),camera={x:0,y:0,k:1};
    for(const [id,p] of nodes){
      const name=label(p),kind=caption(p),halfWidth=Math.max(24,name.length*4,kind.length*6.2);
      const group=svgEl('g',{'data-policy-node':id,role:'button',tabindex:'0','aria-label':p.name,'aria-description':kind,'aria-pressed':'false'},world);
      svgEl('title',{},group).textContent=p.name;
      svgEl('rect',{x:-halfWidth,y:-17,width:2*halfWidth,height:64,rx:4,class:'network-hit'},group);
      svgEl('circle',{r:Math.min(12,7+neighbors.get(id).size*.75)},group);
      svgEl('text',{y:28,'text-anchor':'middle'},group).textContent=name;
      svgEl('text',{y:43,'text-anchor':'middle',class:'network-kind'},group).textContent=kind;
      nodeEls.set(id,group);
    }
    function select(id){
      selected=id;
      const near=neighbors.get(id);
      for(const [key,el] of nodeEls){
        el.setAttribute('aria-pressed',String(key===id));
        el.classList.toggle('neighbor',!!near?.has(key));
        el.classList.toggle('muted',!!id&&key!==id&&!near.has(key));
      }
      edges.forEach(({a,b},i)=>{
        const active=a===id||b===id;
        edgeEls[i].classList.toggle('active',active);
        edgeEls[i].classList.toggle('muted',!!id&&!active);
      });
      list.replaceChildren();
      selection.replaceChildren();
      if(!id)return;
      const policy=nodes.get(id),titleLink=document.createElement('a');
      titleLink.href=resultHref(policy);
      for(const [lang,title] of [['zh-CN',policy.name],['en',policy.en]]){
        if(!title)continue;
        const text=document.createElement('span');
        text.lang=lang;text.textContent=title;titleLink.append(text);
      }
      selection.append(titleLink);
      if(!near.size){list.textContent='暂无已核实的关联政策';return;}
      const prefix=document.createElement('strong');
      prefix.textContent='与 '+label(nodes.get(id))+' 相关：';list.append(prefix);
      for(const [key,p] of nodes)if(near.has(key)){
        const link=document.createElement('a');link.href=resultHref(p);link.textContent=label(p);
        link.title=p.name;link.setAttribute('aria-label',p.name+' · 查看搜索结果');
        list.append(link);
      }
    }
    function draw(){
      for(const [id,p] of points)nodeEls.get(id).setAttribute('transform',`translate(${p.x} ${p.y})`);
      edges.forEach(({a,b},i)=>{
        const p=points.get(a),q=points.get(b),line=edgeEls[i];
        line.setAttribute('x1',p.x);line.setAttribute('y1',p.y);line.setAttribute('x2',q.x);line.setAttribute('y2',q.y);
      });
    }
    function view(){
      world.setAttribute('transform',`translate(${camera.x} ${camera.y}) scale(${camera.k})`);
      root.querySelector('[data-network-action=in]').disabled=camera.k>=3;
      root.querySelector('[data-network-action=out]').disabled=camera.k<=.65;
    }
    function reset(){
      camera={x:0,y:0,k:1};points=layout([...nodes.keys()],edges,width,height);
      draw();view();select('');
    }
    function size(){
      const w=svg.clientWidth,h=svg.clientHeight;
      if(!w||!h||(width===w&&height===h))return;
      const active=selected;
      width=w;height=h;svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
      reset();if(active)select(active);
    }
    function zoom(k,anchor,dest=anchor){
      k=clamp(k,.65,3);
      camera.x=dest.x-(anchor.x-camera.x)*k/camera.k;
      camera.y=dest.y-(anchor.y-camera.y)*k/camera.k;
      camera.k=k;view();
    }
    function local(e){
      const rect=svg.getBoundingClientRect();
      return {x:e.clientX-rect.left,y:e.clientY-rect.top};
    }
    const pointers=new Map();
    const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
    svg.addEventListener('pointerdown',e=>{
      if(e.button!==0||pointers.size>=2)return;
      const id=e.target.closest('[data-policy-node]')?.dataset.policyNode||'',p=local(e);
      pointers.set(e.pointerId,{id,at:p,start:p,moved:false});
      if(pointers.size===2)for(const t of pointers.values())t.moved=true;
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove',e=>{
      const t=pointers.get(e.pointerId);
      if(!t)return;
      const next=local(e),prev=t.at;
      if(pointers.size===2){
        const other=[...pointers.values()].find(v=>v!==t).at;
        const old=distance(other,prev);
        if(old>0)zoom(camera.k*distance(other,next)/old,midpoint(other,prev),midpoint(other,next));
      }else{
        if(!t.moved&&distance(next,t.start)<5)return;
        t.moved=true;
        if(t.id){
          const p=points.get(t.id),hit=nodeEls.get(t.id).querySelector('.network-hit');
          const margin=Math.min(width/2,Number(hit.getAttribute('width'))/2+3);
          p.x=clamp(p.x+(next.x-prev.x)/camera.k,margin,width-margin);
          p.y=clamp(p.y+(next.y-prev.y)/camera.k,20,height-49);draw();
        }else{camera.x+=next.x-prev.x;camera.y+=next.y-prev.y;view();}
      }
      t.at=next;svg.classList.add('dragging');
    });
    function finish(e){
      const t=pointers.get(e.pointerId);
      if(!t)return;
      pointers.delete(e.pointerId);
      if(e.type==='pointerup'&&!t.moved&&distance(local(e),t.start)<5)select(t.id);
      for(const remaining of pointers.values()){remaining.id='';remaining.moved=true;}
      if(!pointers.size)svg.classList.remove('dragging');
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(event,finish);
    svg.addEventListener('keydown',e=>{
      const node=e.target.closest('[data-policy-node]');
      if(node&&(e.key==='Enter'||e.key===' ')){e.preventDefault();select(node.dataset.policyNode);}
    });
    svg.addEventListener('click',e=>{
      const node=e.target.closest('[data-policy-node]');
      if(e.detail===0&&node)select(node.dataset.policyNode);
    });
    svg.addEventListener('wheel',e=>{
      e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
      zoom(camera.k*Math.exp(-clamp(delta,-240,240)*.0025),local(e));
    },{passive:false});
    root.addEventListener('click',e=>{
      const op=e.target.closest('[data-network-action]')?.dataset.networkAction;
      if(op==='reset')reset();
      if(op==='in'||op==='out')zoom(camera.k*(op==='in'?1.25:.8),{x:width/2,y:height/2});
    });
    if(window.ResizeObserver)new ResizeObserver(size).observe(svg);
    return ()=>{size();if(width)reset();};
  }
  let show;
  window.PolicyNetwork={open(policies){if(!show)show=mount(policies);show();}};
})();
