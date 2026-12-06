// Legal relationships are attached to the catalogued act, never to its topic or translated title.
(() => {
  const data = window.RESEARCH_UPDATE.legalHistory;
  const url = celex => 'https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=CELEX:' + celex;
  function event(type, celex) {
    const doc = data.documents[celex];
    const dates = doc?.dates || [];
    return {
      type, celex, sourceUrl: url(celex), eventDate: dates.find(r => r.kind === 'Date of document')?.date || null,
      publicationDate: doc?.publishedAt || null,
      entryIntoForce: dates.find(r => /Entry into force/i.test(r.detail))?.date || null,
      applicationRules: dates.filter(r => r.kind === 'Date of effect' && /application/i.test(r.detail))
    };
  }
  function getLegalHistorySummary(policyId, asOfDate = data.asOf) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(asOfDate) || !Number.isFinite(Date.parse(asOfDate)) ||
        new Date(asOfDate).toISOString().slice(0,10) !== asOfDate) throw new RangeError('Invalid asOfDate');
    if (!Object.hasOwn(data.policies, policyId)) return null;
    const celex = data.policies[policyId], covered = asOfDate <= data.asOf;
    const history = data.histories[celex];
    const result = {
      policyId, celex, asOfDate, lastVerifiedAt: data.asOf, currentLegalStatus: 'unknown',
      verifiedAmendmentCount: null, amendmentCountComplete: false, amendments: [], corrigenda: [],
      consolidations: [], latestConsolidatedText: null, predecessorActs: [], successorActs: [],
      proposals: [], relatedBaseActs: data.relatedBaseActs[policyId] || [],
      sourceRefs: [celex ? url(celex) : data.initiativeSource]
    };
    if (!celex) {
      if (covered && asOfDate >= '2025-08-01') result.currentLegalStatus = 'initiative';
      return result;
    }
    const original = event(celex.startsWith('5') ? 'communication' : 'original_act', celex);
    result.originalAct = original;
    const known = item => (item.publicationDate || item.eventDate) && (item.publicationDate || item.eventDate) <= asOfDate;
    result.proposals = history.proposals.map(id => event('proposal', id)).filter(known);
    if (!known(original)) {
      if (covered) result.currentLegalStatus = 'not_yet_published';
      return result;
    }
    if (original.type === 'communication') {
      if (covered) result.currentLegalStatus = 'adopted_nonbinding';
      return result;
    }
    const end = data.documents[celex].dates.find(r => r.kind === 'Date of end of validity')?.date;
    if (covered) result.currentLegalStatus = end && end < asOfDate ? 'no_longer_in_force' :
      original.entryIntoForce ? (original.entryIntoForce <= asOfDate ? 'in_force' : 'published_not_in_force') : 'unknown';
    function changes(records, type) {
      return Object.entries(records).map(([id, effects]) => {
        const e = event(type, id);
        const from = effects.map(row => row.validFrom).filter(Boolean);
        return {...e, effects, temporalStatus: !from.length ? 'unspecified' :
          from.every(day => day > asOfDate) ? 'future_effect' :
          from.some(day => day > asOfDate) ? 'phased_effect' : 'effect_started'};
      }).filter(known);
    }
    result.amendments = changes(history.amendments, 'amending_act');
    result.corrigenda = changes(history.corrigenda, 'corrigendum');
    result.consolidations = history.consolidations.filter(v => v.cutoff <= asOfDate)
      .map(v => ({...v, type:'consolidated_text', sourceUrl:url(v.celex), independentLegalEffect:false}));
    const latest = result.consolidations.at(-1);
    if (latest) {
      const changes = [...result.amendments, ...result.corrigenda];
      result.latestConsolidatedText = {...latest,
        publishedAfterCutoff:changes.filter(e => e.publicationDate > latest.cutoff).map(e => e.celex),
        absentFromEnglishHeader:latest.included ? changes.filter(e => !latest.included.includes(e.celex)).map(e => e.celex) : null};
    }
    const officialList = Object.keys(history.amendments);
    const consolidated = history.consolidations.at(-1);
    result.amendmentCountComplete = covered && history.incomingTableChecked &&
      officialList.every(id => data.documents[id]?.publishedAt) &&
      (!consolidated || (Array.isArray(consolidated.included) && consolidated.included.every(id => /R\(\d+\)$/.test(id) || officialList.includes(id))));
    if (result.amendmentCountComplete) result.verifiedAmendmentCount = result.amendments.length;
    result.predecessorActs = history.predecessorActs.map(row => ({...row,type:'repeal',sourceUrl:url(row.celex),
      status:row.repealDate > asOfDate ? 'future_repeal' : 'repeal_effective',
      partialEffects:row.subdivisions.filter(r => /partial/i.test(r.detail))}));
    for (const [next, other] of Object.entries(data.histories)) {
      const relation = other.predecessorActs.find(row => row.celex === celex);
      if (relation && known(event('original_act',next))) result.successorActs.push({...relation,celex:next,type:'successor'});
    }
    return result;
  }
  window.RESEARCH_UPDATE.getLegalHistorySummary = getLegalHistorySummary;
})();
