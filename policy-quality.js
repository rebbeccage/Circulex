/* Publication checks share one implementation between the page and build. */
(() => {
  'use strict';
  const official = value => {try {const u=new URL(value);return u.protocol==='https:'&&(u.hostname==='europa.eu'||u.hostname.endsWith('.europa.eu')||(u.hostname==='www.boe.es'&&(/^\/doue\/\d{4}\/\d+\/L\d+-\d+\.pdf$/.test(u.pathname)||(u.pathname==='/buscar/doc.php'&&/^DOUE-L-\d{4}-\d+$/.test(u.searchParams.get('id')||'')))));}catch{return false;}};
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value||'') && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
  const types = {
    implementing_decision:['in_force','adopted_pending_force','repealed'],
    regulation:['in_force','adopted_pending_force','repealed'],
    directive:['in_force','adopted_pending_force','repealed'],
    amending_directive:['in_force','adopted_pending_force','repealed'],
    communication:['adopted','superseded'],
    initiative:['planned','proposal','withdrawn']
  };
  const primaryKinds=['policy_document','legal_document','official_policy_explanation','official_initiative_notice'];
  function evaluate(p,sources,asOf) {
    const pub=p.publication||{}, identity=p.identity_evidence||{}, update=pub.update_assessment||{};
    const usableEvidence=ids=>Array.isArray(ids)&&ids.length>0&&ids.every(id=>sources[id]&&official(sources[id].url));
    const accessible=(p.primary_source_ids||[]).some(id=>{
      const s=sources[id],a=s?.access;
      return s&&official(s.url)&&primaryKinds.includes(s.source_kind)&&a?.status==='accessible'&&validDate(a.checked_at)&&a.checked_at<=asOf&&a.checked_at===pub.last_checked_at&&!!a.evidence?.trim();
    });
    const nonbinding = p.document_type!=='communication'||(p.binding_effect==='non-binding'&&!p.entry_into_force&&!p.application_date&&!/已生效/.test(p.status));
    const identifierType=p.document_type==='initiative' ? !p.entry_into_force&&!/已生效/.test(p.status) : p.document_type==='communication' ? /^5\d{4}DC\d{4}$/.test(p.celex||'') : p.document_type==='implementing_decision' ? /^3\d{4}D\d{4}$/.test(p.celex||'') : p.document_type==='regulation' ? /^3\d{4}R\d{4}$/.test(p.celex||'') : /^3\d{4}L\d{4}$/.test(p.celex||'');
    const identityOk=!!types[p.document_type]?.includes(p.legal_status)&&usableEvidence(identity.source_ids)&&!!identity.locator?.trim()&&!!identity.basis?.trim()&&nonbinding&&
      identifierType;
    const relation=!!p.associations?.length && p.associations.every(a=>['product','material','topic','horizontal'].includes(a.kind)&&!!a.id&&usableEvidence(a.source_ids)&&!!a.locator?.trim());
    const maintenance=validDate(asOf)&&validDate(pub.last_checked_at)&&pub.last_checked_at<=asOf&&!!pub.review_scope&&['monitor','stable','replace'].includes(update.decision)&&!!update.reason?.trim()&&validDate(update.next_review_at)&&update.next_review_at>asOf&&update.next_review_at>pub.last_checked_at&&Array.isArray(update.triggers)&&update.triggers.length>0;
    const gates=[
      {id:'official-source',label:'官方来源可访问',passed:!!accessible},
      {id:'identity-status',label:'类型与状态有依据',passed:!!identityOk},
      {id:'supported-association',label:'至少一项有据关联',passed:!!relation},
      {id:'review-maintenance',label:'核对日期与更新安排',passed:!!maintenance}
    ];
    return {id:p.id,publishable:pub.intent==='publish'&&gates.every(g=>g.passed),gates};
  }
  function audit(d,asOf) {
    const ids=new Set(),canonical=new Set(),duplicates=[];
    for(const p of d.dossiers){if(ids.has(p.id))duplicates.push(p.id);ids.add(p.id);if(p.celex){if(canonical.has(p.celex))duplicates.push(p.celex);canonical.add(p.celex);}}
    const records=d.dossiers.map(p=>evaluate(p,d.sources,asOf));
    return {asOf,records,duplicates,passed:duplicates.length===0&&records.every(r=>r.publishable)};
  }
  window.PolicyQuality=Object.freeze({evaluate,audit,official,validDate});
})();
