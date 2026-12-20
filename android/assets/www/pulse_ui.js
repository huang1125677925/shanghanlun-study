/* 脉诊学习：离线知识、条文联动与自测。数据由 build/build_pulse.py 生成。 */
(function () {
  'use strict';
  var P = window.PULSE_DATA;
  var D = window.DATA;
  var ART = {};
  D.articles.forEach(function (a) { ART[a.id] = a; });
  var BY = {};
  P.pulses.forEach(function (p) { BY[p.id] = p; });
  var CAT = {};
  P.categories.forEach(function (c) { CAT[c.id] = c; });
  var ART_PULSE = P.articlePulses || {};
  if (!P.articlePulses) {
    P.pulses.forEach(function (p) {
      p.arts.forEach(function (id) {
        if (!ART_PULSE[id]) ART_PULSE[id] = [];
        if (ART_PULSE[id].indexOf(p.id) < 0) ART_PULSE[id].push(p.id);
      });
    });
  }
  var gui = { cat: 'all', scope: 'all', q: '', artPulse: 'all', artSec: 'all', artQ: '', quiz: null };

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function S() { return window.SH.getS(); }
  function ps() {
    if (!S().pulse) S().pulse = { learn: {}, learnAt: {}, fav: {}, notes: {}, quiz: { total: 0, correct: 0, history: [] } };
    ['learn', 'learnAt', 'fav', 'notes'].forEach(function (k) { if (!S().pulse[k]) S().pulse[k] = {}; });
    if (!S().pulse.quiz) S().pulse.quiz = { total: 0, correct: 0, history: [] };
    return S().pulse;
  }
  function top(title, right) { window.SH.renderTopbar(title, { back: '#/pulse', right: right || '脉诊' }); }
  function pill(p) { return '<a class="pulse-pill" href="#/pulse/pulse/' + p.id + '">' + esc(p.name) + '</a>'; }
  function learnKey(kind, id) { return (kind === 'method' ? 'm:' : 'p:') + id; }
  function stats() {
    var learned = 0, mastered = 0, favs = 0, methods = 0;
    P.pulses.forEach(function (p) {
      var v = ps().learn[learnKey('pulse', p.id)] || 0;
      if (v) learned++;
      if (v === 2) mastered++;
      if (ps().fav[p.id]) favs++;
    });
    P.methods.forEach(function (m) { if (ps().learn[learnKey('method', m.id)]) methods++; });
    return { learned: learned, mastered: mastered, favs: favs, methods: methods };
  }
  function notice() { return '<div class="pulse-notice"><b>学习边界</b>' + esc(P.notice) + '</div>'; }
  function articleLink(id, extra) {
    var a = ART[id];
    return '<a class="pulse-art ' + (extra || '') + '" href="#/read/' + id + '"><span class="pulse-art-no">' + id + '</span><span>' + esc(a.text) + '</span><b>›</b></a>';
  }
  function articleCard(id) {
    var ids = ART_PULSE[id] || [];
    if (!ids.length) return '';
    var h = '<div class="card pulse-article-card"><div class="card-title">脉诊联动 <span class="small muted">原文 → 脉象</span></div>';
    var names = ids.map(function (pid) { return BY[pid].name; });
    h += '<div class="small muted">本条原文明确提到 <b class="pulse-identified">' + esc(names.join('、')) + '</b>。相兼脉按单脉分别拆读，可逐一点入对照；脉象是条文证据之一，请与症状、病程及治疗经过合读。</div>';
    h += '<div class="pulse-pills">' + ids.map(function (pid) { return pill(BY[pid]); }).join('') + '</div>';
    h += '<a class="text-link" onclick="Pulse.openArticlesFor(\'' + ids[0] + '\')" href="#/pulse/articles?pulse=' + ids[0] + '">查看「' + esc(BY[ids[0]].name) + '」相关脉证原文 →</a></div>';
    return h;
  }
  function searchResults(q) {
    var pulses = P.pulses.filter(function (p) {
      return (p.name + p.py + p.feature + p.main + p.mechanism + p.skill + CAT[p.cat].name).indexOf(q) >= 0;
    }).slice(0, 6);
    var methods = P.methods.filter(function (m) { return (m.title + m.sub + m.points.join('')).indexOf(q) >= 0; }).slice(0, 3);
    if (!pulses.length && !methods.length) return '';
    var h = '<div class="section-title">脉诊学习</div><div class="pulse-list">';
    h += pulses.map(function (p) { return '<a class="pulse-row" href="#/pulse/pulse/' + p.id + '"><span class="pulse-glyph" style="--pulse-color:' + CAT[p.cat].color + '">' + esc(p.name.slice(0, 1)) + '</span><div><div class="pulse-row-title"><b>' + esc(p.name) + '</b><small>' + esc(CAT[p.cat].name) + '</small></div><p>' + esc(p.feature) + '</p><span class="pulse-row-bottom"><em>' + p.arts.length + ' 条直接关联</em></span></div></a>'; }).join('');
    h += methods.map(function (m) { return '<a class="pulse-row" href="#/pulse/method/' + m.id + '"><span class="pulse-glyph">法</span><div><div class="pulse-row-title"><b>' + esc(m.title) + '</b><small>诊脉方法</small></div><p>' + esc(m.sub) + '</p></div></a>'; }).join('');
    return h + '</div>';
  }

  function learnButtons(kind, id) {
    var v = ps().learn[learnKey(kind, id)] || 0;
    return '<div class="seg">' + [0, 1, 2].map(function (n) {
      return '<button class="' + (v === n ? 'on' : '') + '" onclick="Pulse.mark(\'' + kind + '\',\'' + id + '\',' + n + ')">' + ['未学', '在学', '已掌握'][n] + '</button>';
    }).join('') + '</div>';
  }

  function viewHome() {
    window.SH.renderTopbar('脉诊学习', { right: '28 脉' });
    var st = stats();
    var next = P.pulses.filter(function (p) { return (ps().learn[learnKey('pulse', p.id)] || 0) !== 2; })[0] || P.pulses[0];
    var h = '<div class="hero pulse-hero"><div class="hero-kicker">指下知常 · 脉证合参</div><h2>从八要素，读懂二十八脉</h2><p>先学规范操作，再辨脉位、至数、节律与力度，最后回到《伤寒论》的具体语境。</p>';
    h += '<div class="pulse-home-stats"><a href="#/pulse/pulses"><b>' + st.learned + '<small>/28</small></b><span>已学脉象</span></a><a href="#/pulse/methods"><b>' + st.methods + '<small>/6</small></b><span>诊脉方法</span></a><a href="#/pulse/articles"><b>' + P.articleIds.length + '</b><span>脉证原文</span></a></div></div>';
    h += '<a class="pulse-continue" href="#/pulse/pulse/' + next.id + '"><span class="pulse-round">' + esc(next.name.slice(0, 1)) + '</span><span><small>继续学习</small><b>' + esc(next.name) + '</b><em>' + esc(next.feature) + '</em></span><i>›</i></a>';
    var entries = [
      ['#/pulse/methods', '法', '诊脉方法', '体位布指 · 举按寻 · 五十动', '6 讲'],
      ['#/pulse/pulses', '脉', '二十八脉', '指下特征 · 主病 · 学习技巧', '28 脉'],
      ['#/pulse/compare', '辨', '类脉鉴别', '浮沉迟数 · 促结代 · 弦紧', P.compares.length + ' 组'],
      ['#/pulse/six', '经', '六经与相兼脉', '六经脉证 · 浮紧 · 微细 · 结代', '双向联动'],
      ['#/pulse/articles', '文', '条文脉证', '检索150条含脉原文及分部脉', '150 条'],
      ['#/pulse/quiz', '测', '脉诊自测', '脉名 · 要素 · 原文 · 操作', '10 题']
    ];
    h += '<div class="section-title">体系化学习</div><div class="pulse-grid">' + entries.map(function (x) {
      return '<a class="pulse-entry" href="' + x[0] + '"><span>' + x[1] + '</span><div><b>' + x[2] + '</b><small>' + x[3] + '</small></div><em>' + x[4] + '</em></a>';
    }).join('') + '</div>';
    h += '<div class="card"><div class="card-title">先抓八个指下要素</div><p class="small muted">不要先背病名再套脉象。先描述，再命名；先单脉，再相兼脉。</p><div class="pulse-elements">' + P.elements.map(function (e) {
      return '<div><b>' + esc(e.name) + '</b><span>' + esc(e.desc) + '</span></div>';
    }).join('') + '</div></div>';
    h += notice();
    return { html: h, tab: 'pulse' };
  }

  function viewMethods() {
    top('诊脉方法', '6 讲');
    var h = '<div class="pulse-lead"><b>规范操作，比背脉诀更早一步</b><p>操作要点参照现行 GB/T 40665.4—2021《中医四诊操作规范 第4部分：切诊》，结合经典学习重新编排。</p></div>';
    h += '<div class="pulse-method-list">' + P.methods.map(function (m, i) {
      var done = ps().learn[learnKey('method', m.id)] || 0;
      return '<a class="pulse-method" href="#/pulse/method/' + m.id + '"><span class="pulse-method-no">' + (i + 1) + '</span><div><b>' + esc(m.title) + '</b><p>' + esc(m.sub) + '</p><small>' + m.points.length + ' 个操作要点' + (done ? ' · ' + (done === 2 ? '已掌握' : '在学') : '') + '</small></div><i>›</i></a>';
    }).join('') + '</div>';
    h += '<div class="card"><div class="card-title">推荐练习顺序</div><ol class="pulse-steps"><li>先排干扰、正体位</li><li>高骨定关、三指布指</li><li>举按寻与总按单按</li><li>平息计时、体察五十动</li><li>八要素记录</li><li>回到条文，脉证合参</li></ol></div>';
    h += notice();
    return { html: h, tab: 'pulse' };
  }
  function viewMethod(id) {
    var m = P.methods.filter(function (x) { return x.id === id; })[0];
    if (!m) return viewMethods();
    top(m.title, '方法');
    var idx = P.methods.indexOf(m);
    var h = '<div class="pulse-detail-head"><span class="pulse-big">法</span><div><small>诊脉方法 · 第 ' + (idx + 1) + ' 讲</small><h2>' + esc(m.title) + '</h2><p>' + esc(m.sub) + '</p></div></div>';
    h += '<div class="card"><div class="card-title">操作要点</div><ol class="pulse-point-list">' + m.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></div>';
    h += '<div class="pulse-practice"><b>本节练习</b><p>' + esc(m.practice) + '</p></div>';
    if (m.arts.length) {
      h += '<div class="card"><div class="card-title">回到《伤寒论》</div><div class="pulse-art-list">' + m.arts.map(function (id) { return articleLink(id); }).join('') + '</div></div>';
    }
    h += '<div class="card"><div class="card-title">学习状态</div>' + learnButtons('method', m.id) + '</div>';
    h += '<div class="pn">' + (idx > 0 ? '<a href="#/pulse/method/' + P.methods[idx - 1].id + '"><span>上一讲</span>' + esc(P.methods[idx - 1].title) + '</a>' : '<span></span>') + (idx < P.methods.length - 1 ? '<a href="#/pulse/method/' + P.methods[idx + 1].id + '"><span>下一讲</span>' + esc(P.methods[idx + 1].title) + '</a>' : '') + '</div>';
    return { html: h, tab: 'pulse' };
  }

  function pulseMatches(p) {
    if (gui.cat !== 'all' && p.cat !== gui.cat) return false;
    var v = ps().learn[learnKey('pulse', p.id)] || 0;
    if (gui.scope === 'learn' && v !== 1) return false;
    if (gui.scope === 'mastered' && v !== 2) return false;
    if (gui.scope === 'fav' && !ps().fav[p.id]) return false;
    if (gui.q) {
      var hay = p.name + p.py + p.feature + p.main + p.mechanism + p.skill + CAT[p.cat].name;
      if (hay.indexOf(gui.q) < 0) return false;
    }
    return true;
  }
  function pulseRows() {
    var list = P.pulses.filter(pulseMatches);
    if (!list.length) return '<div class="empty"><b>没有找到脉象</b>换个关键词或筛选条件试试</div>';
    return list.map(function (p) {
      var v = ps().learn[learnKey('pulse', p.id)] || 0;
      return '<a class="pulse-row" href="#/pulse/pulse/' + p.id + '"><span class="pulse-glyph" style="--pulse-color:' + CAT[p.cat].color + '">' + esc(p.name.slice(0, 1)) + '</span><div><div class="pulse-row-title"><b>' + esc(p.name) + '</b><small>' + esc(p.py) + ' · ' + esc(CAT[p.cat].name) + '</small>' + (ps().fav[p.id] ? '<i>★</i>' : '') + '</div><p>' + esc(p.feature) + '</p><span class="pulse-row-bottom"><em>' + p.arts.length + ' 条直接关联</em>' + (v ? '<i class="st s' + v + '">' + (v === 2 ? '已掌握' : '在学') + '</i>' : '<i>未学</i>') + '</span></div></a>';
    }).join('');
  }
  function viewPulses(q) {
    if (q && q.scope) gui.scope = q.scope;
    top('二十八脉', '6 类 · 28 脉');
    var h = '<div class="search-box"><span class="ic">⌕</span><input id="pulse-search" placeholder="搜索脉名、特征、主病…" value="' + esc(gui.q) + '" oninput="Pulse.search(this.value)"><span class="small muted" onclick="Pulse.clearSearch()">清除</span></div>';
    h += '<div class="chips scroll"><button class="chip ' + (gui.cat === 'all' ? 'on' : '') + '" onclick="Pulse.setCat(\'all\')">全部 28</button>' + P.categories.map(function (c) {
      return '<button class="chip ' + (gui.cat === c.id ? 'on' : '') + '" onclick="Pulse.setCat(\'' + c.id + '\')">' + esc(c.name) + ' ' + c.pulses.length + '</button>';
    }).join('') + '</div>';
    h += '<div class="chips">' + [['all', '全部'], ['learn', '在学'], ['mastered', '已掌握'], ['fav', '★ 收藏']].map(function (x) {
      return '<button class="chip red ' + (gui.scope === x[0] ? 'on' : '') + '" onclick="Pulse.setScope(\'' + x[0] + '\')">' + x[1] + '</button>';
    }).join('') + '</div>';
    if (gui.cat !== 'all') h += '<div class="pulse-cat-note">' + esc(CAT[gui.cat].desc) + '</div>';
    h += '<div id="pulse-count" class="small muted pulse-count">' + P.pulses.filter(pulseMatches).length + ' 脉</div><div id="pulse-list" class="pulse-list">' + pulseRows() + '</div>';
    h += '<div class="card"><div class="card-title">没有直接条文，也要如实标注</div><p class="small muted">濡、散、革、伏、牢、长等脉名在当前398条中没有充分直接出现，仍纳入完整28脉学习；其详情不会虚构《伤寒论》引用。</p></div>';
    return { html: h, tab: 'pulse' };
  }
  function viewPulse(id) {
    var p = BY[id];
    if (!p) return viewPulses();
    top(p.name, CAT[p.cat].name);
    var idx = P.pulses.indexOf(p);
    var h = '<div class="pulse-detail-head"><span class="pulse-big" style="--pulse-color:' + CAT[p.cat].color + '">' + esc(p.name.slice(0, 1)) + '</span><div><small>' + esc(CAT[p.cat].name) + ' · ' + esc(p.py) + '</small><h2>' + esc(p.name) + '</h2><p>' + esc(p.feature) + '</p></div></div>';
    h += '<div class="pulse-actions"><button class="btn sm ghost" onclick="Pulse.fav(\'' + p.id + '\')">' + (ps().fav[p.id] ? '★ 已收藏' : '☆ 收藏') + '</button><a class="btn sm" onclick="Pulse.openArticlesFor(\'' + p.id + '\')" href="#/pulse/articles?pulse=' + p.id + '">条文联动 ' + p.arts.length + '</a></div>';
    h += '<div class="card"><div class="card-title">指下要素</div><div class="pulse-element-grid">' + Object.keys(p.els).map(function (k) {
      return '<div><span>' + esc(k) + '</span><b>' + esc(p.els[k]) + '</b></div>';
    }).join('') + '</div></div>';
    h += '<div class="card pulse-knowledge"><div><b>主病学习</b><p>' + esc(p.main) + '</p></div><div><b>机理理解</b><p>' + esc(p.mechanism) + '</p></div><div><b>诊察技巧</b><p>' + esc(p.skill) + '</p></div></div>';
    h += '<div class="card"><div class="card-title">类脉鉴别</div><div class="pulse-pills">' + p.compare.map(function (pid) { return pill(BY[pid]); }).join('') + '</div><a class="text-link" href="#/pulse/compare">进入类脉对照，比较共同点和差异 →</a></div>';
    h += '<div class="card"><div class="card-title">《伤寒论》直接关联 <span class="small muted">' + p.arts.length + ' 条</span></div>';
    if (p.arts.length) {
      h += '<div class="small muted">以下为原文明确提到本脉的条文；相兼脉如“浮紧”会同时计入浮与紧，但仍须结合症状与治疗经过合读。</div><div class="pulse-art-list">' + p.arts.slice(0, 8).map(function (id) { return articleLink(id); }).join('') + '</div>';
      if (p.arts.length > 8) h += '<a class="text-link" onclick="Pulse.openArticlesFor(\'' + p.id + '\')" href="#/pulse/articles?pulse=' + p.id + '">展开全部 ' + p.arts.length + ' 条 →</a>';
    } else {
      h += '<div class="pulse-no-article">本脉名未直接见于当前398条原文。请通过类脉鉴别和八要素继续学习，不以其他条文冒充直接引用。</div>';
    }
    h += '</div>';
    h += '<div class="card"><div class="card-title">学习状态</div>' + learnButtons('pulse', p.id) + '</div>';
    h += '<div class="card"><div class="card-title">我的脉象笔记</div><textarea class="note-area" id="pulse-note" placeholder="记录指下感受、鉴别要点或条文疑问…（自动保存）" oninput="Pulse.saveNote(\'' + p.id + '\',this.value)">' + esc(ps().notes[p.id] || '') + '</textarea></div>';
    h += '<div class="pn">' + (idx > 0 ? '<a href="#/pulse/pulse/' + P.pulses[idx - 1].id + '"><span>上一脉</span>' + esc(P.pulses[idx - 1].name) + '</a>' : '<span></span>') + (idx < P.pulses.length - 1 ? '<a href="#/pulse/pulse/' + P.pulses[idx + 1].id + '"><span>下一脉</span>' + esc(P.pulses[idx + 1].name) + '</a>' : '') + '</div>';
    h += notice();
    return { html: h, tab: 'pulse' };
  }

  function viewCompare() {
    top('类脉鉴别', P.compares.length + ' 组');
    var h = '<div class="pulse-lead"><b>先找共同要素，再找分水岭</b><p>每组都从指下特征出发，并用原文提醒“同脉不同证、同证不同脉”。</p></div>';
    h += P.compares.map(function (c, i) {
      var a = BY[c.a], b = BY[c.b];
      return '<div class="pulse-compare-card"><div class="pulse-compare-title"><span>' + (i + 1) + '</span><b>' + esc(c.title) + '</b></div><div class="pulse-compare-cols"><a href="#/pulse/pulse/' + a.id + '"><b>' + esc(a.name) + '</b><p>' + esc(a.feature) + '</p></a><a href="#/pulse/pulse/' + b.id + '"><b>' + esc(b.name) + '</b><p>' + esc(b.feature) + '</p></a></div><div class="pulse-compare-focus">' + esc(c.focus) + '</div>' + (c.arts.length ? '<div class="pulse-pills compact">' + c.arts.map(function (id) { return '<a class="pulse-pill" href="#/read/' + id + '">第' + id + '条</a>'; }).join('') + '</div>' : '') + '</div>';
    }).join('');
    h += notice();
    return { html: h, tab: 'pulse' };
  }
  function viewSix() {
    top('六经与相兼脉', '脉证合参');
    var h = '<div class="pulse-lead"><b>相兼脉不是两个标签的简单相加</b><p>先拆解单脉要素，再把脉、症、病程和治疗经过放回同一条原文。</p></div>';
    h += '<div class="section-title">六经脉证</div>' + P.six.map(function (s) {
      return '<div class="pulse-six-card"><div class="pulse-six-title"><b>' + esc(s.name) + '</b><span>' + esc(s.sub) + '</span></div><p>' + esc(s.read) + '</p><div class="pulse-pills">' + s.pulses.map(function (id) { return pill(BY[id]); }).join('') + '</div><div class="pulse-pills compact">' + s.arts.map(function (id) { return '<a class="pulse-pill" href="#/read/' + id + '">第' + id + '条</a>'; }).join('') + '</div></div>';
    }).join('');
    h += '<div class="section-title">十二组相兼脉</div><div class="pulse-compounds">' + P.compounds.map(function (c) {
      return '<details class="pulse-compound"><summary><b>' + esc(c.name) + '</b><span>' + c.arts.length + ' 条原文</span></summary><div class="pulse-pills">' + c.pulses.map(function (id) { return pill(BY[id]); }).join('') + '</div><p>' + esc(c.read) + '</p>' + c.arts.map(function (id) { return articleLink(id); }).join('') + '</details>';
    }).join('') + '</div>';
    h += notice();
    return { html: h, tab: 'pulse' };
  }

  function filteredArticles() {
    return P.articleIds.filter(function (id) {
      var a = ART[id];
      if (gui.artSec !== 'all' && a.sec !== parseInt(gui.artSec, 10)) return false;
      if (gui.artPulse !== 'all' && (!BY[gui.artPulse] || BY[gui.artPulse].arts.indexOf(id) < 0)) return false;
      if (gui.artQ) {
        var names = (ART_PULSE[id] || []).map(function (pid) { return BY[pid].name; }).join('');
        if ((a.id + a.text + names).indexOf(gui.artQ) < 0) return false;
      }
      return true;
    });
  }
  function articleRows() {
    var list = filteredArticles();
    if (!list.length) return '<div class="empty"><b>没有匹配原文</b>可清除脉象或篇章筛选后重试</div>';
    return list.map(function (id) {
      var a = ART[id], matches = ART_PULSE[id] || [];
      return '<div class="pulse-index-row"><a href="#/read/' + id + '"><span class="pulse-art-no">' + id + '</span><p>' + esc(a.text) + '</p><small>' + esc(D.sections[a.sec].short) + '</small></a>' + (matches.length ? '<div class="pulse-pills compact">' + matches.slice(0, 8).map(function (pid) { return pill(BY[pid]); }).join('') + '</div>' : '<div class="small muted">含“脉”字但未识别到 28 脉具体脉名</div>') + '</div>';
    }).join('');
  }
  function viewArticles(q) {
    top('条文脉证', '150 条');
    if (q && q.pulse && BY[q.pulse]) { gui.artPulse = q.pulse; gui.artQ = ''; }
    var h = '<div class="pulse-lead"><b>从“脉”字进入完整语境</b><p>覆盖当前398条中150条含“脉”原文；按条文语境识别全部单脉与相兼脉（如“脉浮紧”同时标出浮、紧），并排除否定句、校注异文及“短气”“经脉动惕”等非脉名用字。</p></div>';
    h += '<div class="search-box"><span class="ic">⌕</span><input id="pulse-art-search" placeholder="搜索原文、条号或脉名…" value="' + esc(gui.artQ) + '" oninput="Pulse.searchArticles(this.value)"><span class="small muted" onclick="Pulse.clearArticleSearch()">清除</span></div>';
    h += '<div class="chips scroll"><button class="chip ' + (gui.artSec === 'all' ? 'on' : '') + '" onclick="Pulse.setArtSec(\'all\')">全部篇章</button>' + D.sections.map(function (s) { return '<button class="chip ' + (gui.artSec === String(s.idx) ? 'on' : '') + '" onclick="Pulse.setArtSec(\'' + s.idx + '\')">' + esc(s.short) + '</button>'; }).join('') + '</div>';
    h += '<div class="chips scroll"><button class="chip red ' + (gui.artPulse === 'all' ? 'on' : '') + '" onclick="Pulse.setArtPulse(\'all\')">全部脉证</button>' + P.pulses.filter(function (p) { return p.arts.length; }).map(function (p) { return '<button class="chip red ' + (gui.artPulse === p.id ? 'on' : '') + '" onclick="Pulse.setArtPulse(\'' + p.id + '\')">' + esc(p.name) + ' ' + p.arts.length + '</button>'; }).join('') + '</div>';
    h += '<div class="small muted pulse-count" id="pulse-art-count">当前 ' + filteredArticles().length + ' 条</div><div id="pulse-art-list">' + articleRows() + '</div>';
    return { html: h, tab: 'pulse' };
  }

  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function question(prompt, correct, distractors, ex, art, link) {
    return { q: prompt, opts: shuffle([correct].concat(shuffle(distractors.filter(function (x) { return x !== correct; })).slice(0, 3))), answer: correct, ex: ex, art: art || 0, link: link || '' };
  }
  function makeQuiz() {
    var bank = [], names = P.pulses.map(function (p) { return p.name; });
    P.pulses.forEach(function (p) {
      bank.push(question('指下特征为“' + p.feature + '”，最符合哪一脉？', p.name, names, p.feature + ' 主病学习：' + p.main, p.arts[0], '#/pulse/pulse/' + p.id));
      bank.push(question('“' + p.name + '”按本模块分类属于哪一类？', CAT[p.cat].name, P.categories.map(function (c) { return c.name; }), CAT[p.cat].desc, 0, '#/pulse/pulse/' + p.id));
      if (p.arts.length) {
        var exact = p.arts.filter(function (id) { return (ART_PULSE[id] || []).length === 1; })[0];
        if (exact) {
          var a = ART[exact];
          bank.push(question('《伤寒论》第' + a.id + '条：“' + a.text + '” 本条原文明确提到哪一脉？', p.name, names, '条文须整体合读。' + p.name + '：' + p.feature, a.id, '#/pulse/pulse/' + p.id));
        }
      }
    });
    bank.push(question('寸口布指时，应以何处定关？', '掌后高骨内侧', ['腕横纹中点', '肘横纹', '掌指关节'], '以桡骨茎突内侧定关，关前为寸，关后为尺。', 128, '#/pulse/method/fingers'));
    bank.push(question('“举、按、寻”中的“寻”主要指什么？', '调节指力并推寻最明显的脉动特征', ['只数脉搏次数', '只诊寸部', '让患者移动手腕'], '寻是由轻到重、由重到轻并左右推寻，不 equivalent 于单纯重按。'.replace('不 equivalent 于', '不等同于'), 0, '#/pulse/method/lift'));
    bank.push(question('促、结、代三脉鉴别，最关键的一组要素是什么？', '至数快慢及歇止是否有规律', ['只看脉位浮沉', '只看脉体长短', '只看左右手'], '促为数中不规则歇止，结为缓中不规则歇止，代为止有定数。', 178, '#/pulse/compare'));
    bank.push(question('为何诊脉不能只看十几秒就下结论？', '需体察五十动并复核至数、节律和强弱', ['脉名每十秒变化一次', '只需观察寸部', '重按越久越准确'], '规范操作重视足够时间，每手可不少于1分钟；异常节律更需延长观察。', 177, '#/pulse/method/timing'));
    bank.push(question('学习《伤寒论》脉证，最恰当的方法是什么？', '脉象与症状、病程、治疗经过合参', ['见浮脉一律发汗', '见迟脉一律温阳', '只背脉名即可选方'], '同一脉名可见于不同病机，同一证候也可见不同脉。', 208, '#/pulse/method/correlate'));
    return { qs: shuffle(bank).slice(0, 10), i: 0, score: 0, answers: [], finished: false };
  }
  function viewQuiz() {
    top('脉诊自测', '10 题');
    var st = ps().quiz;
    var pct = st.total ? Math.round(st.correct * 100 / st.total) : 0;
    var h = '<div class="pulse-quiz-hero"><span>测</span><h2>脉诊自测</h2><p>脉名识别、八要素、操作规范与《伤寒论》原文混合出题，每次10题。</p><button class="btn primary" onclick="Pulse.startQuiz()">开始自测</button></div>';
    h += '<div class="pulse-quiz-stats"><div><b>' + st.total + '</b><span>累计答题</span></div><div><b>' + st.correct + '</b><span>累计答对</span></div><div><b>' + pct + '%</b><span>正确率</span></div></div>';
    if (st.history.length) {
      h += '<div class="card"><div class="card-title">最近成绩</div>' + st.history.slice(0, 5).map(function (r) { return '<div class="pulse-score-row"><span>' + esc(r.date) + '</span><b>' + r.score + ' / ' + r.total + '</b><em>' + Math.round(r.score * 100 / r.total) + '%</em></div>'; }).join('') + '</div>';
    }
    h += '<div class="card"><div class="card-title">自测建议</div><p class="small muted">答错后先看“为什么”，再进入脉象详情或条文；不要用本自测评估真实患者的健康状况。</p></div>';
    return { html: h, tab: 'pulse' };
  }
  function viewQuizRun() {
    top('脉诊自测', '答题');
    if (!gui.quiz) gui.quiz = makeQuiz();
    var z = gui.quiz;
    if (z.finished) {
      var h = '<div class="pulse-result"><span>' + Math.round(z.score * 100 / z.qs.length) + '</span><small>分</small><h2>' + z.score + ' / ' + z.qs.length + ' 题正确</h2><p>' + (z.score >= 9 ? '掌握较好，可继续挑战相兼脉与条文。' : z.score >= 6 ? '基础已建立，建议回看错题中的类脉鉴别。' : '先复习八要素和28脉指下特征，再测一次。') + '</p><button class="btn primary" onclick="Pulse.startQuiz()">再测一次</button><a class="btn" href="#/pulse/pulses">回到二十八脉</a></div>';
      h += '<div class="section-title">错题回看</div>';
      var wrong = z.answers.filter(function (x) { return !x.ok; });
      h += wrong.length ? wrong.map(function (x) { var q = z.qs[x.i]; return '<div class="card"><b>' + esc(q.q) + '</b><p class="small muted">正确答案：' + esc(q.answer) + '</p><p>' + esc(q.ex) + '</p>' + (q.art ? '<a class="text-link" href="#/read/' + q.art + '">读第' + q.art + '条原文 →</a>' : '') + '</div>'; }).join('') : '<div class="card">本次全部答对。</div>';
      return { html: h, tab: 'pulse' };
    }
    var q = z.qs[z.i], ans = z.answers.filter(function (x) { return x.i === z.i; })[0];
    var h = '<div class="quiz-progress"><span>' + (z.i + 1) + ' / ' + z.qs.length + '</span><div><i style="width:' + ((z.i + (ans ? 1 : 0)) * 100 / z.qs.length) + '%"></i></div><b>' + z.score + ' 对</b></div>';
    h += '<div class="card pulse-question"><div class="card-title">' + esc(q.q) + '</div><div class="pulse-options">' + q.opts.map(function (o) {
      var cls = '';
      if (ans) cls = o === q.answer ? ' correct' : (o === ans.choice ? ' wrong' : ' disabled');
      return '<button class="' + cls + '" ' + (ans ? 'disabled' : 'onclick="Pulse.choose(\'' + esc(o).replace(/'/g, "\\'") + '\')"') + '>' + esc(o) + '</button>';
    }).join('') + '</div>';
    if (ans) {
      h += '<div class="pulse-explain ' + (ans.ok ? 'ok' : 'no') + '"><b>' + (ans.ok ? '回答正确' : '正确答案：' + esc(q.answer)) + '</b><p>' + esc(q.ex) + '</p>' + (q.art ? '<a class="text-link" href="#/read/' + q.art + '">读第' + q.art + '条原文 →</a>' : '') + (q.link ? '<a class="text-link" href="' + q.link + '">复习对应知识 →</a>' : '') + '</div><button class="btn primary wide" onclick="Pulse.nextQuestion()">' + (z.i === z.qs.length - 1 ? '查看成绩' : '下一题') + '</button>';
    }
    h += '</div>';
    return { html: h, tab: 'pulse' };
  }

  function view(parts, q) {
    var sub = parts[1] || '';
    if (sub === 'methods') return viewMethods();
    if (sub === 'method') return viewMethod(parts[2]);
    if (sub === 'pulses') return viewPulses(q || {});
    if (sub === 'pulse') return viewPulse(parts[2]);
    if (sub === 'compare') return viewCompare();
    if (sub === 'six') return viewSix();
    if (sub === 'articles') return viewArticles(q || {});
    if (sub === 'quiz' && parts[2] === 'run') return viewQuizRun();
    if (sub === 'quiz') return viewQuiz();
    return viewHome();
  }
  function rerender() {
    var y = window.scrollY;
    var r = window.SH.route();
    var v = view(r.parts, r.q);
    document.getElementById('view').innerHTML = v.html;
    window.SH.afterRoute(v);
    window.scrollTo(0, y);
  }
  function refreshList() {
    var el = document.getElementById('pulse-list');
    if (el) el.innerHTML = pulseRows();
    var c = document.getElementById('pulse-count');
    if (c) c.textContent = P.pulses.filter(pulseMatches).length + ' 脉';
  }
  function refreshArticles() {
    var el = document.getElementById('pulse-art-list');
    if (el) el.innerHTML = articleRows();
    var c = document.getElementById('pulse-art-count');
    if (c) c.textContent = '当前 ' + filteredArticles().length + ' 条';
  }

  window.Pulse = {
    view: view,
    articleCard: articleCard,
    searchResults: searchResults,
    stats: stats,
    rerender: rerender,
    mark: function (kind, id, v) { var st = ps(), key = learnKey(kind, id), d = new Date(), day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); st.learn[key] = v; if (v > 0 && st.learnAt[key] !== day) { window.SH.hitToday('mai'); st.learnAt[key] = day; } window.SH.save(); rerender(); },
    fav: function (id) { ps().fav[id] = !ps().fav[id]; window.SH.save(); rerender(); },
    saveNote: function (id, value) { ps().notes[id] = value; window.SH.save(); },
    setCat: function (v) { gui.cat = v; rerender(); },
    setScope: function (v) { gui.scope = v; rerender(); },
    search: function (v) { gui.q = v; refreshList(); },
    clearSearch: function () { gui.q = ''; rerender(); },
    setArtSec: function (v) { gui.artSec = v; rerender(); },
    setArtPulse: function (v) { gui.artPulse = v; rerender(); },
    searchArticles: function (v) { gui.artQ = v; refreshArticles(); },
    clearArticleSearch: function () { gui.artQ = ''; rerender(); },
    openArticlesFor: function (id) { gui.artPulse = id; gui.artSec = 'all'; gui.artQ = ''; },
    startQuiz: function () { gui.quiz = makeQuiz(); if (window.SH.route().hash === '#/pulse/quiz/run') rerender(); else location.hash = '#/pulse/quiz/run'; },
    choose: function (choice) {
      var z = gui.quiz;
      if (!z) return;
      var q = z.qs[z.i];
      if (z.answers.some(function (x) { return x.i === z.i; })) return;
      var ok = choice === q.answer;
      z.answers.push({ i: z.i, choice: choice, ok: ok });
      if (ok) z.score++;
      ps().quiz.total++;
      if (ok) ps().quiz.correct++;
      window.SH.save(); window.SH.hitToday('maiq'); rerender();
    },
    nextQuestion: function () {
      var z = gui.quiz;
      if (!z) return;
      if (z.i < z.qs.length - 1) { z.i++; rerender(); return; }
      if (!z.finished) {
        z.finished = true;
        var d = new Date(), date = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        ps().quiz.history.unshift({ date: date, score: z.score, total: z.qs.length });
        ps().quiz.history = ps().quiz.history.slice(0, 30);
        window.SH.save();
      }
      rerender();
      window.scrollTo(0, 0);
    }
  };
})();
