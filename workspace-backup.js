/* Local backup of the project store, saved reading state, editor positions and binary files. */
window.WorkspaceBackup=(()=>{
  const S=window.WorkspaceStore,A=window.WorkspaceAttachments,R=window.ReadingState;
  const tabsKey='circulex.writing-tabs.v1';
  function encode(bytes){let out='';for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(out);}
  async function exportAll(){
    const backup=S.exportLibrary();backup.reading=R.snapshot();backup.highlights=window.ReaderHighlights?.snapshot();backup.views=JSON.parse(localStorage.getItem(tabsKey)||'null');
    backup.attachments=[];
    for(const f of await A.list())backup.attachments.push({id:f.id,name:f.name,type:f.type,base64:encode(new Uint8Array(await f.blob.arrayBuffer()))});
    return JSON.stringify(backup);
  }
  async function restore(raw){
    const v=JSON.parse(raw);S.importLibrary(v,true);
    const marks=window.ReaderHighlights;
    if(v.highlights)marks.validate(v.highlights);
    const saved=v.reading,valid=r=>typeof r?.articleId==='string'&&r.articleId.length<180&&Number.isFinite(Date.parse(r.at));
    if(saved&&(saved.version!==1||!Array.isArray(saved.favorites)||!saved.favorites.every(valid)||saved.lastViewed&&!valid(saved.lastViewed)))throw Error('收藏备份格式无效。');
    if(!Array.isArray(v.attachments)||new Set(v.attachments.map(f=>f.id)).size!==v.attachments.length)throw Error('附件备份无效。');
    const files=[];
    for(const f of v.attachments){
      if(typeof f.id!=='string'||!f.id||typeof f.name!=='string'||typeof f.type!=='string'||typeof f.base64!=='string')throw Error('附件备份无效。');
      const existing=await A.get(f.id);
      if(existing){
        if(existing.name!==f.name||existing.type!==f.type||encode(new Uint8Array(await existing.blob.arrayBuffer()))!==f.base64)throw Error('附件编号冲突，未覆盖文件。');
      }else files.push({id:f.id,name:f.name,type:f.type,blob:new Blob([Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0))],{type:f.type})});
    }
    const bundledIds=new Set(v.attachments.map(f=>f.id));
    for(const id of new Set(v.records.map(n=>n.attachmentId).filter(Boolean))){
      if(!bundledIds.has(id)&&!await A.get(id))throw Error('完整备份缺少笔记引用的 PDF，请重新选择备份。');
    }
    const readingBefore=localStorage.getItem(R.key),tabsBefore=localStorage.getItem(tabsKey);
    const current=R.snapshot(),oldViews=JSON.parse(tabsBefore||'null');
    if(v.views&&(!Array.isArray(v.views.ids)||v.views.ids.some(id=>typeof id!=='string')))throw Error('编辑位置备份无效。');
    const marksBefore=v.highlights?marks.snapshot():null;
    await A.changeMany(files);
    try{
      if(saved){
        const unique=new Map(saved.favorites.map(f=>[f.articleId,f]));for(const f of current.favorites)unique.set(f.articleId,f);
        localStorage.setItem(R.key,JSON.stringify({version:1,favorites:[...unique.values()].sort((a,b)=>b.at.localeCompare(a.at)),lastViewed:current.lastViewed||saved.lastViewed}));
      }
      if(v.views)localStorage.setItem(tabsKey,JSON.stringify({ids:[...new Set([...(oldViews?.ids||[]),...v.views.ids])].slice(0,3),views:{...v.views.views,...oldViews?.views}}));
      if(v.highlights)marks.mergeBackup(v.highlights);
      S.importLibrary(v);
    }catch(e){
      try{if(marksBefore)marks.restore(marksBefore);for(const [k,t] of [[R.key,readingBefore],[tabsKey,tabsBefore]]){if(t===null)localStorage.removeItem(k);else localStorage.setItem(k,t);}}
      finally{await A.changeMany(files,true);}
      throw e;
    }
    R.load();
  }
  return {exportAll,restore};
})();
