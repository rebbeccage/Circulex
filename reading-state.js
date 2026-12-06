/* Private, browser-local reading history. No accounts or network requests. */
(() => {
  'use strict';
  const key='circulex.reading.v1';
  let state={version:1,favorites:[],lastViewed:null},persistent=true,readFailed=false;
  const valid=x=>x&&typeof x.articleId==='string'&&x.articleId.length<180&&typeof x.at==='string';
  function load(){
    try{
      const raw=window.localStorage.getItem(key);readFailed=false;
      if(!raw){state={version:1,favorites:[],lastViewed:null};return;}
      const value=JSON.parse(raw);
      if(value.version!==1||!Array.isArray(value.favorites))throw Error('favorites');
      const seen=new Set();
      state={version:1,favorites:value.favorites.filter(x=>valid(x)&&!seen.has(x.articleId)&&seen.add(x.articleId)),lastViewed:valid(value.lastViewed)?value.lastViewed:null};
    }catch{persistent=false;readFailed=true;}
  }
  function notify(){if(typeof document!=='undefined')document.dispatchEvent?.(new Event('circulex-favorites-changed'));}
  function save(){try{window.localStorage.setItem(key,JSON.stringify(state));persistent=true;}catch{persistent=false;}}
  function known(id){return window.LEGAL_LIBRARY.articles.some(a=>a.id===id);}
  function toggle(id){
    if(!known(id)&&!state.favorites.some(x=>x.articleId===id))return false;
    const saved=state.favorites.some(x=>x.articleId===id);
    state.favorites=state.favorites.filter(x=>x.articleId!==id);
    if(!saved)state.favorites.unshift({articleId:id,at:new Date().toISOString()});
    save();notify();return !saved;
  }
  function removeFavorite(articleId){
    load();if(readFailed)throw Error('无法读取原有收藏，请先刷新重试。');
    const index=state.favorites.findIndex(f=>f.articleId===articleId);
    if(index<0)return null;
    const [entry]=state.favorites.splice(index,1);
    save();
    if(!persistent){state.favorites.splice(index,0,entry);throw Error('收藏未能保存，请重试。');}
    notify();return {entry,index};
  }
  function restoreFavorite(entry,index){
    if(!valid(entry))return false;
    load();
    if(state.favorites.some(f=>f.articleId===entry.articleId))return true;
    const at=Math.max(0,Math.min(index,state.favorites.length));
    state.favorites.splice(at,0,{articleId:entry.articleId,at:entry.at});
    save();
    if(!persistent)state.favorites.splice(at,1);
    notify();return persistent;
  }
  function visit(id){if(!known(id)||state.lastViewed?.articleId===id)return;state.lastViewed={articleId:id,at:new Date().toISOString()};save();}
  load();
  window.ReadingState=Object.freeze({key,load,readFailed:()=>readFailed,toggle,removeFavorite,restoreFavorite,visit,isSaved:id=>state.favorites.some(x=>x.articleId===id),snapshot:()=>JSON.parse(JSON.stringify(state)),isPersistent:()=>persistent});
})();
