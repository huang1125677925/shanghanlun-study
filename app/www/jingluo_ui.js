/* 经络穴位 · 三维学习模块（离线） */
(function () {
  'use strict';
  var J = window.JINGLUO;
  if (!J) return;
  var MER = {}, MER_LIST = J.meridians, PM = J.points;
  var MER_POINTS = {}, POINTS = [], PCODE = {}, SEARCH = {};
  var COORDS = [], COORD_BY = {};
  J.coords.forEach(function (c) {
    var o = { c: c[0], side: c[1], x: c[2], y: c[3], z: c[4], m: PM[c[0]].m };
    COORDS.push(o);
    (COORD_BY[o.c] = COORD_BY[o.c] || []).push(o);
  });
  MER_LIST.forEach(function (m) { MER[m.id] = m; MER_POINTS[m.id] = []; });
  Object.keys(PM).forEach(function (c) {
    var p = PM[c];
    PCODE[c] = p;
    if (MER_POINTS[p.m]) MER_POINTS[p.m].push(p);
  });
  MER_LIST.forEach(function (m) {
    MER_POINTS[m.id].sort(function (a, b) { return a.s - b.s; });
    MER_POINTS[m.id].forEach(function (p) {
      POINTS.push(p);
      SEARCH[p.c] = normText([p.c, p.n, p.py, m.name, m.short, p.mod, p.loc, (p.tags || []).join(' ')].join(' '));
    });
  });
  Object.keys(PM).forEach(function (c) {
    if (!SEARCH[c]) {
      var p = PM[c], m = MER[p.m];
      POINTS.push(p); SEARCH[c] = normText([p.c, p.n, p.py, m.name, m.short, p.mod, p.loc, (p.tags || []).join(' ')].join(' '));
    }
  });
  POINTS.sort(function (a, b) {
    var ia = MER_LIST.findIndex(function (x) { return x.id === a.m; });
    var ib = MER_LIST.findIndex(function (x) { return x.id === b.m; });
    return ia - ib || a.s - b.s;
  });

  function normText(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function esc(s) { return window.SH.esc(s); }
  function st() { return window.SH.getS().jingluo; }
  function ensureState() {
    var s = window.SH.getS();
    if (!s.jingluo) s.jingluo = { learn: {}, learnAt: {}, fav: {}, notes: {}, quiz: { total: 0, correct: 0, history: [] } };
    var j = s.jingluo;
    if (!j.learn) j.learn = {};
    if (!j.learnAt) j.learnAt = {};
    if (!j.fav) j.fav = {};
    if (!j.notes) j.notes = {};
    if (!j.quiz) j.quiz = { total: 0, correct: 0, history: [] };
    if (!j.quiz.history) j.quiz.history = [];
    return j;
  }
  function toast(m) { window.SH.toast(m); }
  function rerender() { window.SH.rerender(); }
  function top(title, opts) { window.SH.renderTopbar(title, opts || {}); }
  function merStat(id) {
    var arr = MER_POINTS[id] || [], l = 0, m = 0, s = st();
    arr.forEach(function (p) { var v = s.learn[p.c] || 0; if (v > 0) l++; if (v === 2) m++; });
    return { total: arr.length, learned: l, mastered: m };
  }
  function allStats() {
    var s = st(), l = 0, m = 0, fav = 0, notes = 0;
    POINTS.forEach(function (p) { var v = s.learn[p.c] || 0; if (v > 0) l++; if (v === 2) m++; });
    Object.keys(s.fav).forEach(function (k) { if (s.fav[k]) fav++; });
    Object.keys(s.notes).forEach(function (k) { if (s.notes[k] && s.notes[k].trim()) notes++; });
    return { learned: l, mastered: m, fav: fav, notes: notes, total: POINTS.length };
  }
  function shade(hex, amt) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function mv(v) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt))); }
    return '#' + [mv(r), mv(g), mv(b)].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  function statusMini(code) {
    var v = st().learn[code] || 0;
    return v ? '<span class="jl-st s' + v + '">' + (v === 2 ? '已掌握' : '在学') + '</span>' : '';
  }
  function codeColor(code) { return MER[PM[code].m].color; }
  function nextMer(id) {
    var i = MER_LIST.findIndex(function (m) { return m.id === id; });
    return MER_LIST[(i + 1 + MER_LIST.length) % MER_LIST.length];
  }
  function prevMer(id) {
    var i = MER_LIST.findIndex(function (m) { return m.id === id; });
    return MER_LIST[(i - 1 + MER_LIST.length) % MER_LIST.length];
  }
  function pointLink(code) { return '#/meridian/point/' + encodeURIComponent(code); }
  function merLink(id) { return '#/meridian/mer/' + encodeURIComponent(id); }
  function searchPoints(q, mer, scope) {
    var nq = normText(q.trim());
    var s = st();
    return POINTS.filter(function (p) {
      if (mer && mer !== 'all' && p.m !== mer) return false;
      if (scope === 'learning' && (s.learn[p.c] || 0) < 1) return false;
      if (scope === 'mastered' && (s.learn[p.c] || 0) !== 2) return false;
      if (scope === 'fav' && !s.fav[p.c]) return false;
      if (nq && SEARCH[p.c].indexOf(nq) < 0) return false;
      return true;
    });
  }

  /* ---------------- shared fragments ---------------- */
  function warningHtml(compact) {
    return '<div class="jl-warning' + (compact ? ' compact' : '') + '"><b>学习边界</b><span>' + esc(J.notice) + '</span></div>';
  }
  function sourceNote(extra) {
    return '<div class="source-note jl-source">' + (extra ? extra + '<br>' : '') + '国标定位：GB/T 12346-2021；古籍原文：《针灸大成》明·杨继洲（公版，WikiTCM 整理本转简体）；三维坐标与经线：Acu361（CC BY-SA 4.0）；皮肤模型：Z-Anatomy / BodyParts3D（CC BY-SA 4.0 / CC BY-SA 2.1 Japan）。</div>';
  }
  function pointRow(p) {
    var m = MER[p.m], s = st(), tag = (p.tags || [])[0] || '';
    var line = p.mod ? p.mod.replace(/[。.]$/, '') : (tag || (p.loc || '').slice(0, 20));
    return '<a class="jl-pt-row" href="' + pointLink(p.c) + '">' +
      '<span class="jl-code" style="--mc:' + m.color + '">' + esc(p.c) + '</span>' +
      '<span class="grow"><span class="jl-pt-name">' + esc(p.n) + '<small>' + esc(p.py) + '</small></span>' +
      '<span class="jl-pt-sub">' + esc(line) + '</span></span>' +
      '<span class="jl-pt-right">' + (s.fav[p.c] ? '<i class="jl-star">★</i>' : '') + statusMini(p.c) + '</span></a>';
  }

  /* =====================================================
     HUB
     ===================================================== */
  function pickContinue() {
    var s = st();
    for (var i = 0; i < MER_LIST.length; i++) {
      var m = MER_LIST[i], ms = merStat(m.id);
      if (ms.learned < ms.total || ms.mastered < ms.total) {
        var nextP = MER_POINTS[m.id].filter(function (p) { return (s.learn[p.c] || 0) < 2; })[0] || MER_POINTS[m.id][0];
        return { m: m, p: nextP, ms: ms };
      }
    }
    return { m: MER_LIST[0], p: MER_POINTS.LU[0], ms: merStat('LU') };
  }
  function viewHub() {
    top('经络穴位', { right: '离线 3D' });
    var a = allStats(), c = pickContinue();
    var pct = a.total ? Math.round(a.learned / a.total * 100) : 0;
    var h = '';
    h += '<div class="jl-hero"><div class="jl-hero-k">JING LUO · 三维经络</div>' +
      '<h1>经络穴位</h1><p>在可旋转的 3D 人体上认经、认穴，再用《针灸大成》原文对读。</p>' +
      '<div class="jl-hero-stats"><div><b>' + a.learned + '</b><span>已学经穴</span></div><div><b>' + a.mastered + '</b><span>已掌握</span></div><div><b>' + a.total + '</b><span>经穴总数</span></div></div>' +
      '<div class="jl-hero-bar"><i style="width:' + pct + '%"></i></div><div class="jl-hero-pct">学习进度 ' + pct + '% · 14 经脉 / 362 经穴</div></div>';

    h += '<div class="jl-preview-card"><div class="jl-viewer jl-viewer-mini" id="jlViewer">' +
      '<div class="jl3d-badge">十四经 · 3D 示意</div><div class="jl3d-hint">拖动旋转 · 点穴查看</div>' +
      '<div class="jl3d-fallback" id="jl3dFallback" hidden></div></div>' +
      '<a class="jl-preview-link" href="#/meridian/3d"><span><b>进入完整 3D 经络图</b><small>十四经筛选 · 穴位搜索 · 正背侧视图</small></span><em>打开 ›</em></a></div>';

    h += '<div class="jl-tools">' +
      '<a class="jl-tool" href="#/meridian/3d"><i>3D</i><span class="grow"><b>3D 经络图</b><small>旋转 · 缩放 · 认穴</small></span></a>' +
      '<a class="jl-tool" href="#/meridian/list"><i>经</i><span class="grow"><b>十四经脉</b><small>循行 · 歌诀 · 穴序</small></span></a>' +
      '<a class="jl-tool" href="#/meridian/points"><i>穴</i><span class="grow"><b>经穴速查</b><small>362 穴 · 标签筛选</small></span></a>' +
      '<a class="jl-tool" href="#/meridian/dacheng"><i>古</i><span class="grow"><b>针灸大成</b><small>经穴歌 · 歌赋选读</small></span></a>' +
      '<a class="jl-tool" href="#/meridian/guide"><i>讲</i><span class="grow"><b>入门六讲</b><small>先建框架再认穴</small></span></a>' +
      '<a class="jl-tool" href="#/meridian/quiz"><i>测</i><span class="grow"><b>自我测验</b><small>归经 · 定位 · 特定穴</small></span></a></div>';

    h += '<div class="card jl-continue"><div class="card-title">接着学</div><div class="row">' +
      '<span class="jl-mer-seal" style="background:' + c.m.color + '">' + esc(c.m.short.slice(0, 1)) + '</span>' +
      '<div class="grow"><div class="jl-cont-name">' + esc(c.m.name) + '</div><div class="small muted">' + esc(c.m.short) + ' · 已学 ' + c.ms.learned + '/' + c.ms.total + ' · 下一穴 ' + esc(c.p.n) + ' ' + esc(c.p.c) + '</div>' +
      '<div class="bar"><i style="width:' + (c.ms.total ? c.ms.learned / c.ms.total * 100 : 0) + '%"></i></div></div>' +
      '<a class="btn sm" href="' + pointLink(c.p.c) + '">学此穴</a></div>' +
      '<div class="jl-cont-links"><a href="' + merLink(c.m.id) + '">看本经概览 ›</a><a href="#/meridian/3d?mer=' + c.m.id + '">3D 定位本经 ›</a><a href="#/meridian/bone">骨度分寸 ›</a></div></div>';

    h += '<div class="card"><div class="card-title">推荐读法</div>' +
      J.lessons.slice(0, 3).map(function (l) { return '<a class="jl-lesson-row" href="#/meridian/guide"><b>' + esc(l.n) + '</b><span><strong>' + esc(l.t) + '</strong><small>' + esc(l.body.slice(0, 46)) + '…</small></span><em>›</em></a>'; }).join('') +
      '<div class="jl-more-link"><a href="#/meridian/guide">查看全部六讲 ›</a> <a href="#/meridian/dacheng">去读《针灸大成》 ›</a></div></div>';

    h += warningHtml(true);
    h += sourceNote('《伤寒论修习》v4.0 · 经络穴位模块。');
    return { html: h, after: function () { initViewer('jlViewer', { mode: 'hub', onSelect: function (code) { location.hash = '#/meridian/3d?point=' + encodeURIComponent(code); } }); } };
  }

  /* =====================================================
     MERIDIAN LIST / DETAIL
     ===================================================== */
  function viewMerList() {
    top('十四经脉', { back: '#/meridian', right: '12 正经 + 任督' });
    var filter = gui.listFilter || 'all';
    var list = MER_LIST.filter(function (m) {
      if (filter === 'regular') return m.catGroup === 'regular';
      if (filter === 'extra') return m.catGroup === 'extra';
      return true;
    });
    var h = '<div class="jl-seg-row"><div class="seg">' +
      [['all', '全部 14'], ['regular', '十二正经'], ['extra', '任督二脉']].map(function (x) {
        return '<button class="' + (filter === x[0] ? 'on' : '') + '" onclick="Jingluo.setListFilter(\'' + x[0] + '\')">' + x[1] + '</button>';
      }).join('') + '</div></div>';
    h += '<div class="jl-mer-list">' + list.map(function (m) {
      var ms = merStat(m.id);
      var pct = ms.total ? Math.round(ms.learned / ms.total * 100) : 0;
      var meta = m.catGroup === 'extra' ? '奇经八脉 · ' + esc(m.clue.slice(0, 18)) + '…' : esc(m.cat) + ' · 五行' + esc(m.element) + ' · ' + esc(m.hour);
      return '<a class="jl-mer-card" style="--mc:' + m.color + '" href="' + merLink(m.id) + '">' +
        '<span class="jl-mer-seal" style="background:' + m.color + '">' + esc(m.short.slice(0, 1)) + '</span>' +
        '<span class="grow"><span class="jl-mer-name">' + esc(m.name) + '<small>' + ms.total + ' 穴</small></span>' +
        '<span class="jl-mer-meta">' + meta + '</span>' +
        '<span class="bar"><i style="width:' + pct + '%;background:' + m.color + '"></i></span>' +
        '<span class="jl-mer-prog">已学 ' + ms.learned + '/' + ms.total + ' · 掌握 ' + ms.mastered + '</span></span>' +
        '<em class="jl-arrow">›</em></a>';
    }).join('') + '</div>';
    h += sourceNote('经脉时辰与五行配属按中医基础理论标注，用于记忆框架；不构成辨证结论。');
    return { html: h };
  }
  function viewMer(mid) {
    var m = MER[mid];
    if (!m) return viewHub();
    var ms = merStat(mid), s = st(), arr = MER_POINTS[mid];
    top(m.name, { back: '#/meridian/list', right: ms.total + ' 穴' });
    var h = '<div class="jl-mer-hero" style="--mc:' + m.color + ';background:linear-gradient(135deg,' + m.color + ',' + shade(m.color, -0.34) + ')">' +
      '<div class="jl-hero-k">' + (m.catGroup === 'extra' ? '奇经八脉' : esc(m.cat) + ' · 第 ' + (MER_LIST.filter(function (x) { return x.catGroup === 'regular'; }).findIndex(function (x) { return x.id === mid; }) + 1) + ' 经') + '</div>' +
      '<h1>' + esc(m.name) + '</h1>' +
      '<div class="jl-mer-tags">' + (m.catGroup === 'extra'
        ? '<span>任督相配</span><span>正中线</span><span>阴阳之海</span>'
        : '<span>五行 · ' + esc(m.element) + '</span><span>' + esc(m.hour) + '</span><span>表里 · ' + esc(m.pairName) + '</span><span>流注下一经 · ' + esc(m.nextName) + '</span>') + '</div>' +
      '<div class="jl-mer-progline"><div class="bar"><i style="width:' + (ms.total ? ms.learned / ms.total * 100 : 0) + '%;background:#f1d59e"></i></div><span>已学 ' + ms.learned + '/' + ms.total + ' · 已掌握 ' + ms.mastered + '</span></div>' +
      '<div class="jl-mer-actions"><a class="jl-btn-light" href="#/meridian/3d?mer=' + m.id + '">3D 看本经</a>' +
      (ms.learned < ms.total ? '<a class="jl-btn-outline-light" href="' + pointLink((arr.filter(function (p) { return !(s.learn[p.c] > 0); })[0] || arr[0]).c) + '">从下一穴开始</a>' : '<a class="jl-btn-outline-light" href="' + merLink(m.id) + '">复习本经</a>') + '</div></div>';

    h += '<div class="card"><div class="card-title">循行与要义</div><p class="jl-clue">' + esc(m.clue) + '</p>' +
      '<div class="jl-subhead">《针灸大成》经穴歌释文</div>' +
      '<p class="jl-route serif">' + esc(m.route || '—') + '</p>' +
      '<details class="jl-fold"><summary>展开经脉病候 / 传变原文</summary><div class="jl-classic-text">' + esc(m.channel || '—') + '</div><div class="source-note">' + (m.catGroup === 'extra' ? '据《针灸大成》任督二脉条文摘录，仅作学习。' : '《灵枢·经脉》“是动则病……是主……所生病”节文（公版古籍）。') + '</div></details></div>';

    h += '<div class="card jl-xuege"><div class="card-title">经穴歌 <span class="small muted" style="font-weight:400;margin-left:auto">《针灸大成》</span></div>' +
      '<p class="serif">' + esc(m.xuege || '—') + '</p></div>';

    h += '<div class="sec-head"><h2>本经穴位 · ' + ms.total + '</h2><a href="#/meridian/3d?mer=' + m.id + '">在 3D 中查看 ›</a></div>' +
      '<div class="jl-pt-list">' + arr.map(pointRow).join('') + '</div>';

    var pm = prevMer(mid), nm = nextMer(mid);
    h += '<div class="pn jl-pn"><a href="' + merLink(pm.id) + '"><span>上一条经脉</span>' + esc(pm.name) + '</a><a href="' + merLink(nm.id) + '"><span>下一条经脉</span>' + esc(nm.name) + '</a></div>';
    h += '<div class="jl-more-link" style="margin-top:12px"><a href="#/meridian/quiz">测一测特定穴与归经 ›</a> <a href="#/meridian/bone">骨度分寸表 ›</a></div>';
    h += sourceNote();
    return { html: h };
  }

  /* =====================================================
     POINTS LIBRARY
     ===================================================== */
  function pointsShellHtml() {
    var mer = gui.pointsMer || 'all', scope = gui.pointsScope || 'all', q = gui.pointsQ || '';
    var h = '<div class="search-box jl-search"><span class="ic">⌕</span><input id="jlPtSearch" type="search" value="' + esc(q) + '" placeholder="搜索穴名、编码、拼音、主治或标签…" oninput="Jingluo.onPointsSearch(this.value)" autocomplete="off">' +
      (q ? '<button class="jl-clear" onclick="Jingluo.clearPointsSearch()">×</button>' : '') + '</div>';
    h += '<div class="chips scroll jl-chips" id="jlMerChips">' +
      '<button class="chip ' + (mer === 'all' ? 'on' : '') + '" onclick="Jingluo.setPointsMer(\'all\')">全部</button>' +
      MER_LIST.map(function (m) {
        return '<button class="chip ' + (mer === m.id ? 'on' : '') + '" onclick="Jingluo.setPointsMer(\'' + m.id + '\')"><i style="background:' + m.color + '"></i>' + esc(m.short) + '</button>';
      }).join('') + '</div>';
    h += '<div class="chips jl-scope" id="jlScopeChips">' +
      [['all', '全部'], ['learning', '在学'], ['mastered', '已掌握'], ['fav', '★ 收藏']].map(function (x) {
        return '<button class="chip ' + (scope === x[0] ? 'on red' : '') + '" onclick="Jingluo.setPointsScope(\'' + x[0] + '\')">' + x[1] + '</button>';
      }).join('') + '</div>';
    h += '<div class="jl-count" id="jlPtCount">' + pointsCountText() + '</div><div id="jlPtList">' + pointsListHtml() + '</div>';
    return h;
  }
  function pointsCountText() {
    var arr = searchPoints(gui.pointsQ || '', gui.pointsMer || 'all', gui.pointsScope || 'all');
    var base = '共 ' + POINTS.length + ' 穴';
    return arr.length === POINTS.length ? base : '筛选出 ' + arr.length + ' / ' + POINTS.length + ' 穴';
  }
  function pointsListHtml() {
    var arr = searchPoints(gui.pointsQ || '', gui.pointsMer || 'all', gui.pointsScope || 'all');
    if (!arr.length) return '<div class="empty"><b>没有匹配的穴位</b>试试穴名、编码（如 LI4）、拼音或清空筛选。</div>';
    return '<div class="jl-pt-list">' + arr.map(pointRow).join('') + '</div>';
  }
  function viewPoints() {
    top('经穴速查', { back: '#/meridian', right: '362 经穴' });
    return { html: '<div id="jlPointsShell">' + pointsShellHtml() + '</div>' + sourceNote('筛选支持：穴名 / 编码 / 拼音 / 归经 / 现代主治关键词 / 特定穴标签。') };
  }
  function updatePointsListOnly() {
    var l = document.getElementById('jlPtList'); if (l) l.innerHTML = pointsListHtml();
    var c = document.getElementById('jlPtCount'); if (c) c.textContent = pointsCountText();
  }
  function updatePointsShell() {
    var sh = document.getElementById('jlPointsShell'); if (sh) sh.innerHTML = pointsShellHtml();
  }

  /* =====================================================
     POINT DETAIL
     ===================================================== */
  function viewPoint(code) {
    var p = PM[code];
    if (!p) return { html: '<div class="empty"><b>未找到该穴位</b><a href="#/meridian/points">返回经穴速查</a></div>' };
    var m = MER[p.m], s = st(), arr = MER_POINTS[p.m];
    var idx = arr.findIndex(function (x) { return x.c === code; });
    var prev = arr[idx - 1], next = arr[idx + 1];
    var level = s.learn[code] || 0, fav = !!s.fav[code], note = s.notes[code] || '';
    top(p.n + ' · ' + p.c, { back: merLink(p.m), right: m.short });
    var h = '<div class="jl-pt-hero" style="--mc:' + m.color + '">' +
      '<div class="jl-pt-hero-top"><span class="jl-code big" style="--mc:' + m.color + '">' + esc(p.c) + '</span>' +
      '<a class="jl-mer-link" href="' + merLink(p.m) + '"><i style="background:' + m.color + '"></i>' + esc(m.name) + ' ›</a>' +
      '<button class="jl-fav-btn ' + (fav ? 'on' : '') + '" onclick="Jingluo.toggleFav(\'' + p.c + '\')" aria-label="收藏">' + (fav ? '★ 已收藏' : '☆ 收藏') + '</button></div>' +
      '<div class="jl-pt-title"><h1>' + esc(p.n) + '</h1><span class="jl-py">' + esc(p.py) + '</span></div>' +
      '<div class="jl-tags">' + (p.tags || []).map(function (t) { return '<span class="jl-tag">' + esc(t) + '</span>'; }).join('') +
      (p.approx ? '<span class="jl-tag warn">三维坐标按骨度标志近似</span>' : '') + '</div>' +
      '<div class="jl-pt-actions"><a class="jl-btn-light" href="#/meridian/3d?point=' + encodeURIComponent(p.c) + '">在 3D 中定位</a>' +
      '<span class="jl-pt-stat">已学 ' + (level > 0 ? (level === 2 ? '已掌握' : '在学') : '未学') + '</span></div></div>';

    if (p.risk && p.risk.length) {
      h += '<div class="jl-risk-box"><b>操作边界 · 请先读</b>' + p.risk.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + '</div>';
    }

    h += '<div class="card"><div class="card-title">国标定位 <span class="small muted" style="font-weight:400;margin-left:auto">GB/T 12346-2021 · ' + esc(p.c.length ? p.c : '') + '</span></div>' +
      '<p class="jl-loc serif">' + esc(p.loc) + '</p>' +
      ((p.no && p.no.length) ? '<ul class="jl-notes">' + p.no.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="jl-mini-src">国家标准定位文字供学习与检索；实际取穴须结合体表标志、骨度分寸与专业示教。</div></div>';

    var syms = (p.mod || '').replace(/[。.]$/, '').split(/[、，,]/).map(function (x) { return x.trim(); }).filter(Boolean);
    h += '<div class="card"><div class="card-title">现代常用主治 <span class="small muted" style="font-weight:400;margin-left:auto">关键词</span></div>' +
      (syms.length ? '<div class="jl-syms">' + syms.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' : '<p class="small muted">暂无关键词。</p>') +
      '<div class="jl-mini-src">主治关键词用于建立检索联想，不是诊断或自行治疗依据。</div></div>';

    h += '<div class="card jl-dacheng-card"><div class="card-title"><span class="jl-seal">大</span>《针灸大成》辅助讲解 <span class="small muted" style="font-weight:400;margin-left:auto">明 · 杨继洲</span></div>';
    if (p.dcl) h += '<div class="jl-dc-block"><div class="jl-dc-k">考正穴法 · 定位与刺灸</div><p class="serif">' + esc(p.dcl) + '</p></div>';
    if (p.dcm) h += '<div class="jl-dc-block"><div class="jl-dc-k">原文 · 主治</div><p class="serif">' + esc(p.dcm) + (p.dcm.slice(-1).match(/[。；！？]/) ? '' : '。') + '</p></div>';
    if (p.dcn) h += '<div class="jl-dc-note">' + esc(p.dcn) + '</div>';
    if (p.other) {
      h += '<div class="jl-dc-block other"><div class="jl-dc-k">他经参考 · 《针灸甲乙经》辑文</div><p class="serif">' + esc(p.other.excerpt) + '</p>' +
        ((p.other.needle || p.other.moxa) ? '<div class="jl-other-tech">' + esc([p.other.needle, p.other.moxa].filter(Boolean).join(' · ')) + '（古籍原文，仅作对读）</div>' : '') +
        '<div class="jl-mini-src">' + esc(p.other.source || '') + '</div></div>';
    }
    if (!p.dcl && !p.dcm && !p.other && !p.dcn) h += '<p class="small muted">暂无《针灸大成》对应条文。</p>';
    h += '<div class="jl-read-tip"><b>读法</b>先抓病位与症状关键词，再回到本经循行和定位理解。古病名与今病名并非一一对应；原文中的针刺深度、留针呼吸、灸壮数只可作文献阅读，<strong>切勿照做</strong>。</div></div>';

    var prevNext = '';
    if (prev || next) {
      prevNext = '<div class="pn jl-pn">' +
        (prev ? '<a href="' + pointLink(prev.c) + '"><span>本经上一穴</span>' + esc(prev.n) + ' ' + esc(prev.c) + '</a>' : '<span></span>') +
        (next ? '<a href="' + pointLink(next.c) + '"><span>本经下一穴</span>' + esc(next.n) + ' ' + esc(next.c) + '</a>' : '') + '</div>';
    }
    h += prevNext;

    h += '<div class="card jl-learn-card"><div class="card-title">我的学习</div>' +
      '<div class="seg jl-learn-seg">' +
      [[0, '未学'], [1, '在学'], [2, '已掌握']].map(function (x) {
        return '<button class="' + (level === x[0] ? 'on' : '') + '" onclick="Jingluo.setLearn(\'' + p.c + '\',' + x[0] + ')">' + x[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="jl-note-label">我的笔记</div>' +
      '<textarea class="note-area" id="jlPointNote" placeholder="记下定位联想、易混穴或读《大成》的疑问…" onchange="Jingluo.saveNote(\'' + p.c + '\',this.value)">' + esc(note) + '</textarea>' +
      '<div class="jl-mini-src">笔记与进度只保存在本机。</div></div>';

    h += warningHtml(true);
    h += sourceNote(p.dcn ? '' : '');
    return { html: h };
  }

  /* =====================================================
     针灸大成 / 入门 / 骨度
     ===================================================== */
  function viewDacheng() {
    top('针灸大成', { back: '#/meridian', right: '原文选读' });
    var h = '<div class="jl-dacheng-hero"><div class="jl-hero-k">明 · 杨继洲 辑著</div><h1>《针灸大成》选读</h1>' +
      '<p>先读经穴歌记住一经穴序，再读歌赋体会古人的选穴与辨证思路。本模块选入 8 篇与认穴、特定穴和配穴思路最相关的原文。</p>' +
      '<div class="jl-dacheng-btns"><a href="#/meridian/guide">怎样读《大成》 ›</a><a href="#/meridian/list">十四经穴歌 ›</a></div></div>';
    h += '<div class="jl-read-list">' + J.readings.map(function (r, i) {
      return '<a class="jl-read-item" href="#/meridian/reading/' + i + '"><b>' + (i < 9 ? '0' : '') + (i + 1) + '</b><span class="grow"><strong>' + esc(r.t) + '</strong><small>' + esc(r.guide.slice(0, 46)) + '…</small></span><em>' + r.chars + ' 字 ›</em></a>';
    }).join('') + '</div>';
    h += '<div class="card"><div class="card-title">版本说明</div><p class="body-text">底本为 WikiTCM 整理的公版《针灸大成》，转简体并统一少量异体字；原文保留古籍用语与刺灸描述。选读中“井荥俞原经合歌”“奇经八脉歌”原出《医经小学》而被《大成》收录，标题中已注明。</p></div>';
    h += warningHtml(true);
    return { html: h };
  }
  function viewReading(i) {
    var r = J.readings[i];
    if (!r) return viewDacheng();
    top('《针灸大成》', { back: '#/meridian/dacheng', right: '原文选读' });
    var paras = r.text.split(/\n+/).filter(function (x) { return x.trim(); });
    var h = '<div class="jl-reading-head"><div class="jl-hero-k">针灸大成 · 原文选读 ' + (i + 1) + ' / ' + J.readings.length + '</div><h1>' + esc(r.t) + '</h1><div class="small muted">' + r.chars + ' 字 · 公版古籍</div></div>';
    h += '<div class="card jl-reading-card"><div class="jl-reading-text serif">' + paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div></div>';
    h += '<div class="card jl-guide-card"><div class="card-title">学习提示</div><p class="body-text">' + esc(r.guide) + '</p></div>';
    h += '<div class="jl-more-link"><a href="#/meridian/dacheng">← 返回选读目录</a> <a href="#/meridian/points">去经穴速查 ›</a></div>';
    h += sourceNote('文字由 WikiTCM 整理本转为简体；仅作中医经典学习。');
    return { html: h };
  }
  function viewGuide() {
    top('入门六讲', { back: '#/meridian', right: '学习路径' });
    var h = '<div class="card jl-guide-intro"><div class="card-title">先建框架，再认穴位</div><p class="body-text">经络学习最容易卡在“穴名太多、定位太碎”。顺序建议：先认十四经走向 → 记十二经流注 → 懂阴阳表里 → 再学定位比例尺 → 最后用特定穴标签和《大成》歌赋串起来。</p></div>';
    h += J.lessons.map(function (l) {
      return '<div class="card jl-lesson-card"><span class="jl-lesson-n">' + esc(l.n) + '</span><div class="grow"><h3>' + esc(l.t) + '</h3><p>' + esc(l.body) + '</p><a class="jl-inline-btn" href="' + l.link + '">' + esc(l.label) + ' ›</a></div></div>';
    }).join('');
    h += warningHtml();
    return { html: h };
  }
  function viewBone() {
    top('骨度分寸', { back: '#/meridian', right: '定位比例尺' });
    var h = '<div class="card jl-bone-intro"><div class="card-title">骨度分寸怎么用</div><p class="body-text">骨度分寸把一段身体距离折成固定的“寸数”，取穴时按比例折算，<b>不是固定厘米数</b>。先找骨性标志和横纹，再按表中所列寸数分配。不同教材对个别分段可能有差异，本表依据 WHO 标准与 GB/T 12346-2021 的相关定义整理。</p></div>';
    var groups = [], gi = {};
    J.rulers.forEach(function (r) { if (!gi[r.r]) { gi[r.r] = []; groups.push([r.r, gi[r.r]]); } gi[r.r].push(r); });
    h += groups.map(function (g) {
      return '<div class="card jl-bone-card"><div class="card-title">' + esc(g[0]) + '</div>' + g[1].map(function (r) {
        return '<div class="jl-bone-row"><div class="jl-bone-l"><b>' + esc(r.l) + '</b><span>' + esc(r.n) + '</span></div><div class="jl-bone-c"><strong>' + esc(r.c) + '</strong><small>寸</small></div></div>';
      }).join('') + '</div>';
    }).join('');
    h += warningHtml(true);
    h += sourceNote('骨度分寸数值据 WHO《针灸经穴定位》与 GB/T 12346-2021 相关定义整理；3D 模型尺寸为示意。');
    return { html: h };
  }

  /* =====================================================
     QUIZ
     ===================================================== */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function sample(arr, n) { return shuffle(arr).slice(0, n); }
  function buildQuiz() {
    var all = POINTS.slice(), pool = shuffle(all), list = [];
    var used = {};
    var tagPool = [];
    POINTS.forEach(function (p) { (p.tags || []).forEach(function (t) { if (tagPool.indexOf(t) < 0) tagPool.push(t); }); });
    function take(pred) {
      for (var i = 0; i < pool.length; i++) {
        if (!used[pool[i].c] && pred(pool[i])) { used[pool[i].c] = 1; return pool.splice(i, 1)[0]; }
      }
      return null;
    }
    function makeMer() {
      var p = take(function (x) { return x.m.length; }); if (!p) return null;
      var correct = MER[p.m].name;
      var others = sample(MER_LIST.filter(function (m) { return m.id !== p.m; }), 3).map(function (m) { return m.name; });
      var opts = shuffle([correct].concat(others));
      return { type: 'mer', tag: '归经', p: p, q: '「' + p.n + ' ' + p.c + '」属于哪条经脉？', opts: opts, a: opts.indexOf(correct),
        ex: p.n + '（' + p.c + '）属' + MER[p.m].name + '。定位：' + p.loc + ' ' + (p.tags.length ? '特定穴：' + p.tags.join('、') + '。' : '') };
    }
    function makeName() {
      var p = take(function (x) { return x.loc.length > 12; }); if (!p) return null;
      var same = MER_POINTS[p.m].filter(function (x) { return x.c !== p.c; });
      var others = sample(same.length >= 3 ? same : POINTS.filter(function (x) { return x.c !== p.c; }), 3).map(function (x) { return x.n + ' ' + x.c; });
      var correct = p.n + ' ' + p.c;
      var opts = shuffle([correct].concat(others));
      return { type: 'loc', tag: '定位', p: p, q: '按国标定位，下列哪一穴位于：<span class="jl-quiz-loc">' + esc(p.loc) + '</span>', opts: opts, a: opts.indexOf(correct),
        ex: correct + ' · ' + MER[p.m].name + '。完整定位：' + p.loc + (p.no.length ? ' ' + p.no[0] : '') };
    }
    function makeTag() {
      var p = take(function (x) { return x.tags && x.tags.length; }); if (!p) return null;
      var correct = p.tags[0];
      var others = sample(tagPool.filter(function (t) { return p.tags.indexOf(t) < 0; }), 3);
      if (others.length < 3) return null;
      var opts = shuffle([correct].concat(others));
      return { type: 'tag', tag: '特定穴', p: p, q: '「' + p.n + ' ' + p.c + '」的特定穴标签是？', opts: opts, a: opts.indexOf(correct),
        ex: p.n + '（' + p.c + '）属' + MER[p.m].name + '。标签：' + p.tags.join('、') + '。' };
    }
    var plan = ['mer', 'loc', 'mer', 'tag', 'loc', 'mer', 'tag', 'loc', 'mer', 'tag'];
    plan.forEach(function (t) {
      var q = t === 'mer' ? makeMer() : t === 'loc' ? makeName() : makeTag();
      if (q) list.push(q);
    });
    while (list.length < 10) { var extra = makeMer() || makeName() || makeTag(); if (!extra) break; list.push(extra); }
    return { list: list.slice(0, 10), idx: 0, sel: null, correct: 0, finished: false };
  }
  function viewQuizHub() {
    top('经络自测', { back: '#/meridian', right: '10 题一组' });
    var qz = st().quiz, acc = qz.total ? Math.round(qz.correct / qz.total * 100) : 0;
    var h = '<div class="jl-quiz-hero"><div class="jl-hero-k">经络穴位 · 自我测验</div><h1>认经 · 定位 · 特定穴</h1><p>每组 10 题，覆盖归经判断、定位识别与特定穴标签。答完立即看解析与原文引申。</p>' +
      '<div class="jl-hero-stats"><div><b>' + qz.total + '</b><span>累计答题</span></div><div><b>' + acc + '%</b><span>正确率</span></div><div><b>' + qz.history.length + '</b><span>完成组数</span></div></div>' +
      '<button class="jl-btn-light big" onclick="Jingluo.startQuiz()">开始一组 · 10 题</button></div>';
    h += '<div class="card"><div class="card-title">题目范围</div>' +
      '<div class="jl-quiz-types"><div><b>归经</b><span>给出穴名与编码，判断属于哪条经脉</span></div><div><b>定位</b><span>给出国标定位，从同类经脉穴位中选出对应穴名</span></div><div><b>特定穴</b><span>识别五输、原络、募俞、八会、八脉交会等标签</span></div></div></div>';
    if (qz.history.length) {
      h += '<div class="card"><div class="card-title">最近记录</div>' + qz.history.slice(0, 6).map(function (r) {
        return '<div class="jl-hist"><span>' + esc(r.date || '') + '</span><b>' + r.score + ' / ' + r.total + '</b></div>';
      }).join('') + '</div>';
    }
    h += '<div class="card jl-quiz-btns"><a href="#/meridian/points?scope=fav">复习收藏穴 ›</a><a href="#/meridian/list">回看十四经 ›</a></div>';
    return { html: h };
  }
  function viewQuizRun() {
    if (!gui.quiz) gui.quiz = buildQuiz();
    var qz = gui.quiz;
    if (!qz || !qz.list || !qz.list.length) return viewQuizHub();
    top('经络自测', { back: '#/meridian/quiz', right: '第 ' + Math.min(qz.idx + 1, qz.list.length) + ' / ' + qz.list.length + ' 题' });
    if (qz.finished) {
      var msg = qz.correct >= 9 ? '认经很稳，可以继续挑战《大成》歌赋。' : qz.correct >= 7 ? '基础不错，把错题对应穴位再看一遍。' : qz.correct >= 5 ? '框架已成形，建议回看“入门六讲”再练一组。' : '先从十四经走向与骨度分寸打底，再回来测验。';
      var h = '<div class="quiz-card quiz-result"><div class="score">' + qz.correct + '<small> / ' + qz.list.length + '</small></div><div class="msg">' + msg + '</div><div class="btns"><button class="btn" onclick="Jingluo.startQuiz()">再来一组</button><a class="btn ghost" href="#/meridian">回经络首页</a></div></div>';
      var wrongs = [];
      qz.list.forEach(function (q) { if (q.sel !== undefined && q.sel !== q.a) wrongs.push(q); });
      if (wrongs.length) {
        h += '<div class="card"><div class="card-title">错题回看</div>' + wrongs.map(function (q) {
          return '<div class="jl-wrong"><div class="jl-wrong-q">' + q.q + '</div><div class="small"><span class="jl-wrong-a">正确答案：' + esc(q.opts[q.a]) + '</span></div><div class="jl-mini-src">' + esc(q.ex) + '</div><div class="jl-wrong-link"><a href="' + pointLink(q.p.c) + '">查看 ' + esc(q.p.n) + ' ' + esc(q.p.c) + ' ›</a></div></div>';
        }).join('') + '</div>';
      }
      return { html: h };
    }
    var q = qz.list[qz.idx], sel = qz.sel;
    var h = '<div class="quiz-card"><div class="quiz-prog"><i style="width:' + ((qz.idx) / qz.list.length * 100) + '%"></i></div>' +
      '<div class="quiz-tag">' + esc(q.tag) + ' · ' + (qz.idx + 1) + '/' + qz.list.length + '</div>' +
      '<div class="quiz-q">' + q.q + '</div>';
    q.opts.forEach(function (o, i) {
      var cls = 'opt';
      if (sel !== null) cls += i === q.a ? ' right' : (i === sel ? ' wrong' : '');
      h += '<button class="' + cls + '" ' + (sel !== null ? 'disabled' : '') + ' onclick="Jingluo.answerQuiz(' + i + ')"><span class="ol">' + String.fromCharCode(65 + i) + '</span><span>' + esc(o) + '</span></button>';
    });
    if (sel !== null) {
      var ok = sel === q.a;
      h += '<div class="explain jl-explain"><b>' + (ok ? '答对了' : '答错了') + '</b>　' + esc(q.ex) + '</div>' +
        '<div class="jl-quiz-foot"><a href="' + pointLink(q.p.c) + '">看该穴详情 ›</a><button class="btn" onclick="Jingluo.nextQuiz()">' + (qz.idx === qz.list.length - 1 ? '看结果' : '下一题') + '</button></div>';
    }
    h += '</div>' + warningHtml(true);
    return { html: h };
  }

  /* =====================================================
     3D VIEWER (Three.js r128 + local GLB)
     ===================================================== */
  var viewer = null;
  function disposeViewer() {
    if (viewer && viewer.dispose) { try { viewer.dispose(); } catch (e) { } }
    viewer = null;
  }
  function fallback3D(el, mini) {
    var fb = document.getElementById('jl3dFallback');
    if (!fb) return;
    fb.hidden = false;
    fb.innerHTML = '<div class="jl-fb-inner"><svg viewBox="0 0 120 200" aria-hidden="true"><circle cx="60" cy="24" r="13"/><path d="M60 38v72M60 48L38 82M60 48l24 34M60 110l-20 72M60 110l20 72"/><path class="c1" d="M60 42c-10 20-10 48 0 66s10 48 0 66"/><path class="c2" d="M36 80c12 6 24 8 24 8s14-2 26-8"/></svg><b>' + (mini ? '3D 模型不可用' : '当前环境未能启用 WebGL') + '</b><span>' + (mini ? '可进入文字版经穴速查。' : '仍可使用「十四经脉」与「经穴速查」完整学习。') + '</span></div>';
  }
  function initViewer(elId, opt) {
    disposeViewer();
    opt = opt || {};
    var el = document.getElementById(elId);
    if (!el) return;
    var fallbackEl = el.querySelector('.jl3d-fallback');
    var cleanupFns = [];
    if (!window.THREE || !THREE.GLTFLoader) { fallback3D(el, opt.mode === 'hub'); return; }
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) { fallback3D(el, opt.mode === 'hub'); return; }
    var canvas = renderer.domElement;
    canvas.className = 'jl3d-canvas';
    canvas.setAttribute('aria-label', '三维经络人体模型');
    el.insertBefore(canvas, el.firstChild);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 10, 20000);
    scene.add(new THREE.HemisphereLight(0xfff0d8, 0x6e5b49, 0.62));
    var key = new THREE.DirectionalLight(0xfff1da, 0.86); key.position.set(-900, 1900, 2200); scene.add(key);
    var fill = new THREE.DirectionalLight(0x9fc1bf, 0.32); fill.position.set(1300, 900, -1600); scene.add(fill);
    scene.add(new THREE.AmbientLight(0xffffff, 0.12));
    var root = new THREE.Group(); scene.add(root);

    // soft ground shadow
    try {
      var sc = document.createElement('canvas'); sc.width = sc.height = 128;
      var ctx = sc.getContext('2d'); var grd = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
      grd.addColorStop(0, 'rgba(55,38,22,.30)'); grd.addColorStop(.55, 'rgba(55,38,22,.12)'); grd.addColorStop(1, 'rgba(55,38,22,0)');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, 128, 128);
      var tex = new THREE.CanvasTexture(sc);
      var shadow = new THREE.Mesh(new THREE.PlaneGeometry(900, 650), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, -1, 15); root.add(shadow);
    } catch (e) { }

    var state = { yaw: opt.yaw || 0, pitch: 0.02, zoom: 1, targetY: 800 };
    var goal = null;
    var activeMer = opt.mer || 'all';
    var selected = null; // {code, side}
    var disposed = false, raf = 0, lastFrame = 0;
    var bodyMesh = null, halo = null, haloMat = null;
    var lineMats = {}, lineGroups = {}, markerGroups = {};
    var labelEl = document.getElementById('jl3dLabel');
    var width = 1, height = 1;
    var isHub = opt.mode === 'hub';
    var tapRadius = 26;

    // ----- meridian lines -----
    function addLines() {
      MER_LIST.forEach(function (m) {
        var col = new THREE.Color(m.color);
        lineMats[m.id] = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: isHub ? .58 : .46, depthWrite: false, depthTest: true });
        var g = new THREE.Group(); g.userData.mid = m.id;
        var data = J.lines[m.id] || {};
        Object.keys(data).forEach(function (side) {
          (data[side] || []).forEach(function (seg) {
            var pts = seg.pts || [];
            if (pts.length < 2) return;
            var step = Math.max(1, Math.floor(pts.length / 22));
            var vs = [];
            for (var i = 0; i < pts.length; i += step) vs.push(new THREE.Vector3(pts[i][0], pts[i][1], pts[i][2]));
            var last = pts[pts.length - 1];
            if (vs.length && (vs[vs.length - 1].x !== last[0] || vs[vs.length - 1].y !== last[1] || vs[vs.length - 1].z !== last[2])) vs.push(new THREE.Vector3(last[0], last[1], last[2]));
            if (vs.length < 2) return;
            var curve = new THREE.CatmullRomCurve3(vs, false, 'centripetal');
            var geo = new THREE.TubeGeometry(curve, Math.min(40, Math.max(8, vs.length)), 4.6, 5, false);
            var mesh = new THREE.Mesh(geo, lineMats[m.id]);
            mesh.renderOrder = 2;
            g.add(mesh);
          });
        });
        lineGroups[m.id] = g; root.add(g);
      });
    }
    function addMarkers() {
      var geo = new THREE.SphereGeometry(7.2, 8, 6);
      MER_LIST.forEach(function (m) {
        var list = COORDS.filter(function (c) { return c.m === m.id; });
        if (!list.length) return;
        var mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(m.color) });
        var mesh = new THREE.InstancedMesh(geo, mat, list.length);
        mesh.renderOrder = 3;
        var dummy = new THREE.Object3D();
        list.forEach(function (c, i) {
          dummy.position.set(c.x, c.y, c.z); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.userData.mid = m.id;
        markerGroups[m.id] = mesh; root.add(mesh);
      });
    }
    var glow = null;
    function updateMeridianMode() {
      MER_LIST.forEach(function (m) {
        var on = activeMer === 'all' || activeMer === m.id;
        if (lineMats[m.id]) {
          lineMats[m.id].opacity = activeMer === 'all' ? (isHub ? .58 : .52) : (activeMer === m.id ? 1 : .11);
        }
        if (markerGroups[m.id]) markerGroups[m.id].visible = activeMer === 'all' || activeMer === m.id;
      });
      if (glow) { root.remove(glow); glow.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); glow = null; }
      if (activeMer !== 'all') {
        var m = MER[activeMer], mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(m.color), transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending });
        glow = new THREE.Group();
        var data = J.lines[m.id] || {};
        Object.keys(data).forEach(function (side) {
          (data[side] || []).forEach(function (seg) {
            var pts = seg.pts || []; if (pts.length < 2) return;
            var step = Math.max(1, Math.floor(pts.length / 22));
            var vs = [];
            for (var i = 0; i < pts.length; i += step) vs.push(new THREE.Vector3(pts[i][0], pts[i][1], pts[i][2]));
            var curve = new THREE.CatmullRomCurve3(vs, false, 'centripetal');
            var mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(30, Math.max(8, vs.length)), 10.5, 5, false), mat);
            mesh.renderOrder = 1; glow.add(mesh);
          });
        });
        root.add(glow);
      }
      var badge = document.getElementById('jl3dBadge');
      if (badge) badge.textContent = activeMer === 'all' ? '全部经脉 · 十四经' : (MER[activeMer].name + ' · ' + MER[activeMer].short);
    }

    // ----- load skin -----
    function loadSkin() {
      if (!window.JINGLUO_MODEL_B64) return;
      try {
        if (!window.__JL_MODEL_BUF) {
          var b64 = window.JINGLUO_MODEL_B64, bin = atob(b64), len = bin.length, arr = new Uint8Array(len);
          for (var i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
          window.__JL_MODEL_BUF = arr.buffer;
        }
      } catch (e) { return; }
      var loader = new THREE.GLTFLoader();
      loader.parse(window.__JL_MODEL_BUF, '', function (gltf) {
        if (disposed) return;
        var mat = new THREE.MeshStandardMaterial({ color: 0xd6b292, roughness: 0.86, metalness: 0.0, emissive: 0x1f130b, emissiveIntensity: 0.04 });
        gltf.scene.traverse(function (o) {
          if (o.isMesh) {
            o.material = mat;
            o.frustumCulled = false;
            bodyMesh = o;
            root.add(gltf.scene);
          }
        });
        if (!bodyMesh) root.add(gltf.scene);
      }, function () { if (!disposed) fallback3D(el, isHub); });
    }

    addLines(); addMarkers(); updateMeridianMode();
    // halo
    haloMat = new THREE.MeshBasicMaterial({ color: 0xffe7a2, transparent: true, opacity: 0.7, depthTest: false, depthWrite: false });
    halo = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), haloMat);
    halo.visible = false; halo.renderOrder = 6; root.add(halo);

    // camera
    function fitDistance() {
      var f = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      return Math.max(1980 / f, 920 / (f * camera.aspect)) * 1.02;
    }
    function resize() {
      var w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      width = w; height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    function applyCamera(now) {
      var dist = fitDistance() * state.zoom;
      var cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
      camera.position.set(Math.sin(state.yaw) * cp * dist, state.targetY + sp * dist, Math.cos(state.yaw) * cp * dist);
      camera.lookAt(0, state.targetY, 0);
      camera.updateMatrixWorld();
    }
    function setYawNearest(target) {
      while (target - state.yaw > Math.PI) target -= Math.PI * 2;
      while (target - state.yaw < -Math.PI) target += Math.PI * 2;
      return target;
    }
    function coordFor(code, side) {
      var list = COORD_BY[code]; if (!list || !list.length) return null;
      if (side) { for (var i = 0; i < list.length; i++) if (list[i].side === side) return list[i]; }
      for (var j = 0; j < list.length; j++) if (list[j].side === 'L') return list[j];
      return list[0];
    }
    function facePoint(coord, zoom, animate) {
      var nx = coord.x, nz = coord.z, len = Math.sqrt(nx * nx + nz * nz);
      var yaw = len > 1 ? Math.atan2(nx, nz) : (state.yaw || 0);
      var ty = Math.max(120, Math.min(1570, coord.y));
      if (animate) {
        goal = { yaw: setYawNearest(yaw), pitch: 0.06, zoom: zoom || 0.46, targetY: ty };
      } else {
        state.yaw = yaw; state.pitch = 0.06; state.zoom = zoom || 0.46; state.targetY = ty; goal = null;
      }
    }
    function setHalo(code, side) {
      selected = code ? { code: code, side: side || null } : null;
      if (!selected) { halo.visible = false; if (labelEl) labelEl.style.display = 'none'; return; }
      var c = coordFor(code, side); if (!c) { halo.visible = false; return; }
      halo.position.set(c.x, c.y, c.z);
      if (labelEl) {
        labelEl.innerHTML = '<b>' + esc(PM[code].n) + '</b><span>' + esc(code) + '</span>';
        labelEl.style.display = 'block';
      }
    }
    function updateLabelAndHalo(now) {
      if (!selected) { if (halo) halo.visible = false; if (labelEl) labelEl.style.display = 'none'; return; }
      var c = coordFor(selected.code, selected.side); if (!c) return;
      var v = new THREE.Vector3(c.x, c.y, c.z);
      var toCam = new THREE.Vector3().copy(camera.position).sub(v).normalize();
      var norm = new THREE.Vector3(c.x, 0, c.z); if (norm.length() < 1) norm.set(0, 0, 1); norm.normalize();
      var facing = norm.dot(toCam) > -0.12;
      halo.visible = facing;
      var s = 15 + Math.sin(now / 260) * 3.5;
      halo.scale.set(s, s, s);
      haloMat.opacity = 0.48 + 0.2 * Math.sin(now / 260);
      v.project(camera);
      var sx = (v.x * 0.5 + 0.5) * width, sy = (-v.y * 0.5 + 0.5) * height;
      if (labelEl) {
        if (!facing || v.z > 1 || sx < -30 || sx > width + 30 || sy < -30 || sy > height + 30) labelEl.style.display = 'none';
        else {
          labelEl.style.display = 'block';
          labelEl.style.left = sx + 'px'; labelEl.style.top = sy + 'px';
        }
      }
    }

    function frame(now) {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      if (now - lastFrame < 31) return;
      lastFrame = now;
      if (goal) {
        var k = 0.16;
        state.yaw += (goal.yaw - state.yaw) * k;
        state.pitch += (goal.pitch - state.pitch) * k;
        state.zoom += (goal.zoom - state.zoom) * k;
        state.targetY += (goal.targetY - state.targetY) * k;
        if (Math.abs(goal.yaw - state.yaw) < 0.004 && Math.abs(goal.zoom - state.zoom) < 0.004 && Math.abs(goal.targetY - state.targetY) < 0.6) {
          state.yaw = goal.yaw; state.pitch = goal.pitch; state.zoom = goal.zoom; state.targetY = goal.targetY; goal = null;
        }
      }
      applyCamera(now);
      renderer.render(scene, camera);
      updateLabelAndHalo(now);
    }

    // pointer interaction
    var pointers = {}, drag = null, pinchD = 0;
    function onDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var keys = Object.keys(pointers);
      if (keys.length === 1) {
        drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, t: Date.now() };
        goal = null;
      } else if (keys.length === 2) {
        var a = pointers[keys[0]], b = pointers[keys[1]];
        pinchD = Math.hypot(a.x - b.x, a.y - b.y); drag = null;
      }
    }
    function onMove(e) {
      if (!pointers[e.pointerId]) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var keys = Object.keys(pointers);
      if (keys.length >= 2) {
        var a = pointers[keys[0]], b = pointers[keys[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchD > 5 && d > 5) { state.zoom = Math.max(0.34, Math.min(2.3, state.zoom * pinchD / d)); }
        pinchD = d; drag = null; e.preventDefault(); return;
      }
      if (drag) {
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 7) drag.moved = true;
        drag.x = e.clientX; drag.y = e.clientY;
        state.yaw -= dx * 0.0085;
        state.pitch = Math.max(-0.42, Math.min(0.48, state.pitch + dy * 0.006));
        e.preventDefault();
      }
    }
    function endPointer(e, cancelled) {
      if (!pointers[e.pointerId]) return;
      delete pointers[e.pointerId];
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { }
      if (!cancelled && drag && !drag.moved && Date.now() - drag.t < 500 && !isHub) {
        handleTap(e.clientX, e.clientY);
      } else if (!cancelled && drag && !drag.moved && Date.now() - drag.t < 500 && isHub) {
        var hit = hitTest(e.clientX, e.clientY);
        if (hit && opt.onSelect) { opt.onSelect(hit.c); }
      }
      if (Object.keys(pointers).length < 2) pinchD = 0;
      if (!Object.keys(pointers).length) drag = null;
    }
    var raycaster = new THREE.Raycaster();
    var ndc = new THREE.Vector2();
    function hitTest(clientX, clientY) {
      var rect = canvas.getBoundingClientRect();
      var px = clientX - rect.left, py = clientY - rect.top;
      camera.updateMatrixWorld();
      var list = COORDS.filter(function (c) { return activeMer === 'all' || c.m === activeMer; });
      var cands = [];
      var v = new THREE.Vector3();
      for (var i = 0; i < list.length; i++) {
        var c = list[i]; v.set(c.x, c.y, c.z).project(camera);
        if (v.z < -1 || v.z > 1) continue;
        var sx = (v.x * 0.5 + 0.5) * width, sy = (-v.y * 0.5 + 0.5) * height;
        var d = Math.hypot(sx - px, sy - py);
        if (d <= tapRadius) cands.push({ c: c, d: d });
      }
      if (!cands.length) return null;
      cands.sort(function (a, b) { return a.d - b.d; });
      cands = cands.slice(0, 5);
      if (bodyMesh) {
        ndc.set((px / width) * 2 - 1, -(py / height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        for (var j = 0; j < cands.length; j++) {
          var p = new THREE.Vector3(cands[j].c.x, cands[j].c.y, cands[j].c.z);
          var pdist = camera.position.distanceTo(p);
          var hits = raycaster.intersectObject(bodyMesh, false);
          if (hits.length && hits[0].distance < pdist - 18) continue;
          return cands[j].c;
        }
        return null;
      }
      return cands[0].c;
    }
    function handleTap(x, y) {
      var hit = hitTest(x, y);
      if (!hit) return;
      setHalo(hit.c, hit.side);
      if (opt.onPick) opt.onPick(hit.c, hit.side);
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', function (e) { endPointer(e, false); });
    canvas.addEventListener('pointercancel', function (e) { endPointer(e, true); });
    canvas.addEventListener('touchmove', function (e) { if (Object.keys(pointers).length) e.preventDefault(); }, { passive: false });
    canvas.addEventListener('dblclick', function (e) { e.preventDefault(); });

    var ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(el);
    }
    function onWinResize() { resize(); }
    window.addEventListener('resize', onWinResize);

    resize();
    loadSkin();
    applyCamera(0);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);

    viewer = {
      setMer: function (mid) {
        activeMer = (mid && MER[mid]) ? mid : 'all';
        updateMeridianMode();
        if (selected && activeMer !== 'all' && PM[selected.code].m !== activeMer) setHalo(null);
        else if (selected) setHalo(selected.code, selected.side);
      },
      pick: function (code, side, animate) {
        var p = PM[code]; if (!p) return;
        if (activeMer !== p.m) { activeMer = p.m; updateMeridianMode(); if (opt.onMerChange) opt.onMerChange(activeMer); }
        var c = coordFor(code, side);
        if (c) facePoint(c, 0.46, animate !== false);
        setHalo(code, c ? c.side : side);
      },
      focus: function (code, side, animate) {
        var p = PM[code]; if (!p) return;
        if (activeMer !== p.m) { activeMer = p.m; updateMeridianMode(); if (opt.onMerChange) opt.onMerChange(activeMer); }
        var c = coordFor(code, side);
        if (c) facePoint(c, 0.46, animate !== false);
        setHalo(code, c ? c.side : side);
      },
      setView: function (v) {
        goal = { yaw: state.yaw, pitch: 0.02, zoom: 1, targetY: 800 };
        if (v === 'front') { goal.yaw = setYawNearest(0); goal.pitch = 0.02; }
        else if (v === 'back') { goal.yaw = setYawNearest(Math.PI); goal.pitch = 0.02; }
        else if (v === 'left') { goal.yaw = setYawNearest(Math.PI / 2); goal.pitch = 0.02; }
        else if (v === 'right') { goal.yaw = setYawNearest(-Math.PI / 2); goal.pitch = 0.02; }
      },
      zoomBy: function (f) { goal = null; state.zoom = Math.max(0.34, Math.min(2.3, state.zoom * f)); },
      reset: function () { goal = { yaw: setYawNearest(0), pitch: 0.02, zoom: 1, targetY: 800 }; },
      getMer: function () { return activeMer; },
      clearSelection: function () { setHalo(null); },
      refreshHalo: function () { if (selected) setHalo(selected.code, selected.side); },
      resize: resize
    };
    if (opt.mer) viewer.setMer(opt.mer);

    viewer.dispose = function () {
      disposed = true;
      cancelAnimationFrame(raf);
      if (ro) try { ro.disconnect(); } catch (e) { }
      window.removeEventListener('resize', onWinResize);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      scene.traverse(function (o) {
        if (o.geometry) try { o.geometry.dispose(); } catch (e) { }
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(function (m) { try { m.dispose(); } catch (e) { } });
          else try { o.material.dispose(); } catch (e) { }
        }
      });
      try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) { }
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
      if (fallbackEl) fallbackEl.hidden = true;
    };
    // if initial point requested, pick after model open
    if (opt.point && PM[opt.point]) viewer.focus(opt.point, null, false);
  }

  function update3dBadgeMer() { return; }

  function view3D(qs) {
    qs = qs || {};
    var hasPointQuery = qs.point !== undefined;
    var initMer = qs.mer && MER[qs.mer] ? qs.mer : (hasPointQuery ? 'all' : (gui.activeMer || 'all'));
    var initPoint = hasPointQuery ? (qs.point && PM[qs.point] ? qs.point : '') : (gui.selectedCode || '');
    if (initPoint) initMer = PM[initPoint].m;
    gui.activeMer = initMer;
    gui.selectedCode = initPoint;
    top('3D 经络图', { back: '#/meridian', right: '拖动旋转' });
    var h = '<div class="jl3d-search-wrap"><div class="search-box jl-search"><span class="ic">⌕</span><input id="jl3dSearch" type="search" placeholder="搜索穴名 / 编码，点击定位（如 合谷、LI4）" oninput="Jingluo.search3d(this.value)" autocomplete="off"><button class="jl-clear" id="jl3dClear" style="display:none" onclick="Jingluo.clear3dSearch()">×</button></div><div class="jl3d-results" id="jl3dResults"></div></div>';
    h += '<div class="jl-viewer jl-viewer-full" id="jlViewer">' +
      '<div class="jl3d-badge" id="jl3dBadge">全部经脉 · 十四经</div>' +
      '<div class="jl3d-hint" id="jl3dHint">单指旋转 · 双指缩放 · 点击穴位</div>' +
      '<div class="jl3d-views"><button onclick="Jingluo.view3d(\'full\')">全身</button><button onclick="Jingluo.view3d(\'front\')">正</button><button onclick="Jingluo.view3d(\'back\')">背</button><button onclick="Jingluo.view3d(\'left\')">左</button><button onclick="Jingluo.view3d(\'right\')">右</button><button onclick="Jingluo.zoom3d(0.8)">＋</button><button onclick="Jingluo.zoom3d(1.25)">－</button></div>' +
      '<div class="jl3d-label" id="jl3dLabel"></div>' +
      '<div class="jl3d-fallback" id="jl3dFallback" hidden></div></div>';
    h += '<div class="chips scroll jl-chips jl3d-mers" id="jl3dMers">' + meridianChipsHtml() + '</div>';
    h += '<div id="jl3dCard">' + card3dHtml() + '</div>';
    h += '<details class="jl-fold jl-legend-fold"><summary>经络配色与图层说明</summary><div class="jl-legend-grid">' + MER_LIST.map(function (m) { return '<span><i style="background:' + m.color + '"></i>' + esc(m.short) + '</span>'; }).join('') + '</div><p class="small muted">皮肤模型与穴位坐标为示意，存在简化与近似；选择单条经脉时其余经脉会淡化以突出本经。点击穴位可查看国标定位、主治关键词与《针灸大成》原文。</p></details>';
    h += warningHtml(true);
    return { html: h, after: function () {
      var active = gui.activeMer || 'all';
      initViewer('jlViewer', {
        mode: 'full', mer: active === 'all' ? 'all' : active, point: initPoint,
        onMerChange: function (mid) { gui.activeMer = mid; syncMerChips(); },
        onPick: function (code, side) {
          gui.selectedCode = code; gui.selectedSide = side;
          refresh3dCard();
        }
      });
      syncMerChips();
      var el = document.getElementById('jl3dHint');
      if (el) setTimeout(function () { if (el) el.classList.add('fade'); }, 4200);
      if (initPoint && viewer) { /* already focused by initViewer */ }
    }};
  }
  function meridianChipsHtml() {
    var active = gui.activeMer || 'all';
    return '<button class="chip ' + (active === 'all' ? 'on' : '') + '" onclick="Jingluo.set3dMer(\'all\')">全部</button>' +
      MER_LIST.map(function (m) {
        return '<button class="chip ' + (active === m.id ? 'on' : '') + '" onclick="Jingluo.set3dMer(\'' + m.id + '\')"><i style="background:' + m.color + '"></i>' + esc(m.short) + '</button>';
      }).join('');
  }
  function syncMerChips() {
    var box = document.getElementById('jl3dMers'); if (box) box.innerHTML = meridianChipsHtml();
    var b = document.getElementById('jl3dBadge'); if (b) b.textContent = (gui.activeMer === 'all' || !MER[gui.activeMer]) ? '全部经脉 · 十四经' : (MER[gui.activeMer].name + ' · ' + MER[gui.activeMer].short);
  }
  function statusButtons3d(code) {
    var stt = st(), lv = stt.learn[code] || 0;
    return '<span class="jl3d-learn">' + [[0, '未学'], [1, '在学'], [2, '已掌握']].map(function (x) {
      return '<button class="' + (lv === x[0] ? 'on' : '') + '" onclick="Jingluo.setLearn(\'' + code + '\',' + x[0] + ',true)">' + x[1] + '</button>';
    }).join('') + '</span>';
  }
  function card3dHtml() {
    var code = gui.selectedCode;
    if (code && PM[code]) {
      var p = PM[code], m = MER[p.m], s = st();
      var tags = (p.tags || []).slice(0, 3).map(function (t) { return '<span class="jl-tag">' + esc(t) + '</span>'; }).join('');
      return '<div class="jl3d-card-inner" style="--mc:' + m.color + '"><div class="jl3d-card-head"><span class="jl-code" style="--mc:' + m.color + '">' + esc(p.c) + '</span><div class="grow"><div class="jl3d-card-name">' + esc(p.n) + '<small>' + esc(p.py) + '</small></div><div class="small muted">' + esc(m.name) + '</div></div><button class="jl3d-close" onclick="Jingluo.clearPoint3d()" aria-label="取消选中">×</button></div>' +
        (tags ? '<div class="jl-tags" style="margin:8px 0 4px">' + tags + '</div>' : '') +
        '<p class="jl3d-loc serif">' + esc(p.loc) + '</p>' +
        (p.mod ? '<div class="jl3d-mod"><span>主治关键词</span>' + esc(p.mod) + '</div>' : '') +
        '<div class="jl3d-card-actions"><a class="jl-inline-btn" href="' + pointLink(p.c) + '">查看完整讲解与《大成》原文 ›</a><span class="jl3d-status">' + statusButtons3d(p.c) + '</span></div></div>';
    }
    if (gui.activeMer && gui.activeMer !== 'all' && MER[gui.activeMer]) {
      var mm = MER[gui.activeMer], mms = merStat(mm.id);
      return '<div class="jl3d-card-inner jl3d-mer-summary" style="--mc:' + mm.color + '"><div class="row"><span class="jl-mer-seal" style="background:' + mm.color + '">' + esc(mm.short.slice(0, 1)) + '</span><div class="grow"><b>' + esc(mm.name) + '</b><div class="small muted">' + mms.total + ' 穴 · 已学 ' + mms.learned + ' · 已掌握 ' + mms.mastered + '</div></div><a class="btn sm" href="' + merLink(mm.id) + '">本经详情</a></div><p class="small muted" style="margin:8px 0 0">点击人体上的穴位查看定位；也可以搜索穴名直接定位。</p></div>';
    }
    var quick = ['ST36', 'LI4', 'PC6', 'SP6', 'LR3', 'GV20'];
    return '<div class="jl3d-card-inner jl3d-empty"><b>点击穴位，或从常用穴开始</b><div class="jl3d-quick">' + quick.map(function (c) { return '<button onclick="Jingluo.pickPoint(\'' + c + '\')">' + esc(PM[c].n) + ' <small>' + c + '</small></button>'; }).join('') + '</div><span class="small muted">当前显示十四经全貌。点选上方经脉可只高亮一经。</span></div>';
  }
  function refresh3dCard() {
    var el = document.getElementById('jl3dCard'); if (el) el.innerHTML = card3dHtml();
    var code = gui.selectedCode;
    if (viewer && code) {
      var p = PM[code]; if (p && viewer.getMer() !== 'all' && viewer.getMer() !== p.m) {
        gui.activeMer = p.m; viewer.setMer(p.m); syncMerChips();
      }
    }
  }
  function set3dMer(mid) {
    gui.activeMer = (mid === 'all' || MER[mid]) ? mid : 'all';
    gui.selectedCode = '';
    if (viewer) { viewer.setMer(gui.activeMer); if (viewer.clearSelection) viewer.clearSelection(); var lab = document.getElementById('jl3dLabel'); if (lab) lab.style.display = 'none'; }
    syncMerChips(); refresh3dCard();
  }
  function pickPoint(code, side) {
    if (!PM[code]) return;
    gui.selectedCode = code; gui.selectedMer = PM[code].m;
    gui.activeMer = PM[code].m;
    if (viewer) viewer.focus(code, side || null, true);
    syncMerChips(); refresh3dCard();
    var input = document.getElementById('jl3dSearch'); if (input) input.value = '';
    var clr = document.getElementById('jl3dClear'); if (clr) clr.style.display = 'none';
    var res = document.getElementById('jl3dResults'); if (res) res.innerHTML = '';
    var vr = document.getElementById('jlViewer'); if (vr) { try { vr.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { } }
  }
  function clearPoint3d() {
    gui.selectedCode = '';
    if (viewer && viewer.clearSelection) viewer.clearSelection();
    var lab = document.getElementById('jl3dLabel'); if (lab) lab.style.display = 'none';
    refresh3dCard();
  }
  function search3d(q) {
    var res = document.getElementById('jl3dResults'); if (!res) return;
    var clr = document.getElementById('jl3dClear'); if (clr) clr.style.display = (q && q.length) ? 'inline-flex' : 'none';
    var nq = normText(String(q || '').trim());
    if (!nq) { res.innerHTML = ''; res.classList.remove('show'); return; }
    var arr = POINTS.filter(function (p) { return SEARCH[p.c].indexOf(nq) >= 0; }).slice(0, 8);
    if (!arr.length) { res.innerHTML = '<div class="jl3d-nores">未找到匹配穴位</div>'; res.classList.add('show'); return; }
    res.innerHTML = arr.map(function (p) {
      return '<button onclick="Jingluo.pickPoint(\'' + p.c + '\')"><span class="jl-code" style="--mc:' + MER[p.m].color + '">' + esc(p.c) + '</span><span class="grow"><b>' + esc(p.n) + '</b><small>' + esc(p.py) + ' · ' + esc(MER[p.m].short) + '</small></span><em>定位 ›</em></button>';
    }).join('');
    res.classList.add('show');
  }
  function clear3dSearch() {
    var i = document.getElementById('jl3dSearch'); if (i) i.value = '';
    var clr = document.getElementById('jl3dClear'); if (clr) clr.style.display = 'none';
    var r = document.getElementById('jl3dResults'); if (r) { r.innerHTML = ''; r.classList.remove('show'); }
  }

  /* =====================================================
     STATE HANDLERS / ROUTER
     ===================================================== */
  var gui = {
    listFilter: 'all', pointsMer: 'all', pointsScope: 'all', pointsQ: '',
    activeMer: 'all', selectedCode: '', selectedSide: '',
    quiz: null
  };

  function currentParts() {
    var raw = location.hash.replace(/^#\/?/, '').split('?')[0];
    return raw.split('/').filter(function (x) { return x !== ''; });
  }
  function buildView(parts, qs) {
    var sub = parts[1] || '';
    if (sub === '3d') return view3D(qs);
    if (sub === 'list') return viewMerList();
    if (sub === 'mer') return viewMer(decodeURIComponent(parts[2] || ''));
    if (sub === 'points') {
      if (qs && qs.scope && ['all', 'learning', 'mastered', 'fav'].indexOf(qs.scope) >= 0) gui.pointsScope = qs.scope;
      if (qs && qs.mer && (qs.mer === 'all' || MER[qs.mer])) gui.pointsMer = qs.mer;
      return viewPoints();
    }
    if (sub === 'point') return viewPoint(decodeURIComponent(parts.slice(2).join('/')));
    if (sub === 'dacheng') return viewDacheng();
    if (sub === 'reading') return viewReading(parseInt(parts[2], 10));
    if (sub === 'guide') return viewGuide();
    if (sub === 'bone') return viewBone();
    if (sub === 'quiz') {
      if (parts[2] === 'run') return viewQuizRun();
      return viewQuizHub();
    }
    return viewHub();
  }

  var api = {
    view: function (parts, qs) {
      ensureState();
      var r = buildView(parts, qs || {});
      return r;
    },
    beforeRender: function () { disposeViewer(); },
    afterRender: function (r) {
      if (r && typeof r.after === 'function') { try { r.after(); } catch (e) { } }
    },
    rerenderInPlace: function () {
      var parts = currentParts();
      if (parts[1] === '3d') { window.SH.render(); return; }
      var y = window.scrollY;
      var r = buildView(parts, {});
      document.getElementById('view').innerHTML = r.html;
      window.scrollTo(0, y);
    },
    // list / points
    setListFilter: function (v) { gui.listFilter = v; rerender(); },
    onPointsSearch: function (v) {
      gui.pointsQ = v;
      var shell = document.getElementById('jlPointsShell');
      if (shell) {
        var clearBtn = shell.querySelector('.jl-clear');
        if (v && !clearBtn) {
          var box = shell.querySelector('.jl-search');
          if (box) { var b = document.createElement('button'); b.className = 'jl-clear'; b.textContent = '×'; b.setAttribute('onclick', 'Jingluo.clearPointsSearch()'); box.appendChild(b); }
        } else if (!v && clearBtn) clearBtn.style.display = 'none';
        else if (v && clearBtn) clearBtn.style.display = 'inline-flex';
      }
      updatePointsListOnly();
    },
    clearPointsSearch: function () { gui.pointsQ = ''; updatePointsShell(); },
    setPointsMer: function (mid) { gui.pointsMer = mid; updatePointsShell(); },
    setPointsScope: function (v) { gui.pointsScope = v; updatePointsShell(); },
    // point state
    setLearn: function (code, v, skipViewerRefresh) {
      if (!PM[code]) return;
      var s = ensureState();
      s.learn[code] = v;
      if (v > 0) {
        var t = window.SH.todayStr();
        if (s.learnAt[code] !== t) {
          s.learnAt[code] = t;
          var a = window.SH.record(); a.jl = (a.jl || 0) + 1;
        }
      }
      window.SH.save();
      if (skipViewerRefresh) {
        if (viewer) viewer.refreshHalo && viewer.refreshHalo();
        refresh3dCard();
        toast(v === 2 ? '已标记为掌握' : v === 1 ? '已加入在学' : '已取消学习状态');
      } else {
        toast(v === 2 ? '已标记为掌握' : v === 1 ? '已加入在学' : '已取消学习状态');
        rerender();
      }
    },
    toggleFav: function (code) {
      var s = ensureState();
      if (s.fav[code]) delete s.fav[code]; else s.fav[code] = 1;
      window.SH.save(); rerender();
    },
    saveNote: function (code, v) {
      var s = ensureState();
      if (v && v.trim()) s.notes[code] = v; else delete s.notes[code];
      window.SH.save(); toast('笔记已保存');
    },
    // 3d
    set3dMer: set3dMer,
    pickPoint: pickPoint,
    clearPoint3d: clearPoint3d,
    search3d: search3d,
    clear3dSearch: clear3dSearch,
    view3d: function (v) { if (viewer) viewer.setView(v); },
    zoom3d: function (f) { if (viewer) viewer.zoomBy(f); },
    // quiz
    startQuiz: function () {
      gui.quiz = buildQuiz();
      if (location.hash === '#/meridian/quiz/run') rerender();
      else location.hash = '#/meridian/quiz/run';
    },
    answerQuiz: function (i) {
      var qz = gui.quiz; if (!qz || qz.finished || qz.sel !== null) return;
      var q = qz.list[qz.idx];
      qz.sel = i; q.sel = i;
      var ok = i === q.a;
      if (ok) qz.correct++;
      var s = ensureState();
      s.quiz.total = (s.quiz.total || 0) + 1;
      if (ok) s.quiz.correct = (s.quiz.correct || 0) + 1;
      var a = window.SH.record(); a.jlq = (a.jlq || 0) + 1;
      window.SH.save(); rerender();
    },
    nextQuiz: function () {
      var qz = gui.quiz; if (!qz) return;
      if (qz.idx >= qz.list.length - 1) {
        qz.finished = true;
        var s = ensureState();
        s.quiz.history = s.quiz.history || [];
        s.quiz.history.unshift({ date: window.SH.todayStr(), score: qz.correct, total: qz.list.length });
        if (s.quiz.history.length > 30) s.quiz.history.length = 30;
        window.SH.save();
        rerender(); window.scrollTo(0, 0);
      } else {
        qz.idx++; qz.sel = null;
        rerender(); window.scrollTo(0, 0);
      }
    }
  };

  window.Jingluo = api;
})();
