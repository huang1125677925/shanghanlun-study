/* 伤寒论修习 · 应用逻辑（离线单页应用） */
(function () {
  'use strict';
  var D = window.DATA;
  var ART = {}, SECBY = {}, FID = {}, FBY = {}, HERB = {}, HID = {}, HCAT = {}, HTHEORY = {}, HUBY = {};
  D.articles.forEach(function (a) { ART[a.id] = a; });
  (D.huNotes || []).forEach(function (x) { HUBY[x.id] = x; });
  D.sections.forEach(function (s) { SECBY[s.idx] = s; });
  D.formulas.forEach(function (f, i) { FID[f.name] = i; FBY[f.name] = f; });
  D.herbs.forEach(function (h) { HERB[h.name] = h; HID[h.name] = h.id; });
  D.herbCategories.forEach(function (c) { HCAT[c.id] = c; });
  D.herbTheory.forEach(function (t) { HTHEORY[t.id] = t; });

  var SEC_COLOR = ['#b5762c', '#b5762c', '#b5762c', '#b1422b', '#5f7d3a', '#a8862b', '#3f5f8a', '#6a4c93', '#7a6a58', '#7a6a58'];
  var LS = 'shl_state_v2';
  var currentArticleId = 0;

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayStr() { return ymd(new Date()); }
  function parseYmd(s) { var p = String(s).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 86400000); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function sample(arr, n) { return shuffle(arr).slice(0, n); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function showHu() { return !S.settings || S.settings.showHu !== false; }
  function huExcerpt(id, max) {
    if (!showHu()) return '';
    var x = HUBY[id];
    if (!x) return '';
    var s = x.summary;
    if (s.length <= max) return s;
    var cut = s.slice(0, max);
    var p = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'));
    if (p > max * .55) cut = cut.slice(0, p + 1);
    return cut + '…';
  }
  function huCard(id) {
    if (!showHu()) return '';
    var x = HUBY[id];
    if (!x) return '';
    var limited = /讲稿未展开|讲稿缺略|仅录/.test(x.summary);
    return '<section class="hu-card"><div class="hu-head"><span class="hu-seal">胡</span><div class="grow"><b>胡希恕解读</b><span>六经八纲 · 方证辨证</span></div><em>学习精编</em></div>' +
      '<p>' + esc(x.summary) + '</p>' +
      (x.points && x.points.length ? '<div class="hu-points">' + x.points.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="hu-foot">' + (limited ? '原讲稿有缺略处，已明确标注；' : '') + '依据公开讲稿压缩整理，非逐字原话。<a href="' + esc(x.url) + '" target="_blank" rel="noopener">查看讲稿来源 ↗</a></div></section>';
  }
  function huInline(id, max) {
    if (!showHu()) return '';
    var x = HUBY[id];
    if (!x) return '';
    return '<div class="hu-inline"><b>胡老解读</b><span>' + esc(huExcerpt(id, max || 86)) + '</span><a href="#/read/' + id + '">读全文 ›</a></div>';
  }
  function questionArticle(q) {
    var m = String(q.ex || '').match(/第\s*(\d{1,3})\s*条/);
    if (m && HUBY[parseInt(m[1], 10)]) return parseInt(m[1], 10);
    return 0;
  }

  /* 条文手势：纵向滚动优先，只有明确的横向滑动才切换。 */
  function bindArticleSwipe(id) {
    var el = document.querySelector('.art-detail');
    if (!el) return;
    var g = null;
    function resetGuide() {
      var guide = document.getElementById('swipe-guide');
      var text = document.getElementById('swipe-guide-text');
      if (guide) guide.classList.remove('ready', 'dragging');
      if (text) text.textContent = '左右滑动切换条文';
      el.classList.remove('dragging');
      el.style.transform = '';
    }
    el.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { g = null; return; }
      if (e.target.closest('a,button,input,textarea,.interp-carousel')) { g = null; return; }
      var t = e.touches[0];
      g = { x: t.clientX, y: t.clientY, lastX: t.clientX, lastY: t.clientY, tracking: false };
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!g || e.touches.length !== 1) return;
      var t = e.touches[0];
      g.lastX = t.clientX; g.lastY = t.clientY;
      var dx = g.lastX - g.x, dy = g.lastY - g.y;
      var ax = Math.abs(dx), ay = Math.abs(dy);
      if (!g.tracking) {
        if (ay > 12 && ay > ax * 1.1) { g = null; resetGuide(); return; }
        if (ax > 12 && ax > ay * 1.35) g.tracking = true;
        else return;
      }
      e.preventDefault();
      el.classList.add('dragging');
      el.style.transform = 'translateX(' + clamp(dx * .2, -24, 24) + 'px)';
      var guide = document.getElementById('swipe-guide');
      var text = document.getElementById('swipe-guide-text');
      var target = dx < 0 ? id + 1 : id - 1;
      if (text) text.textContent = target < 1 ? '已经是第一条' : target > 398 ? '已经是最后一条' : (ax >= 60 ? '松开查看第 ' + target + ' 条' : '继续滑动 · 第 ' + target + ' 条');
      if (guide) {
        guide.classList.add('dragging');
        guide.classList.toggle('ready', ax >= 60 && target >= 1 && target <= 398);
      }
    }, { passive: false });
    el.addEventListener('touchend', function (e) {
      if (!g) return;
      if (e.changedTouches && e.changedTouches.length) {
        g.lastX = e.changedTouches[0].clientX; g.lastY = e.changedTouches[0].clientY;
      }
      var dx = g.lastX - g.x, dy = g.lastY - g.y;
      var go = g.tracking && Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.35;
      var target = dx < 0 ? id + 1 : id - 1;
      g = null; resetGuide();
      if (!go) return;
      if (target < 1) { toast('已经是第 1 条'); return; }
      if (target > 398) { toast('已经是第 398 条'); return; }
      location.hash = '#/read/' + target;
    }, { passive: true });
    el.addEventListener('touchcancel', function () { g = null; resetGuide(); }, { passive: true });
  }

  /* ---------------- state ---------------- */
  var DEFAULT = {
    start: todayStr(), learn: {}, learnAt: {}, fav: {}, notes: {}, checkin: {},
    quiz: { total: 0, correct: 0, wrong: [], history: [], articleStats: {} },
    cloze: { total: 0, mode: 'memory', known: {}, wrong: {}, seen: {}, reviews: {}, last: {} },
    herb: { start: todayStr(), learn: {}, learnAt: {}, fav: {}, notes: {} },
    fangCompare: { history: [] },
    articleCompare: { history: [] },
    settings: { showHu: true },
    read: { mode: 'section', sec: 'all', status: 'all', y: 0, anchor: 0, offset: 0 },
    pulse: { learn: {}, learnAt: {}, fav: {}, notes: {}, quiz: { total: 0, correct: 0, history: [] } },
    jingluo: { learn: {}, learnAt: {}, fav: {}, notes: {}, quiz: { total: 0, correct: 0, history: [] } }
  };
  function loadState() {
    try {
      var raw = localStorage.getItem(LS);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULT));
      var s = JSON.parse(raw);
      for (var k in DEFAULT) if (!(k in s)) s[k] = JSON.parse(JSON.stringify(DEFAULT[k]));
      if (!s.quiz) s.quiz = JSON.parse(JSON.stringify(DEFAULT.quiz));
      if (!s.quiz.wrong) s.quiz.wrong = [];
      if (!s.quiz.history) s.quiz.history = [];
      if (!s.quiz.articleStats || typeof s.quiz.articleStats !== 'object') s.quiz.articleStats = {};
      if (!s.cloze || typeof s.cloze !== 'object') s.cloze = JSON.parse(JSON.stringify(DEFAULT.cloze));
      if (['default', 'random', 'memory'].indexOf(s.cloze.mode) < 0) s.cloze.mode = 'memory';
      ['known', 'wrong', 'seen', 'reviews', 'last'].forEach(function (k) { if (!s.cloze[k] || typeof s.cloze[k] !== 'object') s.cloze[k] = {}; });
      s.cloze.total = Number(s.cloze.total) || 0;
      if (!s.herb) s.herb = JSON.parse(JSON.stringify(DEFAULT.herb));
      ['start', 'learn', 'learnAt', 'fav', 'notes'].forEach(function (k) {
        if (s.herb[k] === undefined) s.herb[k] = JSON.parse(JSON.stringify(DEFAULT.herb[k]));
      });
      if (!s.jingluo) s.jingluo = JSON.parse(JSON.stringify(DEFAULT.jingluo));
      ['learn', 'learnAt', 'fav', 'notes'].forEach(function (k) {
        if (!s.jingluo[k] || typeof s.jingluo[k] !== 'object') s.jingluo[k] = {};
      });
      if (!s.jingluo.quiz) s.jingluo.quiz = { total: 0, correct: 0, history: [] };
      if (!s.jingluo.quiz.history) s.jingluo.quiz.history = [];
      if (!s.fangCompare || typeof s.fangCompare !== 'object') s.fangCompare = { history: [] };
      if (!Array.isArray(s.fangCompare.history)) s.fangCompare.history = [];
      if (!s.articleCompare || typeof s.articleCompare !== 'object') s.articleCompare = { history: [] };
      if (!Array.isArray(s.articleCompare.history)) s.articleCompare.history = [];
      if (!s.settings || typeof s.settings !== 'object') s.settings = { showHu: true };
      if (typeof s.settings.showHu !== 'boolean') s.settings.showHu = true;
      /* 原文阅读位置（v5.5）：筛选模式与上次所看条目，旧数据自动补齐 */
      if (!s.read || typeof s.read !== 'object') s.read = JSON.parse(JSON.stringify(DEFAULT.read));
      if (['section', 'type', 'therapy'].indexOf(s.read.mode) < 0) s.read.mode = 'section';
      s.read.sec = s.read.sec == null ? 'all' : String(s.read.sec);
      if (s.read.mode === 'type') {
        if (s.read.sec !== 'all' && !(window.ARTICLE_STUDY && ARTICLE_STUDY.types && ARTICLE_STUDY.types[s.read.sec])) s.read.sec = 'all';
      } else if (s.read.mode === 'therapy') {
        if (s.read.sec !== 'all' && !(window.ARTICLE_STUDY && ARTICLE_STUDY.therapies && ARTICLE_STUDY.therapies[s.read.sec])) s.read.sec = 'all';
      } else if (s.read.sec !== 'all' && !SECBY[parseInt(s.read.sec, 10)]) {
        s.read.sec = 'all';
      }
      if (['all', 'learn', 'mastered', 'fav'].indexOf(s.read.status) < 0) s.read.status = 'all';
      s.read.y = Math.max(0, Number(s.read.y) || 0);
      s.read.anchor = parseInt(s.read.anchor, 10) || 0;
      if (!(s.read.anchor >= 1 && s.read.anchor <= 398)) s.read.anchor = 0;
      s.read.offset = Number(s.read.offset) || 0;
      if (!s.pulse || typeof s.pulse !== 'object') s.pulse = JSON.parse(JSON.stringify(DEFAULT.pulse));
      ['learn', 'learnAt', 'fav', 'notes'].forEach(function (k) { if (!s.pulse[k] || typeof s.pulse[k] !== 'object') s.pulse[k] = {}; });
      if (!s.pulse.quiz) s.pulse.quiz = { total: 0, correct: 0, history: [] };
      if (!Array.isArray(s.pulse.quiz.history)) s.pulse.quiz.history = [];
      return s;
    } catch (e) { return JSON.parse(JSON.stringify(DEFAULT)); }
  }
  var S = loadState();
  save();
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { } }
  function record() {
    var t = todayStr();
    if (!S.checkin[t]) S.checkin[t] = { learn: 0, cloze: 0, quiz: 0, herb: 0, jl: 0, jlq: 0, mai: 0, maiq: 0 };
    if (S.checkin[t].herb === undefined) S.checkin[t].herb = 0;
    if (S.checkin[t].jl === undefined) S.checkin[t].jl = 0;
    if (S.checkin[t].jlq === undefined) S.checkin[t].jlq = 0;
    return S.checkin[t];
  }
  function currentDay() {
    var d = diffDays(S.start, todayStr()) + 1;
    return clamp(d, 1, 84);
  }
  function herbDay() { return clamp(diffDays(S.herb.start, todayStr()) + 1, 1, 56); }
  function herbLearnedCount() { var n = 0; for (var k in S.herb.learn) if (S.herb.learn[k] > 0) n++; return n; }
  function herbMasteredCount() { var n = 0; for (var k in S.herb.learn) if (S.herb.learn[k] == 2) n++; return n; }
  function herbLink(name) { return '#/herb/detail/' + encodeURIComponent(name); }
  function learnedCount() { var n = 0; for (var k in S.learn) if (S.learn[k] > 0) n++; return n; }
  function masteredCount() { var n = 0; for (var k in S.learn) if (S.learn[k] == 2) n++; return n; }
  function favCount() { return Object.keys(S.fav).length; }
  function streak() {
    var n = 0, d = todayStr();
    function dayAct(a) { return a ? (a.learn || 0) + (a.cloze || 0) + (a.quiz || 0) + (a.herb || 0) + (a.jl || 0) + (a.jlq || 0) + (a.mai || 0) + (a.maiq || 0) : 0; }
    var act0 = dayAct(S.checkin[d]) > 0;
    if (!act0) d = addDays(d, -1);
    while (true) {
      var a = S.checkin[d];
      if (dayAct(a) > 0) { n++; d = addDays(d, -1); } else break;
    }
    return n;
  }
  function accuracy() {
    if (!S.quiz.total) return 0;
    return Math.round(S.quiz.correct / S.quiz.total * 100);
  }

  /* ---------------- ui state ---------------- */
  var ui = {
    readSec: S.read.sec, readQ: '', readStatus: S.read.status, readMode: S.read.mode,
    fangGroup: 'all', fangQ: '', fangCompare: { a: 0, b: 17 },
    articleCompare: { a: 1, b: 2 },
    glossaryQ: '', searchQ: '',
    herbCat: 'all', herbQ: '', herbScope: 'all',
    quiz: null, cloze: null
  };

  /* 全局导航：返回来源页，而不是固定回模块首页；按历史项恢复滚动位置。 */
  var navCurrent = { idx: 0, hash: '', y: 0 };
  var navPositions = {};
  var navPendingY = null;
  var navEntryIsNew = true;
  var lastRenderedHash = '';
  function navStateIndex(st) {
    return st && Number.isInteger(st.shlNav) && st.shlNav >= 0 ? st.shlNav : -1;
  }
  function saveNavCurrent() {
    if (!navCurrent) return;
    navCurrent.hash = location.hash || '#/home';
    navCurrent.y = Math.max(0, window.scrollY || 0);
    navPositions[navCurrent.idx] = navCurrent.y;
    if (history.replaceState && navStateIndex(history.state) === navCurrent.idx) {
      var st = {};
      for (var k in history.state) st[k] = history.state[k];
      st.shlY = navCurrent.y;
      history.replaceState(st, '', location.href);
    }
  }
  function replaceNavUrl(url) {
    var st = history.state && navStateIndex(history.state) >= 0 ? history.state : { shlNav: navCurrent.idx, shlY: window.scrollY || 0 };
    if (history.replaceState) history.replaceState(st, '', url);
    else location.hash = url;
    navCurrent.hash = url;
  }
  function navBack(fallback) {
    if (navCurrent.idx > 0 && history.back) {
      saveNavCurrent();
      history.back();
      return;
    }
    var target = fallback || '#/home';
    if ((location.hash || '#/home') === target) return;
    navPositions = { 0: 0 };
    navCurrent = { idx: 0, hash: target, y: 0 };
    navPendingY = 0;
    if (history.replaceState) {
      history.replaceState({ shlNav: 0, shlY: 0 }, '', target);
      render();
    } else location.hash = target;
  }

  /* ---------------- 原文阅读位置（v5.5） ----------------
     原文列表不是无状态的：把「所看条目 + 该条在屏幕中的位置 + 筛选条件」写入本机状态。
     从底部标签、详情返回、其他模块切回，甚至重启应用后，进入原文页都会接着上次的位置往下读。 */
  var readPosTimer = null;
  function isReadListHash(h) {
    var raw = String(h || '').replace(/^#\/?/, '');
    var path = raw.split('?')[0].split('/').filter(function (x) { return x !== ''; });
    return path[0] === 'read' && !path[1];
  }
  function ensureReadState() {
    if (!S.read || typeof S.read !== 'object') S.read = JSON.parse(JSON.stringify(DEFAULT.read));
    return S.read;
  }
  function syncReadFilters() {
    var r = ensureReadState();
    r.mode = ui.readMode; r.sec = String(ui.readSec); r.status = ui.readStatus;
  }
  function resetReadPos() {
    var r = ensureReadState();
    r.y = 0; r.anchor = 0; r.offset = 0;
  }
  /* 记录当前原文列表：第一条仍在屏幕内的条文作锚点，offset 为它距屏幕顶部的像素（可为负）。 */
  function captureReadPos() {
    var list = document.getElementById('read-list');
    if (!list) return;
    var r = ensureReadState();
    r.y = Math.max(0, window.scrollY || 0);
    r.anchor = 0; r.offset = 0;
    var els = list.querySelectorAll('.art');
    for (var i = 0; i < els.length; i++) {
      var rect = els[i].getBoundingClientRect();
      if (rect.bottom > 0) {
        var m = /\/read\/(\d+)$/.exec(els[i].getAttribute('href') || '');
        if (m) { r.anchor = parseInt(m[1], 10) || 0; r.offset = rect.top; }
        break;
      }
    }
    syncReadFilters();
  }
  function queueReadPosSave() {
    if (readPosTimer) return;
    readPosTimer = setTimeout(function () {
      readPosTimer = null;
      if (!isReadListHash(location.hash || '#/home')) return;
      captureReadPos();
      save();
    }, 400);
  }
  function flushReadPosSave() {
    if (readPosTimer) { clearTimeout(readPosTimer); readPosTimer = null; }
    if (!isReadListHash(location.hash || '#/home')) return;
    captureReadPos();
    save();
  }
  /* 依据锚点条文还原滚动位置；条文被筛掉时退回上次像素位置。 */
  function readResumeTarget() {
    var r = ensureReadState();
    var saved = Math.max(0, Number(r.y) || 0);
    var el = null;
    if (r.anchor) {
      var list = document.getElementById('read-list');
      if (list) el = list.querySelector('.art[href="#/read/' + r.anchor + '"]');
    }
    if (el) {
      var rect = el.getBoundingClientRect();
      return { y: Math.max(0, (window.scrollY || 0) + rect.top - (Number(r.offset) || 0)), el: el };
    }
    return { y: saved, el: null };
  }

  /* =====================================================
     VIEWS
     ===================================================== */

  function renderTopbar(title, opts) {
    opts = opts || {};
    var tb = document.getElementById('topbar');
    var html = '';
    if (opts.back) html += "<button type=\"button\" class=\"back\" data-fallback=\"" + esc(opts.back) + "\" onclick=\"SH.navBack(this.getAttribute('data-fallback'))\" aria-label=\"返回来源页\">‹</button>";
    else html += '<span class="seal">伤</span>';
    html += '<span class="tb-title">' + esc(title) + '</span>';
    if (opts.right) html += '<span class="tb-sub">' + opts.right + '</span>';
    tb.innerHTML = html;
  }

  /* ---------- home ---------- */
  function viewHome() {
    renderTopbar('伤寒论修习', { right: '<a href="#/search" style="color:var(--ink2);font-size:13px;letter-spacing:.04em">⌕ 搜索</a>' });
    var day = currentDay();
    var dp = D.days[day - 1];
    var week = D.plan[dp.week - 1];
    var learned = learnedCount(), mastered = masteredCount(), st = streak();
    var p = learned / 398;
    var ring = '<svg width="64" height="64" viewBox="0 0 64 64">' +
      '<circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,246,225,.18)" stroke-width="5"/>' +
      '<circle cx="32" cy="32" r="26" fill="none" stroke="#ecc98d" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + (p * 163.36).toFixed(1) + ' 163.36" transform="rotate(-90 32 32)"/>' +
      '<text x="32" y="37" text-anchor="middle" fill="#f7e9cd" font-size="14" font-family="serif" font-weight="700">' + Math.round(p * 100) + '%</text></svg>';

    var h = '';
    h += '<div class="hero"><div class="h-top"><div>' +
      '<div class="h-day">第 ' + day + ' 天<small>/ 84 天</small></div>' +
      '<div class="h-week">第 ' + week.week + ' 周 · ' + esc(week.title) + '</div></div>' +
      '<div class="h-ring">' + ring + '</div></div>' +
      '<div class="h-stats"><div><b>' + learned + '</b>已学条文</div><div><b>' + mastered + '</b>已掌握</div><div><b>' + st + '</b>连续打卡</div></div></div>';

    // tasks
    var a = record();
    var learnDone, learnTitle, learnSub, learnBtn, learnAct;
    if (dp.intro) {
      learnDone = (a.learn > 0) || learned > 0;
      learnTitle = '入门 · 建立六经总图'; learnSub = '先读「六经辨证」与「学习方法」，再开始读原文';
      learnBtn = '去阅读'; learnAct = 'App.introGo()';
    } else if (dp.review) {
      learnDone = (a.quiz >= 10);
      learnTitle = '综合复习 · 错题回看'; learnSub = '回看错题本，重做一组随机测验';
      learnBtn = '去复习'; learnAct = "location.hash='#/quiz'";
    } else {
      var arts = dp.arts;
      var doneN = arts.filter(function (id) { return (S.learn[id] || 0) >= 1; }).length;
      learnDone = doneN === arts.length;
      var nextId = arts.filter(function (id) { return !(S.learn[id] > 0); })[0] || arts[0];
      learnTitle = '新学 第 ' + arts[0] + '–' + arts[arts.length - 1] + ' 条（' + arts.length + ' 条）';
      learnSub = '第 ' + week.week + ' 周 · ' + week.title + ' · 已学 ' + doneN + '/' + arts.length;
      learnBtn = '去学习'; learnAct = 'App.goRead(' + nextId + ')';
    }
    var clozeDone = (a.cloze || 0) >= 3;
    var quizDone = (a.quiz || 0) >= 10;

    h += '<div class="card"><div class="card-title">今日修习 <span class="small muted" style="font-weight:400;margin-left:auto">' + todayStr() + '</span></div>';
    h += '<div class="task ' + (learnDone ? 'done' : '') + '"><span class="dot">✓</span><div class="grow"><div class="t-title">' + learnTitle + '</div><div class="t-sub">' + esc(learnSub) + '</div></div><button class="btn sm" onclick="' + learnAct + '">' + (learnDone ? '再看' : learnBtn) + '</button></div>';
    h += '<div class="task ' + (clozeDone ? 'done' : '') + '"><span class="dot">✓</span><div class="grow"><div class="t-title">背诵卡 · 3 张</div><div class="t-sub">已学条文挖空复习（今日 ' + Math.min(a.cloze || 0, 3) + '/3）</div></div><a class="btn sm ghost" href="#/quiz/cloze">去背诵</a></div>';
    h += '<div class="task ' + (quizDone ? 'done' : '') + '"><span class="dot">✓</span><div class="grow"><div class="t-title">智能测验 · 10 题</div><div class="t-sub">错题、未学与未掌握优先（今日 ' + Math.min(a.quiz || 0, 10) + '/10）</div></div><button class="btn sm" onclick="App.startQuiz(\'smart\')">' + (quizDone ? '再练' : '去测验') + '</button></div>';
    h += '</div>';

    // daily article
    var seed = parseInt(todayStr().replace(/-/g, ''), 10) || 1;
    var did = (seed * 37) % 398 + 1;
    var da = ART[did];
    h += '<div class="sec-head"><h2>每日一条</h2><a href="#/read/' + did + '">查看详情 ›</a></div>';
    h += '<a class="daily" href="#/read/' + did + '"><span class="tag red">第 ' + did + ' 条</span><span class="tag">' + esc(SECBY[da.sec].short) + '</span>' +
      '<div class="q">' + esc(da.text) + '</div>' +
      (da.fangs.length ? '<div>' + da.fangs.map(function (n) { return '<span class="tag green">' + esc(n) + '</span>'; }).join('') + '</div>' : '<div class="small muted">读原文，试着说出它的辨证眼目</div>') + '</a>';
    h += huInline(did, 96);

    var dxStats = window.Diagnosis ? Diagnosis.stats() : { patterns: 35, cases: 17 };
    h += '<div class="sec-head"><h2>方证模拟辨证</h2><a href="#/diagnosis/cases">古籍医案 ›</a></div>' +
      '<a class="jl-home-entry pulse-home-link" href="#/diagnosis"><span class="jl-home-3d">辨</span><span class="grow"><b>从症状组合回到条文方证</b><small>' + dxStats.patterns + ' 个核心方证 · ' + dxStats.cases + ' 则古籍医案 · 支持点 / 矛盾点 / 关键追问</small></span><em>›</em></a>';

    // 经络穴位入口（v4.0）
    var jlS = S.jingluo || { learn: {} }, jlLearned = 0;
    Object.keys(jlS.learn || {}).forEach(function (k) { if (jlS.learn[k] > 0) jlLearned++; });
    h += '<div class="sec-head"><h2>经络穴位</h2><a href="#/meridian">3D · 大成选读 ›</a></div>' +
      '<a class="jl-home-entry" href="#/meridian"><span class="jl-home-3d">3D</span><span class="grow"><b>三维经络与穴位</b><small>362 经穴 · 十四经脉 · 《针灸大成》辅助讲解 · 已学 ' + jlLearned + '/362</small></span><em>›</em></a>';

    var pulseStats = window.Pulse ? Pulse.stats() : { learned: 0, methods: 0 };
    h += '<div class="sec-head"><h2>脉诊学习</h2><a href="#/pulse">28 脉 · 条文联动 ›</a></div>' +
      '<a class="jl-home-entry pulse-home-link" href="#/pulse"><span class="jl-home-3d">脉</span><span class="grow"><b>从八要素读懂二十八脉</b><small>诊脉 6 讲 · 类脉鉴别 · 六经与相兼脉 · 已学 ' + pulseStats.learned + '/28</small></span><em>›</em></a>';

    // liujing quick
    h += '<div class="sec-head"><h2>六经总览</h2><a href="#/sys/liujing">提纲 · 病机 · 主方 ›</a></div><div class="lj-mini">';
    D.liujing.forEach(function (l) {
      h += '<a class="m" href="#/sys/liujing" style="--c:' + l.color + '"><div class="n">' + esc(l.name) + '</div><div class="s">' + esc(l.sub) + '</div><div class="p">' + esc(l.outline) + '</div></a>';
    });
    h += '</div>';

    // quick
    h += '<div class="sec-head"><h2>修习工具</h2></div><div class="quick">' +
      '<a href="#/sys/plan"><b>12周</b>学习计划</a>' +
      '<a href="#/sys/method"><b>方法</b>学习方法论</a>' +
      '<a href="#/sys/glossary"><b>术语</b>伤寒词典</a>' +
      '<a href="#/fang"><b>113</b>方剂速查</a>' +
      '<a href="#/herb"><b>150</b>中药学课程</a>' +
      '<a href="#/quiz"><b>题库</b>测验与错题</a>' +
      '<a href="#/sys/about"><b>须知</b>使用说明</a></div>';
    return h;
  }

  /* ---------- read list ---------- */
  function renderReadList() {
    var q = ui.readQ.trim();
    var list = D.articles.filter(function (a) {
      if (ui.readSec !== 'all') {
        if (ui.readMode === 'type') {
          if (ArticleStudy.typeOf(a.id).primary !== ui.readSec) return false;
        } else if (ui.readMode === 'therapy') {
          if (ArticleStudy.therapyOf(a.id).categories.indexOf(ui.readSec) < 0) return false;
        } else if (a.sec !== parseInt(ui.readSec, 10)) return false;
      }
      var stt = S.learn[a.id] || 0;
      if (ui.readStatus === 'learn' && stt !== 1) return false;
      if (ui.readStatus === 'mastered' && stt !== 2) return false;
      if (ui.readStatus === 'fav' && !S.fav[a.id]) return false;
      if (q) {
        var hay = a.id + ' ' + a.text + ' ' + a.fangs.join(' ') + ' ' + (a.note || '') + ' ' + (showHu() && HUBY[a.id] ? HUBY[a.id].summary : '');
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var h = '';
    if (!list.length) return '<div class="empty"><b>没有找到条文</b>换个关键词或筛选条件试试</div>';
    list.forEach(function (a) {
      var stt = S.learn[a.id] || 0;
      h += '<a class="art" href="#/read/' + a.id + '">' +
        '<span class="no" style="--pc:' + SEC_COLOR[a.sec] + '">' + a.id + '</span>' +
        '<div class="tx"><p>' + esc(a.text) + '</p><div class="meta">' +
        '<span class="small muted">' + esc(SECBY[a.sec].short) + '</span>' + (ui.readMode === 'therapy' ? ArticleStudy.therapyBadge(ArticleStudy.therapyOf(a.id).primary, true) : ArticleStudy.typeBadge(ArticleStudy.typeOf(a.id).primary)) +
        a.fangs.slice(0, 2).map(function (n) { return '<span class="tag ">' + esc(n) + '</span>'; }).join('') +
        '<span class="art-badges">' +
        (S.fav[a.id] ? '<span class="fav" aria-label="已收藏">★</span>' : '') +
        (stt ? '<span class="st s' + stt + '">' + (stt === 2 ? '已掌握' : '在学') + '</span>' : '') +
        '</span></div></div></a>';
    });
    return h;
  }
  function readCountText() {
    var n = document.querySelectorAll('#read-list .art').length;
    return '共 ' + n + ' 条' + (ui.readQ ? ' · 关键词「' + esc(ui.readQ) + '」' : '');
  }
  function viewRead() {
    renderTopbar('原文', { right: '398 条' });
    var h = '';
    h += '<div class="search-box"><span class="ic">⌕</span><input id="read-search" placeholder="搜索条文、方剂、关键词…" value="' + esc(ui.readQ) + '" oninput="App.filterRead(this.value)"><span class="small muted" id="read-clear" onclick="App.clearReadQ()" style="display:' + (ui.readQ ? 'inline' : 'none') + '">清除</span></div>';
    h += '<div class="read-study-tools"><div class="seg read-mode"><button class="' + (ui.readMode === 'section' ? 'on' : '') + '" onclick="App.setReadMode(\'section\')">六经篇章</button><button class="' + (ui.readMode === 'type' ? 'on' : '') + '" onclick="App.setReadMode(\'type\')">条文类型</button><button class="' + (ui.readMode === 'therapy' ? 'on' : '') + '" onclick="App.setReadMode(\'therapy\')">治法分类</button></div><a href="#/read/map">演进脉络 ›</a></div>';
    h += '<a class="mm-entry-card" href="#/read/mindmap"><span class="mm-entry-seal">图</span><span class="grow"><b>思维导图分类整理</b><small>从六经到方药条文 · 下钻与全貌</small></span><em>进入 ›</em></a>';
    h += '<div class="chips scroll" style="margin-bottom:9px">';
    h += '<button class="chip ' + (ui.readSec === 'all' ? 'on' : '') + '" onclick="App.setReadSec(\'all\')">全部 398</button>';
    if (ui.readMode === 'type') {
      Object.keys(ARTICLE_STUDY.types).forEach(function (key) {
        var n = D.articles.filter(function (a) { return ArticleStudy.typeOf(a.id).primary === key; }).length;
        h += '<button class="chip ' + (ui.readSec === key ? 'on' : '') + '" onclick="App.setReadSec(\'' + key + '\')">' + esc(ARTICLE_STUDY.types[key].name) + ' ' + n + '</button>';
      });
    } else if (ui.readMode === 'therapy') {
      Object.keys(ARTICLE_STUDY.therapies).forEach(function (key) {
        var n = D.articles.filter(function (a) { return ArticleStudy.therapyOf(a.id).categories.indexOf(key) >= 0; }).length;
        h += '<button class="chip ' + (ui.readSec === key ? 'on' : '') + '" onclick="App.setReadSec(\'' + key + '\')">' + esc(ARTICLE_STUDY.therapies[key].name) + ' ' + n + '</button>';
      });
    } else {
      D.sections.forEach(function (s) {
        h += '<button class="chip ' + (String(s.idx) === String(ui.readSec) ? 'on' : '') + '" onclick="App.setReadSec(' + s.idx + ')">' + esc(s.short) + '</button>';
      });
    }
    h += '</div>';
    h += '<div class="chips" style="margin-bottom:8px">';
    [['all', '全部'], ['learn', '在学'], ['mastered', '已掌握'], ['fav', '★ 收藏']].forEach(function (x) {
      h += '<button class="chip red ' + (ui.readStatus === x[0] ? 'on' : '') + '" onclick="App.setReadStatus(\'' + x[0] + '\')">' + x[1] + '</button>';
    });
    h += '</div>';
    if (ui.readMode === 'type' && ui.readSec !== 'all' && ARTICLE_STUDY.types[ui.readSec]) {
      h += '<div class="type-guide"><b>' + esc(ARTICLE_STUDY.types[ui.readSec].name) + '</b><p>' + esc(ARTICLE_STUDY.types[ui.readSec].desc) + '</p><span>每条设一个主类型；详情页同时显示本条兼涉的其他类型。</span></div>';
    } else if (ui.readMode === 'therapy' && ui.readSec !== 'all' && ARTICLE_STUDY.therapies[ui.readSec]) {
      h += '<div class="type-guide therapy-guide"><b>' + esc(ARTICLE_STUDY.therapies[ui.readSec].name) + '</b><p>' + esc(ARTICLE_STUDY.therapies[ui.readSec].desc) + '</p><span>一条可兼涉多法，筛选按涉及治法计算；详情页标明主治法与学习归纳依据。</span></div>';
    }
    h += '<div id="read-list">' + renderReadList() + '</div>';
    h += '<div class="small muted" id="read-count" style="margin:-2px 2px 8px"></div>';
    return h;
  }

  function viewArticle(id) {
    var a = ART[id];
    if (!a) return '<div class="empty"><b>没有这条条文</b></div>';
    var sec = SECBY[a.sec];
    renderTopbar('第 ' + id + ' 条', { back: '#/read', right: esc(sec.short) });
    var stt = S.learn[id] || 0;
    var h = '<div class="art-detail">';
    h += '<div class="orig"><div class="no-line"><span class="no" style="color:' + SEC_COLOR[a.sec] + ';border-color:' + SEC_COLOR[a.sec] + '">' + esc(sec.short) + '</span><span class="small muted">' + esc(sec.title) + '</span>' +
      '<button class="btn sm ghost" style="margin-left:auto;padding:3px 10px" onclick="App.toggleFav(' + id + ')">' + (S.fav[id] ? '★ 已收藏' : '☆ 收藏') + '</button></div>';
    h += '<div class="txt annotated-text">' + ArticleStudy.annotatedText(id) + '</div>';
    if (ArticleStudy.termCount(id)) h += '<div class="term-hint">下划线为重点词 · 点按查看注释（本条 ' + ArticleStudy.termCount(id) + ' 处）</div>';
    var artPulses = articlePulseIds(id);
    if (a.fangs.length || artPulses.length) {
      /* 方剂与脉象同行：方剂居左，脉象标签靠右，不单独占行 */
      h += '<div class="fang-links">' + a.fangs.map(function (n) {
        var fid = FID[n];
        return fid === undefined ? '<span class="fang-link">' + esc(n) + '</span>' : '<a class="fang-link" href="#/fang/' + fid + '">' + esc(n) + '</a>';
      }).join('');
      if (artPulses.length) {
        h += '<span class="art-pulse-group">' + artPulses.map(function (pid) {
          return '<a class="art-pulse-tag" href="#/pulse/pulse/' + pid + '">' + esc(pulseNameById(pid)) + '</a>';
        }).join('') + '</span>';
      }
      h += '</div>';
    }
    /* 学习状态紧跟条文，一行三段，少占空间；在学 / 已掌握计入今日学习与打卡 */
    h += '<div class="art-learn-inline" role="group" aria-label="学习状态"><span class="ali-label">学习状态</span><div class="seg">' +
      [0, 1, 2].map(function (v) {
        return '<button class="' + (stt === v ? 'on' : '') + '" onclick="App.setLearn(' + id + ',' + v + ')">' + ['未学', '在学', '已掌握'][v] + '</button>';
      }).join('') + '</div><span class="ali-tip">计入打卡</span></div>';
    h += '</div>';

    h += ArticleStudy.therapyCard(id);
    h += '<div class="article-swipe-guide" id="swipe-guide"><span>‹ 上一条</span><b id="swipe-guide-text">左右滑动切换条文</b><span>下一条 ›</span></div>';
    h += ArticleStudy.evolutionCard(id);
    h += '<a class="mm-locate-link" href="#/read/mindmap?aid=' + id + '"><span class="mm-loc-ic">图</span><span class="grow"><b>在思维导图中查看本条位置</b><small>按六经方证层级定位，查看所属本证 / 变证与方药</small></span><em>›</em></a>';
    var cmpOther = defaultArticleCompareOther(id);
    h += '<a class="fc-detail-launch ac-detail-launch" href="' + articleCompareUrl(id, cmpOther) + '"><span>⇄</span><span class="grow"><b>与其他条文对比</b><small>默认对读第 ' + cmpOther + ' 条，也可任选 398 条中任意一条</small></span><em>开始 ›</em></a>';
    h += ArticleStudy.commentaryCard(id, huCard(id));
    if (a.note) {
      h += '<div class="note-card"><div class="label">初学者导读</div><p>' + esc(a.note) + '</p></div>';
    }

    h += '<div class="card"><div class="card-title">我的笔记</div><textarea class="note-area" id="note-' + id + '" placeholder="写下你的理解、疑问或联想…（自动保存）" oninput="App.saveNote(' + id + ', this.value)">' + esc(S.notes[id] || '') + '</textarea></div>';

    h += '<div class="pn">';
    if (id > 1) h += '<a href="#/read/' + (id - 1) + '"><span>上一条 · 第 ' + (id - 1) + ' 条</span>' + esc(ART[id - 1].text.slice(0, 16)) + '…</a>'; else h += '<span></span>';
    if (id < 398) h += '<a href="#/read/' + (id + 1) + '"><span>下一条 · 第 ' + (id + 1) + ' 条</span>' + esc(ART[id + 1].text.slice(0, 16)) + '…</a>';
    h += '</div></div>';
    return h;
  }

  function viewArticleMap(cid, qs) {
    if (cid) {
      var c = ARTICLE_STUDY.chains.filter(function (x) { return x.id === cid; })[0];
      renderTopbar('脉络详情', { back: '#/read/map', right: c ? c.ids.length + ' 节点' : '' });
      return ArticleStudy.mapDetail(cid, qs && qs.focus);
    }
    renderTopbar('条文脉络', { back: '#/read', right: '34 条主题链' });
    return ArticleStudy.mapOverview();
  }
  function viewMindmap(qs) {
    if (window.MindMapUI) return MindMapUI.view(['read', 'mindmap'], qs || {}).html;
    return '<div class="empty"><b>思维导图模块未加载</b><a href="#/read">返回原文</a></div>';
  }

  /* ---------- article comparison (v5.1) ---------- */
  function validArticleId(v) {
    var n = typeof v === 'number' ? v : parseInt(v, 10);
    return Number.isInteger(n) && n >= 1 && n <= D.articles.length ? n : -1;
  }
  function articleCompareUrl(a, b) { return '#/read/compare?a=' + a + '&b=' + b; }
  function defaultArticleCompareOther(id) {
    var a = ART[id];
    if (!a) return id === 1 ? 2 : 1;
    var best = 0, bestDist = 9999;
    D.articles.forEach(function (x) {
      if (x.id === id) return;
      var shared = x.fangs.some(function (n) { return a.fangs.indexOf(n) >= 0; });
      if (!shared) return;
      var dist = Math.abs(x.id - id);
      if (dist < bestDist) { bestDist = dist; best = x.id; }
    });
    if (best) return best;
    bestDist = 9999;
    D.articles.forEach(function (x) {
      if (x.id === id || x.sec !== a.sec) return;
      var dist = Math.abs(x.id - id);
      if (dist < bestDist) { bestDist = dist; best = x.id; }
    });
    return best || (id < D.articles.length ? id + 1 : id - 1);
  }
  function rememberArticleCompare(a, b) {
    a = validArticleId(a); b = validArticleId(b);
    if (a < 0 || b < 0 || a === b) return;
    if (!S.articleCompare) S.articleCompare = { history: [] };
    if (!Array.isArray(S.articleCompare.history)) S.articleCompare.history = [];
    var first = S.articleCompare.history[0];
    if (first && first.a === a && first.b === b) return;
    S.articleCompare.history = S.articleCompare.history.filter(function (x) { return !(x.a === a && x.b === b); });
    S.articleCompare.history.unshift({ a: a, b: b, date: todayStr() });
    if (S.articleCompare.history.length > 8) S.articleCompare.history.length = 8;
    save();
  }
  function articlePulseIds(id) {
    return window.PULSE_DATA && PULSE_DATA.articlePulses ? (PULSE_DATA.articlePulses[String(id)] || []) : [];
  }
  function pulseNameById(pid) {
    var ps = window.PULSE_DATA ? PULSE_DATA.pulses : [];
    for (var i = 0; i < ps.length; i++) if (ps[i].id === pid) return ps[i].name;
    return pid;
  }
  function pulseNameList(ids) {
    return ids.map(function (pid) { return pulseNameById(pid).replace(/脉$/, ''); }).join('、');
  }
  function articleOptions(selected) {
    return D.sections.map(function (sec) {
      var opts = D.articles.filter(function (a) { return a.sec === sec.idx; }).map(function (a) {
        var snippet = a.text.length > 18 ? a.text.slice(0, 18) + '…' : a.text;
        return '<option value="' + a.id + '"' + (a.id === selected ? ' selected' : '') + '>第 ' + a.id + ' 条 · ' + esc(snippet) + '</option>';
      }).join('');
      return '<optgroup label="' + esc(sec.short) + '">' + opts + '</optgroup>';
    }).join('');
  }
  function articleCompareData(a, b) {
    var A = ART[a], B = ART[b];
    var fa = A.fangs, fb = B.fangs;
    var commonF = fa.filter(function (n) { return fb.indexOf(n) >= 0; });
    var onlyFA = fa.filter(function (n) { return fb.indexOf(n) < 0; });
    var onlyFB = fb.filter(function (n) { return fa.indexOf(n) < 0; });
    var pa = articlePulseIds(a), pb = articlePulseIds(b);
    var commonP = pa.filter(function (id) { return pb.indexOf(id) >= 0; });
    var onlyPA = pa.filter(function (id) { return pb.indexOf(id) < 0; });
    var onlyPB = pb.filter(function (id) { return pa.indexOf(id) < 0; });
    var pta = (showHu() && HUBY[a] && HUBY[a].points) || [];
    var ptb = (showHu() && HUBY[b] && HUBY[b].points) || [];
    var commonPoints = pta.filter(function (n) { return ptb.indexOf(n) >= 0; });
    return {
      A: A, B: B, fa: fa, fb: fb, commonF: commonF, onlyFA: onlyFA, onlyFB: onlyFB,
      pa: pa, pb: pb, commonP: commonP, onlyPA: onlyPA, onlyPB: onlyPB,
      pta: pta, ptb: ptb, commonPoints: commonPoints,
      sameSec: A.sec === B.sec
    };
  }
  function acFormulaSet(label, names, side) {
    var body = names.length ? names.map(function (n) {
      var fid = FID[n];
      return fid === undefined ? '<span class="ac-link">' + esc(n) + '</span>' : '<a class="ac-link" href="#/fang/' + fid + '">' + esc(n) + '</a>';
    }).join('') : '<span class="small faint">无</span>';
    return '<div class="ac-set-row ' + side + '"><span class="ac-set-label">' + label + '</span><div class="ac-links">' + body + '</div></div>';
  }
  function acPulseSet(label, ids, side) {
    var body = ids.length ? ids.map(function (pid) {
      return '<a class="ac-link pulse" href="#/pulse/pulse/' + pid + '">' + esc(pulseNameById(pid)) + '</a>';
    }).join('') : '<span class="small faint">无</span>';
    return '<div class="ac-set-row ' + side + '"><span class="ac-set-label">' + label + '</span><div class="ac-links">' + body + '</div></div>';
  }
  function viewArticleCompare(qs) {
    qs = qs || {};
    var qa = validArticleId(qs.a), qb = validArticleId(qs.b);
    if (qa >= 0) {
      ui.articleCompare.a = qa;
      if (qb < 0) ui.articleCompare.b = defaultArticleCompareOther(qa);
    }
    if (qb >= 0) ui.articleCompare.b = qb;
    var a = validArticleId(ui.articleCompare.a), b = validArticleId(ui.articleCompare.b);
    if (a < 0) a = ui.articleCompare.a = 1;
    if (b < 0) b = ui.articleCompare.b = defaultArticleCompareOther(a);
    renderTopbar('条文对比', { back: '#/read', right: '原文 · 方证 · 脉证' });
    var h = '<div class="fc-hero ac-hero"><div class="fc-hero-k">ARTICLE COMPARE</div><h1>条文对比分析</h1><p>任选两条原文，先看原文与篇章，再比方剂、识别脉象' + (showHu() ? '和胡希恕解读要点。' : '。') + '</p></div>';
    h += '<div class="fc-selectors ac-selectors"><label class="fc-selector a"><span class="fc-side">甲方</span><select id="acA" aria-label="选择甲方条文" onchange="App.setArticleCompare(\'a\',this.value)">' + articleOptions(a) + '</select></label>' +
      '<button class="fc-swap" onclick="App.swapArticleCompare()" aria-label="交换两条条文">⇄<small>交换</small></button>' +
      '<label class="fc-selector b"><span class="fc-side">乙方</span><select id="acB" aria-label="选择乙方条文" onchange="App.setArticleCompare(\'b\',this.value)">' + articleOptions(b) + '</select></label></div>';
    var presets = [[2, 3, '2↔3 中风/伤寒'], [38, 39, '38↔39 大青龙'], [135, 138, '135↔138 陷胸'], [177, 178, '177↔178 结代'], [180, 263, '180↔263 阳明/少阳'], [71, 72, '71↔72 五苓散']];
    h += '<div class="fc-presets"><span>常用对比</span><div class="chips scroll">' + presets.map(function (x) {
      return '<button class="chip' + (a === x[0] && b === x[1] ? ' on red' : '') + '" onclick="App.chooseArticleCompare(' + x[0] + ',' + x[1] + ')">' + x[2] + '</button>';
    }).join('') + '</div></div>';
    if (a === b) {
      return h + '<div class="empty card"><b>请选择两条不同的条文</b>当前甲方与乙方相同，更换其中一条即可开始对比。</div>';
    }
    rememberArticleCompare(a, b);
    var c = articleCompareData(a, b);
    var A = c.A, B = c.B, sa = SECBY[A.sec], sb = SECBY[B.sec];
    var huA = (showHu() && HUBY[a]) || { summary: '', points: [] }, huB = (showHu() && HUBY[b]) || { summary: '', points: [] };
    h += '<div class="fc-name-grid ac-name-grid"><a class="fc-name-card a" href="#/read/' + a + '"><span>甲方 · ' + esc(sa.short) + '</span><b>第 ' + a + ' 条</b><small class="ac-name-excerpt">' + esc(A.text.slice(0, 24)) + (A.text.length > 24 ? '…' : '') + '</small><em>打开条文 ›</em></a>' +
      '<a class="fc-name-card b" href="#/read/' + b + '"><span>乙方 · ' + esc(sb.short) + '</span><b>第 ' + b + ' 条</b><small class="ac-name-excerpt">' + esc(B.text.slice(0, 24)) + (B.text.length > 24 ? '…' : '') + '</small><em>打开条文 ›</em></a></div>';
    h += '<div class="fc-metrics ac-metrics" style="grid-template-columns:repeat(' + (showHu() ? 4 : 3) + ',1fr)"><div><b>' + (c.sameSec ? '同篇' : '跨篇') + '</b><span>所属篇章</span></div><div><b>' + c.commonF.length + ' 方</b><span>共同关联方剂</span></div><div><b>' + c.commonP.length + ' 脉</b><span>共同识别脉象</span></div>' + (showHu() ? '<div><b>' + c.commonPoints.length + ' 个</b><span>共同解读要点</span></div>' : '') + '</div>';

    var conclusion = '';
    conclusion += '<p>' + (c.sameSec ? '两条同属<b>' + esc(sa.short) + '</b>，可把同一篇章的共同语境作为底色，再比较主症、兼症、方药与转归。' : '这是跨篇比较：甲方属<b>' + esc(sa.short) + '</b>，乙方属<b>' + esc(sb.short) + '</b>。先分清各自所在篇章与病位病性，不把相似字面直接等同。') + '</p>';
    if (c.commonF.length) conclusion += '<p>原文卡共同关联方剂：<b>' + esc(c.commonF.join('、')) + '</b>。可继续进入方卡核对组成与方证。</p>';
    else if (c.fa.length || c.fb.length) conclusion += '<p>原文卡关联方剂不同：甲方为<b>' + esc(c.fa.length ? c.fa.join('、') : '未标方名') + '</b>，乙方为<b>' + esc(c.fb.length ? c.fb.join('、') : '未标方名') + '</b>。</p>';
    else conclusion += '<p>两条原文均未直接标出方名，比较重点应放在主症、病机、治法与转归。</p>';
    if (c.commonP.length) conclusion += '<p>两条都识别到<b>' + esc(pulseNameList(c.commonP)) + '</b>。相同脉象仍须放回各自症状与治疗经过中理解，不能据此认定同证同方。</p>';
    else if (c.pa.length || c.pb.length) conclusion += '<p>识别脉象不同：甲方为<b>' + esc(c.pa.length ? pulseNameList(c.pa) : '未识别到具体28脉名') + '</b>；乙方为<b>' + esc(c.pb.length ? pulseNameList(c.pb) : '未识别到具体28脉名') + '</b>。</p>';
    else conclusion += '<p>两条均未识别到具体28脉名，宜重点对读证候、误治经过、治法与预后。</p>';
    if (c.commonPoints.length) conclusion += '<p>胡希恕解读的共同关键词：<b>' + esc(c.commonPoints.join('、')) + '</b>，可作为继续展开差异的锚点。</p>';
    conclusion += '<div class="fc-caution">对比只归纳内置原文、方剂标签、脉象识别' + (showHu() ? '与学习精编文本' : '') + '；标签相同不等于病机相同，不构成选方或临床依据。</div>';
    h += '<div class="card fc-reading ac-reading-conclusion"><div class="card-title">对比结论 · 学习抓手</div>' + conclusion + '</div>';

    h += '<div class="sec-head"><h2>原文逐字对读</h2><span class="small muted">完整原文 · 可点入详情</span></div>';
    h += '<div class="ac-text-grid"><a class="ac-text-card a" href="#/read/' + a + '"><span>甲方 · 第 ' + a + ' 条 · ' + esc(sa.short) + '</span><p>' + esc(A.text) + '</p><em>打开第 ' + a + ' 条 ›</em></a>' +
      '<a class="ac-text-card b" href="#/read/' + b + '"><span>乙方 · 第 ' + b + ' 条 · ' + esc(sb.short) + '</span><p>' + esc(B.text) + '</p><em>打开第 ' + b + ' 条 ›</em></a></div>';

    function compareRow(label, va, vb) {
      return '<div class="fc-compare-row"><span class="fc-label">' + label + '</span><span>' + esc(va) + '</span><span>' + esc(vb) + '</span></div>';
    }
    h += '<div class="card"><div class="card-title">条文要素对照</div><div class="fc-compare-table ac-table"><div class="fc-compare-row head"><span>项目</span><span>第 ' + a + ' 条</span><span>第 ' + b + ' 条</span></div>' +
      compareRow('所属篇章', sa.short, sb.short) +
      compareRow('关联方剂', c.fa.length ? c.fa.join('、') : '—', c.fb.length ? c.fb.join('、') : '—') +
      compareRow('识别脉象', c.pa.length ? pulseNameList(c.pa) : '—', c.pb.length ? pulseNameList(c.pb) : '—') +
      (showHu() ? compareRow('胡老要点', c.pta.length ? c.pta.join(' · ') : '—', c.ptb.length ? c.ptb.join(' · ') : '—') : '') +
      compareRow('学习状态', ['未学', '在学', '已掌握'][S.learn[a] || 0], ['未学', '在学', '已掌握'][S.learn[b] || 0]) +
      compareRow('我的收藏', S.fav[a] ? '★ 已收藏' : '未收藏', S.fav[b] ? '★ 已收藏' : '未收藏') + '</div></div>';

    h += '<div class="card"><div class="card-title">关联方剂对照</div>' +
      acFormulaSet('共同', c.commonF, 'common') + acFormulaSet('仅甲', c.onlyFA, 'a') + acFormulaSet('仅乙', c.onlyFB, 'b');
    var fidA = A.fangs.length ? FID[A.fangs[0]] : undefined, fidB = B.fangs.length ? FID[B.fangs[0]] : undefined;
    if (fidA !== undefined && fidB !== undefined && fidA !== fidB) {
      h += '<a class="text-link" href="#/fang/compare?a=' + fidA + '&b=' + fidB + '">继续对比「' + esc(A.fangs[0]) + '」与「' + esc(B.fangs[0]) + '」→</a>';
    }
    h += '</div>';

    h += '<div class="card"><div class="card-title">识别脉象对照</div>' +
      acPulseSet('共同', c.commonP, 'common') + acPulseSet('仅甲', c.onlyPA, 'a') + acPulseSet('仅乙', c.onlyPB, 'b') +
      '<div class="small faint ac-footnote">识别依据原文“脉”字语境：相兼脉拆开，否定词、校注异文及非脉名用字不计。</div></div>';

    if (showHu()) {
      h += '<div class="sec-head hu-compare-heading"><h2>胡希恕解读对读</h2><span class="small muted">学习精编 · 非逐字原话</span></div>';
      h += '<div class="ac-reading-grid hu-compare-content"><div class="ac-hu a"><span>甲方 · 第 ' + a + ' 条</span><p>' + esc(huA.summary || '本条暂无学习精编。') + '</p>' + (c.pta.length ? '<div class="chips">' + c.pta.map(function (p) { return '<span class="chip' + (c.commonPoints.indexOf(p) >= 0 ? ' on' : '') + '">' + esc(p) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
        '<div class="ac-hu b"><span>乙方 · 第 ' + b + ' 条</span><p>' + esc(huB.summary || '本条暂无学习精编。') + '</p>' + (c.ptb.length ? '<div class="chips">' + c.ptb.map(function (p) { return '<span class="chip' + (c.commonPoints.indexOf(p) >= 0 ? ' on' : '') + '">' + esc(p) + '</span>'; }).join('') + '</div>' : '') + '</div></div>';
    }

    var hist = (S.articleCompare.history || []).filter(function (x) { return validArticleId(x.a) >= 0 && validArticleId(x.b) >= 0 && x.a !== x.b; }).slice(0, 6);
    if (hist.length) {
      h += '<div class="card fc-history"><div class="card-title">最近条文对比 <span class="small muted">仅保存在本机</span></div><div class="chips">' + hist.map(function (x) {
        return '<a class="chip" href="' + articleCompareUrl(x.a, x.b) + '">第 ' + x.a + ' 条 ↔ 第 ' + x.b + ' 条</a>';
      }).join('') + '</div></div>';
    }
    h += '<div class="source-note">对比内容由 App 内置 398 条原文、方剂标签、脉象语境识别' + (showHu() ? '与胡希恕学习精编' : '') + '自动归纳。脉象识别是学习索引，不替代完整辨证；本页仅供经典学习，不作为临床诊疗、选方或用药依据。</div>';
    return h;
  }

  /* ---------- fang ---------- */
  function fangGroupName(gid) {
    for (var i = 0; i < D.groups.length; i++) if (D.groups[i].id === gid) return D.groups[i].name;
    return '';
  }
  function renderFangList() {
    var q = ui.fangQ.trim();
    var list = D.formulas.filter(function (f) {
      if (ui.fangGroup !== 'all' && f.group !== ui.fangGroup) return false;
      if (q) {
        var hay = f.name + ' ' + f.eff + ' ' + f.zheng + ' ' + f.herbs.map(function (x) { return x.name; }).join(' ');
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (!list.length) return '<div class="empty"><b>没有找到方剂</b>换个关键词试试</div>';
    return list.map(function (f) {
      var idx = FID[f.name];
      return '<a class="fang-item" href="#/fang/' + idx + '">' +
        '<span class="seal-sq">' + esc(f.name.charAt(0)) + '</span>' +
        '<div class="grow"><div class="fn">' + esc(f.name) + ' <span class="tag" style="font-weight:400">' + esc(fangGroupName(f.group)) + '</span></div>' +
        '<div class="fe">' + esc(f.eff) + ' · ' + esc(f.zheng) + '</div>' +
        '<div class="fh">' + esc(f.herbs.map(function (x) { return x.name; }).join('、') || '原方已佚') + '</div></div></a>';
    }).join('');
  }
  function viewFangList() {
    renderTopbar('方剂', { right: '113 方' });
    var h = '';
    h += '<a class="fc-launch" href="#/fang/compare"><span class="fc-launch-ic">⇄</span><span class="grow"><b>方剂对比分析</b><small>共有药 · 独有药 · 剂量炮制 · 功效主治</small></span><em>开始对比 ›</em></a>';
    h += '<div class="search-box"><span class="ic">⌕</span><input id="fang-search" placeholder="搜索方名、功效、药物（如 桂枝、白虎）…" value="' + esc(ui.fangQ) + '" oninput="App.filterFang(this.value)"></div>';
    h += '<div class="chips scroll" style="margin-bottom:9px"><button class="chip ' + (ui.fangGroup === 'all' ? 'on' : '') + '" onclick="App.setFangGroup(\'all\')">全部 113</button>';
    D.groups.forEach(function (g) {
      h += '<button class="chip ' + (ui.fangGroup === g.id ? 'on' : '') + '" onclick="App.setFangGroup(\'' + g.id + '\')">' + esc(g.name) + '</button>';
    });
    h += '</div><div id="fang-list">' + renderFangList() + '</div>';
    return h;
  }
  function viewFangDetail(id) {
    var f = D.formulas[id];
    if (!f) return '<div class="empty"><b>没有这首方剂</b></div>';
    renderTopbar(f.name, { back: '#/fang', right: esc(fangGroupName(f.group)) });
    var h = '';
    h += '<div class="fang-hero"><div class="grp">' + esc(fangGroupName(f.group)) + '</div><h1>' + esc(f.name) + '</h1>' +
      '<div class="eff"><b>功效</b>　' + esc(f.eff) + '</div><div class="zh">' + esc(f.zheng) + '</div></div>';

    var detailGroup = D.groups.filter(function (g) { return g.id === f.group; })[0];
    var detailOther = detailGroup ? detailGroup.names.filter(function (n) { return n !== f.name && FID[n] !== undefined; })[0] : null;
    var compareOther = detailOther !== null && detailOther !== undefined ? FID[detailOther] : (id === 0 ? 17 : 0);
    h += '<a class="fc-detail-launch" href="#/fang/compare?a=' + id + '&b=' + compareOther + '"><span>⇄</span><span class="grow"><b>与其他方剂对比</b><small>默认对比 ' + esc(D.formulas[compareOther].name) + '，也可任选 113 方</small></span><em>开始 ›</em></a>';

    h += '<div class="card"><div class="card-title">组成（' + f.herbs.length + ' 味）</div>';
    if (f.herbs.length) {
      f.herbs.forEach(function (x) {
        var hn = D.herbAliases[x.name] || x.name;
        var ht = HID[hn] !== undefined ? '<a class="herb-row" href="' + herbLink(hn) + '"><span class="hn">' + esc(x.name) + '</span>' + (x.proc ? '<span class="hp">' + esc(x.proc) + '</span>' : '') + '<span class="ha">' + esc(x.amount) + '</span><span class="hgo">药卡 ›</span></a>' : '<div class="herb-row"><span class="hn">' + esc(x.name) + '</span>' + (x.proc ? '<span class="hp">' + esc(x.proc) + '</span>' : '') + '<span class="ha">' + esc(x.amount) + '</span></div>';
        h += ht;
      });
      h += '<div class="small faint" style="margin-top:9px">点击药名查看性味归经、功效、禁忌与经典对照。剂量为《伤寒论》原文（两、枚、升等汉制单位），现代临床须由执业中医师辨证处方。</div>';
    } else h += '<div class="small muted">原文仅存方名，药物组成已佚。</div>';
    h += '</div>';

    if (f.prep) h += '<div class="card"><div class="card-title">煎服法与方后注</div><div class="prep">' + esc(f.prep) + '</div></div>';

    if (window.ArticleStudy && ArticleStudy.clinicalEvidenceFormulaCard) h += ArticleStudy.clinicalEvidenceFormulaCard(f, false);

    h += '<div class="card"><div class="card-title">原文（' + f.arts.length + ' 条）</div>';
    var shown = f.arts.length > 8 ? f.arts.slice(0, 8) : f.arts;
    var rest = f.arts.length > 8 ? f.arts.slice(8) : [];
    function artLine(aid) {
      var a = ART[aid];
      return '<a class="rel-art" href="#/read/' + aid + '"><span class="rn">第' + aid + '条</span><span class="rt">' + esc(a.text) + '</span></a>';
    }
    shown.forEach(function (aid) { h += artLine(aid); });
    if (rest.length) {
      h += '<details><summary class="small muted" style="padding:8px 0;cursor:pointer">展开其余 ' + rest.length + ' 条 ›</summary>' + rest.map(artLine).join('') + '</details>';
    }
    h += '</div>';

    var same = D.groups.filter(function (g) { return g.id === f.group; })[0];
    if (same && same.names.length > 1) {
      h += '<div class="card"><div class="card-title">类方比较 · ' + esc(same.name) + '</div><div class="small muted" style="margin-bottom:9px">' + esc(same.desc) + '</div><div class="same-group">';
      same.names.forEach(function (n) {
        if (n === f.name) return;
        var i2 = FID[n];
        if (i2 !== undefined) h += '<a href="#/fang/' + i2 + '">' + esc(n) + '</a>';
      });
      h += '</div></div>';
    }
    return h;
  }


  /* ---------- formula comparison (v4.1) ---------- */
  function validFangId(v) {
    var n = typeof v === 'number' ? v : parseInt(v, 10);
    return Number.isInteger(n) && n >= 0 && n < D.formulas.length ? n : -1;
  }
  function fangCompareUrl(a, b) { return '#/fang/compare?a=' + a + '&b=' + b; }
  function canonFangHerb(name) { return D.herbAliases[name] || name; }
  function rememberFangCompare(a, b) {
    a = validFangId(a); b = validFangId(b);
    if (a < 0 || b < 0 || a === b) return;
    if (!S.fangCompare) S.fangCompare = { history: [] };
    if (!Array.isArray(S.fangCompare.history)) S.fangCompare.history = [];
    var first = S.fangCompare.history[0];
    if (first && first.a === a && first.b === b) return;
    S.fangCompare.history = S.fangCompare.history.filter(function (x) { return !(x.a === a && x.b === b); });
    S.fangCompare.history.unshift({ a: a, b: b, date: todayStr() });
    if (S.fangCompare.history.length > 8) S.fangCompare.history.length = 8;
    save();
  }
  function fangCompareData(fa, fb) {
    var ma = {}, mb = {}, ka = [], kb = [];
    fa.herbs.forEach(function (x) { var k = canonFangHerb(x.name); if (!ma[k]) ka.push(k); ma[k] = x; });
    fb.herbs.forEach(function (x) { var k = canonFangHerb(x.name); if (!mb[k]) kb.push(k); mb[k] = x; });
    var common = ka.filter(function (k) { return mb[k]; });
    var onlyA = ka.filter(function (k) { return !mb[k]; });
    var onlyB = kb.filter(function (k) { return !ma[k]; });
    var union = ka.concat(kb.filter(function (k) { return !ma[k]; }));
    var doseDiff = common.filter(function (k) { return ma[k].amount !== mb[k].amount || (ma[k].proc || '') !== (mb[k].proc || ''); });
    var commonArts = fa.arts.filter(function (id) { return fb.arts.indexOf(id) >= 0; });
    return {
      ma: ma, mb: mb, common: common, onlyA: onlyA, onlyB: onlyB, union: union,
      doseDiff: doseDiff, commonArts: commonArts,
      onlyArtsA: fa.arts.filter(function (id) { return commonArts.indexOf(id) < 0; }),
      onlyArtsB: fb.arts.filter(function (id) { return commonArts.indexOf(id) < 0; }),
      similarity: union.length ? Math.round(common.length / union.length * 100) : 0
    };
  }
  function fangOptions(selected) {
    return D.groups.map(function (g) {
      var opts = g.names.map(function (n) {
        var id = FID[n]; if (id === undefined) return '';
        return '<option value="' + id + '"' + (id === selected ? ' selected' : '') + '>' + esc(n) + '（' + D.formulas[id].herbs.length + ' 味）</option>';
      }).join('');
      return '<optgroup label="' + esc(g.name) + '">' + opts + '</optgroup>';
    }).join('');
  }
  function fcHerbName(key, x, other) {
    var hn = canonFangHerb(x.name);
    var main = HID[hn] !== undefined ? '<a href="' + herbLink(hn) + '">' + esc(x.name) + '<small>药卡 ›</small></a>' : '<span>' + esc(x.name) + '</span>';
    var alias = other && other.name !== x.name ? '<div class="fc-alias">另一方作「' + esc(other.name) + '」</div>' : '';
    return main + alias;
  }
  function fcAmount(x) {
    if (!x) return '<span class="fc-none">—</span>';
    return '<span class="fc-dose">' + esc(x.amount || '原文未标') + '</span>' + (x.proc ? '<small>' + esc(x.proc) + '</small>' : '');
  }
  function fcUniqueHerbs(f, keys, map, otherName, side) {
    var rows = keys.length ? keys.map(function (k) {
      var x = map[k];
      return '<div class="fc-unique-row"><span class="fc-uname">' + fcHerbName(k, x) + '</span><span class="fc-uamt">' + fcAmount(x) + '</span></div>';
    }).join('') : '<div class="fc-no-unique">无独有药味</div>';
    return '<section class="fc-unique-side ' + side + '"><h4><span>' + (side === 'a' ? '甲' : '乙') + '</span><b>仅' + esc(f.name) + '</b><em>' + keys.length + ' 味</em></h4>' + rows + '</section>';
  }
  function fcArticleList(ids, empty) {
    if (!ids.length) return '<div class="fc-art-empty">' + empty + '</div>';
    function line(id) {
      var a = ART[id];
      return '<a class="fc-art" href="#/read/' + id + '"><span>第 ' + id + ' 条</span><span>' + esc(a.text) + '</span><em>›</em></a>';
    }
    var h = ids.slice(0, 3).map(line).join('');
    if (ids.length > 3) h += '<details class="fc-art-more"><summary>展开其余 ' + (ids.length - 3) + ' 条 ›</summary>' + ids.slice(3).map(line).join('') + '</details>';
    return h;
  }
  function viewFangCompare(qs) {
    qs = qs || {};
    var qa = validFangId(qs.a), qb = validFangId(qs.b);
    if (qa >= 0) ui.fangCompare.a = qa;
    if (qb >= 0) ui.fangCompare.b = qb;
    var a = ui.fangCompare.a, b = ui.fangCompare.b;
    if (validFangId(a) < 0) a = ui.fangCompare.a = 0;
    if (validFangId(b) < 0) b = ui.fangCompare.b = 17;
    renderTopbar('方剂对比', { back: '#/fang', right: '组成 · 方证 · 原文' });
    var h = '<div class="fc-hero"><div class="fc-hero-k">FORMULA COMPARE</div><h1>方剂对比分析</h1><p>先找共有药，再看独有药与剂量炮制，最后回到功效、主证和原文。</p></div>';
    h += '<div class="fc-selectors"><label class="fc-selector a"><span class="fc-side">甲方</span><select id="fcA" aria-label="选择甲方" onchange="App.setFangCompare(\'a\',this.value)">' + fangOptions(a) + '</select></label>' +
      '<button class="fc-swap" onclick="App.swapFangCompare()" aria-label="交换两方">⇄<small>交换</small></button>' +
      '<label class="fc-selector b"><span class="fc-side">乙方</span><select id="fcB" aria-label="选择乙方" onchange="App.setFangCompare(\'b\',this.value)">' + fangOptions(b) + '</select></label></div>';
    var presets = [['桂枝汤', '麻黄汤'], ['桂枝汤', '桂枝加葛根汤'], ['大青龙汤', '小青龙汤'], ['半夏泻心汤', '甘草泻心汤'], ['桂枝汤', '桂枝加芍药汤']];
    h += '<div class="fc-presets"><span>常用对比</span><div class="chips scroll">' + presets.map(function (pair) {
      var x = FID[pair[0]], y = FID[pair[1]];
      return '<button class="chip' + (a === x && b === y ? ' on red' : '') + '" onclick="App.chooseFangCompare(' + x + ',' + y + ')">' + esc(pair[0]) + ' ↔ ' + esc(pair[1]) + '</button>';
    }).join('') + '</div></div>';
    if (a === b) {
      return h + '<div class="empty card"><b>请选择两首不同的方剂</b>当前甲方与乙方相同，更换其中一方即可开始对比。</div>';
    }
    rememberFangCompare(a, b);
    var fa = D.formulas[a], fb = D.formulas[b], c = fangCompareData(fa, fb);
    var ga = fangGroupName(fa.group), gb = fangGroupName(fb.group), sameGroup = fa.group === fb.group;
    h += '<div class="fc-name-grid"><a class="fc-name-card a" href="#/fang/' + a + '"><span>甲方 · ' + esc(ga) + '</span><b>' + esc(fa.name) + '</b><small>' + fa.herbs.length + ' 味 · ' + fa.arts.length + ' 条原文</small><em>查看方卡 ›</em></a>' +
      '<a class="fc-name-card b" href="#/fang/' + b + '"><span>乙方 · ' + esc(gb) + '</span><b>' + esc(fb.name) + '</b><small>' + fb.herbs.length + ' 味 · ' + fb.arts.length + ' 条原文</small><em>查看方卡 ›</em></a></div>';
    h += '<div class="fc-metrics"><div><b>' + c.common.length + '</b><span>共有药</span></div><div><b>' + c.onlyA.length + ' / ' + c.onlyB.length + '</b><span>甲 / 乙独有药</span></div><div><b>' + c.doseDiff.length + '</b><span>共有药量制不同</span></div><div><b>' + c.similarity + '%</b><span>药味重合度</span></div></div>';

    h += '<div class="card fc-reading"><div class="card-title">对比结论 · 学习抓手</div><p>' +
      (sameGroup ? '两方同属<b>' + esc(ga) + '</b>，可先用共有药理解共同的组方基础，再抓各自独有药与量制变化。' : '这是跨类方比较：甲方属<b>' + esc(ga) + '</b>，乙方属<b>' + esc(gb) + '</b>。先辨功效与主证，不要仅凭共有药推断可以替换。') + '</p>' +
      '<p>两方共有 <b>' + c.common.length + '</b> 味；甲方独有 <b>' + c.onlyA.length + '</b> 味，乙方独有 <b>' + c.onlyB.length + '</b> 味。共有药中有 <b>' + c.doseDiff.length + '</b> 味的原文剂量或炮制不同。</p>' +
      (c.commonArts.length ? '<p>两方共同关联 <b>' + c.commonArts.length + '</b> 条原文，可在“回到原文”中直接对读。</p>' : '<p>两方没有共同关联的条文，宜分别回到各自原文抓主症。</p>') +
      '<div class="fc-caution">药味重合度按归一后的药名计算，不含剂量权重；重合不代表功效相同，更不构成选方建议。</div></div>';

    function compareRow(label, va, vb, cls) {
      return '<div class="fc-compare-row ' + (cls || '') + '"><span class="fc-label">' + label + '</span><span>' + esc(va) + '</span><span>' + esc(vb) + '</span></div>';
    }
    h += '<div class="card"><div class="card-title">功效与主证对照</div><div class="fc-compare-table"><div class="fc-compare-row head"><span>项目</span><span>' + esc(fa.name) + '</span><span>' + esc(fb.name) + '</span></div>' +
      compareRow('类方归属', ga, gb) + compareRow('功效', fa.eff, fb.eff, 'eff') + compareRow('主治 / 方证', fa.zheng, fb.zheng, 'zheng') + compareRow('组成', fa.herbs.length + ' 味', fb.herbs.length + ' 味') + compareRow('相关原文', fa.arts.length + ' 条', fb.arts.length + ' 条') + '</div></div>';

    h += '<div class="card"><div class="card-title">共有药 · ' + c.common.length + ' 味 <span class="small muted">对照原文剂量与炮制</span></div>';
    if (c.common.length) {
      h += '<div class="fc-common-head"><span>药味</span><span>' + esc(fa.name) + '</span><span>' + esc(fb.name) + '</span></div>' + c.common.map(function (k) {
        var x = c.ma[k], y = c.mb[k], diff = c.doseDiff.indexOf(k) >= 0;
        return '<div class="fc-common-row' + (diff ? ' diff' : '') + '"><span class="fc-hname">' + fcHerbName(k, x, y) + (diff ? '<i>量制不同</i>' : '<i class="same">量制相同</i>') + '</span><span class="fc-hamt">' + fcAmount(x) + '</span><span class="fc-hamt">' + fcAmount(y) + '</span></div>';
      }).join('');
    } else h += '<div class="fc-art-empty">两方没有共有药味，重点比较各自组成与方证。</div>';
    h += '<div class="small faint" style="margin-top:8px">药名按本草药名归一（如芍药/白芍）；“量制相同”仅指当前原文文本一致。</div></div>';

    h += '<div class="fc-unique-grid">' + fcUniqueHerbs(fa, c.onlyA, c.ma, fb.name, 'a') + fcUniqueHerbs(fb, c.onlyB, c.mb, fa.name, 'b') + '</div>';

    h += '<div class="card"><div class="card-title">煎服法与方后注 <span class="small muted">' + ((fa.prep || '') === (fb.prep || '') ? '文本相同' : '两方有差异') + '</span></div><div class="small muted" style="margin-bottom:9px">展开逐字对读；先煎、后下、去滓再煎、服后啜粥等都可能影响方义理解。</div>' +
      [fa, fb].map(function (f, i) {
        return '<details class="fc-prep"' + (i === 0 ? ' open' : '') + '><summary><span>' + (i === 0 ? '甲' : '乙') + '</span><b>' + esc(f.name) + '</b><em>展开 ›</em></summary><p>' + esc(f.prep || '原文未附煎服法。') + '</p></details>';
      }).join('') + '</div>';

    h += '<div class="card"><div class="card-title">回到原文 · 方证互证</div>';
    h += '<div class="fc-art-section"><h4>两方共有原文 <span>' + c.commonArts.length + ' 条</span></h4>' + fcArticleList(c.commonArts, '没有两方共同关联的原文。') + '</div>';
    h += '<div class="fc-art-section"><h4>甲方其他原文 <span>' + c.onlyArtsA.length + ' 条</span></h4>' + fcArticleList(c.onlyArtsA, '甲方原文均与乙方共有。') + '</div>';
    h += '<div class="fc-art-section"><h4>乙方其他原文 <span>' + c.onlyArtsB.length + ' 条</span></h4>' + fcArticleList(c.onlyArtsB, '乙方原文均与甲方共有。') + '</div></div>';

    var hist = (S.fangCompare.history || []).filter(function (x) { return validFangId(x.a) >= 0 && validFangId(x.b) >= 0 && x.a !== x.b; }).slice(0, 6);
    if (hist.length) {
      h += '<div class="card fc-history"><div class="card-title">最近对比 <span class="small muted">仅保存在本机</span></div><div class="chips">' + hist.map(function (x) {
        return '<a class="chip" href="' + fangCompareUrl(x.a, x.b) + '">' + esc(D.formulas[x.a].name) + ' ↔ ' + esc(D.formulas[x.b].name) + '</a>';
      }).join('') + '</div></div>';
    }
    h += '<div class="source-note">对比内容由 App 内置的 113 方数据自动归纳：药味、剂量、炮制、功效、主证、煎服法与关联条文均保留原卡入口。仅供经典学习，不作为临床选方、加减或用药依据。</div>';
    return h;
  }

  /* ---------- system ---------- */
  function viewSys() {
    renderTopbar('体系', { right: '六经为纲' });
    var h = '';
    h += '<div class="hub-grid">';
    h += '<a class="hub-card wide" href="#/sys/liujing"><span class="ic">经</span><div><div class="hc-k">CORE · 核心</div><div class="hc-t">六经辨证总览</div><div class="hc-d">提纲、病位病性、主方、欲解时、传变关系</div></div></a>';
    h += '<a class="hub-card" href="#/sys/method"><div class="hc-k">METHOD</div><div class="hc-t">学习方法</div><div class="hc-d">六步法 · 三步读条文 · 常见误区 · 书单</div></a>';
    h += '<a class="hub-card" href="#/sys/plan"><div class="hc-k">PLAN · 84 天</div><div class="hc-t">12 周计划</div><div class="hc-d">每天 5 条，从太阳到差后，一周一单元</div></a>';
    h += '<a class="hub-card" href="#/sys/glossary"><div class="hc-k">GLOSSARY</div><div class="hc-t">术语词典</div><div class="hc-d">六经、传变、辨证、方药术语速查</div></a>';
    h += '<a class="hub-card" href="#/sys/about"><div class="hc-k">ABOUT</div><div class="hc-t">使用说明</div><div class="hc-d">怎么学、怎么测、安全声明</div></a>';
    h += '</div>';
    h += '<div class="card" style="margin-top:12px"><div class="card-title">一句话记住《伤寒论》</div><p class="serif" style="margin:0;font-size:15.5px;line-height:1.9;color:var(--ink2)">「六经为纲，八纲为用，方证为眼。」<br>先立框架（读体系），再读原文（抓主症），最后落到方证与类方比较——这就是本应用带你走的路线。</p></div>';
    return h;
  }

  function viewLiujing() {
    renderTopbar('六经辨证', { back: '#/sys', right: '总览与传变' });
    var h = '';
    // overview table
    h += '<div class="card"><div class="card-title">六经速览</div><table class="overview"><tr><th>六经</th><th>病性</th><th>主方</th><th>欲解时</th></tr>';
    D.liujing.forEach(function (l) {
      h += '<tr><td><a class="ljn" style="--c:' + l.color + '" href="#/read/' + l.outlineArt + '">' + esc(l.name) + '</a></td><td>' + esc(l.sub) + '</td><td>' + l.main.map(function (n) { return esc(n); }).join('、') + '</td><td>' + esc(l.jie.split('（')[0]) + '</td></tr>';
    });
    h += '</table><div class="small faint" style="margin-top:8px">点击六经名可查看提纲原文。欲解时为该经病缓解的时辰，宜结合临床理解，不必拘泥。</div></div>';
    if (showHu()) h += '<div class="hu-framework"><div class="hu-head"><span class="hu-seal">胡</span><div class="grow"><b>胡希恕：六经来自八纲</b><span>先辨病位，再辨阴阳，不拘经络名相</span></div></div><div class="hu-six"><div><b>太阳</b><span>表阳证</span></div><div><b>少阴</b><span>表阴证</span></div><div><b>阳明</b><span>里阳证</span></div><div><b>太阴</b><span>里阴证</span></div><div><b>少阳</b><span>半表半里阳证</span></div><div><b>厥阴</b><span>半表半里阴证</span></div></div><p>胡老读条文时，以“六经—八纲—方证”为主线：六经定病位与病性，最后仍须落到当前脉证和相应方证。此栏是胡老学术视角；页面其余传变内容保留作教材对照。</p><a href="#/read/1">从太阳提纲开始 ›</a><a href="#/read/180">阳明提纲</a><a href="#/read/263">少阳提纲</a><a href="#/read/326">厥阴提纲</a></div>';

    // flow
    h += '<div class="card"><div class="card-title">六经传变</div><div class="flow">';
    D.liujing.forEach(function (l, i) {
      h += '<div class="step"><span class="dotc" style="--c:' + l.color + '"></span><span class="fn">' + esc(l.name.replace('病', '')) + '</span><span class="fs">' + esc(l.sub) + '</span></div>';
      if (i < D.liujing.length - 1) h += '<div class="arrow">↓</div>';
    });
    h += '</div><div class="small muted" style="margin-top:9px">循经传：按上列次序传变。此外还有越经传、表里传、直中、合病、并病、两感。</div>';
    h += '<div class="chg"><span class="box">表里传：太阳 ↔ 少阴</span><span class="box">阳明 ↔ 太阴</span><span class="box">少阳 ↔ 厥阴</span></div>';
    h += '<div class="divider"></div>';
    h += '<div class="kv"><span class="k">合病</span><span class="v">两经或三经证候同时出现，如太阳与阳明合病。</span></div>' +
      '<div class="kv"><span class="k">并病</span><span class="v">一经证候未罢，又出现另一经证候，如太阳少阳并病。</span></div>' +
      '<div class="kv"><span class="k">直中</span><span class="v">病邪不经三阳，直接侵犯三阴，多见于正虚者。</span></div>' +
      '<div class="kv"><span class="k">坏病</span><span class="v">误治后证候杂乱，治则：观其脉证，知犯何逆，随证治之。</span></div>';
    h += '</div>';

    // six cards
    h += '<div class="sec-head"><h2>六经详解</h2><span class="small muted">点开逐经学习</span></div>';
    D.liujing.forEach(function (l, i) {
      h += '<details class="lj"' + (i === 0 ? ' open' : '') + '><summary><span class="bar" style="--c:' + l.color + '"></span><div><div class="nm">' + esc(l.name) + '</div><div class="sb">' + esc(l.sub) + ' · ' + esc(l.pos) + '</div></div><span class="arw">›</span></summary><div class="lj-body">' +
        '<div class="kv"><span class="k">提纲</span><span class="v outline"><a href="#/read/' + l.outlineArt + '" style="display:block">' + esc(l.outline) + '</a><span class="small muted" style="font-weight:400">——第 ' + l.outlineArt + ' 条，点击读原文</span></span></div>' +
        '<div class="kv"><span class="k">病位</span><span class="v">' + esc(l.pos) + '</span></div>' +
        '<div class="kv"><span class="k">病性</span><span class="v">' + esc(l.nature) + '</span></div>' +
        '<div class="kv"><span class="k">主症</span><span class="v">' + l.key.map(function (k) { return '· ' + esc(k); }).join('<br>') + '</span></div>' +
        '<div class="kv"><span class="k">治法</span><span class="v">' + esc(l.method) + '</span></div>' +
        '<div class="kv"><span class="k">主方</span><span class="v">' + l.main.map(function (n) { return '<a class="cl" href="#/fang/' + FID[n] + '">' + esc(n) + '</a>'; }).join('') + '</span></div>' +
        '<div class="kv"><span class="k">常用方</span><span class="v">' + l.more.map(function (n) { return FID[n] !== undefined ? '<a class="cl" href="#/fang/' + FID[n] + '">' + esc(n) + '</a>' : '<span class="cl">' + esc(n) + '</span>'; }).join('') + '</span></div>' +
        '<div class="kv"><span class="k">欲解时</span><span class="v">' + esc(l.jie) + '</span></div>' +
        '<div class="kv"><span class="k">学习提示</span><span class="v">' + esc(l.teach) + '</span></div>' +
        '</div></details>';
    });

    h += '<div class="sec-head"><h2>附篇</h2></div>';
    D.fujian.forEach(function (f) {
      h += '<div class="card"><div class="card-title">' + esc(f.name) + ' <span class="small muted" style="font-weight:400;margin-left:auto">' + esc(f.range) + '</span></div><div style="font-size:13.5px;line-height:1.85;color:var(--ink2)">' + esc(f.desc) + '</div></div>';
    });
    return h;
  }

  function viewMethod() {
    renderTopbar('学习方法', { back: '#/sys', right: '初学者路线' });
    var h = '';
    h += '<div class="card"><div class="card-title">先记住这句话</div><p class="serif" style="margin:0;font-size:16px;line-height:1.9;color:var(--ink)">《伤寒论》不是一本「方书」，而是一套<b style="color:var(--red)">辨证论治的思维系统</b>：六经定位，八纲定性，方证落地。学习的目标不是背完 398 条，而是见到证候能推出六经、八纲与方证。</p></div>';
    D.methods.forEach(function (m) {
      h += '<div class="method-card"><span class="mi">' + esc(m.icon) + '</span><div><h3>' + esc(m.title) + '</h3><p>' + esc(m.text) + '</p></div></div>';
    });
    h += '<div class="card"><div class="card-title">读一条原文的五个动作</div><ol class="steps">';
    D.readSteps.forEach(function (s) { h += '<li><b>' + esc(s[0]) + '</b>　' + esc(s[1]) + '</li>'; });
    h += '</ol></div>';
    h += '<div class="card"><div class="card-title">初学者常见误区</div>';
    D.pitfalls.forEach(function (p) { h += '<div class="pitfall">' + esc(p) + '</div>'; });
    h += '</div>';
    h += '<div class="card"><div class="card-title">推荐书单</div>';
    D.books.forEach(function (b) { h += '<div class="book"><b>' + esc(b[0]) + '</b><span>' + esc(b[1]) + '</span></div>'; });
    h += '<div class="small faint" style="margin-top:8px">建议：以一本教材/讲稿为主线，遇到分歧回到原文，再用本应用的六经体系与方剂卡片互相印证。</div></div>';
    return h;
  }

  function viewPlan() {
    renderTopbar('12周学习计划', { back: '#/sys', right: '共 84 天' });
    var day = currentDay();
    var dp = D.days[day - 1];
    var h = '';
    var pct = Math.round(day / 84 * 100);
    h += '<div class="card"><div class="card-title">修习进度</div><div class="row"><div class="grow"><div class="small muted">第 ' + day + ' 天 / 84 天</div><div class="bar red"><i style="width:' + pct + '%"></i></div></div><span class="serif" style="color:var(--red);font-weight:700">' + pct + '%</span></div>' +
      '<div class="small muted" style="margin-top:8px">当前：第 ' + dp.week + ' 周 · ' + esc(D.plan[dp.week - 1].title) + '。每天约 30–45 分钟：新学 3–5 条 + 背诵 3 张 + 测验 10 题。开始日期可在「我的」里修改。</div></div>';

    D.plan.forEach(function (w) {
      var wdays = D.days.filter(function (d) { return d.week === w.week; });
      var d1 = wdays[0].d, d2 = wdays[wdays.length - 1].d;
      var date1 = addDays(S.start, d1 - 1), date2 = addDays(S.start, d2 - 1);
      var isCur = w.week === dp.week;
      var rangeTxt = w.ranges.length ? w.ranges.map(function (r) { return r[0] + '–' + r[1] + ' 条'; }).join('、') : '总复习（不学新条）';
      h += '<details class="wk' + (isCur ? ' cur' : '') + '"' + (isCur ? ' open' : '') + '><summary><div class="wn"><b>' + w.week + '</b><span>周</span></div><div class="grow"><div class="wt">' + esc(w.title) + '</div><div class="wd">' + d1 + '–' + d2 + ' 天 · ' + date1.slice(5) + ' 至 ' + date2.slice(5) + ' · ' + rangeTxt + (isCur ? ' · 当前' : '') + '</div></div><span class="arw">›</span></summary><div class="wb">';
      h += '<p style="margin:8px 0 6px">' + esc(w.focus) + '</p>';
      h += '<div class="small muted">本周目标</div><ul>' + w.goals.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>';
      if (w.formulas.length) {
        h += '<div class="small muted" style="margin-bottom:4px">核心方剂</div><div>' + w.formulas.map(function (n) { return FID[n] !== undefined ? '<a class="cl" href="#/fang/' + FID[n] + '">' + esc(n) + '</a>' : '<span class="cl">' + esc(n) + '</span>'; }).join('') + '</div>';
      }
      if (w.ranges.length && !isCur) {
        h += '<div style="margin-top:9px"><a class="btn sm ghost" href="#/read/' + w.ranges[0][0] + '">从第 ' + w.ranges[0][0] + ' 条开始读</a></div>';
      }
      h += '</div></details>';
    });
    return h;
  }

  function viewGlossary() {
    renderTopbar('术语词典', { back: '#/sys', right: '共 ' + D.glossary.length + ' 条' });
    var h = '<div class="search-box"><span class="ic">⌕</span><input id="gloss-search" placeholder="查术语，如 蓄水、结胸、营卫…" value="' + esc(ui.glossaryQ) + '" oninput="App.filterGlossary(this.value)"></div><div id="gloss-list">' + renderGlossary() + '</div>';
    return h;
  }
  function renderGlossary() {
    var q = ui.glossaryQ.trim();
    var groups = [];
    D.glossary.forEach(function (g) {
      if (q && (g[1] + g[2]).indexOf(q) < 0) return;
      var last = groups[groups.length - 1];
      if (last && last[0] === g[0]) last[1].push(g); else groups.push([g[0], [g]]);
    });
    if (!groups.length) return '<div class="empty"><b>没有找到术语</b>换个词试试</div>';
    return groups.map(function (g) {
      return '<div class="card"><div class="card-title">' + esc(g[0]) + '</div>' + g[1].map(function (t) {
        return '<div class="term"><b>' + esc(t[1]) + '</b><p>' + esc(t[2]) + '</p></div>';
      }).join('') + '</div>';
    }).join('');
  }

  function viewAbout() {
    renderTopbar('使用说明', { back: '#/sys' });
    return '<div class="card"><div class="card-title">怎么用这个应用</div><ol class="steps">' +
      '<li><b>先看体系</b>　打开「体系 → 六经辨证总览」，把六经提纲、病位病性、主方和传变看一遍。</li>' +
      '<li><b>按 84 天走</b>　回到「修习」完成今日任务：新学几条 → 背诵卡 → 10 题测验。每天 30–45 分钟即可。</li>' +
      '<li><b>读原文做标注</b>　在条文页左滑看下一条、右滑回上一条；每读完一条，在页底标「在学 / 已掌握」，写一句自己的理解或疑问。</li>' +
      '<li><b>按类型、治法与脉络读条文</b>　「原文」页可切换六经篇章 / 条文类型 / 治法分类；治法按汗、吐、下、和、温、清、消、补及利水、固涩、针灸外治、治禁调护等整理，一条可兼涉多法。详情页显示主治法、兼涉治法和简明总结；总纲、传变或预后条文未给出治法时明确标注，不强行套方。点「演进脉络」查看主题链和完整时间线。条文里的下划线重点词可点按查看词义、语境与公开出处。原文列表会记住上次看到的条目、滚动位置和筛选条件：切到其他页面再回来，或重启应用后进入原文页，会自动回到上次阅读的位置继续往下读。</li>' +
      '<li><b>三维条文解读</b>　有方名的条文可依次切换胡希恕、刘渡舟和方药解读；方药页说明选方理由、主要药物与本条症状的对应、方义节选和禁忌。卡片横滑不会触发条文翻页，点药返回仍保留当前页。</li>' +
      '<li><b>记忆背诵与智能测验</b>　背诵卡只从已学（在学 / 已掌握）条文出题，未学条文不纳入，可选核心、随机和记忆模式；记忆模式已会不再出，没记住按次数优先，未背内容随后补充。智能测验优先错题、未学和未掌握条文，联动背诵记录，已掌握内容降频；每题显示出题原因，作答后重新调整下一组。</li>' +
      '<li><b>跨页后返回来源</b>　从方卡、对比页、测验或经络进入其他详情后，点左上角返回或手机系统返回键，会回到实际来源页，并保留筛选、对比选择、答题进度与滚动位置；直接打开深层链接时才回模块首页。</li>' +
      '<li><b>用方剂卡片串类方</b>　点原文中的方名进入方剂页，再点“与其他方剂对比”：任选两方，对照共有药、独有药、剂量炮制、功效主证、煎服法和关联原文。</li>' +
      '<li><b>认经络穴位</b>　底部点「经络」进入：3D 人体可拖动旋转、双指缩放、点选穴位；可按十四经筛选，或用「经穴速查」按穴名/编码/特定穴标签查找；每穴附国标定位、《针灸大成》原文、学习状态与笔记。</li>' +
      '<li><b>学脉诊联条文</b>　底部点「脉诊」：先学诊脉 6 讲，再按六大类学二十八脉；每脉附指下要素、主病学习、机理、诊察技巧和类脉鉴别。条文原文卡下方与方剂同行的脉象标签可直接点入对应脉象卡。</li>' +
      '<li><b>解读可一键开关</b>　「我的 → 设置 → 显示名家解读」是全站总开关：关闭后条文、对比、搜索、体系、背诵与测验等页面不再显示胡希恕、刘渡舟及方药解读，再开启即恢复。</li>' +
      '<li><b>做方证模拟鉴别</b>　底部点「辨证」：输入自然语言或逐项选择症状，系统按主证、旁证和矛盾项给出可解释候选，并生成关键追问；结果可跳转对应条文、方剂和古籍医案。它只用于学习，不输出疾病诊断或用药概率；危险表现会停止排序。</li>' +
      '<li><b>练错题</b>　错题会自动进错题本，做对一次才移出。隔几天回看一次。</li>' +
      '</ol></div>' +
      '<div class="card"><div class="card-title">数据与隐私</div><p style="margin:0;font-size:13.5px;line-height:1.85;color:var(--ink2)">所有原文、方剂、脉诊、方证规则、医案、题目与三维经络模型都内置在应用中，可完全离线使用（无需联网加载 3D）。你的学习进度、笔记、错题和最近10条方证模拟历史只保存在本机（浏览器本地存储），不会上传到任何服务器；卸载应用或清除数据会丢失记录。</p></div>' +
      '<div class="card"><div class="card-title">经络模块与数据来源</div><p style="margin:0;font-size:13.5px;line-height:1.85;color:var(--ink2)">经络穴位模块为 v4.0 新增。国标定位据 GB/T 12346-2021《经穴名称与定位》（362 经穴，含印堂）；古籍原文据明·杨继洲《针灸大成》（公版古籍，WikiTCM 整理本转简体）；现代主治关键词参考《Chinese Acupuncture and Moxibustion》1999 经 TARA 整理；三维穴位坐标、经线与简化皮肤模型来自 Acu361（CC BY-SA 4.0），模型源自 Z-Anatomy（CC BY-SA 4.0）/ BodyParts3D（CC BY-SA 2.1 Japan）。3D 展示仅为学习示意，存在简化与近似。</p></div>' +
      '<div class="card"><div class="card-title">脉诊模块与数据来源</div><p style="margin:0;font-size:13.5px;line-height:1.85;color:var(--ink2)">脉诊操作要点参照现行 GB/T 40665.4—2021《中医四诊操作规范 第4部分：切诊》作学习性编排；二十八脉与类脉内容结合《脉经》《濒湖脉学》等传统文献整理。条文索引覆盖当前 398 条中 150 条含“脉”原文，按原文语境统一识别单脉与相兼脉，并排除否定句、校注异文与非脉名用字；未直接出现的脉名会明确标注，不以其他条文冒充引用。</p></div>' +
      '<div class="card"><div class="card-title">条文学习增强与资料口径</div><p style="margin:0;font-size:13.5px;line-height:1.85;color:var(--ink2)">条文类型、治法分类与 34 条主题脉络是学习整理，不代替原书篇次。治法总结依据本条原文、方剂功效与方证作学习归纳，标明主治法、兼涉治法及依据，不冒充原注；无具体治法者明确标为「辨证 · 未立法」。脉络参考刘渡舟《伤寒论十四讲》“条文组织排列的意义”；刘渡舟解读为《伤寒论诠解》公开注解短节选，逐条附来源。方药页优先节选同书方解，药物作用另按应用内本草作学习归纳，并明确区分节选与归纳；药症对应只限本条实际出现的症状，不把全方功效等同于单味药相加。术语注释参考高校医古文讲解、医院名医工作室资料及《注解伤寒论》，异义需结合原注与上下文复核。</p></div>' +
      '<div class="card"><div class="card-title">方证模拟与医案来源</div><p style="margin:0;font-size:13.5px;line-height:1.85;color:var(--ink2)">v5.14 新增35个核心方证和17则古籍医案。规则以应用内《伤寒论》原文为主，主证、旁证与矛盾项均为学习性整理，不是经过临床验证的诊断模型。医案摘选自宋·许叔微《伤寒九十论》及曹颖甫、姜佐景《经方实验录》公开文本，保留出处与鉴别眼目；刘渡舟、胡希恕现代著作只列书目与阅读用途，不批量复制版权正文。详细规则见「辨证 → 规则」。</p></div>' +
      '<div class="card"><div class="card-title">原文底本与说明</div><p style="margin:0;font-size:13.5px;line-height:1.85;color:var(--ink2)">原文以明·赵开美翻刻宋本《伤寒论》为底本整理，共 398 条、113 方（含禹余粮丸佚方）。为便于阅读，古文句读略作统一，个别异体字、注文做了规范化处理。「初学者导读」与「方剂提要」为面向初学者的学习性归纳，非临床诊疗指南。</p></div>' +
      '<div class="card" style="border-color:rgba(156,47,36,.3)"><div class="card-title">重要声明</div><p style="margin:0;font-size:13.5px;line-height:1.85;color:var(--ink2)">本应用仅用于中医经典学习与知识整理，不构成任何医疗建议或处方推荐。方证匹配不是疾病诊断、疗效预测或个体化处方，不得据此自行抓药、停药或延误就医；脉诊不得据单一脉名自我诊断、预测疾病或选方；明显不适、胸痛、晕厥、持续心悸或其他急重症表现应及时就医。<b style="color:var(--red)">请勿自行照方抓药或尝试原文中的峻汗、峻下、催吐等治法；针灸模块中的古籍针刺深度、留针呼吸与灸壮数仅作文献阅读，严禁依此自行针刺、艾灸、放血或按压眼球及颈部重要部位</b>；3D 模型与经穴位置仅为示意，不能替代国家标准定位和执业医师取穴。如有健康问题，请及时就医并在执业中医师指导下辨证论治。</p></div>';
  }

  /* =====================================================
     中药学 · 本草
     ===================================================== */
  function herbItem(h) {
    var st = S.herb.learn[h.name] || 0;
    return '<a class="herb-item" href="' + herbLink(h.name) + '">' +
      '<span class="herb-seal">' + esc(h.name.charAt(0)) + '</span><div class="grow">' +
      '<div class="herb-name">' + esc(h.name) + '<span class="tag">' + esc(HCAT[h.cat].name) + '</span>' +
      (h.classicHerb ? '<span class="tag green">经方药</span>' : '<span class="tag">拓展药</span>') + '</div>' +
      '<div class="herb-nature">' + esc(h.nature) + (h.meridian ? ' · 归' + esc(h.meridian) : '') + '</div>' +
      '<div class="herb-eff">' + esc(h.efficacy) + '</div></div>' +
      (st ? '<span class="st s' + st + '">' + (st === 2 ? '已掌握' : '在学') + '</span>' : '') +
      (S.herb.fav[h.name] ? '<span class="fav">★</span>' : '') + '</a>';
  }
  function renderHerbList() {
    var q = ui.herbQ.trim();
    var list = D.herbs.filter(function (h) {
      if (ui.herbCat !== 'all' && h.cat !== ui.herbCat) return false;
      if (ui.herbScope === 'classic' && !h.classicHerb) return false;
      if (ui.herbScope === 'extra' && h.classicHerb) return false;
      if (ui.herbScope === 'fav' && !S.herb.fav[h.name]) return false;
      if (ui.herbScope === 'learn' && !(S.herb.learn[h.name] > 0)) return false;
      if (ui.herbScope === 'mastered' && S.herb.learn[h.name] !== 2) return false;
      if (q) {
        var hay = h.name + ' ' + h.aliases.join(' ') + ' ' + h.nature + ' ' + h.meridian + ' ' + h.efficacy + ' ' + h.indications + ' ' + HCAT[h.cat].name;
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (!list.length) return '<div class="empty"><b>没有找到药材</b>换个药名、古名、功效或分类试试</div>';
    return list.map(herbItem).join('');
  }
  function herbDayLesson(d) {
    if (!d) return '';
    var h = '<div class="card lesson-card"><div class="lesson-k">第 ' + d.d + ' 天 · 第 ' + d.week + ' 周</div><div class="lesson-title">' + esc(d.title) + '</div>';
    if (d.kind === 'theory') {
      var t = HTHEORY[d.theory];
      h += '<p class="lesson-summary">' + esc(t.summary) + '</p><a class="btn block" href="#/herb/theory/' + t.id + '">开始本课</a>';
    } else if (d.kind === 'category') {
      (d.cats || [d.cat]).forEach(function (cid) {
        var c = HCAT[cid];
        h += '<a class="lesson-cat" href="#/herb/cat/' + c.id + '"><b>' + esc(c.name) + '</b><span>' + esc(c.sub) + '</span></a>';
      });
      h += '<div class="small muted" style="margin:9px 0 7px">本日药材 ' + d.herbs.length + ' 味，逐味读药卡并标记学习状态。</div>';
      d.herbs.forEach(function (n) { h += herbItem(HERB[n]); });
      h += '<button class="btn block ghost" style="margin-top:8px" onclick="App.startQuiz(\'herbcat-' + d.cat + '\')">本类小测</button>';
    } else {
      h += '<div class="small muted" style="margin-bottom:9px">不看答案，先说出两药的共同点与关键区别。</div>';
      (d.compare || []).forEach(function (i) { h += compareCard(D.herbComparisons[i]); });
      h += '<button class="btn block" onclick="App.startQuiz(\'herb\')">综合中药测验</button>';
    }
    return h + '</div>';
  }
  function viewHerbHub() {
    renderTopbar('中药学', { right: '药性为纲 · 方药互参' });
    var learned = herbLearnedCount(), mastered = herbMasteredCount(), day = herbDay();
    var pct = Math.round(learned / D.herbs.length * 100);
    var h = '<div class="herb-hero"><div class="hh-k">MATERIA MEDICA · 中药学</div><h1>明药性，知所宜</h1><p>总论七课 · 功效分类 · 150 味药卡 · 56 天进阶</p>' +
      '<div class="hh-stats"><div><b>' + learned + '</b><span>已学 / 150</span></div><div><b>' + mastered + '</b><span>已掌握</span></div><div><b>' + day + '</b><span>课程第几天</span></div></div>' +
      '<div class="hh-bar"><i style="width:' + pct + '%"></i></div><div class="hh-pct">药材学习覆盖率 ' + pct + '%</div></div>';
    h += '<div class="sec-head"><h2>今日课程</h2><a href="#/herb/plan">56 天计划 ›</a></div>' + herbDayLesson(D.herbDays[day - 1]);
    h += '<div class="herb-tools"><a href="#/herb/theory/map"><b>总论</b><span>四气五味 · 归经</span></a><a href="#/herb/all"><b>药库</b><span>搜索 · 古名对照</span></a><a href="#/herb/compare"><b>辨析</b><span>16 组类药比较</span></a><a href="javascript:void(0)" onclick="App.startQuiz(\'herb\')"><b>测验</b><span>药性 · 功效 · 禁忌</span></a></div>';
    h += '<div class="sec-head"><h2>功效分类</h2><a href="#/herb/all">全部药材 ›</a></div><div class="cat-grid">';
    D.herbCategories.forEach(function (c) {
      var n = c.herbs.filter(function (name) { return S.herb.learn[name] > 0; }).length;
      h += '<a class="cat-card" href="#/herb/cat/' + c.id + '"><div class="cc-n">' + esc(c.name) + '</div><div class="cc-s">' + esc(c.sub) + '</div><div class="cc-c"><span>' + c.herbs.length + ' 味</span><span>' + n + ' 已学</span></div><div class="cc-bar"><i style="width:' + Math.round(n / c.herbs.length * 100) + '%"></i></div></a>';
    });
    h += '</div><div class="card safety-note"><b>学习边界</b>　本版以传统中药性能、功效与用药安全为主。现代实验研究不等于临床疗效；所有剂量仅供课程记忆，不构成个人处方。</div>';
    return h;
  }
  function viewHerbLibrary() {
    renderTopbar('药材库', { back: '#/herb', right: '150 味 · 含古名对照' });
    var h = '<div class="search-box"><span class="ic">⌕</span><input id="herb-search" placeholder="搜药名、古名、性味、归经、功效…" value="' + esc(ui.herbQ) + '" oninput="App.filterHerb(this.value)"></div>';
    h += '<div class="chips scroll" style="margin-bottom:9px"><button class="chip ' + (ui.herbCat === 'all' ? 'on' : '') + '" onclick="App.setHerbCat(\'all\')">全部 150</button>';
    D.herbCategories.forEach(function (c) { h += '<button class="chip ' + (ui.herbCat === c.id ? 'on' : '') + '" onclick="App.setHerbCat(\'' + c.id + '\')">' + esc(c.name) + '</button>'; });
    h += '</div><div class="chips scroll" style="margin-bottom:10px">';
    [['all','全部'],['classic','经方药 86'],['extra','拓展药'],['learn','在学'],['mastered','已掌握'],['fav','★ 收藏']].forEach(function (x) {
      h += '<button class="chip red ' + (ui.herbScope === x[0] ? 'on' : '') + '" onclick="App.setHerbScope(\'' + x[0] + '\')">' + x[1] + '</button>';
    });
    h += '</div><div id="herb-list">' + renderHerbList() + '</div><div class="small muted" id="herb-count" style="margin:3px 2px 8px"></div>';
    return h;
  }
  function viewHerbCategory(cid) {
    var c = HCAT[cid];
    if (!c) return '<div class="empty"><b>没有这个分类</b></div>';
    renderTopbar(c.name, { back: '#/herb', right: c.herbs.length + ' 味' });
    var learned = c.herbs.filter(function (n) { return S.herb.learn[n] > 0; }).length;
    var h = '<div class="cat-hero"><div class="ch-k">功效分类 · ' + learned + ' / ' + c.herbs.length + ' 已学</div><h1>' + esc(c.name) + '</h1><div class="ch-sub">' + esc(c.sub) + '</div><p>' + esc(c.desc) + '</p></div>';
    h += '<div class="card"><div class="card-title">适用范围</div><p class="body-text">' + esc(c.scope) + '</p></div>';
    h += '<div class="card caution-card"><div class="card-title">使用注意</div><p class="body-text">' + esc(c.caution) + '</p></div>';
    h += '<div class="row" style="margin-bottom:11px"><a class="btn ghost grow" href="#/herb/all">去药库筛选</a><button class="btn grow" onclick="App.startQuiz(\'herbcat-' + c.id + '\')">本类测验</button></div>';
    c.herbs.forEach(function (n) { h += herbItem(HERB[n]); });
    return h;
  }
  function viewHerbTheory(id) {
    var t = HTHEORY[id];
    if (!t) return '<div class="empty"><b>没有这一课</b></div>';
    renderTopbar('药性总论', { back: '#/herb', right: t.kicker });
    var idx = D.herbTheory.indexOf(t);
    var h = '<div class="theory-hero"><div class="th-k">' + esc(t.kicker) + '</div><h1>' + esc(t.title) + '</h1><p>' + esc(t.summary) + '</p></div>';
    t.points.forEach(function (p, i) { h += '<div class="card theory-point"><div class="tp-no">' + (i + 1) + '</div><div><div class="tp-t">' + esc(p[0]) + '</div><p>' + esc(p[1]) + '</p></div></div>'; });
    h += '<div class="pn">' + (idx > 0 ? '<a href="#/herb/theory/' + D.herbTheory[idx - 1].id + '"><span>上一课</span>' + esc(D.herbTheory[idx - 1].title) + '</a>' : '<span></span>') +
      (idx < D.herbTheory.length - 1 ? '<a href="#/herb/theory/' + D.herbTheory[idx + 1].id + '"><span>下一课</span>' + esc(D.herbTheory[idx + 1].title) + '</a>' : '<a href="#/herb/cat/jiebiao"><span>进入各论</span>解表药 ›</a>') + '</div>';
    h += '<button class="btn block" onclick="App.startQuiz(\'herb\')">学后自测</button>';
    return h;
  }
  function compareCard(c) {
    return '<div class="compare-card"><div class="cmp-head"><a href="' + herbLink(c.a) + '">' + esc(c.a) + '</a><span>VS</span><a href="' + herbLink(c.b) + '">' + esc(c.b) + '</a></div>' +
      '<div class="cmp-row"><b>同</b><p>' + esc(c.same) + '</p></div><div class="cmp-row"><b>异</b><p>' + esc(c.diff) + '</p></div><div class="cmp-key">记忆抓手　' + esc(c.key) + '</div></div>';
  }
  function viewHerbCompare() {
    renderTopbar('类药辨析', { back: '#/herb', right: '16 组' });
    var h = '<div class="card"><div class="card-title">比较，才是掌握</div><p class="body-text">先遮住内容说出异同，再打开药卡核对。比较时同时看病性、病位、功效侧重、禁忌与代表方。</p></div>';
    D.herbComparisons.forEach(function (c) { h += compareCard(c); });
    h += '<button class="btn block" onclick="App.startQuiz(\'herb\')">开始辨析测验</button>';
    return h;
  }
  function viewHerbPlan() {
    renderTopbar('中药学 56 天计划', { back: '#/herb', right: '当前第 ' + herbDay() + ' 天' });
    var h = '<div class="card"><div class="row"><div class="grow"><div style="font-size:14px">本草计划开始日期</div><div class="small muted">独立于《伤寒论》84 天计划</div></div><input class="set-input" type="date" value="' + S.herb.start + '" onchange="App.setHerbStart(this.value)"></div></div>';
    for (var w = 1; w <= 8; w++) {
      var days = D.herbDays.filter(function (d) { return d.week === w; });
      h += '<details class="wk" ' + (w === D.herbDays[herbDay() - 1].week ? 'open' : '') + '><summary><span>第 ' + w + ' 周</span><span class="wk-title">' + (w === 1 ? '药性总论' : w === 8 ? '类药辨析与复习' : '功效分类各论') + '</span><span class="small muted">' + days[0].d + '–' + days[days.length - 1].d + ' 天</span></summary><div class="wb">';
      days.forEach(function (d) {
        h += '<a class="plan-day ' + (d.d === herbDay() ? 'today' : '') + '" href="#/herb/day/' + d.d + '"><span class="pd-no">' + d.d + '</span><span class="pd-title">' + esc(d.title) + '</span><span class="small muted">' + (d.kind === 'theory' ? '总论' : d.kind === 'review' ? '辨析' : d.herbs.length + ' 味') + ' ›</span></a>';
      });
      h += '</div></details>';
    }
    return h;
  }
  function viewHerbDay(num) {
    var d = D.herbDays[num - 1];
    if (!d) return '<div class="empty"><b>没有这一天</b></div>';
    renderTopbar('第 ' + num + ' 天', { back: '#/herb/plan', right: '共 56 天' });
    var h = herbDayLesson(d);
    h += '<div class="pn">' + (num > 1 ? '<a href="#/herb/day/' + (num - 1) + '"><span>上一天</span>第 ' + (num - 1) + ' 天</a>' : '<span></span>') + (num < 56 ? '<a href="#/herb/day/' + (num + 1) + '"><span>下一天</span>第 ' + (num + 1) + ' 天</a>' : '<a href="#/herb/compare"><span>课程完成</span>去总复习 ›</a>') + '</div>';
    return h;
  }
  function viewHerbDetail(name) {
    var x = HERB[name];
    if (!x) return '<div class="empty"><b>没有这味药</b><a class="btn sm" href="#/herb/all" style="margin-top:10px">返回药材库</a></div>';
    var c = HCAT[x.cat], st = S.herb.learn[name] || 0;
    renderTopbar(name, { back: '#/herb/all', right: c.name });
    var h = '<div class="herb-detail-hero' + (x.risk ? ' risk' : '') + '"><div class="hd-tags"><span class="tag green">' + esc(c.name) + '</span><span class="tag">' + (x.classicHerb ? '《伤寒论》经方药' : '系统拓展药') + '</span>' + (x.risk ? '<span class="tag red">高风险 · 重点禁忌</span>' : '') + '</div>' +
      '<div class="hd-title"><h1>' + esc(name) + '</h1><button class="btn sm ghost" onclick="App.toggleHerbFav(\'' + esc(name) + '\')">' + (S.herb.fav[name] ? '★ 已收藏' : '☆ 收藏') + '</button></div>';
    var oldNames = x.aliases.filter(function (n) { return n !== name; });
    if (oldNames.length) h += '<div class="hd-alias">古方异名 / 原名：' + oldNames.map(esc).join('、') + '</div>';
    h += '<div class="hd-props"><div><span>性味</span><b>' + esc(x.nature) + '</b></div><div><span>归经</span><b>' + esc(x.meridian || '见学习说明') + '</b></div></div></div>';
    if (x.risk) h += '<div class="risk-banner"><b>安全警示</b>　此药或古方材料存在毒性、峻烈药性、特殊人群或卫生风险。只作课程学习，严禁自行试用。</div>';
    h += '<div class="card"><div class="card-title">核心功效</div><div class="eff-main">' + esc(x.efficacy) + '</div>' + (x.indications ? '<div class="ind-main"><b>主治与应用</b>　' + esc(x.indications) + '</div>' : '') + '</div>';
    h += '<div class="card"><div class="card-title">药性学习卡</div><div class="kv"><span class="k">功效分类</span><span class="v"><a class="cl" href="#/herb/cat/' + c.id + '">' + esc(c.name) + ' · ' + esc(c.sub) + '</a></span></div>' +
      (x.decoct ? '<div class="kv"><span class="k">特殊煎法</span><span class="v accent">' + esc(x.decoct) + '</span></div>' : '') +
      '<div class="kv"><span class="k">现代用量</span><span class="v">' + esc(x.dose) + '</span></div><div class="small faint">用量仅供教材记忆与药典对照，不构成个人用药建议；须结合法定品种、炮制、辨证和医嘱。</div></div>';
    if (x.caution) h += '<div class="card caution-card"><div class="card-title">禁忌与使用注意</div><p class="body-text">' + esc(x.caution) + '</p></div>';
    h += '<div class="card"><div class="card-title">药材来源</div><p class="body-text">' + esc(x.origin) + '</p></div>';
    if (x.study || x.fangs.length) {
      h += '<div class="card"><div class="card-title">经方中的这味药 <span class="small muted" style="font-weight:400;margin-left:auto">' + x.fangs.length + ' 方</span></div>';
      if (x.study) h += '<div class="sh-note">' + esc(x.study) + '</div>';
      function fangUseLine(u) {
        var f = D.formulas[u.fid];
        return '<a class="herb-fang" href="#/fang/' + u.fid + '"><span class="hf-name">' + esc(f.name) + '</span><span class="hf-use">' + esc(u.raw) + (u.proc ? '（' + esc(u.proc) + '）' : '') + (u.amount ? ' · ' + esc(u.amount) : '') + '</span><span>›</span></a>';
      }
      x.fangs.slice(0, 12).forEach(function (u) { h += fangUseLine(u); });
      if (x.fangs.length > 12) h += '<details><summary class="small muted" style="padding:8px 0">展开其余 ' + (x.fangs.length - 12) + ' 首 ›</summary>' + x.fangs.slice(12).map(fangUseLine).join('') + '</details>';
      h += '</div>';
    }
    if (x.classic) h += '<details class="card classic-card"><summary><span class="card-title">《本经》《别录》经典对照</span><span class="small muted">展开</span></summary><div class="classic-text">' + esc(x.classic).replace(/\n/g, '<br>') + '</div><div class="small faint" style="margin-top:8px">经典记载用于文献学习，不直接等同现代功能主治与安全规范。</div></details>';
    var related = D.herbComparisons.filter(function (cp) { return cp.a === name || cp.b === name; });
    if (related.length) { h += '<div class="sec-head"><h2>相关类药辨析</h2></div>'; related.forEach(function (cp) { h += compareCard(cp); }); }
    h += '<div class="card"><div class="card-title">学习状态</div><div class="seg">' + [0,1,2].map(function (v) { return '<button class="' + (st === v ? 'on' : '') + '" onclick="App.setHerbLearn(\'' + esc(name) + '\',' + v + ')">' + ['未学','在学','已掌握'][v] + '</button>'; }).join('') + '</div><div class="small muted" style="margin-top:8px">自测标准：能说出分类、性味归经、核心功效、重要禁忌与一个代表方。</div></div>';
    h += '<div class="card"><div class="card-title">我的药材笔记</div><textarea class="note-area" placeholder="记下鉴别点、配伍理解或疑问…（自动保存）" oninput="App.saveHerbNote(\'' + esc(name) + '\',this.value)">' + esc(S.herb.notes[name] || '') + '</textarea></div>';
    h += '<div class="source-note">' + (x.sourceType === 'pharmacopoeia' ? '现代条目据《中国药典》2020 年版「' + esc(x.sourceTitle) + '」整理。 <a href="' + esc(x.sourceUrl) + '">查看公开条目 ↗</a>' : '本药未按药典单列条目处理；内容按高校《中药学》通行知识与经典文献作学习性整理。') + '</div>';
    return h;
  }

  /* ---------- search ---------- */
  function viewSearch() {
    renderTopbar('搜索', { back: '#/home' });
    return '<div class="search-box"><span class="ic">⌕</span><input id="search-input" placeholder="搜条文、方剂、药材、脉象、术语…" value="' + esc(ui.searchQ) + '" oninput="App.doSearch(this.value)"></div><div id="search-res">' + renderSearchResults() + '</div>';
  }
  function renderSearchResults() {
    var q = ui.searchQ.trim();
    if (!q) return '<div class="empty"><b>输入关键词开始搜索</b>例如「桂枝汤」「恶寒」「少阳」「蓄血」</div>';
    var arts = D.articles.filter(function (a) { return (a.id + ' ' + a.text + ' ' + a.fangs.join(' ') + ' ' + (a.note || '') + ' ' + (showHu() && HUBY[a.id] ? HUBY[a.id].summary + ' ' + HUBY[a.id].points.join(' ') : '')).indexOf(q) >= 0; });
    var fangs = D.formulas.filter(function (f) { return (f.name + ' ' + f.eff + ' ' + f.zheng + ' ' + f.herbs.map(function (x) { return x.name; }).join(' ')).indexOf(q) >= 0; });
    var gl = D.glossary.filter(function (g) { return (g[1] + g[2]).indexOf(q) >= 0; });
    var herbs = D.herbs.filter(function (x) { return (x.name + ' ' + x.aliases.join(' ') + ' ' + x.nature + ' ' + x.meridian + ' ' + x.efficacy + ' ' + x.indications).indexOf(q) >= 0; });
    var pulseHtml = window.Pulse && Pulse.searchResults ? Pulse.searchResults(q) : '';
    var h = pulseHtml;
    if (!arts.length && !fangs.length && !gl.length && !herbs.length && !pulseHtml) return '<div class="empty"><b>没有找到相关内容</b>试试更短的关键词</div>';
    if (herbs.length) {
      h += '<div class="sec-head"><h2>药材 ' + herbs.length + '</h2></div>';
      herbs.slice(0, 12).forEach(function (x) { h += herbItem(x); });
      if (herbs.length > 12) h += '<div class="small muted" style="margin:2px 2px 8px">仅显示前 12 味，请到「本草 → 药材库」继续筛选</div>';
    }
    if (fangs.length) {
      h += '<div class="sec-head"><h2>方剂 ' + fangs.length + '</h2></div>';
      fangs.slice(0, 12).forEach(function (f) {
        h += '<a class="fang-item" href="#/fang/' + FID[f.name] + '"><span class="seal-sq">' + esc(f.name.charAt(0)) + '</span><div class="grow"><div class="fn">' + esc(f.name) + '</div><div class="fe">' + esc(f.eff) + ' · ' + esc(f.zheng) + '</div></div></a>';
      });
      if (fangs.length > 12) h += '<div class="small muted" style="margin:-2px 2px 8px">仅显示前 12 首，请到「方剂」页筛选</div>';
    }
    if (gl.length) {
      h += '<div class="sec-head"><h2>术语 ' + gl.length + '</h2></div><div class="card">' + gl.map(function (g) { return '<div class="term"><b>' + esc(g[1]) + '</b><p>' + esc(g[2]) + '</p></div>'; }).join('') + '</div>';
    }
    if (arts.length) {
      h += '<div class="sec-head"><h2>条文 ' + arts.length + '</h2></div>';
      arts.slice(0, 30).forEach(function (a) {
        h += '<a class="art" href="#/read/' + a.id + '"><span class="no" style="--pc:' + SEC_COLOR[a.sec] + '">' + a.id + '</span><div class="tx"><p>' + esc(a.text) + '</p><div class="meta"><span class="small muted">' + esc(SECBY[a.sec].short) + '</span>' + a.fangs.map(function (n) { return '<span class="tag">' + esc(n) + '</span>'; }).join('') + '</div>' + (showHu() ? '<div class="search-hu"><b>胡老解读</b>' + esc(huExcerpt(a.id, 62)) + '</div>' : '') + '</div></a>';
      });
      if (arts.length > 30) h += '<div class="small muted" style="margin:4px 2px 8px">仅显示前 30 条，共 ' + arts.length + ' 条，请补充关键词缩小范围</div>';
    }
    return h;
  }

  /* ---------- quiz ---------- */
  function genFangByArticle(secIdx, articleId) {
    var cands = D.articles.filter(function (a) {
      if (articleId && a.id !== articleId) return false;
      if (a.fangs.length !== 1) return false;
      if (secIdx !== null && a.sec !== secIdx) return false;
      var n = a.fangs[0];
      if (a.text.indexOf(n) < 0) return false;
      if (a.text.split(n).length !== 2) return false;
      return a.text.length >= 16 && a.text.length <= 150;
    });
    if (!cands.length) return null;
    var a = pick(cands);
    var correct = a.fangs[0];
    var others = D.formulas.map(function (f) { return f.name; }).filter(function (n) { return n !== correct; });
    var opts = shuffle([correct].concat(sample(others, 3)));
    var f = FBY[correct];
    return {
      key: 'gz' + a.id,
      art: a.id,
      tag: '方证对应', q: '下列《伤寒论》原文所述，当用何方？',
      block: a.text.split(correct).join('＿＿＿').replace(/＿＿＿方/g, '＿＿＿'),
      opts: opts, a: opts.indexOf(correct),
      ex: '<b>' + esc(correct) + '</b>　' + esc(f ? f.eff : '') + '。' + esc(f ? f.zheng : '') + '。（原文见第 ' + a.id + ' 条）'
    };
  }
  function genHerb(excludeMode) {
    var cands = D.formulas.filter(function (f) { return f.herbs.length >= 4 && f.herbs.length <= 8; });
    if (!cands.length) return null;
    var f = pick(cands);
    var names = f.herbs.map(function (x) { return x.name; });
    var allNames = [];
    D.formulas.forEach(function (x) { x.herbs.forEach(function (y) { if (allNames.indexOf(y.name) < 0) allNames.push(y.name); }); });
    var others = allNames.filter(function (n) { return names.indexOf(n) < 0; });
    var comp = f.herbs.map(function (x) { return x.name + (x.amount ? '·' + x.amount : ''); }).join('、');
    var opts, correct, q;
    if (excludeMode) {
      correct = pick(others);
      var fromF = sample(names, 3);
      opts = shuffle(fromF.concat([correct]));
      q = '下列哪味药<b style="color:var(--red)">不属于</b>「' + esc(f.name) + '」的组成？';
    } else {
      correct = pick(names);
      var wrong3 = sample(others, 3);
      opts = shuffle([correct].concat(wrong3));
      q = '下列哪味药<b style="color:var(--red)">是</b>「' + esc(f.name) + '」的组成？';
    }
    return {
      key: 'gh' + FID[f.name] + '-' + (excludeMode ? 'x' : 'i') + '-' + correct,
      tag: '方剂组成', q: q, block: '',
      opts: opts, a: opts.indexOf(correct),
      ex: '「' + esc(f.name) + '」组成：' + esc(comp) + '。功效：' + esc(f.eff) + '。'
    };
  }
  function genSec(articleId) {
    var a = articleId && ART[articleId] ? ART[articleId] : pick(D.articles);
    var correct = SECBY[a.sec].short;
    var others = D.sections.map(function (s) { return s.short; }).filter(function (n) { return n !== correct; });
    var opts = shuffle([correct].concat(sample(others, 3)));
    return {
      key: 'gs' + a.id,
      art: a.id,
      tag: '归篇定位', q: '《伤寒论》第 ' + a.id + ' 条，属于哪一篇？', block: '',
      opts: opts, a: opts.indexOf(correct),
      ex: '第 ' + a.id + ' 条属<b>' + esc(SECBY[a.sec].short) + '</b>（第 ' + SECBY[a.sec].from + '–' + SECBY[a.sec].to + ' 条）。'
    };
  }
  function genHerbProperty(catId) {
    var cands = D.herbs.filter(function (x) { return x.sourceType === 'pharmacopoeia' && (!catId || x.cat === catId) && x.meridian; });
    if (!cands.length) return null;
    var x = pick(cands), correct = x.nature + '；归' + x.meridian;
    var others = D.herbs.filter(function (y) { return y.name !== x.name && y.sourceType === 'pharmacopoeia'; }).map(function (y) { return y.nature + '；归' + y.meridian; }).filter(function (v, i, a) { return v !== correct && a.indexOf(v) === i; });
    if (others.length < 3) return null;
    var opts = shuffle([correct].concat(sample(others, 3)));
    return { key: 'hp' + x.id + '-' + Math.random().toString(36).slice(2,6), tag: '性味归经', q: '「' + esc(x.name) + '」的性味与归经是？', block: '', opts: opts, a: opts.indexOf(correct), ex: '<b>' + esc(x.name) + '</b>：' + esc(correct) + '。核心功效：' + esc(x.efficacy) };
  }
  function genHerbFunction(catId) {
    var cands = D.herbs.filter(function (x) { return (!catId || x.cat === catId) && x.efficacy.length <= 70; });
    if (!cands.length) return null;
    var x = pick(cands), correct = x.name;
    var pool = D.herbs.filter(function (y) { return y.name !== correct && (y.cat === x.cat || !catId); });
    if (pool.length < 3) pool = D.herbs.filter(function (y) { return y.name !== correct; });
    var opts = shuffle([correct].concat(sample(pool, 3).map(function (y) { return y.name; })));
    return { key: 'hf' + x.id + '-' + Math.random().toString(36).slice(2,6), tag: '功效识别', q: '下列功效描述，对应哪味药？', block: x.efficacy, opts: opts, a: opts.indexOf(correct), ex: '<b>' + esc(x.name) + '</b>（' + esc(HCAT[x.cat].name) + '）：' + esc(x.efficacy) + ' ' + esc(x.indications) };
  }
  function genHerbCategory() {
    var x = pick(D.herbs), correct = HCAT[x.cat].name;
    var others = D.herbCategories.filter(function (c) { return c.name !== correct; }).map(function (c) { return c.name; });
    var opts = shuffle([correct].concat(sample(others, 3)));
    return { key: 'hc' + x.id + '-' + Math.random().toString(36).slice(2,6), tag: '功效分类', q: '「' + esc(x.name) + '」按主要功效属于哪一类？', block: x.efficacy, opts: opts, a: opts.indexOf(correct), ex: '<b>' + esc(x.name) + '</b>属<b>' + esc(correct) + '</b>。' + esc(HCAT[x.cat].desc) };
  }
  function curatedPool() {
    return D.quiz.map(function (q, i) {
      var o = JSON.parse(JSON.stringify(q)); o.key = 'c' + i; o.src = 'curated'; return o;
    });
  }
  function smartReason(id) {
    var st = S.quiz.articleStats[id] || {}, learn = S.learn[id] || 0;
    if ((st.wrong || 0) > 0) return '条文错题 ' + st.wrong + ' 次 · 重点复习';
    if (S.cloze.wrong[id]) return '背诵未记住 · 联动巩固';
    if (learn === 1) return '在学条文 · 加强巩固';
    if (!learn) return '未学条文 · 提前熟悉';
    if (!st.total) return '尚未测过 · 查漏补缺';
    return '已掌握内容 · 低频回访';
  }
  function weightedSmartArticle(excluded) {
    var pool = [], total = 0;
    D.articles.forEach(function (a) {
      if (excluded[a.id]) return;
      var st = S.quiz.articleStats[a.id] || {}, learn = S.learn[a.id] || 0;
      var w = learn === 2 ? 0.7 : learn === 1 ? 4 : 3;
      if (!st.total) w += 2;
      w += Math.min(9, (st.wrong || 0) * 3);
      w += Math.min(6, (S.cloze.wrong[a.id] || 0) * 2);
      if (S.cloze.known[a.id] && learn === 2) w *= 0.3;
      if (st.total >= 2 && st.correct / st.total >= 0.8) w *= 0.65;
      pool.push({ id: a.id, w: w }); total += w;
    });
    if (!pool.length) return 0;
    var r = Math.random() * total;
    for (var i = 0; i < pool.length; i++) { r -= pool[i].w; if (r <= 0) return pool[i].id; }
    return pool[pool.length - 1].id;
  }
  function buildSmartQuiz() {
    var list = [], usedArts = {}, usedKeys = {};
    var wrongs = S.quiz.wrong.slice().sort(function (a, b) { return (b.count || 1) - (a.count || 1); });
    for (var i = 0; i < wrongs.length && list.length < 4; i++) {
      var w = wrongs[i], aid = w.art || questionArticle(w);
      if (usedKeys[w.key] || (aid && usedArts[aid])) continue;
      var copy = JSON.parse(JSON.stringify(w)); copy.src = 'smart';
      copy.reason = '错题优先' + ((w.count || 1) > 1 ? ' · 曾错 ' + w.count + ' 次' : ' · 再做一次');
      list.push(copy); usedKeys[w.key] = 1; if (aid) usedArts[aid] = 1;
    }
    for (var n = 0; list.length < 10 && n < 80; n++) {
      var id = weightedSmartArticle(usedArts); if (!id) break;
      usedArts[id] = 1;
      var q = genFangByArticle(null, id);
      if (!q || Math.random() < 0.25) q = genSec(id);
      if (!q) continue;
      q.src = 'smart'; q.reason = smartReason(id); list.push(q);
    }
    return list;
  }
  function buildQuiz(type) {
    var list = [];
    var cp = curatedPool();
    if (type === 'smart') {
      list = buildSmartQuiz();
    } else if (type === 'random') {
      list = sample(cp, 3);
      for (var i = 0; list.length < 10 && i < 40; i++) {
        var r = Math.random(), g;
        if (r < 0.42) g = genFangByArticle(null);
        else if (r < 0.82) g = genHerb(Math.random() < 0.5);
        else g = genSec();
        if (g) list.push(g);
      }
    } else if (type.indexOf('sec-') === 0) {
      var si = parseInt(type.slice(4), 10);
      list = sample(cp.filter(function (q) { return q.sec === si; }), 4);
      for (var j = 0; list.length < 8 && j < 40; j++) {
        var g2 = genFangByArticle(si);
        if (g2) list.push(g2);
      }
      // 若该篇可用原文不足，用人工题补足
      var extra = sample(cp.filter(function (q) { return q.sec !== si; }), 8).slice(0, 8 - list.length);
      list = list.concat(extra);
      if (list.length < 8) list = list.concat(sample(cp, 8 - list.length));
    } else if (type === 'fang') {
      list = sample(cp.filter(function (q) { return q.tag.indexOf('方剂') >= 0 || q.tag.indexOf('组成') >= 0; }), 2);
      for (var k = 0; list.length < 10 && k < 40; k++) {
        var g3 = genHerb(Math.random() < 0.55);
        if (g3) list.push(g3);
      }
    } else if (type === 'herb' || type.indexOf('herbcat-') === 0) {
      var hc = type.indexOf('herbcat-') === 0 ? type.slice(8) : null;
      var hq = D.herbQuiz.map(function (q) { var o = JSON.parse(JSON.stringify(q)); o.key = 'hq' + Math.random().toString(36).slice(2,7); return o; });
      list = sample(hq, hc ? 2 : 4);
      for (var z = 0; list.length < (hc ? 8 : 10) && z < 60; z++) {
        var hg, hr = Math.random();
        if (hr < 0.42) hg = genHerbProperty(hc);
        else if (hr < 0.82) hg = genHerbFunction(hc);
        else hg = genHerbCategory();
        if (hg) list.push(hg);
      }
    } else if (type === 'wrong') {
      list = shuffle(S.quiz.wrong).slice(0, 10).map(function (w) { var o = JSON.parse(JSON.stringify(w)); o.src = 'wrong'; return o; });
    }
    list = shuffle(list);
    return { type: type, list: list, idx: 0, sel: null, correctCount: 0, finished: false };
  }
  function startQuiz(type) {
    if (type === 'wrong' && !S.quiz.wrong.length) { toast('错题本还是空的，先做几组测验吧'); return; }
    ui.quiz = null;
    var target = '#/quiz/run?type=' + type;
    if (location.hash === target) { ui.quiz = buildQuiz(type); render(); }
    else location.hash = target;
  }
  function addWrong(q) {
    var found = false;
    for (var i = 0; i < S.quiz.wrong.length; i++) {
      if (S.quiz.wrong[i].key === q.key || (q.art && S.quiz.wrong[i].art === q.art && S.quiz.wrong[i].tag === q.tag)) { S.quiz.wrong[i].count = (S.quiz.wrong[i].count || 1) + 1; found = true; break; }
    }
    if (!found) {
      S.quiz.wrong.unshift({ key: q.key, tag: q.tag, q: q.q, block: q.block, opts: q.opts, a: q.a, ex: q.ex, art: q.art || questionArticle(q), count: 1 });
      if (S.quiz.wrong.length > 120) S.quiz.wrong.length = 120;
    }
  }
  function removeWrong(key) {
    S.quiz.wrong = S.quiz.wrong.filter(function (w) { return w.key !== key; });
  }

  function viewQuizHub() {
    renderTopbar('练习', { right: '学而时习' });
    var acc = accuracy();
    var pst = window.Pulse ? Pulse.stats() : { learned: 0, mastered: 0, favs: 0, methods: 0 }, pulseS = S.pulse || { notes: {}, quiz: {} };
    var pulseNotes = Object.keys(pulseS.notes || {}).filter(function (k) { return pulseS.notes[k] && pulseS.notes[k].trim(); }).length;
    var h = '';
    h += '<div class="stats-grid"><div class="stat"><b>' + S.quiz.total + '</b><span>累计答题</span></div><div class="stat"><b>' + (S.quiz.total ? acc + '%' : '—') + '</b><span>正确率</span></div><div class="stat"><b>' + S.quiz.wrong.length + '</b><span>错题本</span></div></div>';
    h += '<div class="card smart-quiz-card"><div class="card-title">智能测验 · 10 题</div><div class="small muted" style="margin-bottom:10px">优先错题、未学和未掌握条文，联动背诵记录；已掌握内容降低出现频率。每题说明出题原因。</div><button class="btn block" onclick="App.startQuiz(\'smart\')">开始智能测验</button></div>';
    h += '<div class="card"><div class="row"><div class="grow"><div class="card-title" style="margin-bottom:3px">随机测验</div><div class="small muted">人工辨证题 + 方证、组成、归篇与本草题，完全随机。</div></div><button class="btn ghost" onclick="App.startQuiz(\'random\')">开始</button></div></div>';
    h += '<div class="card"><div class="card-title">分篇测验</div><div class="small muted" style="margin-bottom:8px">学完一篇就测一篇（每篇最多 8 题）。</div><div class="sec-quiz">';
    D.sections.forEach(function (s) {
      h += '<button onclick="App.startQuiz(\'sec-' + s.idx + '\')">' + esc(s.short) + '<span>' + s.from + '–' + s.to + '</span></button>';
    });
    h += '</div></div>';
    h += '<div class="card"><div class="row"><div class="grow"><div class="card-title" style="margin-bottom:3px">方剂专练</div><div class="small muted">给你方名选药味、给药味选方名 </div></div><button class="btn" onclick="App.startQuiz(\'fang\')">开始</button></div></div>';
    h += '<div class="card"><div class="row"><div class="grow"><div class="card-title" style="margin-bottom:3px">中药学专练</div><div class="small muted">性味归经、功效识别、分类、类药辨析与安全禁忌</div></div><button class="btn" onclick="App.startQuiz(\'herb\')">开始</button></div><div style="margin-top:9px"><a class="small muted" href="#/herb">先进入本草课程 ›</a></div></div>';
    var cs = clozeStats();
    h += '<div class="card"><div class="card-title">背诵卡</div><div class="small muted" style="margin-bottom:6px">只从已学（在学 / 已掌握）条文出题，未学暂不纳入；记忆模式已会不出，错题与未背优先。</div><div class="cloze-hub-stats"><span>已会 <b>' + cs.known + '</b></span><span>待巩固 <b>' + cs.wrong + '</b></span><span>待背 <b>' + cs.unseen + '</b></span></div><a class="btn block ghost" href="#/quiz/cloze">打开背诵卡</a></div>';
    h += '<div class="card"><div class="row"><div class="grow"><div class="card-title" style="margin-bottom:3px">错题本（' + S.quiz.wrong.length + '）</div><div class="small muted">答错的题自动收录；在错题本里答对一次即移出。</div></div><button class="btn' + (S.quiz.wrong.length ? '' : ' ghost') + '" onclick="App.startQuiz(\'wrong\')">重做错题</button></div>' + (S.quiz.wrong.length ? '<div style="margin-top:10px"><button class="btn sm ghost" onclick="App.clearWrong()">清空错题本</button></div>' : '') + '</div>';
    return h;
  }
  function viewQuizRun() {
    if (!ui.quiz) return '<div class="empty"><b>测验已结束</b><a class="btn sm" href="#/quiz" style="margin-top:10px">返回练习</a></div>';
    var qz = ui.quiz;
    if (qz.finished) return viewQuizResult();
    var q = qz.list[qz.idx];
    renderTopbar(qz.type === 'smart' ? '智能测验' : '测验', { back: '#/quiz', right: (qz.idx + 1) + ' / ' + qz.list.length });
    var pct = Math.round((qz.idx) / qz.list.length * 100);
    var h = '<div class="quiz-card"><div class="quiz-prog"><i style="width:' + pct + '%"></i></div><span class="quiz-tag">' + esc(q.tag) + '</span>' + (q.reason ? '<span class="smart-reason">' + esc(q.reason) + '</span>' : '') + '<div class="quiz-q">' + q.q + '</div>';
    if (q.block) h += '<div class="quiz-block">' + esc(q.block) + '</div>';
    var letters = ['A', 'B', 'C', 'D'];
    q.opts.forEach(function (o, i) {
      var cls = 'opt';
      if (qz.sel !== null) {
        if (i === q.a) cls += ' right';
        if (i === qz.sel && qz.sel !== q.a) cls += ' wrong';
      }
      h += '<button class="' + cls + '" onclick="App.quizChoose(' + i + ')"><span class="ol">' + letters[i] + '</span><span>' + esc(o) + '</span></button>';
    });
    if (qz.sel !== null) {
      var ok = qz.sel === q.a;
      h += '<div class="explain"><b>' + (ok ? '答对了' : '答错了') + '</b>　' + q.ex + '</div>';
      var qaid = q.art || questionArticle(q);
      if (qaid) h += huInline(qaid, 96);
      h += '<div style="margin-top:12px"><button class="btn block" onclick="App.quizNext()">' + (qz.idx === qz.list.length - 1 ? '查看结果' : '下一题') + '</button></div>';
    }
    h += '</div>';
    return h;
  }
  function viewQuizResult() {
    var qz = ui.quiz;
    var total = qz.list.length, c = qz.correctCount;
    var herbMode = qz.type === 'herb' || qz.type.indexOf('herbcat-') === 0;
    var msg = c === total ? '全对！这一组你已经拿下了。' : c >= total * 0.8 ? '很好，再巩固一下错题就圆满。' : c >= total * 0.6 ? (herbMode ? '基础不错，错题要回看药卡和类药辨析。' : '基础不错，错题要回看原文再理解。') : (herbMode ? '别急，先回到本草药卡，把性味、功效和禁忌再串一遍。' : '别急，先回到原文和方剂卡片，把这一组涉及的条文读一遍。');
    var h = '<div class="card quiz-result"><div class="small muted" style="letter-spacing:.1em">本组得分</div><div class="score">' + c + '<small> / ' + total + '</small></div><div class="msg">' + msg + '</div><div class="btns"><button class="btn" onclick="App.startQuiz(\'' + qz.type + '\')">再来一组</button><a class="btn ghost" href="#/quiz">返回练习</a></div></div>';
    if (qz.type === 'smart') h += '<div class="card small muted" style="text-align:center">下一组会按最新作答重新排序：答错的优先，已掌握的降低频率。</div>';
    if (qz.type === 'wrong' && S.quiz.wrong.length === 0) h += '<div class="card small muted" style="text-align:center">错题本已清空，漂亮！</div>';
    return h;
  }

  /* ---------- cloze：核心25 / 全部随机 / 有状态记忆 ---------- */
  function makeClozeCard(a) {
    var preset = null;
    for (var i = 0; i < D.cloze.length; i++) { if (D.cloze[i].id === a.id) { preset = D.cloze[i]; break; } }
    if (preset) return { id: a.id, hide: preset.hide, hint: preset.hint, text: a.text, blanked: a.text.replace(preset.hide, '＿＿＿'), note: a.note || '' };
    var candidates = [];
    a.fangs.forEach(function (name) { if (a.text.indexOf(name) >= 0) candidates.push({ hide: name, hint: '回忆本条所用方剂', score: 20 }); });
    a.text.split(/[，。；：]/).forEach(function (part) {
      var s = part.replace(/^[、\s]+|[、\s]+$/g, '');
      if (s.length < 3 || s.length > 18 || /^(一作|音|下同)/.test(s)) return;
      var score = 3 + Math.random() * 3;
      if (/脉|主之|不可|当|宜/.test(s)) score += 4;
      if (s.length >= 5 && s.length <= 13) score += 2;
      candidates.push({ hide: s, hint: /脉/.test(s) ? '结合脉象与上下文补全原文' : '根据上下文补全关键词句', score: score });
    });
    if (!candidates.length) candidates.push({ hide: a.text.slice(0, Math.min(10, a.text.length)), hint: '根据上下文补全原文', score: 1 });
    candidates.sort(function (x, y) { return y.score - x.score; });
    var chosen = pick(candidates.slice(0, Math.min(3, candidates.length)));
    return { id: a.id, hide: chosen.hide, hint: chosen.hint, text: a.text, blanked: a.text.replace(chosen.hide, '＿＿＿'), note: a.note || '' };
  }
  function learnedArticleIds() {
    return D.articles.filter(function (a) { return (S.learn[a.id] || 0) > 0; }).map(function (a) { return a.id; });
  }
  function buildCloze(mode) {
    mode = mode || S.cloze.mode || 'memory';
    // 背诵卡只复习已学过的条文（在学 / 已掌握），未学条文一律不进卡池
    var learned = {};
    learnedArticleIds().forEach(function (id) { learned[id] = 1; });
    var ids = [];
    if (mode === 'default') {
      ids = D.cloze.map(function (c) { return c.id; }).filter(function (id) { return learned[id]; });
    } else if (mode === 'random') {
      ids = sample(D.articles.filter(function (a) { return learned[a.id]; }), 10).map(function (a) { return a.id; });
    } else {
      var wrongIds = Object.keys(S.cloze.wrong).map(Number).filter(function (id) { return ART[id] && learned[id] && !S.cloze.known[id]; });
      shuffle(wrongIds).sort(function (a, b) { return (S.cloze.wrong[b] || 0) - (S.cloze.wrong[a] || 0); }).forEach(function (id) { ids.push(id); });
      var unseen = D.articles.filter(function (a) { return learned[a.id] && !S.cloze.known[a.id] && !S.cloze.wrong[a.id] && !S.cloze.seen[a.id]; }).map(function (a) { return a.id; });
      var review = D.articles.filter(function (a) { return learned[a.id] && !S.cloze.known[a.id] && !S.cloze.wrong[a.id] && S.cloze.seen[a.id]; }).map(function (a) { return a.id; });
      ids = ids.concat(sample(unseen, 10), sample(review, 10)).slice(0, 10);
    }
    return { mode: mode, order: ids.map(function (id) { return makeClozeCard(ART[id]); }), idx: 0, revealed: false, finished: false };
  }
  function clozeStats() {
    var known = 0, wrong = 0, unseen = 0;
    D.articles.forEach(function (a) {
      if (!(S.learn[a.id] || 0)) return;
      if (S.cloze.known[a.id]) known++;
      else if (S.cloze.wrong[a.id]) wrong++;
      if (!S.cloze.seen[a.id]) unseen++;
    });
    return { known: known, wrong: wrong, unseen: unseen };
  }
  function clozeModeBar(cz) {
    var desc = cz.mode === 'default' ? '从已学条目中取核心卡，固定顺序完整复习；未学不出。' : cz.mode === 'random' ? '每轮从已学（在学 / 已掌握）条文随机抽 10 张，未学不出。' : '只背已学条文：已会不再出现，没记住优先，未背过的随后补充。';
    return '<div class="cloze-mode-panel"><div class="seg cloze-mode"><button class="' + (cz.mode === 'default' ? 'on' : '') + '" onclick="App.setClozeMode(\'default\')">核心 25</button><button class="' + (cz.mode === 'random' ? 'on' : '') + '" onclick="App.setClozeMode(\'random\')">随机</button><button class="' + (cz.mode === 'memory' ? 'on' : '') + '" onclick="App.setClozeMode(\'memory\')">记忆模式</button></div><div class="cloze-mode-desc">' + desc + '</div></div>';
  }
  function viewCloze() {
    if (!ui.cloze) ui.cloze = buildCloze();
    var cz = ui.cloze, stats = clozeStats();
    renderTopbar('背诵卡', { back: '#/quiz', right: cz.order.length ? (Math.min(cz.idx + 1, cz.order.length)) + ' / ' + cz.order.length : '0 / 0' });
    var bar = clozeModeBar(cz);
    if (!cz.order.length) {
      var pool = learnedArticleIds().length;
      var emptyMsg, emptyTitle = '已学池已背完', emptyScore = stats.known + '<small> / ' + pool + '</small>';
      if (!pool) {
        emptyTitle = '还没有可复习的条文';
        emptyScore = '0<small> 张</small>';
        emptyMsg = '背诵卡只复习已学过的条文（在学 / 已掌握），未学条文暂不纳入。请先到「原文」把条文标记为在学或已掌握，再回来背诵。';
        return bar + '<div class="card quiz-result"><div class="small muted" style="letter-spacing:.1em">' + emptyTitle + '</div><div class="score">' + emptyScore + '</div><div class="msg">' + emptyMsg + '</div><div class="btns"><a class="btn" href="#/read">去读原文</a></div></div>';
      }
      emptyMsg = '已学条目的背诵卡都标记为“记住了”。可换随机模式复习已学内容，或重置背诵记忆重新开始。';
      return bar + '<div class="card quiz-result"><div class="small muted" style="letter-spacing:.1em">' + emptyTitle + '</div><div class="score">' + emptyScore + '</div><div class="msg">' + emptyMsg + '</div><div class="btns"><button class="btn" onclick="App.setClozeMode(\'random\')">随机复习</button><button class="btn ghost" onclick="App.resetClozeMemory()">重置记忆</button></div></div>';
    }
    if (cz.finished) {
      var msg = cz.mode === 'memory' ? '本轮完成。记住了的卡下一轮不再出现；没记住的会优先复习。' : cz.mode === 'random' ? '本轮已学池随机 ' + cz.order.length + ' 张完成；作答结果已同步到记忆模式。' : '本轮核心卡完成；作答结果已同步到记忆模式。';
      return bar + '<div class="card quiz-result"><div class="small muted" style="letter-spacing:.1em">本轮背诵完成</div><div class="score">' + cz.order.length + '<small> 张</small></div><div class="msg">' + msg + '</div><div class="btns"><button class="btn" onclick="App.clozeRestart()">' + (cz.mode === 'random' ? '再随机一组' : '再背一轮') + '</button><a class="btn ghost" href="#/quiz">返回练习</a></div></div>';
    }
    var c = cz.order[cz.idx];
    var stateText = S.cloze.wrong[c.id] ? '待巩固 · 未记住 ' + S.cloze.wrong[c.id] + ' 次' : S.cloze.known[c.id] ? '已会 · 随机回访' : S.cloze.seen[c.id] ? '已见过 · 待确认' : '未背过';
    var h = bar;
    h += '<div class="cloze-card" onclick="App.clozeReveal()"><div class="cn">第 ' + c.id + ' 条 · 补全原文<span class="cloze-state">' + esc(stateText) + '</span></div><div class="ct">' + esc(cz.revealed ? c.text : c.blanked).replace(/＿＿＿/g, '<span class="blank">' + (cz.revealed ? esc(c.hide) : '　') + '</span>') + '</div>' +
      (cz.revealed ? '<div class="ans">' + esc(c.hide) + '</div>' : '<div class="hint">' + esc(c.hint) + '　·　点卡片显示答案</div>') + '</div>';
    if (!cz.revealed) h += '<button class="btn block" onclick="App.clozeReveal()">显示答案</button>';
    else h += '<div class="row"><button class="btn ghost grow" onclick="App.clozeNext(false)">没记住 · 优先复习</button><button class="btn grow" onclick="App.clozeNext(true)">记住了 · 不再常出</button></div>';
    if (cz.revealed) h += huInline(c.id, 100);
    h += '<div class="card small muted" style="margin-top:12px;text-align:center">' + (cz.revealed && c.note ? '导读：' + esc(c.note) : '提示：' + esc(c.hint) + '　·　点卡片显示答案') + '</div>';
    return h;
  }

  /* ---------- me ---------- */
  function viewMe() {
    renderTopbar('我的修习', { right: '本地记录' });
    var learned = learnedCount(), mastered = masteredCount();
    var jl = S.jingluo || { learn: {}, fav: {}, notes: {} }, jlLearned = 0, jlMastered = 0, jlNotes = 0, jlFav = Object.keys(jl.fav || {}).length;
    Object.keys(jl.learn || {}).forEach(function (k) { if (jl.learn[k] > 0) jlLearned++; if (jl.learn[k] == 2) jlMastered++; });
    Object.keys(jl.notes || {}).forEach(function (k) { if (jl.notes[k] && jl.notes[k].trim()) jlNotes++; });
    var pst = window.Pulse ? Pulse.stats() : { learned: 0, mastered: 0, favs: 0, methods: 0 }, pulseS = S.pulse || { notes: {}, quiz: {} };
    var pulseNotes = Object.keys(pulseS.notes || {}).filter(function (k) { return pulseS.notes[k] && pulseS.notes[k].trim(); }).length;
    var h = '';
    h += '<div class="stats-grid"><div class="stat"><b>' + learned + '</b><span>已学条文 / 398</span></div><div class="stat"><b>' + mastered + '</b><span>已掌握</span></div><div class="stat"><b>' + streak() + '</b><span>连续打卡</span></div></div>';

    h += '<div class="card"><div class="card-title">学习覆盖率</div><div class="row"><span class="small muted" style="width:64px">已学</span><div class="grow"><div class="bar"><i style="width:' + (learned / 398 * 100).toFixed(1) + '%"></i></div></div><span class="small">' + Math.round(learned / 398 * 100) + '%</span></div>' +
      '<div class="row" style="margin-top:6px"><span class="small muted" style="width:64px">已掌握</span><div class="grow"><div class="bar red"><i style="width:' + (mastered / 398 * 100).toFixed(1) + '%"></i></div></div><span class="small">' + Math.round(mastered / 398 * 100) + '%</span></div></div>';

    // heatmap 84 days
    var cells = '';
    var startD = addDays(todayStr(), -83);
    for (var i = 0; i < 84; i++) {
      var ds = addDays(startD, i);
      var a = S.checkin[ds];
      var v = a ? (a.learn || 0) + (a.cloze || 0) + (a.quiz || 0) + (a.herb || 0) + (a.jl || 0) + (a.jlq || 0) + (a.mai || 0) + (a.maiq || 0) : 0;
      var lv = v === 0 ? '' : v < 3 ? 'l1' : v < 8 ? 'l2' : v < 16 ? 'l3' : 'l4';
      cells += '<i class="' + lv + '" title="' + ds + ' 活动 ' + v + '"></i>';
    }
    h += '<div class="card"><div class="card-title">修习日历 <span class="small muted" style="font-weight:400;margin-left:auto">近 12 周</span></div><div class="heat">' + cells + '</div><div class="heat-legend">少 <i style="background:rgba(120,95,60,.09)"></i><i style="background:rgba(63,107,87,.25)"></i><i style="background:rgba(63,107,87,.48)"></i><i style="background:rgba(63,107,87,.72)"></i><i style="background:#2f5a45"></i> 多</div></div>';

    h += '<div class="card"><div class="card-title">学习数据</div>' +
      '<div class="list-link"><span>测验正确率</span><span class="r">' + (S.quiz.total ? accuracy() + '%（' + S.quiz.correct + '/' + S.quiz.total + '）' : '还没有测验记录') + '</span></div>' +
      '<div class="list-link"><span>错题本</span><span class="r">' + S.quiz.wrong.length + ' 题</span></div>' +
      '<div class="list-link"><span>收藏条文</span><span class="r">' + favCount() + ' 条</span></div>' +
      '<a class="list-link" href="#/fang/compare"><span>方剂对比记录</span><span class="r">' + ((S.fangCompare && S.fangCompare.history) ? S.fangCompare.history.length : 0) + ' 组 ›</span></a>' +
      '<div class="list-link"><span>中药学进度</span><span class="r">' + herbLearnedCount() + ' 已学 · ' + herbMasteredCount() + ' 掌握 / 150</span></div>' +
      '<div class="list-link"><span>收藏药材</span><span class="r">' + Object.keys(S.herb.fav).length + ' 味</span></div>' +
      '<div class="list-link"><span>经络穴位进度</span><span class="r">' + jlLearned + ' 已学 · ' + jlMastered + ' 掌握 / 362</span></div>' +
      '<div class="list-link"><span>经络收藏 · 笔记</span><span class="r">' + jlFav + ' 穴 · ' + jlNotes + ' 条</span></div>' +
      '<div class="list-link"><span>脉诊学习</span><span class="r">' + pst.learned + ' 已学 · ' + pst.mastered + ' 掌握 / 28</span></div>' +
      '<div class="list-link"><span>诊脉方法 · 自测</span><span class="r">' + pst.methods + ' / 6 讲 · ' + ((pulseS.quiz && pulseS.quiz.total) ? Math.round(pulseS.quiz.correct * 100 / pulseS.quiz.total) + '%' : '未测') + '</span></div>' +
      '<div class="list-link"><span>已写笔记</span><span class="r">' + (Object.keys(S.notes).filter(function (k) { return S.notes[k] && S.notes[k].trim(); }).length + Object.keys(S.herb.notes).filter(function (k) { return S.herb.notes[k] && S.herb.notes[k].trim(); }).length + jlNotes + pulseNotes) + ' 条</span></div></div>' +
      '<div class="card"><div class="card-title">经络穴位</div><div class="row"><span class="small muted" style="width:64px">已学</span><div class="grow"><div class="bar"><i style="width:' + (jlLearned / 362 * 100).toFixed(1) + '%"></i></div></div><span class="small">' + Math.round(jlLearned / 362 * 100) + '%</span></div>' +
      '<div class="row" style="margin-top:6px"><span class="small muted" style="width:64px">已掌握</span><div class="grow"><div class="bar red"><i style="width:' + (jlMastered / 362 * 100).toFixed(1) + '%"></i></div></div><span class="small">' + Math.round(jlMastered / 362 * 100) + '%</span></div>' +
      '<div class="jl-more-link" style="margin-top:10px"><a href="#/meridian">进入经络穴位模块 ›</a> <a href="#/meridian/points?scope=fav">我的收藏穴 ›</a></div></div>' +
      '<div class="card"><div class="card-title">脉诊学习</div><div class="row"><span class="small muted" style="width:64px">已学</span><div class="grow"><div class="bar"><i style="width:' + (pst.learned / 28 * 100).toFixed(1) + '%"></i></div></div><span class="small">' + Math.round(pst.learned / 28 * 100) + '%</span></div>' +
      '<div class="row" style="margin-top:6px"><span class="small muted" style="width:64px">已掌握</span><div class="grow"><div class="bar red"><i style="width:' + (pst.mastered / 28 * 100).toFixed(1) + '%"></i></div></div><span class="small">' + Math.round(pst.mastered / 28 * 100) + '%</span></div>' +
      '<div class="jl-more-link" style="margin-top:10px"><a href="#/pulse">进入脉诊学习 ›</a> <a href="#/pulse/pulses?scope=fav">我的收藏脉 ›</a> <a href="#/pulse/quiz">脉诊自测 ›</a></div></div>';

    // notes
    var noteIds = Object.keys(S.notes).filter(function (k) { return S.notes[k] && S.notes[k].trim(); }).sort(function (x, y) { return y - x; });
    if (noteIds.length) {
      h += '<div class="card"><div class="card-title">我的笔记</div>';
      noteIds.slice(0, 8).forEach(function (k) {
        h += '<a class="rel-art" href="#/read/' + k + '"><span class="rn">第' + k + '条</span><span class="rt">' + esc(S.notes[k]) + '</span></a>';
      });
      h += '</div>';
    }
    var herbNoteNames = Object.keys(S.herb.notes).filter(function (k) { return S.herb.notes[k] && S.herb.notes[k].trim(); });
    if (herbNoteNames.length) {
      h += '<div class="card"><div class="card-title">本草笔记</div>' + herbNoteNames.slice(0, 8).map(function (name) { return '<a class="rel-art" href="' + herbLink(name) + '"><span class="rn">' + esc(name) + '</span><span class="rt">' + esc(S.herb.notes[name]) + '</span></a>'; }).join('') + '</div>';
    }
    var jlNoteCodes = Object.keys(jl.notes || {}).filter(function (k) { return jl.notes[k] && jl.notes[k].trim(); });
    if (jlNoteCodes.length && window.JINGLUO && window.JINGLUO.points) {
      h += '<div class="card"><div class="card-title">经络笔记</div>' + jlNoteCodes.slice(0, 8).map(function (code) {
        var p = window.JINGLUO.points[code]; if (!p) return '';
        return '<a class="rel-art" href="#/meridian/point/' + encodeURIComponent(code) + '"><span class="rn">' + esc(p.n) + ' ' + esc(code) + '</span><span class="rt">' + esc(jl.notes[code]) + '</span></a>';
      }).join('') + '</div>';
    }
    var pulseNoteIds = Object.keys(pulseS.notes || {}).filter(function (k) { return pulseS.notes[k] && pulseS.notes[k].trim(); });
    if (pulseNoteIds.length && window.PULSE_DATA) {
      h += '<div class="card"><div class="card-title">脉诊笔记</div>' + pulseNoteIds.slice(0, 8).map(function (id) {
        var p = PULSE_DATA.pulses.filter(function (x) { return x.id === id; })[0]; if (!p) return '';
        return '<a class="rel-art" href="#/pulse/pulse/' + id + '"><span class="rn">' + esc(p.name) + '</span><span class="rt">' + esc(pulseS.notes[id]) + '</span></a>';
      }).join('') + '</div>';
    }
    var favIds = Object.keys(S.fav).sort(function (x, y) { return y - x; });
    if (favIds.length) {
      h += '<div class="card"><div class="card-title">我的收藏</div>' + favIds.slice(0, 12).map(function (id) {
        var a = ART[id]; if (!a) return '';
        return '<a class="rel-art" href="#/read/' + id + '"><span class="rn">第' + id + '条</span><span class="rt">' + esc(a.text) + '</span></a>';
      }).join('') + '</div>';
    }

    h += '<div class="card"><div class="card-title">设置</div>' +
      '<div class="setting-row"><div class="grow"><div class="setting-title">显示名家解读</div><div class="small muted">控制胡希恕、刘渡舟及方药解读；关闭后，条文、对比、搜索、体系、背诵与测验等页面均不再显示。</div></div><button id="hu-notes-switch" class="setting-switch" role="switch" aria-checked="' + showHu() + '" aria-label="显示名家解读" onclick="App.toggleHuNotes()"><span class="switch-track" aria-hidden="true"><i></i></span><span class="switch-label">' + (showHu() ? '已开启' : '已关闭') + '</span></button></div>' +
      '<div class="row" style="margin:12px 0 10px"><div class="grow"><div style="font-size:14px">计划开始日期</div><div class="small muted">用于计算当前第几天与每周日期</div></div><input class="set-input" type="date" value="' + S.start + '" onchange="App.setStart(this.value)"></div>' +
      '<button class="btn sm ghost" onclick="App.resetAll()">重置全部学习数据</button></div>';

    h += '<div class="card"><div class="card-title">关于</div><div style="font-size:13px;line-height:1.8;color:var(--ink2)">《伤寒论修习》 v5.14.0 · 方证模拟辨证版<br>新增独立「辨证」模块：35个核心方证、17则古籍医案、8种方证书目。支持自然语言症状识别、逐项选择、主证与旁证排序、矛盾项提示和关键追问；每个候选可回到条文、方剂与医案来源。胸痛、呼吸困难、神昏、剧烈腹痛、呕血便血等危险表现会停止排序。最近10条模拟记录仅存本机。<br>保留 v5.13 的23方、25条现代临床证据地图，以及 v5.12 学习状态上移、v5.11 已学条文背诵、v5.10 思维导图等全部功能。<br><span class="faint">仅供中医经典学习使用，不构成医疗建议；方药须遵执业中医师指导。</span></div></div>';
    return h;
  }

  /* =====================================================
     RENDER / EVENTS
     ===================================================== */
  function setActiveTab(tab) {
    var els = document.querySelectorAll('#tabbar .tab');
    for (var i = 0; i < els.length; i++) {
      els[i].classList.toggle('active', els[i].getAttribute('data-tab') === tab);
    }
  }
  function render() {
    if (window.Jingluo && Jingluo.beforeRender) Jingluo.beforeRender();
    /* 离开原文列表去往其他页面：先把当前所看条目与位置记到本机状态。 */
    if (isReadListHash(lastRenderedHash) && !isReadListHash(location.hash || '#/home')) {
      if (readPosTimer) { clearTimeout(readPosTimer); readPosTimer = null; }
      captureReadPos();
      save();
    }
    var raw = location.hash.replace(/^#\/?/, '');
    var qi = raw.indexOf('?');
    var qs = {};
    var path = raw;
    if (qi >= 0) {
      path = raw.slice(0, qi);
      raw.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); qs[p[0]] = decodeURIComponent(p[1] || ''); });
    }
    var parts = path.split('/').filter(function (x) { return x !== ''; });
    var root = parts[0] || 'home';
    /* 每次从其他页面重新进入背诵卡，按最新已会/错误状态开新一轮，避免旧队列残留。 */
    if (root === 'quiz' && parts[1] === 'cloze' && !/^#\/?quiz\/cloze(?:$|\?)/.test(lastRenderedHash)) ui.cloze = null;
    var html = '', tab = root, meridianView = null;
    var keepScroll = false;

    if (root === 'home') { html = viewHome(); }
    else if (root === 'read') {
      if (parts[1] === 'compare') { html = viewArticleCompare(qs); }
      else if (parts[1] === 'map') { html = viewArticleMap(parts[2], qs); }
      else if (parts[1] === 'mindmap') { html = viewMindmap(qs); }
      else if (parts[1]) { html = viewArticle(parseInt(parts[1], 10)); }
      else { html = viewRead(); }
    }
    else if (root === 'fang') {
      if (parts[1] === 'compare') { html = viewFangCompare(qs); }
      else if (parts[1] !== undefined && parts[1] !== '') { html = viewFangDetail(parseInt(parts[1], 10)); }
      else { html = viewFangList(); }
    }
    else if (root === 'herb') {
      var hp = parts[1] || '';
      if (hp === 'all') html = viewHerbLibrary();
      else if (hp === 'cat') html = viewHerbCategory(parts[2]);
      else if (hp === 'detail') html = viewHerbDetail(decodeURIComponent(parts.slice(2).join('/')));
      else if (hp === 'theory') html = viewHerbTheory(parts[2]);
      else if (hp === 'compare') html = viewHerbCompare();
      else if (hp === 'plan') html = viewHerbPlan();
      else if (hp === 'day') html = viewHerbDay(parseInt(parts[2], 10));
      else html = viewHerbHub();
    }
    else if (root === 'sys') {
      var sub = parts[1] || '';
      if (sub === 'liujing') html = viewLiujing();
      else if (sub === 'method') html = viewMethod();
      else if (sub === 'plan') html = viewPlan();
      else if (sub === 'glossary') html = viewGlossary();
      else if (sub === 'about') html = viewAbout();
      else html = viewSys();
    }
    else if (root === 'quiz') {
      if (parts[1] === 'run') {
        var type = qs.type || 'random';
        if (!ui.quiz || ui.quiz.type !== type) ui.quiz = buildQuiz(type);
        html = viewQuizRun();
      }
      else if (parts[1] === 'cloze') { html = viewCloze(); }
      else html = viewQuizHub();
    }
    else if (root === 'diagnosis') {
      if (window.Diagnosis) { var diagnosisView = Diagnosis.view(parts, qs); html = diagnosisView.html; tab = 'diagnosis'; }
      else { html = '<div class="empty"><b>方证模块未加载</b><a href="#/home">返回首页</a></div>'; tab = 'diagnosis'; }
    }
    else if (root === 'meridian') {
      if (window.Jingluo) {
        meridianView = Jingluo.view(parts, qs);
        html = meridianView.html; tab = 'meridian';
      } else {
        html = '<div class="empty"><b>经络模块未加载</b><a href="#/home">返回首页</a></div>'; tab = 'meridian';
      }
    }
    else if (root === 'pulse') {
      if (window.Pulse) { var pulseView = Pulse.view(parts, qs); html = pulseView.html; tab = 'pulse'; }
      else { html = '<div class="empty"><b>脉诊模块未加载</b><a href="#/home">返回首页</a></div>'; tab = 'pulse'; }
    }
    else if (root === 'me') { html = viewMe(); }
    else if (root === 'search') { html = viewSearch(); }
    else { html = viewHome(); tab = 'home'; }

    var viewEl = document.getElementById('view');
    if (window.ArticleStudy) ArticleStudy.closeTerm();
    viewEl.innerHTML = html;
    var articleId = root === 'read' && parts[1] && parts[1] !== 'compare' && parts[1] !== 'map' && parts[1] !== 'mindmap' ? parseInt(parts[1], 10) : 0;
    var direction = articleId && currentArticleId && articleId !== currentArticleId ? (articleId > currentArticleId ? 'swipe-next' : 'swipe-prev') : '';
    viewEl.classList.remove('swipe-next', 'swipe-prev');
    if (direction) {
      void viewEl.offsetWidth;
      viewEl.classList.add(direction);
    }
    currentArticleId = articleId;
    if (articleId) { bindArticleSwipe(articleId); ArticleStudy.afterRender(); }
    if (root === 'read' && parts[1] === 'mindmap' && window.MindMapUI) MindMapUI.afterRender(parts, qs);
    setActiveTab(tab);
    if (tab === 'read' && !parts[1]) {
      var rc = document.getElementById('read-count');
      if (rc) rc.textContent = readCountText();
    }
    if (tab === 'herb' && parts[1] === 'all') {
      var hc = document.getElementById('herb-count');
      if (hc) hc.textContent = '共 ' + document.querySelectorAll('#herb-list .herb-item').length + ' 味' + (ui.herbQ ? ' · 关键词「' + ui.herbQ + '」' : '');
    }
    var nowHash = location.hash || '#/home';
    var targetY = navPendingY === null ? 0 : navPendingY;
    var resumedAnchor = null, resumed = false;
    /* 以新历史项进入原文列表（点底部「原文」、从其他标签/页面切回、重启后直接打开）：
       不再回到顶部，而是接上次阅读的条目继续往下。系统返回/前进仍按历史项恢复。 */
    if (navEntryIsNew && isReadListHash(nowHash)) {
      var rp = readResumeTarget();
      targetY = rp.y;
      resumedAnchor = rp.el;
      resumed = targetY > 0;
    }
    navPendingY = null;
    window.scrollTo(0, targetY);
    if (resumedAnchor) {
      resumedAnchor.classList.remove('resume-flash');
      void resumedAnchor.offsetWidth;
      resumedAnchor.classList.add('resume-flash');
    }
    navCurrent.hash = nowHash;
    navCurrent.y = targetY;
    navPositions[navCurrent.idx] = targetY;
    lastRenderedHash = nowHash;
    if (resumed && targetY >= 80) toast('已回到上次阅读的位置');
    if (meridianView && window.Jingluo && Jingluo.afterRender) { try { Jingluo.afterRender(meridianView); } catch (e) { } }
  }
  function rerenderInPlace() {
    var y = window.scrollY;
    var raw = location.hash.replace(/^#\/?/, '');
    var parts = raw.split('?')[0].split('/').filter(function (x) { return x !== ''; });
    if (parts[0] === 'read' && parts[1] === 'mindmap' && window.MindMapUI) { MindMapUI.rerender(); return; }
    if (parts[0] === 'pulse' && window.Pulse) { Pulse.rerender(); return; }
    if (parts[0] === 'diagnosis' && window.Diagnosis) { Diagnosis.rerender(); return; }
    if (parts[0] === 'meridian' && window.Jingluo && Jingluo.rerenderInPlace) {
      Jingluo.rerenderInPlace();
      return;
    }
    if (parts[0] === 'quiz' && parts[1] === 'run') {
      document.getElementById('view').innerHTML = viewQuizRun();
      window.scrollTo(0, y);
    } else if (parts[0] === 'read' && parts[1] === 'compare') {
      document.getElementById('view').innerHTML = viewArticleCompare({});
      window.scrollTo(0, y);
    } else if (parts[0] === 'read' && parts[1]) {
      var articleId = parseInt(parts[1], 10);
      document.getElementById('view').innerHTML = viewArticle(articleId);
      bindArticleSwipe(articleId);
      if (window.ArticleStudy) ArticleStudy.afterRender();
      window.scrollTo(0, y);
    } else if (parts[0] === 'fang' && parts[1] === 'compare') {
      document.getElementById('view').innerHTML = viewFangCompare({});
      window.scrollTo(0, y);
    } else if (parts[0] === 'fang' && parts[1] !== undefined) {
      document.getElementById('view').innerHTML = viewFangDetail(parseInt(parts[1], 10));
      window.scrollTo(0, y);
    } else if (parts[0] === 'herb' && parts[1] === 'detail') {
      document.getElementById('view').innerHTML = viewHerbDetail(decodeURIComponent(parts.slice(2).join('/')));
      window.scrollTo(0, y);
    } else render();
  }

  window.addEventListener('hashchange', function () {
    var st = history.state;
    var idx = navStateIndex(st);
    if (idx < 0) {
      /* 普通内部链接或直接 hash 赋值：新建一个应用历史项。 */
      idx = navCurrent.idx + 1;
      navPendingY = 0;
      navEntryIsNew = true;
      navPositions[idx] = 0;
      if (history.replaceState) history.replaceState({ shlNav: idx, shlY: 0 }, '', location.href);
    } else {
      /* 系统返回/前进或页面返回：恢复该历史项离开时的位置。 */
      navEntryIsNew = false;
      navPendingY = navPositions[idx] !== undefined ? navPositions[idx] : Math.max(0, st.shlY || 0);
      navPositions[idx] = navPendingY;
    }
    navCurrent = { idx: idx, hash: location.hash || '#/home', y: navPendingY || 0 };
    render();
  });
  window.addEventListener('scroll', function () {
    if (!navCurrent) return;
    navCurrent.y = Math.max(0, window.scrollY || 0);
    navPositions[navCurrent.idx] = navCurrent.y;
    if (isReadListHash(location.hash || '#/home')) queueReadPosSave();
  }, { passive: true });
  window.addEventListener('pagehide', function () { flushReadPosSave(); saveNavCurrent(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushReadPosSave(); });
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#/"]') : null;
    if (a) {
      if (isReadListHash(location.hash || '#/home') && !isReadListHash(a.getAttribute('href'))) flushReadPosSave();
      saveNavCurrent();
    }
  }, true);

  var App = {
    goRead: function (id) { App.introGo(); location.hash = '#/read/' + id; },
    introGo: function () { record().learn = Math.max(record().learn, 1); save(); location.hash = '#/sys/liujing'; },
    filterRead: function (v) {
      ui.readQ = v;
      var el = document.getElementById('read-list'); if (el) el.innerHTML = renderReadList();
      var rc = document.getElementById('read-count'); if (rc) rc.textContent = readCountText();
      var cl = document.getElementById('read-clear'); if (cl) cl.style.display = v ? 'inline' : 'none';
    },
    clearReadQ: function () { ui.readQ = ''; render(); },
    setReadSec: function (v) { ui.readSec = String(v); syncReadFilters(); resetReadPos(); save(); render(); },
    setReadMode: function (v) { ui.readMode = ['section', 'type', 'therapy'].indexOf(v) >= 0 ? v : 'section'; ui.readSec = 'all'; syncReadFilters(); resetReadPos(); save(); render(); },
    openTherapy: function (key) { if (!ARTICLE_STUDY.therapies[key]) return; ui.readMode = 'therapy'; ui.readSec = key; ui.readStatus = 'all'; syncReadFilters(); resetReadPos(); save(); },
    setReadStatus: function (v) { ui.readStatus = v; syncReadFilters(); resetReadPos(); save(); render(); },
    setFangGroup: function (v) { ui.fangGroup = v; render(); },
    setHerbCat: function (v) { ui.herbCat = v; render(); },
    setHerbScope: function (v) { ui.herbScope = v; render(); },
    filterHerb: function (v) {
      ui.herbQ = v;
      var el = document.getElementById('herb-list'); if (el) el.innerHTML = renderHerbList();
      var hc = document.getElementById('herb-count'); if (hc) hc.textContent = '共 ' + document.querySelectorAll('#herb-list .herb-item').length + ' 味 · 关键词「' + v + '」';
    },
    setHerbLearn: function (name, v) {
      S.herb.learn[name] = v;
      if (v > 0) {
        var t = todayStr();
        if (S.herb.learnAt[name] !== t) { S.herb.learnAt[name] = t; record().herb = (record().herb || 0) + 1; }
      }
      save(); rerenderInPlace();
    },
    toggleHerbFav: function (name) {
      if (S.herb.fav[name]) delete S.herb.fav[name]; else S.herb.fav[name] = 1;
      save(); rerenderInPlace();
    },
    saveHerbNote: function (name, v) {
      if (v && v.trim()) S.herb.notes[name] = v; else delete S.herb.notes[name];
      save();
    },
    setHerbStart: function (v) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      S.herb.start = v; save(); toast('本草计划日期已更新'); render();
    },
    setArticleCompare: function (side, value) {
      var id = validArticleId(value); if (id < 0 || (side !== 'a' && side !== 'b')) return;
      ui.articleCompare[side] = id;
      replaceNavUrl(articleCompareUrl(ui.articleCompare.a, ui.articleCompare.b));
      if (ui.articleCompare.a !== ui.articleCompare.b) rememberArticleCompare(ui.articleCompare.a, ui.articleCompare.b);
      render();
    },
    swapArticleCompare: function () {
      var t = ui.articleCompare.a; ui.articleCompare.a = ui.articleCompare.b; ui.articleCompare.b = t;
      replaceNavUrl(articleCompareUrl(ui.articleCompare.a, ui.articleCompare.b));
      rememberArticleCompare(ui.articleCompare.a, ui.articleCompare.b);
      render();
    },
    chooseArticleCompare: function (a, b) {
      a = validArticleId(a); b = validArticleId(b); if (a < 0 || b < 0) return;
      ui.articleCompare = { a: a, b: b };
      location.hash = articleCompareUrl(a, b);
    },
    setFangCompare: function (side, value) {
      var id = validFangId(value); if (id < 0 || (side !== 'a' && side !== 'b')) return;
      ui.fangCompare[side] = id;
      replaceNavUrl(fangCompareUrl(ui.fangCompare.a, ui.fangCompare.b));
      render();
    },
    swapFangCompare: function () {
      var t = ui.fangCompare.a; ui.fangCompare.a = ui.fangCompare.b; ui.fangCompare.b = t;
      replaceNavUrl(fangCompareUrl(ui.fangCompare.a, ui.fangCompare.b));
      render();
    },
    chooseFangCompare: function (a, b) {
      a = validFangId(a); b = validFangId(b); if (a < 0 || b < 0) return;
      ui.fangCompare = { a: a, b: b };
      location.hash = fangCompareUrl(a, b);
    },
    filterFang: function (v) {
      ui.fangQ = v;
      var el = document.getElementById('fang-list'); if (el) el.innerHTML = renderFangList();
    },
    filterGlossary: function (v) {
      ui.glossaryQ = v;
      var el = document.getElementById('gloss-list'); if (el) el.innerHTML = renderGlossary();
    },
    doSearch: function (v) {
      ui.searchQ = v;
      var el = document.getElementById('search-res'); if (el) el.innerHTML = renderSearchResults();
    },
    setLearn: function (id, v) {
      S.learn[id] = v;
      if (v > 0) {
        var t = todayStr();
        if (S.learnAt[id] !== t) { S.learnAt[id] = t; record().learn = (record().learn || 0) + 1; }
      }
      save();
      rerenderInPlace();
    },
    setLearnBatch: function (ids, v) {
      var t = todayStr(), added = 0;
      ids.forEach(function (id) {
        S.learn[id] = v;
        if (v > 0 && S.learnAt[id] !== t) { S.learnAt[id] = t; added++; }
      });
      if (added) record().learn = (record().learn || 0) + added;
      save();
      rerenderInPlace();
    },
    toggleFav: function (id) {
      if (S.fav[id]) delete S.fav[id]; else S.fav[id] = 1;
      save(); rerenderInPlace();
    },
    saveNote: function (id, v) {
      if (v && v.trim()) S.notes[id] = v; else delete S.notes[id];
      save();
    },
    startQuiz: startQuiz,
    quizChoose: function (i) {
      var qz = ui.quiz; if (!qz || qz.finished || qz.sel !== null) return;
      qz.sel = i;
      var q = qz.list[qz.idx];
      var ok = i === q.a;
      var a = record(); a.quiz = (a.quiz || 0) + 1;
      var qaid = q.art || questionArticle(q);
      if (qaid) {
        var ast = S.quiz.articleStats[qaid] || { total: 0, correct: 0, wrong: 0 };
        ast.total++; if (ok) ast.correct++; else ast.wrong++; ast.last = todayStr();
        S.quiz.articleStats[qaid] = ast;
      }
      S.quiz.total++; if (ok) { S.quiz.correct++; qz.correctCount++; }
      if (ok) { if (qz.type === 'wrong' || qz.type === 'smart') removeWrong(q.key); }
      else addWrong(q);
      save();
      rerenderInPlace();
      var ex = document.querySelector('.explain'); if (ex) { try { ex.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } }
    },
    quizNext: function () {
      var qz = ui.quiz; if (!qz) return;
      if (qz.idx === qz.list.length - 1) {
        qz.finished = true;
        S.quiz.history.unshift({ date: todayStr(), type: qz.type, score: qz.correctCount, total: qz.list.length });
        if (S.quiz.history.length > 30) S.quiz.history.length = 30;
        save();
      } else { qz.idx++; qz.sel = null; }
      document.getElementById('view').innerHTML = viewQuizRun();
      window.scrollTo(0, 0);
    },
    clearWrong: function () {
      if (window.confirm('确定清空错题本吗？')) { S.quiz.wrong = []; save(); render(); }
    },
    clozeReveal: function () {
      var cz = ui.cloze; if (!cz || cz.finished || cz.revealed || !cz.order[cz.idx]) return;
      cz.revealed = true;
      var id = cz.order[cz.idx].id;
      S.cloze.seen[id] = (S.cloze.seen[id] || 0) + 1;
      S.cloze.last[id] = todayStr();
      var a = record(); a.cloze = (a.cloze || 0) + 1;
      S.cloze.total = (S.cloze.total || 0) + 1;
      save();
      document.getElementById('view').innerHTML = viewCloze();
    },
    clozeNext: function (known) {
      var cz = ui.cloze; if (!cz || !cz.revealed || !cz.order[cz.idx]) return;
      var id = cz.order[cz.idx].id;
      S.cloze.reviews[id] = (S.cloze.reviews[id] || 0) + 1;
      S.cloze.last[id] = todayStr();
      if (known) { S.cloze.known[id] = 1; delete S.cloze.wrong[id]; }
      else { delete S.cloze.known[id]; S.cloze.wrong[id] = (S.cloze.wrong[id] || 0) + 1; }
      save();
      cz.idx++; cz.revealed = false;
      if (cz.idx >= cz.order.length) cz.finished = true;
      document.getElementById('view').innerHTML = viewCloze();
      window.scrollTo(0, 0);
    },
    clozeRestart: function () { ui.cloze = buildCloze(S.cloze.mode); document.getElementById('view').innerHTML = viewCloze(); window.scrollTo(0, 0); },
    setClozeMode: function (mode) {
      if (['default', 'random', 'memory'].indexOf(mode) < 0) return;
      S.cloze.mode = mode; ui.cloze = buildCloze(mode); save();
      document.getElementById('view').innerHTML = viewCloze(); window.scrollTo(0, 0);
    },
    resetClozeMemory: function () {
      if (!window.confirm('确定重置背诵记忆吗？已会、错误和背诵次数会清空，其他学习记录不受影响。')) return;
      ['known', 'wrong', 'seen', 'reviews', 'last'].forEach(function (k) { S.cloze[k] = {}; });
      S.cloze.mode = 'memory'; ui.cloze = buildCloze('memory'); save();
      document.getElementById('view').innerHTML = viewCloze(); window.scrollTo(0, 0);
    },
    setStart: function (v) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      S.start = v; save(); toast('开始日期已更新'); render();
    },
    toggleHuNotes: function () {
      if (!S.settings) S.settings = { showHu: true };
      S.settings.showHu = !showHu();
      save();
      var y = window.scrollY || 0;
      render();
      window.scrollTo(0, y);
      toast(S.settings.showHu ? '已显示名家解读' : '已隐藏全部名家解读');
    },
    resetAll: function () {
      if (window.confirm('确定重置全部学习数据吗？进度、笔记、错题都会清空，且无法恢复。')) {
        if (window.Jingluo && Jingluo.beforeRender) Jingluo.beforeRender();
        S = JSON.parse(JSON.stringify(DEFAULT));
        ui.quiz = null; ui.cloze = null;
        ui.readSec = 'all'; ui.readStatus = 'all'; ui.readMode = 'section'; ui.readQ = '';
        if (readPosTimer) { clearTimeout(readPosTimer); readPosTimer = null; }
        save(); toast('已重置'); location.hash = '#/home'; render();
      }
    }
  };
  window.App = App;
  window.SH = {
    getS: function () { return S; }, esc: esc, save: save, record: record, todayStr: todayStr,
    toast: toast, renderTopbar: renderTopbar, rerender: rerenderInPlace, render: render, navBack: navBack,
    addDays: addDays, diffDays: diffDays, clamp: clamp,
    route: function () {
      var hash = location.hash || '#/home', raw = hash.replace(/^#\/?/, ''), qi = raw.indexOf('?'), q = {};
      var path = qi >= 0 ? raw.slice(0, qi) : raw;
      if (qi >= 0) raw.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); });
      return { hash: hash, parts: path.split('/').filter(function (x) { return x; }), q: q };
    },
    afterRoute: function (v) { if (v && v.tab) setActiveTab(v.tab); },
    hitToday: function (kind) { var r = record(); r[kind] = (r[kind] || 0) + 1; save(); }
  };

  if (!location.hash && history.replaceState) history.replaceState({ shlNav: 0, shlY: 0 }, '', '#/home');
  if (!location.hash) location.hash = '#/home';
  var initialNavIdx = navStateIndex(history.state);
  if (initialNavIdx < 0) {
    initialNavIdx = 0;
    if (history.replaceState) history.replaceState({ shlNav: 0, shlY: 0 }, '', location.href);
  }
  var initialY = initialNavIdx > 0 && history.state ? Math.max(0, history.state.shlY || 0) : 0;
  navEntryIsNew = !(initialNavIdx > 0);
  navCurrent = { idx: initialNavIdx, hash: location.hash || '#/home', y: initialY };
  navPositions[initialNavIdx] = initialY;
  navPendingY = initialY;
  render();
})();