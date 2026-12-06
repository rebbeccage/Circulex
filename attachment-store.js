/* Durable binary attachments, independent of the document's localStorage budget. */
window.WorkspaceAttachments=(()=>{let db;async function open(){if(db)return db;db=await new Promise((resolve,reject)=>{const r=indexedDB.open('circulex.attachments',1);r.onupgradeneeded=()=>r.result.createObjectStore('files',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});return db;}async function put(file,id=crypto.randomUUID()){const d=await open();await new Promise((resolve,reject)=>{const t=d.transaction('files','readwrite');t.objectStore('files').put({id,name:file.name||'附件',type:file.type,blob:file});t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});return id;}async function get(id){const d=await open();return new Promise((resolve,reject)=>{const r=d.transaction('files').objectStore('files').get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}async function download(id){const f=await get(id);if(!f)throw Error('附件未在此浏览器中找到，请从完整研究备份恢复。');const a=document.createElement('a');a.href=URL.createObjectURL(f.blob);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}async function list(){const d=await open();return new Promise((resolve,reject)=>{const r=d.transaction('files').objectStore('files').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
 async function changeMany(files,remove=false){
   if(!files.length)return;
   const d=await open();
   await new Promise((resolve,reject)=>{const t=d.transaction('files','readwrite'),store=t.objectStore('files');for(const f of files){if(remove)store.delete(f.id);else store.add(f);}t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});
 }
 async function isPDF(file){return file.size>=5&&(await file.slice(0,5).text())==='%PDF-';}
 async function validatePDF(file){
   if(file.size>20*1024*1024)throw Error('PDF 请小于或等于 20 MB。');
   if(file.type&&file.type!=='application/pdf'||!file.type&&!/\.pdf$/i.test(file.name)||!await isPDF(file))throw Error('请选择有效的 PDF 文件。');
 }
 return {put,get,download,list,changeMany,isPDF,validatePDF};})();

// Render one page on demand. Document actions, forms, links and PDF scripting are never loaded.
(()=>{
 const dialog=document.getElementById('local-pdf-reader');if(!dialog)return;
 const status=dialog.querySelector('p'),canvas=dialog.querySelector('canvas'),link=dialog.querySelector('a'),nav=dialog.querySelector('nav');
 let request=0,job,rendering,doc,pageNo=1,url='';
 function release(){
   request++;rendering?.cancel();rendering=null;job?.destroy();job=doc=null;pageNo=1;
   if(url)URL.revokeObjectURL(url);url='';link.removeAttribute('href');nav.hidden=canvas.hidden=link.hidden=true;
 }
 async function draw(id){
   const pdfPage=await doc.getPage(pageNo);if(id!==request)return;
   const natural=pdfPage.getViewport({scale:1}),width=Math.max(160,Math.min(1200,dialog.clientWidth-36));
   const viewport=pdfPage.getViewport({scale:Math.min(width/natural.width*1.5,2400/natural.height)});
   canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
   rendering=pdfPage.render({canvas,viewport,annotationMode:0});await rendering.promise;
   if(id!==request)return;
   canvas.hidden=nav.hidden=false;nav.querySelector('output').textContent=pageNo+' / '+doc.numPages;
   for(const b of nav.querySelectorAll('button'))b.disabled=pageNo+Number(b.dataset.pdfStep)<1||pageNo+Number(b.dataset.pdfStep)>doc.numPages;
   status.textContent='';
 }
 dialog.addEventListener('close',release);
 dialog.querySelector('[aria-label="关闭 PDF"]').addEventListener('click',()=>dialog.close());
 nav.addEventListener('click',async e=>{
   const step=e.target.closest('button')?.dataset.pdfStep;if(!step||!doc)return;
   const id=request;for(const b of nav.querySelectorAll('button'))b.disabled=true;
   pageNo+=Number(step);try{await draw(id);}catch{if(id===request)status.textContent='无法显示此页，可下载原件。';}
 });
 window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close();});
 document.addEventListener('click',async e=>{
   const trigger=e.target.closest?.('[data-read-pdf]');if(!trigger)return;
   release();const id=request,title=dialog.querySelector('h2');
   title.textContent='查看附件';status.textContent='正在打开…';
   if(!dialog.open)dialog.showModal();
   try{
     const file=await window.WorkspaceAttachments.get(trigger.dataset.readPdf);
     if(!file)throw Error('当前浏览器没有此附件，请恢复完整备份。');
     if(!await window.WorkspaceAttachments.isPDF(file.blob))throw Error('此附件无法作为 PDF 预览。');
     if(id!==request)return;
     url=URL.createObjectURL(file.blob);title.textContent=file.name;link.href=url;link.download=file.name;link.hidden=false;
     const pdf=await import('./vendor/pdfjs/pdf.mjs'),data=await file.blob.arrayBuffer();if(id!==request)return;
     pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.mjs',document.baseURI).href;
     job=pdf.getDocument({data,isEvalSupported:false,enableXfa:false,useSystemFonts:true,
       cMapUrl:'./vendor/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'./vendor/pdfjs/standard_fonts/',wasmUrl:'./vendor/pdfjs/wasm/'});
     const loaded=await job.promise;if(id!==request)return;
     doc=loaded;await draw(id);
   }catch(error){if(id===request)status.textContent=link.hidden?error.message:'无法预览此 PDF，可下载原件。';}
 });
})();
