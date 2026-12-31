/* 方证模拟辨证模块：录入、鉴别、古籍医案、书架与本机历史。 */
(function () {
  'use strict';
  var P = window.DIAGNOSIS_DATA, E = window.DiagnosisEngine;
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var HISTORY_KEY = 'shl_diagnosis_history_v1';
  var gui = { text: '', selected: [], analysis: null, caseQ: '', caseScope: 'all', history: loadHistory() };

  function uniq(a) { var s = {}, o = []; (a || []).forEach(function (x) { if (x && !s[x]) { s[x] = true; o.push(x); } }); return o; }
  function loadHistory() {
    try { var x = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); return Array.isArray(x) ? x.slice(0, 10) : []; } catch (e) { return []; }
  }
  function saveHistory() { try { localStorage.setItem(HISTORY_KEY, JSON.stringify(gui.history.slice(0, 10))); } catch (e) { } }
  function top(title, right) { window.SH.renderTopbar(title, { back: '#/diagnosis', right: right || '学习模拟' }); }
  function localNav(active) {
    return '<div class="dx-local-nav">' + [
      ['home', '#/diagnosis', '辨证'], ['cases', '#/diagnosis/cases', '医案'],
      ['books', '#/diagnosis/books', '书架'], ['history', '#/diagnosis/history', '历史']
    ].map(function (x) { return '<a class="' + (active === x[0] ? 'on' : '') + '" href="' + x[1] + '">' + x[2] + '</a>'; }).join('') + '</div>';
  }
  function notice() {
    return '<div class="dx-notice"><b>方证学习 · 不作疾病诊断</b><span>结果用于条文、方剂和医案对读，不是患病概率或处方建议；不提供剂量与疗程。</span></div>';
  }
  function symptomLabel(id) { return P.symptoms[id] ? P.symptoms[id].label : (P.redFlags[id] ? P.redFlags[id].label : id); }
  function symptomChip(id, selected) {
    var red = !!P.redFlags[id];
    return '<button type="button" class="dx-symptom ' + (selected ? 'on' : '') + (red ? ' danger' : '') + '" aria-pressed="' + !!selected + '" onclick="Diagnosis.toggleSymptom(\'' + id + '\')">' + esc(symptomLabel(id)) + '</button>';
  }
  function redFlagPanel() {
    return '<details class="dx-redflags"><summary><b>先排急症</b><span>出现以下情况，不做方证排序</span></summary><div class="dx-chip-wrap">' +
      Object.keys(P.redFlags).map(function (id) { return symptomChip(id, gui.selected.indexOf(id) >= 0); }).join('') +
      '</div><p>胸痛、呼吸困难、意识异常、晕厥、剧烈腹痛、呕血便血等，应及时联系当地急救或前往急诊。</p></details>';
  }
  function inputPanel() {
    var h = '<div class="card dx-input-card"><div class="card-title">描述当前要学习的症状组合</div>';
    h += '<textarea id="dx-input" rows="3" maxlength="500" placeholder="例如：发热，有汗，恶风，头痛，脉浮缓" oninput="Diagnosis.setText(this.value)">' + esc(gui.text) + '</textarea>';
    h += '<div class="dx-input-meta"><span>自然语言会转成下方可编辑的症状标签</span><button class="dx-text-btn" onclick="Diagnosis.clearAll()">清空</button></div>';
    if (gui.selected.length) h += '<div class="dx-selected">' + gui.selected.map(function (id) {
      return '<button type="button" class="' + (P.redFlags[id] ? 'danger' : '') + '" title="点击移除" onclick="Diagnosis.toggleSymptom(\'' + id + '\')">' + esc(symptomLabel(id)) + '<i>×</i></button>';
    }).join('') + '</div>';
    h += '<button type="button" class="btn block dx-run" onclick="Diagnosis.run()">开始方证鉴别</button></div>';
    h += '<div class="dx-examples"><span>填入学习示例</span><div>' + P.examples.map(function (x, i) {
      return '<button type="button" onclick="Diagnosis.fillExample(' + i + ')">' + esc(x.name.replace('示例', '')) + '</button>';
    }).join('') + '</div></div>';
    h += redFlagPanel();
    return h;
  }
  function selectorPanel() {
    var h = '<div class="card dx-selector"><div class="card-title">或逐项选择 <span class="small muted">舌脉不知道可不填</span></div>';
    P.categories.forEach(function (c, idx) {
      var ids = Object.keys(P.symptoms).filter(function (id) { return P.symptoms[id].cat === c.id; });
      h += '<details ' + (idx < 2 ? 'open' : '') + '><summary>' + esc(c.name) + '<span>' + ids.length + ' 项</span></summary><div class="dx-chip-wrap">' +
        ids.map(function (id) { return symptomChip(id, gui.selected.indexOf(id) >= 0); }).join('') + '</div></details>';
    });
    return h + '</div>';
  }
  function questionCard(questions) {
    if (!questions || !questions.length) return '';
    return '<div class="dx-questions"><b>下一步最该补充</b>' + questions.map(function (q) {
      return '<button type="button" onclick="Diagnosis.toggleSymptom(\'' + q.id + '\')"><span>＋ ' + esc(q.label) + '</span><small>' + esc(q.q) + '</small></button>';
    }).join('') + '<p>点标签表示“有此项”；没有则可不选。补充后重新鉴别，结果会随矛盾项变化。</p></div>';
  }
  function articleLinks(ids) {
    return (ids || []).slice(0, 3).map(function (id) { return '<a href="#/read/' + id + '">第 ' + id + ' 条</a>'; }).join('');
  }
  function caseLinks(ids) {
    return (ids || []).map(function (id) { var c = E.caseById(id); return c ? '<a href="#/diagnosis/case/' + id + '">' + esc(c.chapter) + '</a>' : ''; }).join('');
  }
  function resultCard(r, index) {
    var p = r.pattern;
    var h = '<section class="dx-result ' + (index === 0 ? 'first' : '') + '"><div class="dx-result-head"><span class="dx-rank">' + (index + 1) + '</span><div class="grow"><div><b>' + esc(p.name) + '</b><span class="dx-level">' + esc(r.level) + '</span></div><small>' + esc(p.six) + ' · 方证候选，不是诊断结论</small></div></div>';
    h += '<p class="dx-pattern-summary">' + esc(p.summary) + '</p>';
    h += '<div class="dx-evidence"><div><b>支持点</b><span>' + E.labels(r.matchedAnchors, P.symptoms).concat(E.labels(r.matchedSupports, P.symptoms)).map(function (x) { return '<em>' + esc(x) + '</em>'; }).join('') + '</span></div>';
    if (r.contradictions.length) h += '<div class="contra"><b>矛盾点</b><span>' + E.labels(r.contradictions, P.symptoms).map(function (x) { return '<em>' + esc(x) + '</em>'; }).join('') + '</span></div>';
    if (r.missingAnchors.length) h += '<div class="missing"><b>仍缺关键信息</b><p>' + esc(E.labels(r.missingAnchors, P.symptoms).join('、')) + '</p></div>';
    h += '</div><div class="dx-links"><span>原文 ' + articleLinks(p.articles) + '</span><span><a href="#/fang/' + p.formulaId + '">方剂详情 ›</a></span></div>';
    if (p.cases && p.cases.length) h += '<div class="dx-case-links"><b>医案</b>' + caseLinks(p.cases) + '</div>';
    if (p.caution) h += '<div class="dx-caution">' + esc(p.caution) + '</div>';
    return h + '</section>';
  }
  function analysisPanel() {
    var a = gui.analysis;
    if (!a) return '';
    if (a.redFlags && a.redFlags.length) {
      return '<div class="dx-emergency"><b>已停止方证排序</b><p>识别到：' + esc(a.redFlags.map(function (id) { return P.redFlags[id].label; }).join('、')) + '。这些表现不适合在 App 中继续套方，请及时联系当地急救或前往急诊。</p><button class="btn ghost" onclick="Diagnosis.clearAll()">清空记录</button></div>';
    }
    if (a.conflicts && a.conflicts.length) {
      return '<div class="dx-conflict"><b>症状信息有冲突</b><p>' + a.conflicts.map(function (pair) { return esc(symptomLabel(pair[0]) + ' 与 ' + symptomLabel(pair[1])); }).join('；') + ' 同时出现。请移除错误标签后重新鉴别。</p></div>';
    }
    if (a.insufficient || !a.results.length) {
      return '<div class="dx-empty"><b>信息不足，暂不排列方证</b><p>只有发热、头痛等单一通用症状时，不能可靠地区分方证。请至少补充寒热、汗、二便、胸腹或舌脉中的另一组信息。</p></div>' + questionCard(a.questions);
    }
    var h = '<div class="dx-analysis-head"><div><b>可解释的方证候选</b><span>已选 ' + a.selected.filter(function (id) { return P.symptoms[id]; }).length + ' 项表现 · 排序不等于概率</span></div><button class="dx-text-btn" onclick="Diagnosis.run()">重新计算</button></div>';
    h += questionCard(a.questions);
    h += a.results.map(resultCard).join('');
    h += '<div class="dx-method-note">规则口径：主证权重高于旁证，矛盾项降序；无核心组合时不强行给方。显示“优先鉴别”仍需四诊合参，不表示应当用药。</div>';
    return h;
  }
  function viewHome() {
    window.SH.renderTopbar('方证辨证', { right: '<a href="#/diagnosis/about" class="dx-top-link">规则</a>' });
    var h = localNav('home');
    h += '<div class="dx-hero"><span>辨</span><div><h2>从症状组合，回到条文方证</h2><p>' + P.patterns.length + ' 个核心方证 · ' + P.cases.length + ' 则古籍医案 · 全程离线</p></div></div>';
    h += notice() + inputPanel() + analysisPanel() + selectorPanel();
    return { html: h, tab: 'diagnosis' };
  }
  function caseMatches(c) {
    var q = gui.caseQ.trim();
    if (gui.caseScope === 'safe' && c.noLoad) return false;
    if (!q) return true;
    var f = E.formulaById(c.formulaId);
    return (c.title + c.book + c.chapter + c.summary + c.lesson + c.excerpt + (f ? f.name : '')).indexOf(q) >= 0;
  }
  function caseRows() {
    var list = P.cases.filter(caseMatches);
    if (!list.length) return '<div class="empty"><b>没有找到医案</b>换个方名或关键词试试</div>';
    return list.map(function (c) {
      var f = E.formulaById(c.formulaId);
      return '<a class="dx-case-row" href="#/diagnosis/case/' + c.id + '"><span class="dx-case-seal">案</span><div class="grow"><div><b>' + esc(c.title) + '</b>' + (c.noLoad ? '<em>急症研读</em>' : '') + '</div><small>' + esc(c.book + ' · ' + c.chapter + ' · ' + (f ? f.name : '')) + '</small><p>' + esc(c.summary) + '</p><span class="dx-case-lesson">' + esc(c.lesson) + '</span></div><i>›</i></a>';
    }).join('');
  }
  function viewCases() {
    top('古籍医案', P.cases.length + ' 则');
    var h = localNav('cases') + '<div class="search-box"><span class="ic">⌕</span><input placeholder="搜方名、症状、书名或鉴别点" value="' + esc(gui.caseQ) + '" oninput="Diagnosis.caseSearch(this.value)"></div>';
    h += '<div class="chips dx-case-filters"><button class="chip ' + (gui.caseScope === 'all' ? 'on' : '') + '" onclick="Diagnosis.setCaseScope(\'all\')">全部 ' + P.cases.length + '</button><button class="chip ' + (gui.caseScope === 'safe' ? 'on' : '') + '" onclick="Diagnosis.setCaseScope(\'safe\')">可载入模拟</button></div>';
    h += '<div class="dx-list-note">摘要据公开古籍整理，不复制现代版权医案；医案展示辨证思路，不证明普遍疗效。</div><div id="dx-case-list">' + caseRows() + '</div>';
    return { html: h, tab: 'diagnosis' };
  }
  function viewCase(id) {
    var c = E.caseById(id);
    if (!c) return viewCases();
    top(c.chapter, '医案');
    var f = E.formulaById(c.formulaId);
    var h = '<article class="dx-case-detail"><div class="dx-case-source">' + esc(c.book) + ' · 公开古籍</div><h2>' + esc(c.title) + '</h2><blockquote>' + esc(c.excerpt) + '</blockquote>';
    h += '<div class="dx-case-tags">' + c.symptoms.map(function (sid) { return '<span>' + esc(symptomLabel(sid)) + '</span>'; }).join('') + '</div>';
    h += '<section><b>案例摘要</b><p>' + esc(c.summary) + '</p></section><section><b>鉴别眼目</b><p>' + esc(c.lesson) + '</p></section>';
    if (c.caution) h += '<div class="dx-caution">' + esc(c.caution) + '</div>';
    h += '<div class="dx-case-actions"><a class="btn ghost" href="#/fang/' + c.formulaId + '">' + esc(f ? f.name : '方剂') + '详情</a>' + (c.noLoad ? '<span>含急症线索，不载入模拟</span>' : '<button class="btn" onclick="Diagnosis.loadCase(\'' + c.id + '\')">用本案症状模拟</button>') + '</div>';
    h += '<div class="dx-related"><b>回到原文</b><span>' + articleLinks(c.articles) + '</span></div><a class="dx-source-link" href="' + esc(c.url) + '" target="_blank" rel="noopener">查看古籍来源 ↗</a></article>';
    return { html: h, tab: 'diagnosis' };
  }
  function viewBooks() {
    top('方证书架', P.books.length + ' 种');
    var h = localNav('books') + '<div class="dx-list-note">前两部用于已收录古籍医案；现代著作作为进阶阅读索引，仅记录书目与用途，不批量复制正文。</div>';
    h += P.books.map(function (b, i) {
      return '<a class="dx-book" href="' + esc(b.url) + '" target="_blank" rel="noopener"><span>' + (i + 1) + '</span><div><em>' + esc(b.type) + '</em><b>' + esc(b.title) + '</b><small>' + esc(b.author) + (b.meta ? ' · ' + b.meta : '') + '</small><p>' + esc(b.usage) + '</p></div><i>↗</i></a>';
    }).join('');
    return { html: h, tab: 'diagnosis' };
  }
  function viewHistory() {
    top('辨证历史', '仅存本机');
    var h = localNav('history');
    if (!gui.history.length) h += '<div class="empty"><b>还没有历史记录</b>完成一次模拟辨证后会保存在本机，最多10条。</div>';
    else {
      h += '<div class="dx-history-actions"><span>最多保留最近10条，不上传服务器</span><button class="dx-text-btn" onclick="Diagnosis.clearHistory()">清空历史</button></div>';
      h += gui.history.map(function (x, i) {
        var d = new Date(x.time), date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
        var tops = (x.top || []).map(function (id) { var p = E.patternById(id); return p ? p.name : ''; }).filter(Boolean).join('、');
        return '<button class="dx-history" onclick="Diagnosis.loadHistory(' + i + ')"><span>' + esc(date) + '</span><b>' + esc(x.text || (x.symptoms || []).map(symptomLabel).join('、')) + '</b><small>' + (x.redFlags && x.redFlags.length ? '危险表现拦截 · 未排序' : esc(tops || '信息不足')) + '</small><i>›</i></button>';
      }).join('');
    }
    return { html: h, tab: 'diagnosis' };
  }
  function viewAbout() {
    top('规则与边界', '可解释');
    var h = '<div class="card"><div class="card-title">系统怎样排序</div><ol class="steps"><li><b>识别</b>　按最长词匹配症状，先识别“无汗、不恶寒”等完整否定词，避免反向误读。</li><li><b>计分</b>　主证权重高于旁证，矛盾项降序；至少命中一项核心表现才进入候选。</li><li><b>鉴别</b>　给出支持点、矛盾点和缺失主证，并从排名靠前的方证中生成最多3个关键追问。</li><li><b>克制</b>　单一发热、头痛等通用症状不强行出方；不显示百分比、不输出疾病名称或“应服某方”。</li></ol></div>';
    h += '<div class="card"><div class="card-title">首版覆盖</div><p class="small muted">35个核心方证、17则古籍医案、8种方证书目。规则以应用内398条原文及方证关系为底本；未覆盖的方证、合病、复杂兼夹和现代疾病诊断不会被推断。</p></div>';
    h += notice() + '<div class="card" style="border-color:rgba(156,47,36,.28)"><div class="card-title">重要安全边界</div><p class="small muted">本模块不是医疗器械，也不能替代执业医师。真实不适需结合病程、体检和必要检查。含附子、麻黄、细辛、吴茱萸及攻下、逐瘀等方只用于经典阅读；不依据本模块自行抓药、加减、停药或延误就医。孕期、儿童、高龄、多病共存及正在用药者尤其需要面诊。</p></div>';
    return { html: h, tab: 'diagnosis' };
  }
  function view(parts) {
    var sub = parts[1] || '';
    if (sub === 'cases') return viewCases();
    if (sub === 'case') return viewCase(parts[2]);
    if (sub === 'books') return viewBooks();
    if (sub === 'history') return viewHistory();
    if (sub === 'about') return viewAbout();
    return viewHome();
  }
  function rerender() {
    var y = window.scrollY, r = window.SH.route(), v = view(r.parts);
    document.getElementById('view').innerHTML = v.html;
    window.SH.afterRoute(v); window.scrollTo(0, y);
  }
  function pushHistory(a) {
    if (!a || (!a.selected.length && !a.redFlags.length)) return;
    gui.history.unshift({ time: Date.now(), text: gui.text.trim(), symptoms: gui.selected.slice(), redFlags: (a.redFlags || []).slice(), top: (a.results || []).slice(0, 3).map(function (r) { return r.pattern.id; }) });
    gui.history = gui.history.slice(0, 10); saveHistory();
  }

  window.Diagnosis = {
    view: view, rerender: rerender,
    stats: function () { return { patterns: P.patterns.length, cases: P.cases.length, history: gui.history.length }; },
    setText: function (v) { gui.text = v; },
    fillExample: function (i) { var x = P.examples[i]; if (!x) return; gui.text = x.text; gui.selected = []; gui.analysis = null; rerender(); window.scrollTo(0, 0); },
    toggleSymptom: function (id) {
      if (!P.symptoms[id] && !P.redFlags[id]) return;
      var i = gui.selected.indexOf(id);
      if (i >= 0) gui.selected.splice(i, 1); else gui.selected.push(id);
      gui.analysis = null; rerender();
    },
    run: function () {
      gui.text = String(gui.text || '').trim();
      var a = E.analyze(gui.text, gui.selected);
      gui.selected = uniq(a.selected.concat(a.redFlags || [])); gui.analysis = a;
      pushHistory(a); rerender();
      setTimeout(function () { var el = document.querySelector('.dx-analysis-head,.dx-emergency,.dx-empty,.dx-conflict'); if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 30);
    },
    clearAll: function () { gui.text = ''; gui.selected = []; gui.analysis = null; rerender(); window.scrollTo(0, 0); },
    caseSearch: function (v) { gui.caseQ = v; var el = document.getElementById('dx-case-list'); if (el) el.innerHTML = caseRows(); },
    setCaseScope: function (v) { gui.caseScope = v; rerender(); },
    loadCase: function (id) {
      var c = E.caseById(id); if (!c || c.noLoad) return;
      gui.text = ''; gui.selected = c.symptoms.slice(); gui.analysis = E.analyze('', gui.selected);
      gui.selected = uniq(gui.analysis.selected.concat(gui.analysis.redFlags || []));
      location.hash = '#/diagnosis';
    },
    loadHistory: function (i) {
      var x = gui.history[i]; if (!x) return;
      gui.text = x.text || ''; gui.selected = (x.symptoms || []).slice(); gui.analysis = E.analyze(gui.text, gui.selected);
      gui.selected = uniq(gui.analysis.selected.concat(gui.analysis.redFlags || [])); location.hash = '#/diagnosis';
    },
    clearHistory: function () { if (window.confirm('确定清空本机的辨证历史吗？')) { gui.history = []; saveHistory(); rerender(); } }
  };
})();
