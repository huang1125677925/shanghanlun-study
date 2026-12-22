/* 思维导图分类整理：六经/合病 → 本证·变证·类证·纲要 → 证型 → 方药 → 条文。 */
(function () {
  'use strict';
  var P = window.MINDMAP_DATA;
  var D = window.DATA;
  if (!P || !D) { window.MindMapUI = { view: function () { return { html: '<div class="empty"><b>导图数据未加载</b></div>', tab: 'read' }; } }; return; }

  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function S() { return window.SH.getS(); }

  var ART = {}, FBY = {}, FID = {}, BY_ID = {}, PARENT = {}, ART_LEAF = {}, ART_REF = {};
  D.articles.forEach(function (a) { ART[a.id] = a; });
  D.formulas.forEach(function (f, i) { FBY[f.name] = f; FID[f.name] = i; });

  P.branches.forEach(function (b) {
    (function walk(n, parent) {
      BY_ID[n.id] = n;
      if (parent) PARENT[n.id] = parent.id;
      (n.arts || []).forEach(function (aid) {
        if (!ART_LEAF[aid]) ART_LEAF[aid] = [];
        ART_LEAF[aid].push(n.id);
      });
      (n.ref || []).forEach(function (aid) {
        if (!ART_REF[aid]) ART_REF[aid] = [];
        ART_REF[aid].push(n.id);
      });
      (n.children || []).forEach(function (c) { walk(c, n); });
    })(b, null);
  });

  var LS_KEY = 'shl_mm_ui_v1';
  var st = {
    view: 'tree', detail: 1, activeCat: 'all', q: '',
    open: {}, openAids: {}, leafFull: {}, extras: {},
    graphOpen: {}, graphSel: '', graphSelParent: '', graphLevel: 2, graphZoom: 1,
    flashId: '', flashAid: 0, locChoices: null, fs: false, fsHideDetail: false
  };
  try {
    var saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (saved.view === 'tree' || saved.view === 'graph') st.view = saved.view;
      if (typeof saved.detail === 'number') st.detail = saved.detail;
      if (saved.activeCat) st.activeCat = saved.activeCat;
      ['open', 'openAids', 'leafFull', 'graphOpen', 'extras'].forEach(function (k) { if (saved[k] && typeof saved[k] === 'object') st[k] = saved[k]; });
      if (typeof saved.graphLevel === 'number') st.graphLevel = saved.graphLevel;
      if (typeof saved.graphZoom === 'number') st.graphZoom = saved.graphZoom;
      if (saved.graphSel) st.graphSel = saved.graphSel;
      if (saved.graphSelParent) st.graphSelParent = saved.graphSelParent;
    } else {
      resetSkeleton(true);
    }
  } catch (e) { resetSkeleton(true); }
  if (!st.extras) st.extras = {};

  function savePrefs() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        view: st.view, detail: st.detail, activeCat: st.activeCat,
        open: st.open, openAids: st.openAids, leafFull: st.leafFull, extras: st.extras,
        graphOpen: st.graphOpen, graphLevel: st.graphLevel, graphZoom: st.graphZoom, graphSel: st.graphSel, graphSelParent: st.graphSelParent
      }));
    } catch (e) { }
  }

  function resetSkeleton(initial) {
    st.open = {};
    P.branches.forEach(function (b) {
      st.open[b.id] = true;
      (b.children || []).forEach(function (c) { st.open[c.id] = true; });
    });
    if (!initial) { st.leafFull = {}; st.openAids = {}; }
  }

  function isOpen(n) {
    if (n.id in st.open) return st.open[n.id];
    return false;
  }
  function isGraphOpen(n, depth) {
    if (n.id in st.graphOpen) return st.graphOpen[n.id];
    return depth < st.graphLevel;
  }

  function learnStats(ids) {
    var m = 0, l = 0, arr = ids || [];
    for (var i = 0; i < arr.length; i++) {
      var v = S().learn[arr[i]] || 0;
      if (v === 2) m++; else if (v === 1) l++;
    }
    return { total: arr.length, mastered: m, learning: l };
  }

  /* 一个证型节点的全部相关条文：本证核心 → 互参/备考 → 同方在全书出现的其他条文 */
  function relatedInfo(n) {
    var core = (n && n.arts) ? n.arts.slice() : [];
    var refs = ((n && n.ref) ? n.ref : []).filter(function (a) { return core.indexOf(a) < 0 && ART[a]; });
    var seen = {}, extra = [];
    core.concat(refs).forEach(function (a) { seen[a] = 1; });
    ((n && n.fangs) || []).forEach(function (fn) {
      var f = FBY[fn];
      if (!f || !f.arts) return;
      f.arts.forEach(function (a) { if (!seen[a] && ART[a]) { seen[a] = 1; extra.push(a); } });
    });
    extra.sort(function (a, b) { return a - b; });
    return { core: core, ref: refs, extra: extra, all: core.concat(refs, extra) };
  }

  function artTagOf(ri, aid) {
    if (ri.core.indexOf(aid) >= 0) return 'core';
    if (ri.ref.indexOf(aid) >= 0) return 'ref';
    return 'extra';
  }

  function progressHtml(ids) {
    var s = learnStats(ids);
    if (!s.total) return '';
    var pct = Math.round(s.mastered * 100 / s.total);
    return '<span class="mm-prog-wrap"><i class="mm-prog"><b style="width:' + pct + '%"></b></i><span class="mm-prog-num">已会 ' + s.mastered + '/' + s.total + '</span></span>';
  }

  function roleBadge(n) {
    if (n.tag) return n.tag !== n.t ? '<span class="mm-tag">' + esc(n.tag) + '</span>' : '';
    if (n.k !== 'cat') return '';
    var label = '';
    var selfNames = { '太阳病': '本证', '阳明病': '本证', '少阳病': '本证', '太阴病': '本证', '少阴病': '本证', '厥阴病': '本证' };
    if (selfNames[n.t]) label = selfNames[n.t];
    else if (n.t === '纲要') label = '纲要';
    else if (n.t === '变证') label = '变证';
    else if (n.t === '类证') label = '类证';
    return label && label !== n.t ? '<span class="mm-role">' + label + '</span>' : '';
  }

  function crumb(n) {
    var arr = [], cur = n;
    while (cur) { arr.unshift(cur.t); cur = PARENT[cur.id] ? BY_ID[PARENT[cur.id]] : null; }
    return arr.map(esc).join(' › ');
  }

  function fangBlock(fname) {
    var f = FBY[fname];
    if (!f) return '<span class="tag">' + esc(fname) + '</span>';
    var fi = FID[fname];
    var h = '<div class="mm-fang-box"><div class="mm-fang-top">' +
      '<a class="mm-fang-link" href="#/fang/' + fi + '">' + esc(f.name) + ' ›</a>' +
      '<span class="mm-eff-tag">治法 · ' + esc(f.eff) + '</span></div>';
    if (st.detail) {
      h += '<div class="mm-fang-line"><b>主治</b>' + esc(f.zheng) + '</div>';
    }
    return h + '</div>';
  }

  function aidChip(nid, aid) {
    var lv = S().learn[aid] || 0;
    var on = !!st.openAids[nid + ':' + aid] || !!st.leafFull[nid];
    var isFlash = st.flashAid === aid;
    return '<button type="button" class="mm-ac s' + lv + (on ? ' on' : '') + (isFlash ? ' flash' : '') + '" data-mm="aid" data-nid="' + esc(nid) + '" data-aid="' + aid + '" aria-label="第' + aid + '条">' + aid + '</button>';
  }

  function inlineArt(aid, nid, opts) {
    var a = ART[aid];
    if (!a) return '';
    opts = opts || {};
    var stt = S().learn[aid] || 0;
    var secShort = (D.sections[a.sec] || {}).short || '';
    var h = '<div class="mm-icard' + (st.flashAid === aid ? ' flash' : '') + '" id="mm-ic-' + nid + '-' + aid + '">' +
      '<div class="mm-ic-top"><b>第 ' + aid + ' 条</b><span class="mm-ic-sec">' + esc(secShort) + '</span>';
    h += a.fangs.slice(0, 2).map(function (fn) {
      return FID[fn] !== undefined ? '<a class="mm-ic-fang" href="#/fang/' + FID[fn] + '">' + esc(fn) + '</a>' : '';
    }).join('');
    h += '<a class="mm-ic-detail" href="#/read/' + aid + '">原文详情 ›</a></div>' +
      '<p class="mm-ic-text">' + esc(a.text) + '</p>' +
      '<div class="mm-ic-learn">' + [0, 1, 2].map(function (v) {
        return '<button type="button" class="' + (stt === v ? 'on v' + v : '') + '" data-mm="learn" data-aid="' + aid + '" data-v="' + v + '">' + ['未学', '在学', '已掌握'][v] + '</button>';
      }).join('') + (opts.noClose ? '' : '<button type="button" class="mm-ic-close" data-mm="closeaid" data-nid="' + esc(nid) + '" data-aid="' + aid + '">收起</button>') + '</div></div>';
    return h;
  }

  function leafBody(n, showCrumb) {
    var h = '';
    if (showCrumb) h += '<div class="mm-crumb">' + esc(crumb(n)) + '</div>';
    if (n.note) h += '<div class="mm-note"><b>注</b>' + esc(n.note) + '</div>';
    if (n.fangs && n.fangs.length) {
      h += '<div class="mm-fangs">' + n.fangs.map(fangBlock).join('') + '</div>';
    }
    if (n.tip && (st.detail || !n.fangs)) h += '<div class="mm-tip"><b>要点</b>' + esc(n.tip) + '</div>';

    var ri = relatedInfo(n);
    var arts = ri.core, refs = ri.ref, extras = ri.extra;
    if (arts.length) {
      h += '<div class="mm-sec-line"><span class="mm-sec-title">核心条文 <b>' + arts.length + '</b></span><span class="mm-sec-btns">' +
        '<button type="button" data-mm="full" data-nid="' + esc(n.id) + '">' + (st.leafFull[n.id] ? '收起原文' : '原文全展') + '</button>' +
        '<button type="button" data-mm="batch" data-val="2" data-nid="' + esc(n.id) + '">全标已会</button>' +
        '<button type="button" data-mm="batch" data-val="0" data-nid="' + esc(n.id) + '">清状态</button></span></div>';
      h += '<div class="mm-achips">' + arts.map(function (id) { return aidChip(n.id, id); }).join('') + '</div>';
    }
    if (refs.length) {
      h += '<div class="mm-ref-line">互参 / 备考（同方异篇或拓展条文）</div><div class="mm-achips ref">' + refs.map(function (id) { return aidChip(n.id, id); }).join('') + '</div>';
    }
    if (extras.length) {
      var allExOn = extras.every(function (id) { return !!st.openAids[n.id + ':' + id]; });
      h += '<div class="mm-sec-line mm-ex-line"><span class="mm-sec-title">同方其他条文 <b>' + extras.length + '</b><small>「' + esc((n.fangs || []).join('、')) + '」全书共 ' + ri.all.length + ' 条</small></span><span class="mm-sec-btns">' +
        '<button type="button" data-mm="extras" data-nid="' + esc(n.id) + '">' + (allExOn ? '收起同方条文' : '展开同方条文') + '</button></span></div>';
      h += '<div class="mm-achips extra">' + extras.map(function (id) { return aidChip(n.id, id); }).join('') + '</div>';
    }
    var openIds = [];
    arts.concat(refs).forEach(function (id) {
      if (st.leafFull[n.id] || st.openAids[n.id + ':' + id]) openIds.push(id);
    });
    extras.forEach(function (id) { if (st.openAids[n.id + ':' + id]) openIds.push(id); });
    if (openIds.length) h += '<div class="mm-icards">' + openIds.map(function (id) { return inlineArt(id, n.id); }).join('') + '</div>';
    return h;
  }

  function nodeHtml(n) {
    var kids = n.children || [];
    if (n.jump) {
      return '<div class="mm-jump" data-mm-id="' + esc(n.id) + '"><div class="grow"><b>' + esc(n.t) + '</b><small>' + esc(n.note || '') + '</small></div><button type="button" data-mm="jump" data-target="' + esc(n.jump) + '">前往 ›</button></div>';
    }
    var isLeaf = !kids.length;
    var open = isOpen(n);
    var flash = st.flashId === n.id;
    var h = '<div class="mm-node k-' + n.k + (isLeaf ? ' leaf' : '') + (flash ? ' flash' : '') + '" data-mm-id="' + esc(n.id) + '"' + (n.color ? ' style="--mc:' + esc(n.color) + '"' : '') + '>';
    h += '<div class="mm-row" data-mm="node" data-id="' + esc(n.id) + '" role="button" tabindex="0" aria-expanded="' + (open ? 'true' : 'false') + '">' +
      '<span class="mm-caret">' + (open ? '▾' : '▸') + '</span><div class="mm-row-main"><div class="mm-title-line"><span class="mm-t">' + esc(n.t) + '</span>' + roleBadge(n) + '</div>' +
      (n.fangs && n.fangs.length && !open ? '<div class="mm-row-sub">' + esc(n.fangs.slice(0, 2).join(' · ')) + (n.fangs.length > 2 ? ' 等' : '') + '</div>' : '') + '</div>' +
      progressHtml(n.artsAll || []) + '</div>';
    if (open) {
      if (isLeaf) {
        h += '<div class="mm-leaf-body">' + leafBody(n, false) + '</div>';
      } else {
        h += '<div class="mm-kids">' + kids.map(nodeHtml).join('') + '</div>';
      }
    }
    return h + '</div>';
  }

  function visibleBranches() {
    if (st.activeCat === 'all') return P.branches;
    return P.branches.filter(function (b) { return b.id === st.activeCat; });
  }

  function searchBody(q) {
    var ql = q.toLowerCase();
    var numM = ql.match(/^\d{1,3}条?$/);
    var exactAid = numM ? parseInt(ql, 10) : 0;
    if (exactAid < 1 || exactAid > 398) exactAid = 0;
    var results = [], seen = {}, order = 0;
    P.branches.forEach(function (b) {
      (function scan(n) {
        var myOrd = order++;
        var isLeaf = !n.children || !n.children.length;
        var inTitle = n.t.toLowerCase().indexOf(ql) >= 0 || (n.fangs || []).some(function (f) { return f.toLowerCase().indexOf(ql) >= 0; });
        var inMeta = (n.tip || '').toLowerCase().indexOf(ql) >= 0 || (n.note || '').toLowerCase().indexOf(ql) >= 0 || (n.arts || []).map(String).join(' ').indexOf(ql) >= 0;
        var hit = inTitle || inMeta || (n.ref || []).map(String).join(' ').indexOf(ql) >= 0 || (n.sub || '').toLowerCase().indexOf(ql) >= 0;
        if (!hit && ql.length >= 2) {
          var hitArt = false;
          for (var i = 0; i < (n.artsAll || []).length; i++) {
            if (ART[n.artsAll[i]] && ART[n.artsAll[i]].text.indexOf(q) >= 0) { hitArt = true; break; }
          }
          if (hitArt) hit = true;
        }
        if (exactAid && (n.arts || []).indexOf(exactAid) >= 0) hit = true;
        if (hit && !seen[n.id]) {
          seen[n.id] = true;
          var score = (isLeaf ? 10 : 0) + (inTitle ? (isLeaf ? 40 : 20) : 0) + (inMeta ? 8 : 0) + (exactAid ? 50 : 0);
          results.push({ node: n, score: score, ord: myOrd });
        }
        (n.children || []).forEach(scan);
      })(b);
    });
    results.sort(function (a, b) { return (b.score - a.score) || (a.ord - b.ord); });
    results = results.map(function (x) { return x.node; });
    var h = '<div class="mm-search-meta">找到 <b>' + results.length + '</b> 个相关节点' + (exactAid ? ' · 第 ' + exactAid + ' 条' : '') +
      (results.length ? ' <button type="button" class="mm-inline-btn" data-mm="expand-results">展开下列结果</button>' : '') + '</div>';
    if (exactAid) {
      h += '<div class="mm-exact-art">' + inlineArt(exactAid, 'q') + '</div>';
    }
    if (!results.length && !exactAid) {
      return '<div class="empty"><b>没有找到「' + esc(q) + '」</b><span>可试方名（桂枝汤）、证型（痞、结胸）、条号（149）或原文词（心下痞）</span></div>';
    }
    var limit = Math.min(results.length, 40);
    for (var i = 0; i < limit; i++) {
      var n = results[i], kids = n.children || [];
      h += '<div class="mm-sres" data-mm-id="' + esc(n.id) + '"><div class="mm-sres-head" data-mm="focus" data-id="' + esc(n.id) + '">' +
        '<div class="mm-crumb">' + esc(crumb(n)) + '</div><div class="mm-sres-title">' + esc(n.t) + roleBadge(n) + '</div>' +
        (kids.length ? '<small>含 ' + (n.artsAll || []).length + ' 条核心条文 · 点此在导图中定位 ›</small>' : '<small>点此在导图树中定位（展开所属层级） ›</small>') + '</div>' +
        (kids.length ? '<div class="mm-sres-sum">包含：' + kids.slice(0, 8).map(function (c) { return esc(c.t); }).join('、') + (kids.length > 8 ? ' 等' : '') + '</div>' : leafBody(n, false)) +
        '</div>';
    }
    if (results.length > 40) h += '<div class="small muted" style="padding:8px 4px">结果较多，仅显示前 40 项，可加方名或病名缩小范围。</div>';
    return h;
  }

  /* ---------------- 横向脑图（SVG 横向树） ---------------- */
  function graphVisibleRoot() {
    var kids = visibleBranches();
    return { id: '__root', t: '伤寒论', k: 'root', children: kids, depth: 0 };
  }
  function isGraphNodeOpen(n, depth) {
    if (n.id === '__root') return true;
    if (n.jump) return false;
    if (!n.children || !n.children.length) return !!st.graphOpen[n.id];
    if (n.id in st.graphOpen) return st.graphOpen[n.id];
    return depth < st.graphLevel;
  }
  function graphExpandable(n) {
    if (n.id === '__root' || n.jump) return false;
    if (n.children && n.children.length) return true;
    return relatedInfo(n).all.length > 0;
  }
  /* 横向脑图中一个节点展开后的子节点：普通分支取 children；方证叶子取「本证核心 + 互参 + 同方其他」全部条文 */
  function graphKids(n, depth) {
    if (n.k === 'art' || n.jump) return [];
    var real = n.children || [];
    if (real.length) return isGraphNodeOpen(n, depth) ? real : [];
    if (!graphExpandable(n) || !isGraphNodeOpen(n, depth)) return [];
    var ri = relatedInfo(n), base = crumb(n);
    return ri.all.map(function (aid) {
      return {
        id: 'art:' + n.id + ':' + aid, t: '第 ' + aid + ' 条', k: 'art', aid: aid, artFor: n.id,
        artTag: artTagOf(ri, aid), _crumb: base + ' › 第 ' + aid + ' 条'
      };
    });
  }

  function buildGraph() {
    var root = graphVisibleRoot();
    var pos = {}, depths = [], colW = {}, cursor = 22, rootY = 0;
    var nodeH = function (d, n) { return n && n.k === 'art' ? 44 : d === 0 ? 46 : d === 1 ? 42 : 34; };

    function layout(n, depth) {
      depths[depth] = depths[depth] || [];
      depths[depth].push(n);
      var w = depth === 0 ? 92 : depth === 1 ? 128 : n.k === 'art' ? 204 : Math.max(124, Math.min(202, n.t.length * 12 + 54));
      colW[depth] = Math.max(colW[depth] || 0, w);
      var kids = graphKids(n, depth);
      var y;
      if (!kids.length) {
        y = cursor + nodeH(depth, n) / 2;
        cursor += nodeH(depth, n) + 10;
      } else {
        var ys = kids.map(function (c) { return layout(c, depth + 1); });
        y = (ys[0] + ys[ys.length - 1]) / 2;
      }
      if (depth === 0) rootY = y;
      pos[n.id] = {
        x: 0, y: y, w: w, depth: depth, node: n,
        expandable: graphExpandable(n), open: isGraphNodeOpen(n, depth) || (depth === 0), hasArtKids: !!(n.k !== 'art' && (!n.children || !n.children.length) && n.k !== undefined)
      };
      return y;
    }
    layout(root, 0);

    var colX = {}, cx = 20;
    for (var d = 0; d <= depths.length - 1; d++) {
      colX[d] = cx;
      cx += (colW[d] || 150) + 40;
    }
    var W = cx + 18, H = Math.max(cursor + 12, 220);

    function colorOf(n) {
      var cur = n;
      while (cur && cur.k !== 'branch') cur = BY_ID[PARENT[cur.id]];
      return (cur && cur.color) || '#9c2f24';
    }

    var edges = '', boxes = '';
    Object.keys(pos).forEach(function (id) {
      var p = pos[id], n = p.node, x = colX[p.depth], w = colW[p.depth], h = nodeH(p.depth, n);
      p.x = x; p.w = w;
      var col = n.k === 'art' ? '#9c2f24' : colorOf(n);
      var kids = graphKids(n, p.depth);
      kids.forEach(function (c) {
        var cp = pos[c.id];
        if (!cp) return;
        var x1 = x + w, y1 = p.y, x2 = colX[cp.depth];
        edges += '<path d="M ' + x1 + ' ' + y1 + ' C ' + (x1 + 26) + ' ' + y1 + ', ' + (x2 - 26) + ' ' + cp.y + ', ' + x2 + ' ' + cp.y + '" fill="none" stroke="' + col + '" stroke-opacity=".42" stroke-width="1.4"/>';
      });

      var selected = st.graphSel === n.id;
      if (n.k === 'art') {
        var aid = n.aid, lv = S().learn[aid] || 0, a = ART[aid];
        var fillA = lv === 2 ? '#eff6f0' : lv === 1 ? '#eef4fa' : '#fffdf7';
        var strokeA = selected ? '#9c2f24' : (lv === 2 ? '#3f6b57' : lv === 1 ? '#4d769c' : '#b9ac95');
        var tagTxt = n.artTag === 'core' ? '本证' : n.artTag === 'ref' ? '互参' : '同方';
        var tagCol = n.artTag === 'core' ? '#9c2f24' : n.artTag === 'ref' ? '#8a6428' : '#3f6b57';
        var snip = a ? a.text.replace(/\s+/g, '') : '';
        var maxS = Math.max(4, Math.floor((w - 20) / 9.8));
        if (snip.length > maxS) snip = snip.slice(0, maxS - 1) + '…';
        var numW = 23 + String(aid).length * 6.6;
        boxes += '<g data-gnode="' + esc(n.id) + '" data-gpar="' + esc(n.artFor) + '" data-aid="' + aid + '" style="cursor:pointer"><title>' + esc((n._crumb || '') + '\n' + (a ? a.text : '')) + '</title>' +
          '<rect x="' + x + '" y="' + (p.y - h / 2) + '" width="' + w + '" height="' + h + '" rx="9" fill="' + fillA + '" stroke="' + strokeA + '" stroke-width="' + (selected ? 2.4 : 1.3) + '"/>' +
          '<text x="' + (x + 10) + '" y="' + (p.y - 4) + '" font-size="11.5" font-weight="700" fill="#2b2620">第 ' + aid + ' 条</text>' +
          '<text x="' + (x + 10 + numW + 8) + '" y="' + (p.y - 4) + '" font-size="9" font-weight="700" fill="' + tagCol + '">' + tagTxt + '</text>' +
          '<text x="' + (x + 10) + '" y="' + (p.y + 13) + '" font-size="9.5" fill="#6f6353">' + esc(snip) + '</text>' +
          '</g>';
        return;
      }

      var fill = '#fffdf7', stroke = col, textFill = '#2b2620', fs = 12, fw = '500';
      if (p.depth === 0) { fill = '#8d3027'; stroke = '#8d3027'; textFill = '#fff8ea'; fs = 14; fw = '700'; }
      else if (p.depth === 1) { fill = col; stroke = col; textFill = '#fff8ea'; fs = 13; fw = '700'; }
      else if (n.k === 'cat') { fill = '#f5ead7'; fw = '700'; }
      else if (n.jump) { fill = '#f8f3e7'; }
      if (selected) stroke = '#9c2f24';

      var hasBadge = n.artsAll && n.artsAll.length && p.depth >= 1;
      var riT = (!n.children || !n.children.length) ? relatedInfo(n) : null;
      var badgeTxt = n.k === 'f' ? String(n.artsAll.length) : (function () { var s0 = learnStats(n.artsAll); return s0.mastered + '/' + s0.total; })();
      if (riT && riT.extra.length) badgeTxt = riT.core.length + '+' + riT.extra.length;
      var chipW = Math.max(29, badgeTxt.length * 5.8 + 11);
      var labelMaxW = w - 20 - (hasBadge ? chipW + 6 : 0);
      var maxChars = Math.max(3, Math.floor(labelMaxW / (fs + 0.3)));
      var label = n.t.length > maxChars ? n.t.slice(0, maxChars - 1) + '…' : n.t;
      var tipTxt = crumb(n);
      if (riT && riT.all.length) tipTxt += '\n相关条文共 ' + riT.all.length + ' 条' + (riT.extra.length ? '（本证 ' + riT.core.length + ' · 同方其他 ' + riT.extra.length + '）' : '') + (p.expandable ? '，点右侧 + 展开' : '');
      boxes += '<g data-gnode="' + esc(n.id) + '" style="cursor:pointer"><title>' + esc(tipTxt) + '</title>' +
        '<rect x="' + x + '" y="' + (p.y - h / 2) + '" width="' + w + '" height="' + h + '" rx="9" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (selected ? 2.4 : 1.3) + '"/>' +
        '<text x="' + (x + 10) + '" y="' + (p.y + 4) + '" font-size="' + fs + '" font-weight="' + fw + '" fill="' + textFill + '">' + esc(label) + '</text>';
      if (hasBadge) {
        var stat = learnStats(n.artsAll);
        var chipX = x + w - chipW - 6;
        boxes += '<rect x="' + chipX + '" y="' + (p.y - 9) + '" width="' + chipW + '" height="18" rx="9" fill="' + (p.depth === 1 ? 'rgba(255,255,255,.22)' : 'rgba(63,107,87,.12)') + '"/>' +
          '<text x="' + (chipX + chipW / 2) + '" y="' + (p.y + 3.5) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + (p.depth === 1 ? '#fff8ea' : (stat.mastered ? '#2f6b4f' : col)) + '">' + badgeTxt + '</text>';
      }
      if (p.expandable && n.id !== '__root') {
        var gx = x + w + 6, open = p.open;
        boxes += '<g data-gtoggle="' + esc(n.id) + '" style="cursor:pointer"><rect x="' + (gx - 12) + '" y="' + (p.y - 12) + '" width="26" height="24" fill="transparent"/>' +
          '<circle cx="' + gx + '" cy="' + p.y + '" r="8.5" fill="#fffdf7" stroke="' + col + '" stroke-width="1.4"/>' +
          '<text x="' + gx + '" y="' + (p.y + 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + col + '">' + (open ? '−' : '+') + '</text></g>';
      }
      boxes += '</g>';
    });

    var zoom = st.graphZoom || 1;
    var h = '<div class="mm-canvas-scroll" id="mm-canvas-scroll" data-root-y="' + Math.round(rootY * zoom) + '" data-w="' + W + '" data-h="' + H + '"><div class="mm-sizer" style="width:' + Math.round(W * zoom) + 'px;height:' + Math.round(H * zoom) + 'px"><div class="mm-zoomer" style="width:' + W + 'px;height:' + H + 'px;transform:scale(' + zoom + ');transform-origin:0 0">' +
      '<svg id="mm-graph-svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">' + edges + boxes + '</svg>' +
      '</div></div></div>';

    var selId = '';
    if (st.graphSel && pos[st.graphSel]) selId = st.graphSel;
    else if (st.graphSel && st.graphSel.indexOf('art:') === 0 && st.graphSelParent && pos[st.graphSelParent]) selId = st.graphSelParent;
    else if (st.graphSel && BY_ID[st.graphSel]) selId = st.graphSel;
    if (!selId) selId = '__root';
    var selNode = selId === '__root' ? { id: '__root', t: '伤寒论', k: 'root', children: visibleBranches() } : pos[selId].node;
    var showDetail = !(st.fs && st.view === 'graph' && (st.fsHideDetail || !st.graphSel));
    if (showDetail) h += '<div class="mm-gdetail" id="mm-gdetail">' + graphDetailCard(selNode) + '</div>';
    return h;
  }

  function gdCloseBtn() {
    return (st.fs && st.view === 'graph') ? '<button type="button" class="mm-gd-close" data-mm="gdclose" aria-label="关闭详情">×</button>' : '';
  }

  function graphDetailCard(n) {
    if (n.id === '__root') {
      var hr = '<div class="mm-gd-head"><b>伤寒论 · 全书方证总纲</b><span>点击上方任一节点查看其方药与条文；方证节点点右侧 + 可展开全部相关条文</span><button type="button" class="mm-inline-btn" data-mm="gdclose" style="float:right">收起</button></div><div class="mm-gd-children">' +
        visibleBranches().map(function (b) { return '<button type="button" data-mm="gsel" data-id="' + esc(b.id) + '">' + esc(b.short) + '</button>'; }).join('') + '</div>';
      return hr;
    }
    if (n.k === 'art') {
      if (!ART[n.aid]) return '';
      var tagTxt = n.artTag === 'core' ? '本证核心条文' : n.artTag === 'ref' ? '互参 / 备考条文' : '同方其他条文';
      var ha = '<div class="mm-gd-crumb">' + esc(n._crumb || '') + '</div>' +
        '<div class="mm-gd-title"><b>第 ' + n.aid + ' 条</b><span class="mm-art-badge t-' + n.artTag + '">' + tagTxt + '</span>' +
        '<button type="button" class="mm-inline-btn" data-mm="focusaid" data-aid="' + n.aid + '">树状定位 ›</button>' + gdCloseBtn() + '</div>';
      return ha + '<div class="mm-g-art">' + inlineArt(n.aid, 'g', { noClose: true }) + '</div>';
    }
    var kids = n.children || [];
    var h = '<div class="mm-gd-crumb">' + esc(crumb(n)) + '</div><div class="mm-gd-title"><b>' + esc(n.t) + '</b>' + roleBadge(n) + '<button type="button" class="mm-inline-btn" data-mm="focus" data-id="' + esc(n.id) + '">树状定位 ›</button>' + gdCloseBtn() + '</div>';
    if (n.jump) return h + '<div class="mm-tip">该分支已汇总于「合病、并病」独立分支。<button type="button" class="mm-inline-btn" data-mm="jump" data-target="' + esc(n.jump) + '">立即前往 ›</button></div>';
    if (kids.length) {
      h += '<div class="mm-gd-stats">核心条文 ' + (n.artsAll || []).length + ' 条 · 下属 ' + kids.length + ' 项</div><div class="mm-gd-children">' +
        kids.map(function (c) { return '<button type="button" data-mm="gsel" data-id="' + esc(c.id) + '">' + esc(c.t) + '</button>'; }).join('') + '</div>';
      if (n.tip) h += '<div class="mm-tip"><b>要点</b>' + esc(n.tip) + '</div>';
      return h;
    }
    var ri = relatedInfo(n);
    var openArts = !!st.graphOpen[n.id];
    var exHtml = ri.all.length ? '<div class="mm-gd-openarts"><button type="button" class="mm-inline-btn" data-mm="gtoggle" data-id="' + esc(n.id) + '">' +
      (openArts ? '收起图中条文（' + ri.all.length + '）' : '在图中展开全部相关条文（' + ri.all.length + ' 条）') + '</button>' +
      '<span class="mm-gd-openarts-note">本证 ' + ri.core.length + ' 条' + (ri.extra.length ? ' · 同方其他 ' + ri.extra.length + ' 条' : '') + '</span></div>' : '';
    return h + exHtml + '<div class="mm-gd-leaf">' + leafBody(n, false) + '</div>';
  }

  /* ---------------- 页面主体 ---------------- */
  function legendHtml() {
    return '<div class="mm-legend"><span><i class="lg s0"></i>未学</span><span><i class="lg s1"></i>在学</span><span><i class="lg s2"></i>已掌握</span><span class="mm-legend-r">点条号看原文 · 点「方名」进方剂详情</span></div>';
  }

  function unprimaryIds() {
    var prim = {};
    P.branches.forEach(function (b) { (b.artsAll || []).forEach(function (id) { prim[id] = 1; }); });
    var out = [];
    for (var i = 1; i <= 398; i++) if (!prim[i]) out.push(i);
    return out;
  }
  function uncoveredHtml() {
    var un = unprimaryIds();
    if (!un.length) return '';
    return '<div class="mm-uncov"><div class="mm-uncov-t"><b>主干外条文速查（' + un.length + ' 条）</b><span>未直接列于主干「核心条文」的原文（多为跨类互参或大纲备考条文），与上方主干核心条文合计正好 398 条，点条号直达原文</span></div>' +
      '<div class="mm-achips">' + un.map(function (id) { return '<a class="mm-ac link s0" href="#/read/' + id + '">' + id + '</a>'; }).join('') + '</div></div>';
  }

  function bodyHtml() {
    if (st.q.trim()) return searchBody(st.q.trim());
    if (st.view === 'graph') return buildGraph();
    var bs = visibleBranches();
    var h = legendHtml() + '<div class="mm-tree">' + bs.map(nodeHtml).join('') + '</div>' + uncoveredHtml();
    return h;
  }

  function pageHtml() {
    var uniquePrimary = {};
    P.branches.forEach(function (b) { (b.artsAll || []).forEach(function (id) { uniquePrimary[id] = 1; }); });
    var ids = Object.keys(uniquePrimary).map(Number), mCount = 0;
    ids.forEach(function (id) { if ((S().learn[id] || 0) === 2) mCount++; });

    var fsCls = st.fs ? ' mm-fs' : '';
    if (st.fs && st.view === 'graph' && !st.q.trim()) fsCls += ' mm-fs-graph';
    var h = '<div class="mm-page' + fsCls + '" id="mm-root">';
    h += '<div class="mm-hero"><div class="mm-hero-top"><span class="mm-seal">图</span><div class="grow"><h1>六经方证思维导图</h1><p>导图骨架依你的手稿 · 证型与条文号据规划教材及高校教学大纲校补</p></div></div>' +
      '<div class="mm-stats"><div><b>8</b><span>主干大类</span></div><div><b>' + P.stats.nodes + '</b><span>导图节点</span></div><div><b>' + ids.length + '/398</b><span>主干覆盖</span></div><div><b>' + mCount + '/' + ids.length + '</b><span>已掌握</span></div></div></div>';

    var gBar = '';
    if (st.view === 'graph') {
      gBar = '<div class="mm-gbar-inline"><div class="mm-gbar-presets"><span>层级</span>' +
        [[1, '大类'], [2, '本/变/类'], [3, '证型'], [5, '全展']].map(function (x) {
          return '<button type="button" class="' + (st.graphLevel === x[0] && !Object.keys(st.graphOpen).length ? 'on' : '') + '" data-mm="glevel" data-lv="' + x[0] + '">' + x[1] + '</button>';
        }).join('') + '</div><div class="mm-zoom-ctrl"><button type="button" data-mm="gzoom" data-z="-0.15" aria-label="缩小">−</button><b>' + Math.round((st.graphZoom || 1) * 100) + '%</b><button type="button" data-mm="gzoom" data-z="0.15" aria-label="放大">＋</button></div></div>' +
        '<div class="mm-gbar-tip">点框看详情；方证节点点右侧 + 展开全部相关条文；单指拖动画布、双指缩放</div>';
    }
    h += '<div class="mm-stick"><div class="mm-modebar"><div class="seg"><button type="button" class="' + (st.view === 'tree' ? 'on' : '') + '" data-mm="view" data-v="tree">树状导图</button><button type="button" class="' + (st.view === 'graph' ? 'on' : '') + '" data-mm="view" data-v="graph">横向脑图</button></div>' +
      (st.view === 'tree' ? '<button type="button" class="mm-detail-btn" data-mm="detail">' + (st.detail ? '详版' : '简版') + '</button>' : '') +
      '<button type="button" class="mm-fs-btn' + (st.fs ? ' on' : '') + '" data-mm="fullscreen">' + (st.fs ? '退出全屏' : '全屏') + '</button></div>' +
      gBar +
      '<div class="mm-search"><span>⌕</span><input id="mm-q" type="search" placeholder="搜证型 / 方名 / 条号 / 原文词（如 痞、桂枝汤、149）" value="' + esc(st.q) + '" data-mm-input="q"><button type="button" id="mm-q-clear" data-mm="clearq" style="display:' + (st.q ? 'block' : 'none') + '" aria-label="清空搜索">×</button></div></div>';

    h += '<div class="chips scroll mm-cat-chips"><button type="button" class="chip ' + (st.activeCat === 'all' ? 'on' : '') + '" data-mm="cat" data-k="all">全部主干</button>' +
      P.branches.map(function (b) { return '<button type="button" class="chip ' + (st.activeCat === b.id ? 'on' : '') + '" data-mm="cat" data-k="' + b.id + '">' + esc(b.short) + '</button>'; }).join('') + '</div>';

    if (st.view === 'tree' && !st.q.trim()) {
      h += '<div class="mm-expand-bar"><button type="button" data-mm="expand-all">展开本类全部</button><button type="button" data-mm="skeleton">恢复骨架</button><button type="button" data-mm="collapse-all">全收起</button><span class="mm-tree-hint">逐级点开看方药与条文</span></div>';
    }

    h += '<div id="mm-body">' + bodyHtml() + '</div>';

    if (st.locChoices && st.locChoices.length > 1) {
      h += '<div class="mm-loc-sheet" id="mm-loc-sheet"><div class="mm-loc-mask" data-mm="closeloc"></div><div class="mm-loc-box"><div class="mm-loc-t">本条在导图中有 ' + st.locChoices.length + ' 处关联位置</div>' +
        st.locChoices.map(function (x) { return '<button type="button" data-mm="locpick" data-id="' + esc(x.id) + '">' + esc(x.crumb) + '<small>' + (x.inRef ? '互参/备考关联' : '核心条文归属') + '</small></button>'; }).join('') +
        '<button type="button" class="mm-loc-cancel" data-mm="closeloc">取消</button></div></div>';
    }

    h += '<details class="mm-sources"><summary>层级口径说明与参考资料来源</summary><div class="mm-src-body">' +
      '<p>1. 大类与「纲要—本证—变证—类证、合病并病独立成支」骨架来自你上传的思维导图；证型细分与条文号对照王庆国主编《伤寒论讲义》（第2版）及广西中医药大学2023年《伤寒论》课程教学质量标准（“十四五”《伤寒论选读》体系）。</p>' +
      '<p>2. 教材口径差异已在对应节点「注」中标注：如少阴阳郁证（四逆散证）部分教材归少阴本证、本图依手稿置于变证；合病并病本图依手稿独立成支（太阳病下另设直达入口）；霍乱与差后劳复两支为导图外教材补充，已加角标。</p>' +
      '<p>3. 同一条文可能在不同证型下互见（如真武汤82/316、猪苓汤223/319），节点内「核心条文」与「互参/备考」分列，掌握进度按原文模块统一学习状态实时计算。治法与主治取自本应用方剂库，属学习归纳而非原注引文。</p>' +
      P.sources.map(function (s) { return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.name) + ' ↗</a>'; }).join('') +
      '<div class="mm-disclaimer">仅供中医经典学习使用，不构成医疗建议；方药使用须遵执业中医师指导。</div></div></details>';
    return h + '</div>';
  }

  function scrollToId(targetId) {
    requestAnimationFrame(function () {
      var el = document.querySelector('[data-mm-id="' + targetId + '"]');
      if (!el) return;
      var top = el.getBoundingClientRect().top + window.scrollY - 165;
      window.scrollTo(0, Math.max(0, top));
    });
  }

  function expandPathTo(nid, openLeafToo) {
    var cur = nid, guard = 0;
    while (cur && guard++ < 30) {
      st.open[cur] = true;
      var pid = PARENT[cur];
      cur = pid || null;
    }
    var node = BY_ID[nid];
    if (node && (!node.children || !node.children.length) && openLeafToo !== false) st.open[nid] = true;
  }

  function locateAid(aid, switchTree) {
    aid = parseInt(aid, 10);
    if (!aid || !ART[aid]) return;
    var leaves = ART_LEAF[aid] || [];
    var refs = (ART_REF[aid] || []).filter(function (id) { return leaves.indexOf(id) < 0; });
    var choices = leaves.concat(refs);
    if (!choices.length) {
      var best = null;
      P.branches.forEach(function (b) {
        (function find(n) { if (!best && (n.artsAll || []).indexOf(aid) >= 0 && !(n.children || []).some(function (c) { return (c.artsAll || []).indexOf(aid) >= 0; })) best = n; (n.children || []).forEach(find); })(b);
      });
      if (best) choices = [best.id];
    }
    if (!choices.length) { window.SH.toast('本条暂未归入导图证型节点'); return; }
    if (switchTree !== false) st.view = 'tree';
    st.q = ''; st.activeCat = 'all';
    if (choices.length > 1) {
      st.locChoices = choices.slice(0, 12).map(function (id) { return { id: id, crumb: crumb(BY_ID[id]), inRef: leaves.indexOf(id) < 0 }; });
    } else st.locChoices = null;
    var pick = choices[0];
    expandPathTo(pick, true);
    st.flashId = pick; st.flashAid = aid;
    st.openAids[pick + ':' + aid] = true;
    savePrefs();
    renderAll(true);
    setTimeout(function () {
      var el = document.getElementById('mm-ic-' + pick + '-' + aid) || document.querySelector('[data-mm-id="' + pick + '"]');
      if (el) { var top = el.getBoundingClientRect().top + window.scrollY - 175; window.scrollTo(0, Math.max(0, top)); }
    }, 60);
  }

  function centerGraphHome() {
    requestAnimationFrame(function () {
      var sc = document.getElementById('mm-canvas-scroll');
      if (!sc) return;
      var ry = parseInt(sc.getAttribute('data-root-y') || '120', 10) || 120;
      sc.scrollLeft = 0;
      sc.scrollTop = Math.max(0, ry - sc.clientHeight * 0.32);
    });
  }

  function renderAll(keepScroll) {
    var y = keepScroll ? window.scrollY : 0;
    var sc = document.getElementById('mm-canvas-scroll');
    var sx = sc ? sc.scrollLeft : 0, sy = sc ? sc.scrollTop : 0;
    var el = document.getElementById('view');
    if (el) el.innerHTML = pageHtml();
    window.scrollTo(0, y);
    syncFsBody();
    var nsc = document.getElementById('mm-canvas-scroll');
    if (nsc) { nsc.scrollLeft = sx; nsc.scrollTop = sy; bindPan(nsc); }
  }

  function refreshBody() {
    var y = window.scrollY;
    var sc = document.getElementById('mm-canvas-scroll');
    var sx = sc ? sc.scrollLeft : 0, sy = sc ? sc.scrollTop : 0;
    var body = document.getElementById('mm-body');
    if (body) body.innerHTML = bodyHtml();
    window.scrollTo(0, y);
    var nsc = document.getElementById('mm-canvas-scroll');
    if (nsc) { nsc.scrollLeft = sx; nsc.scrollTop = sy; bindPan(nsc); }
    // 同步顶部按钮态（不重建搜索框以免丢焦点）
    document.querySelectorAll('[data-mm="cat"]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-k') === st.activeCat); });
    document.querySelectorAll('[data-mm="view"]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === st.view); });
    document.querySelectorAll('.mm-gbar-presets [data-mm="glevel"]').forEach(function (b) {
      b.classList.toggle('on', parseInt(b.getAttribute('data-lv'), 10) === st.graphLevel && !Object.keys(st.graphOpen).length);
    });
    var zl = document.querySelector('.mm-zoom-ctrl b'); if (zl) zl.textContent = Math.round((st.graphZoom || 1) * 100) + '%';
    var clr = document.getElementById('mm-q-clear'); if (clr) clr.style.display = st.q ? 'block' : 'none';
  }

  function handleAction(el) {
    var act = el.getAttribute('data-mm');
    if (!act) return;
    if (act === 'node') {
      var id = el.getAttribute('data-id');
      st.open[id] = !isOpen(BY_ID[id]);
      savePrefs(); refreshBody();
    } else if (act === 'aid') {
      var nid = el.getAttribute('data-nid'), aid = parseInt(el.getAttribute('data-aid'), 10);
      if (st.leafFull[nid]) {
        st.leafFull[nid] = false;
        var node = BY_ID[nid];
        (node.arts || []).concat(node.ref || []).forEach(function (x) { if (x !== aid) st.openAids[nid + ':' + x] = true; });
      }
      var key = nid + ':' + aid;
      if (st.openAids[key]) delete st.openAids[key]; else st.openAids[key] = true;
      savePrefs(); refreshBody();
      if (st.openAids[key]) {
        setTimeout(function () {
          var card = document.getElementById('mm-ic-' + nid + '-' + aid);
          if (card) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }, 30);
      }
    } else if (act === 'closeaid') {
      var cnid = el.getAttribute('data-nid'), caid = parseInt(el.getAttribute('data-aid'), 10);
      if (st.leafFull[cnid] && BY_ID[cnid]) {
        st.leafFull[cnid] = false;
        (BY_ID[cnid].arts || []).concat(BY_ID[cnid].ref || []).forEach(function (x) { if (x !== caid) st.openAids[cnid + ':' + x] = true; });
      }
      delete st.openAids[cnid + ':' + caid];
      savePrefs(); refreshBody();
    } else if (act === 'full') {
      var fnid = el.getAttribute('data-nid');
      st.leafFull[fnid] = !st.leafFull[fnid];
      savePrefs(); refreshBody();
    } else if (act === 'batch') {
      var bnid = el.getAttribute('data-nid'), bv = parseInt(el.getAttribute('data-val'), 10);
      var bn = BY_ID[bnid];
      if (!bn || !bn.arts || !bn.arts.length) return;
      if (!window.confirm((bv === 2 ? '将本证 ' : '将本证 ') + bn.arts.length + ' 条核心条文全部标记为「' + (bv === 2 ? '已掌握' : '未学') + '」？')) return;
      window.App.setLearnBatch(bn.arts, bv);
    } else if (act === 'learn') {
      window.App.setLearn(parseInt(el.getAttribute('data-aid'), 10), parseInt(el.getAttribute('data-v'), 10));
    } else if (act === 'view') {
      st.view = el.getAttribute('data-v'); st.q = '';
      if (st.fs) st.fsHideDetail = true;
      savePrefs(); renderAll(true);
      if (st.view === 'graph') centerGraphHome();
    } else if (act === 'detail') {
      st.detail = st.detail ? 0 : 1; savePrefs(); renderAll(true);
    } else if (act === 'cat') {
      st.activeCat = el.getAttribute('data-k'); st.q = '';
      if (st.activeCat !== 'all') st.open[st.activeCat] = true;
      savePrefs(); renderAll(false); window.scrollTo(0, 0);
    } else if (act === 'clearq') {
      st.q = ''; renderAll(true);
      var qi = document.getElementById('mm-q'); if (qi) qi.focus();
    } else if (act === 'expand-all') {
      var scope = visibleBranches();
      scope.forEach(function (b) { (function all(n) { st.open[n.id] = true; (n.children || []).forEach(all); })(b); });
      savePrefs(); refreshBody();
      window.SH.toast('已展开全部方证节点（点单证「原文全展」可展开全部原文）');
    } else if (act === 'skeleton') {
      resetSkeleton(false); savePrefs(); refreshBody();
    } else if (act === 'collapse-all') {
      st.open = {}; savePrefs(); refreshBody(); window.scrollTo(0, 0);
    } else if (act === 'focus') {
      var fid = el.getAttribute('data-id');
      st.q = ''; st.view = 'tree'; st.activeCat = 'all';
      expandPathTo(fid, true);
      st.flashId = fid;
      st.locChoices = null;
      savePrefs(); renderAll(false);
      scrollToId(fid);
    } else if (act === 'jump') {
      var target = el.getAttribute('data-target');
      st.view = 'tree'; st.q = ''; st.activeCat = target; st.open[target] = true;
      st.flashId = target;
      savePrefs(); renderAll(false); window.scrollTo(0, 0);
      var bn = BY_ID[target];
      if (bn) bn.t && setTimeout(function () { var t = document.querySelector('[data-mm-id="' + target + '"]'); if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 170); }, 50);
    } else if (act === 'glevel') {
      st.graphLevel = parseInt(el.getAttribute('data-lv'), 10) || 2;
      st.graphOpen = {};
      if (st.graphLevel >= 5) st.graphZoom = 0.85;
      savePrefs(); renderAll(true); centerGraphHome();
    } else if (act === 'gzoom') {
      var sc0 = document.getElementById('mm-canvas-scroll');
      var fx = sc0 ? (sc0.scrollLeft + sc0.clientWidth / 2) / (st.graphZoom || 1) : 0;
      var fy = sc0 ? (sc0.scrollTop + sc0.clientHeight / 2) / (st.graphZoom || 1) : 0;
      var dz = parseFloat(el.getAttribute('data-z'));
      st.graphZoom = Math.max(0.4, Math.min(2.2, Math.round(((st.graphZoom || 1) + dz) * 100) / 100));
      savePrefs(); renderAll(true);
      var sc1 = document.getElementById('mm-canvas-scroll');
      if (sc1) { sc1.scrollLeft = Math.max(0, fx * st.graphZoom - sc1.clientWidth / 2); sc1.scrollTop = Math.max(0, fy * st.graphZoom - sc1.clientHeight / 2); }
    } else if (act === 'gsel') {
      st.graphSel = el.getAttribute('data-id');
      st.graphSelParent = '';
      st.fsHideDetail = false;
      savePrefs(); refreshBody();
    } else if (act === 'gtoggle') {
      var gtid = el.getAttribute('data-id');
      if (BY_ID[gtid]) {
        var willOpen = !st.graphOpen[gtid];
        st.graphOpen[gtid] = willOpen;
        if (!willOpen && st.graphSel && st.graphSel.indexOf('art:') === 0 && st.graphSelParent === gtid) {
          st.graphSel = gtid; st.graphSelParent = '';
        }
        savePrefs(); refreshBody();
        if (willOpen) { fitLeafColumn(gtid); revealNewColumn(gtid); }
      }
    } else if (act === 'gdclose') {
      st.graphSel = ''; st.graphSelParent = ''; st.fsHideDetail = true;
      savePrefs(); refreshBody();
    } else if (act === 'focusaid') {
      locateAid(parseInt(el.getAttribute('data-aid'), 10), true);
    } else if (act === 'extras') {
      var enid = el.getAttribute('data-nid'), en = BY_ID[enid];
      if (en) {
        var eids = relatedInfo(en).extra;
        var allOn = eids.length && eids.every(function (a) { return !!st.openAids[enid + ':' + a]; });
        var openNow = !allOn;
        eids.forEach(function (a) { if (openNow) st.openAids[enid + ':' + a] = true; else delete st.openAids[enid + ':' + a]; });
        st.extras[enid] = openNow;
        savePrefs(); refreshBody();
      }
    } else if (act === 'fullscreen') {
      st.fs = !st.fs;
      st.fsHideDetail = st.fs;
      savePrefs(); renderAll(true);
      if (st.view === 'graph' && st.fs) {
        requestAnimationFrame(function () {
          var sc2 = document.getElementById('mm-canvas-scroll');
          if (sc2) bindPan(sc2);
        });
      }
    } else if (act === 'closeloc') {
      st.locChoices = null; renderAll(true);
    } else if (act === 'locpick') {
      var lid = el.getAttribute('data-id');
      st.locChoices = null;
      if (BY_ID[lid]) {
        expandPathTo(lid, true);
        st.open[lid] = true;
        st.flashId = lid;
        if (st.flashAid) st.openAids[lid + ':' + st.flashAid] = true;
        savePrefs(); renderAll(false);
        scrollToId(lid);
      }
    }
  }

  function fitLeafColumn(tid) {
    var sc = document.getElementById('mm-canvas-scroll');
    if (!sc) return;
    var leafEl = sc.querySelector('[data-gnode="' + tid + '"]');
    var artEl = sc.querySelector('[data-gpar="' + tid + '"]');
    if (!leafEl || !artEl) return;
    var z = st.graphZoom || 1;
    var span = (artEl.getBoundingClientRect().right - leafEl.getBoundingClientRect().left) / z;
    var avail = sc.clientWidth - 26;
    if (span > 0 && span * z > avail) {
      var nz = Math.floor((avail / span) * 100) / 100;
      nz = Math.max(0.6, Math.min(z, nz));
      if (nz < z - 0.01) { st.graphZoom = nz; savePrefs(); refreshBody(); }
    }
  }

  function revealNewColumn(tid) {
    requestAnimationFrame(function () {
      var sc = document.getElementById('mm-canvas-scroll');
      if (!sc) return;
      var first = sc.querySelector('[data-gpar="' + tid + '"]');
      if (!first) return;
      var r = first.getBoundingClientRect(), cr = sc.getBoundingClientRect();
      var maxSL = Math.max(0, sc.scrollWidth - sc.clientWidth);
      if (r.right > cr.right - 12) sc.scrollLeft = Math.min(maxSL, sc.scrollLeft + (r.right - cr.right) + 14);
      else if (r.left < cr.left + 10) sc.scrollLeft = Math.max(0, sc.scrollLeft + r.left - cr.left - 14);
      var leafEl = sc.querySelector('[data-gnode="' + tid + '"]');
      if (!leafEl) return;
      var visH = cr.height;
      var gd = document.getElementById('mm-gdetail');
      if (st.fs && st.view === 'graph' && gd) {
        var gr = gd.getBoundingClientRect();
        if (gr.height > 0) visH = Math.max(120, cr.height - Math.max(0, cr.bottom - gr.top));
      }
      var lc = leafEl.getBoundingClientRect();
      var lcy = (lc.top + lc.bottom) / 2 - cr.top;
      if (lcy < 36 || lcy > visH - 36) {
        var maxST = Math.max(0, sc.scrollHeight - sc.clientHeight);
        sc.scrollTop = Math.max(0, Math.min(maxST, sc.scrollTop + lcy - visH * 0.44));
      }
    });
  }

  function handleGraphClick(e) {
    var tg = e.target.closest ? e.target.closest('[data-gtoggle]') : null;
    if (tg) {
      e.preventDefault(); e.stopPropagation();
      var tid = tg.getAttribute('data-gtoggle');
      var n = tid === '__root' ? null : BY_ID[tid];
      var isLeaf = n && (!n.children || !n.children.length);
      var curOpen;
      if (tid === '__root') curOpen = true;
      else if (isLeaf) curOpen = !!st.graphOpen[tid];
      else curOpen = (tid in st.graphOpen) ? st.graphOpen[tid] : (st.graphLevel > depthOf(tid));
      var nextOpen = !curOpen;
      st.graphOpen[tid] = nextOpen;
      if (!nextOpen && st.graphSel && st.graphSel.indexOf('art:') === 0 && st.graphSelParent === tid) {
        st.graphSel = tid; st.graphSelParent = '';
      }
      savePrefs(); refreshBody();
      if (nextOpen) { fitLeafColumn(tid); revealNewColumn(tid); }
      return true;
    }
    var gn = e.target.closest ? e.target.closest('[data-gnode]') : null;
    if (gn) {
      st.graphSel = gn.getAttribute('data-gnode');
      st.graphSelParent = gn.getAttribute('data-gpar') || '';
      st.fsHideDetail = false;
      savePrefs(); refreshBody();
      return true;
    }
    return false;
  }

  function depthOf(id) {
    var d = 0, cur = id, g = 0;
    while (cur && PARENT[cur] && g++ < 20) { d++; cur = PARENT[cur]; }
    return d + 1;
  }

  /* 画布手势：单指/鼠标拖动平移（带惯性），双指捏合缩放；轻触仍按点击处理 */
  var lastPanEnd = 0;
  function bindPan(sc) {
    if (!sc || sc._panBound) return;
    sc._panBound = true;
    var pointers = {}, pan = null, pinch = null, raf = 0;
    var velX = 0, velY = 0, lastT = 0, lastX = 0, lastY = 0;

    function stopInertia() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    function liveZoom(z) {
      var zoomer = sc.querySelector('.mm-zoomer'), sizer = sc.querySelector('.mm-sizer');
      if (!zoomer || !sizer) return;
      var W = parseFloat(sc.getAttribute('data-w')) || 0, H = parseFloat(sc.getAttribute('data-h')) || 0;
      zoomer.style.transform = 'scale(' + z + ')';
      sizer.style.width = Math.round(W * z) + 'px';
      sizer.style.height = Math.round(H * z) + 'px';
      sc._liveZoom = z;
      var lbl = document.querySelector('.mm-zoom-ctrl b');
      if (lbl) lbl.textContent = Math.round(z * 100) + '%';
    }
    function commitZoom() {
      var z = sc._liveZoom; sc._liveZoom = 0;
      if (!z) return;
      var old = st.graphZoom || 1;
      if (Math.abs(z - old) < 0.01) return;
      var rect = sc.getBoundingClientRect();
      var px = pinch ? pinch.cx - rect.left : sc.clientWidth / 2;
      var py = pinch ? pinch.cy - rect.top : sc.clientHeight / 2;
      var cx = sc.scrollLeft + px, cy = sc.scrollTop + py;
      st.graphZoom = z; savePrefs();
      refreshBody();
      var nsc = document.getElementById('mm-canvas-scroll');
      if (nsc) {
        var nr = nsc.getBoundingClientRect();
        nsc.scrollLeft = Math.max(0, cx / old * z - (pinch ? pinch.cx - nr.left : nsc.clientWidth / 2));
        nsc.scrollTop = Math.max(0, cy / old * z - (pinch ? pinch.cy - nr.top : nsc.clientHeight / 2));
      }
    }
    function startInertia() {
      if (Math.abs(velX) < 0.05 && Math.abs(velY) < 0.05) return;
      var lt = performance.now();
      function step(now) {
        if (!sc.isConnected) { raf = 0; return; }
        var dt = Math.min(32, Math.max(8, now - lt)); lt = now;
        sc.scrollLeft -= velX * dt;
        sc.scrollTop -= velY * dt;
        var decay = Math.pow(0.93, dt / 16);
        velX *= decay; velY *= decay;
        if (Math.abs(velX) > 0.015 || Math.abs(velY) > 0.015) raf = requestAnimationFrame(step); else raf = 0;
      }
      raf = requestAnimationFrame(step);
    }

    sc.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stopInertia();
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length === 1) {
        pan = { id: e.pointerId, sx: e.clientX, sy: e.clientY, sl: sc.scrollLeft, st: sc.scrollTop, moved: false };
        pinch = null;
        velX = velY = 0; lastT = performance.now(); lastX = e.clientX; lastY = e.clientY;
      } else if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: st.graphZoom || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, moved: false };
        pan = null; sc._liveZoom = 0;
      }
    });

    sc.addEventListener('pointermove', function (e) {
      if (!(e.pointerId in pointers)) return;
      pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(pointers);
      if (ids.length >= 2 && pinch) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        pinch.cx = (a.x + b.x) / 2; pinch.cy = (a.y + b.y) / 2;
        if (!pinch.moved && Math.abs(d - pinch.d) > 5) {
          pinch.moved = true;
          try { sc.setPointerCapture(e.pointerId); } catch (err) { }
        }
        if (pinch.moved) {
          var z = Math.round(pinch.z * d / pinch.d * 100) / 100;
          z = Math.max(0.4, Math.min(2.2, z));
          liveZoom(z);
          e.preventDefault();
        }
        return;
      }
      if (pan && e.pointerId === pan.id) {
        var dx = e.clientX - pan.sx, dy = e.clientY - pan.sy;
        if (!pan.moved && Math.hypot(dx, dy) > 6) {
          pan.moved = true;
          sc.classList.add('dragging');
          try { sc.setPointerCapture(e.pointerId); } catch (err) { }
        }
        if (pan.moved) {
          sc.scrollLeft = pan.sl - dx;
          sc.scrollTop = pan.st - dy;
          var now = performance.now(), dt = Math.max(4, now - lastT);
          velX = Math.max(-2.6, Math.min(2.6, (e.clientX - lastX) / dt));
          velY = Math.max(-2.6, Math.min(2.6, (e.clientY - lastY) / dt));
          lastT = now; lastX = e.clientX; lastY = e.clientY;
          e.preventDefault();
        }
      }
    }, { passive: false });

    function onUp(e) {
      if (!(e.pointerId in pointers)) return;
      delete pointers[e.pointerId];
      try { sc.releasePointerCapture(e.pointerId); } catch (err) { }
      if (pinch) {
        var movedPinch = pinch.moved;
        if (movedPinch) {
          lastPanEnd = Date.now();
          commitZoom();
          pinch = null; pan = null;
          return;
        }
        pinch = null;
        if (!sc.isConnected) return;
        var idsLeft = Object.keys(pointers);
        if (idsLeft.length === 1) {
          var p0 = pointers[idsLeft[0]];
          pan = { id: Number(idsLeft[0]), sx: p0.x, sy: p0.y, sl: sc.scrollLeft, st: sc.scrollTop, moved: true };
        }
        return;
      }
      if (pan && Number(e.pointerId) === pan.id) {
        var moved = pan.moved;
        pan = null;
        sc.classList.remove('dragging');
        if (moved) { lastPanEnd = Date.now(); startInertia(); }
      }
    }
    sc.addEventListener('pointerup', onUp);
    sc.addEventListener('pointercancel', onUp);
  }

  function syncFsBody() {
    var on = !!(st.fs && /^#\/read\/mindmap/.test(location.hash || ''));
    document.body.classList.toggle('mm-fs-on', on);
  }

  var bound = false;
  function ensureBound() {
    if (bound) return;
    bound = true;
    var view = document.getElementById('view');
    view.addEventListener('click', function (e) {
      var mm = e.target.closest ? e.target.closest('#mm-root') : null;
      if (!mm) return;
      if (Date.now() - lastPanEnd < 350) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.target.closest('a')) return; // 保留方剂/详情链接默认跳转
      if (handleGraphClick(e)) return;
      var actEl = e.target.closest('[data-mm]');
      if (actEl) { e.preventDefault(); handleAction(actEl); }
    });
    view.addEventListener('input', function (e) {
      if (e.target && e.target.getAttribute('data-mm-input') === 'q') {
        st.q = e.target.value;
        refreshBody();
        var box = document.getElementById('mm-q');
        if (box && document.activeElement !== box) { box.focus(); try { box.setSelectionRange(box.value.length, box.value.length); } catch (err) { } }
      }
    });
    view.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.getAttribute('data-mm') === 'node') { handleAction(e.target); }
    });
  }

  /* 路由携带 ?n= / ?aid= 时同步展开定位（仅路由 view 调用，内部重绘不走这里） */
  function applyRouteParams(qs) {
    if (qs && qs.aid) {
      var aid = parseInt(qs.aid, 10);
      if (aid && ART[aid]) {
        var leaves = ART_LEAF[aid] || [], refs = (ART_REF[aid] || []).filter(function (id) { return leaves.indexOf(id) < 0; });
        var choices = leaves.concat(refs);
        if (choices.length) {
          st.view = 'tree'; st.q = ''; st.activeCat = 'all';
          if (choices.length > 1) st.locChoices = choices.slice(0, 12).map(function (id) { return { id: id, crumb: crumb(BY_ID[id]), inRef: leaves.indexOf(id) < 0 }; });
          else st.locChoices = null;
          var pick = choices[0];
          expandPathTo(pick, true);
          st.openAids[pick + ':' + aid] = true;
          st.flashId = pick; st.flashAid = aid;
          savePrefs();
          return { type: 'aid', nid: pick, aid: aid };
        }
      }
    } else if (qs && qs.n && BY_ID[qs.n]) {
      st.view = 'tree'; st.q = ''; st.activeCat = 'all';
      expandPathTo(qs.n, true);
      st.flashId = qs.n; st.flashAid = 0;
      savePrefs();
      return { type: 'node', nid: qs.n };
    }
    return null;
  }

  window.addEventListener('hashchange', function () {
    if (!/^#\/read\/mindmap(\?|$)/.test(location.hash || '')) {
      if (st.fs) st.fs = false;
      document.body.classList.remove('mm-fs-on');
    }
  });

  window.MindMapUI = {
    view: function (parts, qs) {
      window.SH.renderTopbar('思维导图', { back: '#/read', right: '方证脉络' });
      var focus = applyRouteParams(qs || {});
      this._pendingFocus = focus;
      syncFsBody();
      return { html: pageHtml(), tab: 'read' };
    },
    afterRender: function (parts, qs) {
      ensureBound();
      syncFsBody();
      var gsc = document.getElementById('mm-canvas-scroll');
      if (gsc) bindPan(gsc);
      var f = this._pendingFocus; this._pendingFocus = null;
      if (!f && st.view === 'graph') centerGraphHome();
      if (f) {
        setTimeout(function () {
          var el = f.type === 'aid' ? (document.getElementById('mm-ic-' + f.nid + '-' + f.aid) || document.querySelector('[data-mm-id="' + f.nid + '"]')) : document.querySelector('[data-mm-id="' + f.nid + '"]');
          if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 170));
        }, 60);
      }
    },
    rerender: function () { ensureBound(); renderAll(true); },
    openAid: function (aid) { locateAid(aid, true); }
  };
})();
