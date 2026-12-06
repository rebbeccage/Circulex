// The reader loads official cells and footnotes only when the researcher expands them.
(() => {
 const editions=new Map();
 function load(edition){
   if(!editions.has(edition.file)){
     const url='./documents/reader-sources/'+edition.file+'?v='+edition.revision;
     editions.set(edition.file,fetch(url).then(response=>{
       if(!response.ok)throw Error('Source unavailable');
       return response.json();
     }).catch(error=>{editions.delete(edition.file);throw error;}));
   }
   return editions.get(edition.file);
 }
 function attach(reader,article,doc){
   const edition=window.ReaderSourceIndex?.[doc.id];
   if(!reader||!edition?.units.includes(article.id))return;
   const details=document.createElement('details'),summary=document.createElement('summary');
   details.className='source-tables official-supplement';summary.textContent='原文附注与表格';
   const link=document.createElement('a'),body=document.createElement('div');
   const url=article.source_html||doc.download_html||doc.html_url;
   link.className='source-link';link.href=url+(article.anchor?'#'+article.anchor:'');
   link.target='_blank';link.rel='noopener noreferrer';link.textContent='核对官方原文 ↗';
   details.append(summary,body,link);reader.append(details);
   let loading=false,ready=false;
   details.addEventListener('toggle',async()=>{
     if(!details.open||loading||ready)return;
     loading=true;body.setAttribute('aria-busy','true');
     try{
       const part=(await load(edition))[article.id];
       if(!part)throw Error('Missing source binding');
       if(!details.isConnected)return;
       body.replaceChildren();
       for(const table of part.tables||[]){
         const scroller=document.createElement('div');scroller.className='source-table-scroll';scroller.lang='en';
         // Static import accepts only table/text formatting tags and numeric spans.
         scroller.innerHTML=table;body.append(scroller);
       }
       for(const note of part.notes||[]){
         const p=document.createElement('p');p.lang='en';p.textContent=note.text;body.append(p);
       }
       if(part.visual){const p=document.createElement('p');p.textContent='含图示或颜色编码的表格请在官方原文中核对。';body.append(p);}
       ready=true;
     }catch{body.textContent='附注暂时无法载入，可打开官方原文。';}
     finally{loading=false;body.removeAttribute('aria-busy');}
   });
 }
 window.ProvisionSupplements=Object.freeze({attach});
})();
