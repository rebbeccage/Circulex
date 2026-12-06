/* View-only language controls; original paragraph/URL identities are untouched. */
document.addEventListener('click',event=>{
  const button=event.target.closest('button'),reader=button?.closest('.article-reader');
  if(!reader)return;
  if(button.dataset.readerLanguage){
    const body=reader.querySelector('.bilingual-body'),top=Math.max(0,body.getBoundingClientRect().top);
    const anchor=[...body.querySelectorAll('[data-unit-id]')].find(row=>row.getBoundingClientRect().bottom>top);
    const before=anchor?.getBoundingClientRect().top;
    reader.dataset.language=button.dataset.readerLanguage;
    reader.querySelectorAll('[data-reader-language]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    if(anchor&&getComputedStyle(body).overflowY==='auto')body.scrollTop+=anchor.getBoundingClientRect().top-before;
  }
  if(button.dataset.readerSection!==undefined){
    const target=document.getElementById('reader-paragraph-'+button.dataset.readerSection);
    target?.scrollIntoView({block:'start'});target?.focus();
  }
});

document.addEventListener('click',event=>{
  const cell=event.target.closest?.('.article-reader [data-paragraph] .bilingual-cell[lang]');
  if(!cell||event.target.closest('button,a'))return;
  const reader=cell.closest('.article-reader');
  reader.dataset.copyParagraph=cell.closest('[data-paragraph]').dataset.paragraph;
  reader.dataset.copyLanguage=cell.lang==='en'?'en':'zh';
});
