/* 可解释的离线方证规则引擎。无网络、无机器学习、无疾病概率。 */
(function () {
  'use strict';
  var P = window.DIAGNOSIS_DATA;
  if (!P) throw new Error('DIAGNOSIS_DATA 未加载');
  var aliasIndex = null;

  function uniq(list) {
    var seen = {}, out = [];
    (list || []).forEach(function (x) { if (x && !seen[x]) { seen[x] = true; out.push(x); } });
    return out;
  }
  function buildAliasIndex() {
    var list = [];
    Object.keys(P.symptoms).forEach(function (id) {
      var s = P.symptoms[id];
      [{ label: s.label, aliases: [s.label].concat(s.aliases || []) }].forEach(function (x) {
        x.aliases.forEach(function (alias) { if (alias && alias.length) list.push({ id: id, kind: 'symptom', alias: alias }); });
      });
    });
    Object.keys(P.redFlags).forEach(function (id) {
      var s = P.redFlags[id];
      [s.label].concat(s.aliases || []).forEach(function (alias) { if (alias) list.push({ id: id, kind: 'redFlag', alias: alias }); });
    });
    list.sort(function (a, b) { return b.alias.length - a.alias.length || a.alias.localeCompare(b.alias, 'zh-CN'); });
    aliasIndex = list;
  }
  function extract(text) {
    if (!aliasIndex) buildAliasIndex();
    var source = String(text || '').replace(/[，。；、！？\n\r\t]/g, ' ');
    var claimed = new Array(source.length), found = [];
    function free(start, len) {
      for (var i = start; i < start + len; i++) if (claimed[i]) return false;
      return true;
    }
    function negatedBefore(item, at) {
      if (/^[不无未]/.test(item.alias) || ['no_sweat', 'no_aversion_cold', 'no_thirst'].indexOf(item.id) >= 0) return false;
      var prefix = source.slice(Math.max(0, at - 3), at);
      return /(?:没有|并无|未见|否认|不|无|没)$/.test(prefix);
    }
    aliasIndex.forEach(function (item) {
      var from = 0, at;
      while ((at = source.indexOf(item.alias, from)) >= 0) {
        if (!negatedBefore(item, at) && free(at, item.alias.length)) {
          for (var j = at; j < at + item.alias.length; j++) claimed[j] = true;
          found.push({ id: item.id, kind: item.kind, alias: item.alias, index: at });
        }
        from = at + item.alias.length;
      }
    });
    found.sort(function (a, b) { return a.index - b.index || (a.kind === 'redFlag' ? -1 : 1); });
    return {
      symptoms: uniq(found.filter(function (x) { return x.kind === 'symptom'; }).map(function (x) { return x.id; })),
      redFlags: uniq(found.filter(function (x) { return x.kind === 'redFlag'; }).map(function (x) { return x.id; })),
      matches: found
    };
  }
  function labels(ids, table) { return (ids || []).map(function (id) { return table[id] ? table[id].label : id; }); }
  function rank(ids) {
    ids = uniq(ids).filter(function (id) { return !!P.symptoms[id] || !!P.redFlags[id]; });
    var set = {}; ids.forEach(function (id) { set[id] = true; });
    var redFlags = Object.keys(P.redFlags).filter(function (id) { return set[id]; });
    var conflicts = (P.conflicts || []).filter(function (pair) { return set[pair[0]] && set[pair[1]]; });
    if (redFlags.length) return { results: [], redFlags: redFlags, conflicts: conflicts, blocked: true, questions: [] };
    if (conflicts.length) return { results: [], redFlags: [], conflicts: conflicts, blocked: true, questions: [] };
    var onlyGeneric = ids.length === 1 && P.genericSymptoms.indexOf(ids[0]) >= 0;
    if (ids.length < 2 || onlyGeneric) return { results: [], redFlags: [], conflicts: [], blocked: false, insufficient: true, questions: broadQuestions(ids) };

    var all = P.patterns.map(function (p) {
      var matchedAnchors = p.anchors.filter(function (id) { return set[id]; });
      var matchedSupports = (p.supports || []).filter(function (id) { return set[id] && P.symptoms[id]; });
      var contradictions = (p.exclude || []).filter(function (id) { return set[id]; });
      var missingAnchors = p.anchors.filter(function (id) { return !set[id]; });
      var coverage = matchedAnchors.length / p.anchors.length;
      var score = matchedAnchors.length * 6 + matchedSupports.length * 2 + coverage * 6 - contradictions.length * 8;
      if (!matchedAnchors.length) score = matchedSupports.length * .8 - contradictions.length * 8;
      var eligible = matchedAnchors.length > 0 && score > 0;
      var level = '可供比较';
      if (!contradictions.length && ((matchedAnchors.length >= 2 && coverage >= .6) || (p.anchors.length === 1 && matchedSupports.length))) level = '优先鉴别';
      if (contradictions.length >= 2 || !matchedAnchors.length) level = '线索不足';
      return {
        pattern: p, score: score, level: level, eligible: eligible,
        matchedAnchors: matchedAnchors, matchedSupports: matchedSupports,
        contradictions: contradictions, missingAnchors: missingAnchors,
        anchorCoverage: coverage
      };
    }).filter(function (r) { return r.eligible; });
    all.sort(function (a, b) {
      return b.score - a.score || b.matchedAnchors.length - a.matchedAnchors.length ||
        a.contradictions.length - b.contradictions.length || a.pattern.name.localeCompare(b.pattern.name, 'zh-CN');
    });
    var results = all.slice(0, 3);
    if (!results.length) return { results: [], redFlags: [], conflicts: [], blocked: false, insufficient: true, questions: broadQuestions(ids) };
    return { results: results, redFlags: [], conflicts: [], blocked: false, insufficient: false, questions: nextQuestions(results, set) };
  }
  function broadQuestions(ids) {
    var set = {}; ids.forEach(function (id) { set[id] = true; });
    return ['sweat', 'aversion_cold', 'alternating_chills_fever', 'thirst', 'abdominal_fullness', 'constipation', 'diarrhea', 'urination_difficult']
      .filter(function (id) { return !set[id]; }).slice(0, 3)
      .map(function (id) { return { id: id, label: P.symptoms[id].label, q: P.symptoms[id].q }; });
  }
  function nextQuestions(results, set) {
    var pool = [];
    results.slice(0, 3).forEach(function (r, rankIndex) {
      r.missingAnchors.forEach(function (id) { pool.push({ id: id, priority: 100 - rankIndex * 10 }); });
      (r.pattern.supports || []).filter(function (id) { return !set[id] && P.symptoms[id]; }).forEach(function (id) {
        pool.push({ id: id, priority: 50 - rankIndex * 5 });
      });
    });
    var counts = {};
    pool.forEach(function (x) { counts[x.id] = (counts[x.id] || 0) + 1; });
    var best = {};
    pool.forEach(function (x) {
      x.priority += counts[x.id] * 8;
      if (!best[x.id] || best[x.id].priority < x.priority) best[x.id] = x;
    });
    return Object.keys(best).map(function (id) { return best[id]; }).sort(function (a, b) {
      return b.priority - a.priority || a.id.localeCompare(b.id);
    }).slice(0, 3).map(function (x) {
      return { id: x.id, label: P.symptoms[x.id].label, q: P.symptoms[x.id].q };
    });
  }
  function analyze(text, selectedIds) {
    var extracted = extract(text);
    var ids = uniq((selectedIds || []).concat(extracted.symptoms));
    var result = rank(ids);
    result.extracted = extracted;
    result.selected = ids;
    result.redFlags = uniq(result.redFlags.concat(extracted.redFlags));
    if (result.redFlags.length) {
      result.results = []; result.blocked = true; result.insufficient = false; result.questions = [];
    }
    return result;
  }
  function caseById(id) { return P.cases.filter(function (x) { return x.id === id; })[0] || null; }
  function patternById(id) { return P.patterns.filter(function (x) { return x.id === id; })[0] || null; }
  function formulaById(id) { return window.DATA.formulas[id] || null; }
  function articleById(id) { return window.DATA.articles.filter(function (a) { return a.id === id; })[0] || null; }

  window.DiagnosisEngine = {
    extract: extract, rank: rank, analyze: analyze, labels: labels,
    caseById: caseById, patternById: patternById,
    formulaById: formulaById, articleById: articleById
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = window.DiagnosisEngine;
})();
