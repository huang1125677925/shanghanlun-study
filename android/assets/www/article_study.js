/* ArticleStudy：条文类型、演进脉络、重点词弹注与双名家解读。 */
(function () {
  'use strict';
  var AS = window.ARTICLE_STUDY;
  if (!AS) { window.ArticleStudy = { commentaryCard: function () { return ''; } }; return; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function art(id) { return DATA.articles[id - 1]; }
  function typeOf(id) { return AS.articleTypes[String(id)] || { primary: 'syndrome', tags: ['syndrome'] }; }
  function typeDef(key) { return AS.types[key] || AS.types.syndrome; }
  function chain(id) { for (var i = 0; i < AS.chains.length; i++) if (AS.chains[i].id === id) return AS.chains[i]; return null; }
  function chainsFor(id) { return (AS.articleChains[String(id)] || []).map(chain).filter(Boolean); }
  function primaryChain(id) { var cs = chainsFor(id); return cs.filter(function (c) { return !c.fallback; })[0] || cs[0] || null; }
  function typeBadge(key) { var t = typeDef(key); return '<span class="article-kind" style="--kind:' + t.color + '">' + esc(t.short) + '</span>'; }
  function shortText(id, n) { var a = art(id); return a ? a.text.replace(/[，。；：].*$/, '').slice(0, n || 13) : ''; }
  function transition(prev, curr) {
    if (!prev) return '本组起点：先建立核心脉证与问题意识。';
    var p = typeOf(prev).primary, c = typeOf(curr).primary;
    var common = art(prev).fangs.filter(function (x) { return art(curr).fangs.indexOf(x) >= 0; });
    if (common.length) return '同方递进：由第 ' + prev + ' 条到本条，继续比较' + common.join('、') + '的证候与用法。';
    if (c === 'outline') return '由具体脉证回扣纲领，先立本条的概念与判别标准。';
    if (c === 'mistreat') return '由正治转入失治、误治后的变证，重点看“何逆”与救误。';
    if (c === 'treatment') return '由证候进入治法选择，重点看先后、缓急与禁忌。';
    if (c === 'progress') return '由当前证候观察传变、欲解或预后，不把病程看成静止片段。';
    if (c === 'formula') return '在前条基础上出现新的方证，重点抓主证与用方条件的变化。';
    if (p === 'formula' && c === 'syndrome') return '方证之后补出脉证与鉴别，防止只会背方而不会辨证。';
    return '承接第 ' + prev + ' 条，补充证候层次或提出新的鉴别点。';
  }
  function nodeWindow(ids, id) {
    var at = ids.indexOf(id), from = Math.max(0, at - 2), to = Math.min(ids.length, at + 3);
    if (to - from < 5) from = Math.max(0, to - 5);
    return ids.slice(from, to);
  }
  function therapyOf(id) {
    return (AS.articleTherapies && AS.articleTherapies[String(id)]) || { primary: 'none', categories: ['none'], summary: '本条未给出具体治法。', basis: '学习归纳' };
  }
  function therapyDef(key) { return AS.therapies[key] || AS.therapies.none; }
  function therapyBadge(key, primary) {
    var t = therapyDef(key);
    return '<span class="therapy-badge' + (primary ? ' primary' : '') + '" style="--tc:' + t.color + '">' + esc(t.short) + '</span>';
  }
  function therapyCard(id) {
    var t = therapyOf(id), primary = t.primary, others = t.categories.filter(function (x) { return x !== primary; });
    var h = '<section class="therapy-card" aria-label="治法总结"><div class="therapy-head"><span class="therapy-seal" style="--tc:' + therapyDef(primary).color + '">治</span><b>治法总结</b><span class="therapy-methods">主治法 ' + therapyBadge(primary, true) + (others.length ? '<span class="tm-also">兼涉</span>' + others.map(function (x) { return therapyBadge(x, false); }).join('') : '') + '</span><a href="#/read" onclick="App.openTherapy(\'' + primary + '\')">同类 ›</a></div>';
    h += '<p class="therapy-summary">' + esc(t.summary) + '</p><div class="therapy-basis">' + esc(t.basis) + ' · 非原注引文</div></section>';
    return h;
  }
  function evolutionCard(id) {
    var c = primaryChain(id); if (!c) return '';
    var at = c.ids.indexOf(id), prev = at > 0 ? c.ids[at - 1] : 0, next = at >= 0 && at < c.ids.length - 1 ? c.ids[at + 1] : 0;
    var h = '<section class="evolution-card" aria-label="条文演进脉络"><div class="evo-title"><span>条文脉络</span>' + typeBadge(typeOf(id).primary) + '<a href="#/read/map">全部脉络 ›</a></div>';
    h += '<a class="evo-chain" href="#/read/map/' + c.id + '?focus=' + id + '"><b>' + esc(c.title) + '</b><span>第 ' + (at + 1) + ' / ' + c.ids.length + ' 步 · 展开 ›</span></a>';
    h += '<p class="evo-desc">' + esc(c.desc) + '</p>';
    var secondary = typeOf(id).tags.filter(function (x) { return x !== typeOf(id).primary; });
    if (secondary.length) h += '<div class="evo-tags">本条兼涉 ' + secondary.map(function (x) { return typeBadge(x); }).join('') + '</div>';
    h += '<div class="evo-flow">' + (prev ? '<a href="#/read/' + prev + '"><small>前承</small><b>第 ' + prev + ' 条</b><span>' + esc(shortText(prev)) + '</span></a>' : '<div><small>前承</small><b>本组起点</b></div>') +
      '<i>→</i><a class="current" href="#/read/map/' + c.id + '?focus=' + id + '"><small>本条</small><b>第 ' + id + ' 条</b><span>' + esc(typeDef(typeOf(id).primary).name) + '</span></a><i>→</i>' +
      (next ? '<a href="#/read/' + next + '"><small>后启</small><b>第 ' + next + ' 条</b><span>' + esc(shortText(next)) + '</span></a>' : '<div><small>后启</small><b>本组收束</b></div>') + '</div>';
    h += '<div class="evo-nodes">' + nodeWindow(c.ids, id).map(function (n) { return '<a class="' + (n === id ? 'on' : '') + '" href="#/read/' + n + '">' + n + '</a>'; }).join('') + '</div>';
    var others = chainsFor(id).filter(function (x) { return x.id !== c.id && !x.fallback; });
    if (others.length) h += '<div class="evo-related">还可从 ' + others.map(function (x) { return '<a href="#/read/map/' + x.id + '?focus=' + id + '">' + esc(x.title.split('：')[0]) + '</a>'; }).join('') + ' 继续对照</div>';
    h += '<div class="evo-source">脉络据原书顺序、方证主题及刘渡舟“条文组织排列”思路整理，是学习导航而非唯一分法。</div></section>';
    return h;
  }
  function annotatedText(id) {
    var a = art(id), spans = AS.articleTerms[String(id)] || [];
    if (!a) return '';
    var h = '', pos = 0;
    spans.forEach(function (s) {
      h += esc(a.text.slice(pos, s.start));
      h += '<button type="button" class="term-mark" data-term="' + s.key + '" data-article="' + id + '" aria-label="查看' + esc(s.word) + '注释">' + esc(a.text.slice(s.start, s.end)) + '</button>';
      pos = s.end;
    });
    h += esc(a.text.slice(pos));
    return h;
  }
  function termCount(id) { return (AS.articleTerms[String(id)] || []).length; }
  function openTerm(id, key) {
    closeTerm();
    var g = AS.terms.filter(function (x) { return x.key === key; })[0]; if (!g) return;
    var src = AS.sources[g.source], a = art(id);
    var sheet = document.createElement('div'); sheet.id = 'term-sheet'; sheet.className = 'term-sheet';
    sheet.innerHTML = '<button class="term-mask" aria-label="关闭注释" onclick="ArticleStudy.closeTerm()"></button><section class="term-dialog" role="dialog" aria-modal="true" aria-labelledby="term-dialog-title"><div class="term-grip"></div><button class="term-close" aria-label="关闭" onclick="ArticleStudy.closeTerm()">×</button><div class="term-kicker">第 ' + id + ' 条 · 原文词语注释</div><h2 id="term-dialog-title">' + esc(g.term) + '</h2><div class="term-definition">' + esc(g.definition) + '</div><div class="term-background"><b>语境与背景</b><p>' + esc(g.background) + '</p></div><blockquote>' + esc(a.text) + '</blockquote><a class="term-source" href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">参考：' + esc(src.name) + ' ↗</a><div class="term-disclaimer">注释综合公开资料作学习性简释；异义与版本差异需继续核对原注，不作为诊疗依据。</div></section>';
    document.body.appendChild(sheet);
    requestAnimationFrame(function () { sheet.classList.add('show'); var b = sheet.querySelector('.term-close'); if (b) b.focus(); });
  }
  function closeTerm() { var el = document.getElementById('term-sheet'); if (el && el.parentNode) el.parentNode.removeChild(el); }
  function formulaId(name) {
    for (var i = 0; i < DATA.formulas.length; i++) if (DATA.formulas[i].name === name) return DATA.formulas[i].id;
    return -1;
  }
  function evidenceLevelClass(level) {
    if (level === '证据不足' || level === '获益不明确') return 'insufficient';
    if (level === '有限信号' || level === '结果不一致') return 'mixed';
    return 'low';
  }
  function clinicalStudyHtml(s) {
    return '<article class="ce-study"><div class="ce-study-type">' + esc(s.type) + '</div><b class="ce-study-title">' + esc(s.title) + '</b>' +
      '<dl><div><dt>样本</dt><dd>' + esc(s.sample) + '</dd></div><div><dt>结果</dt><dd>' + esc(s.result) + '</dd></div><div><dt>局限</dt><dd>' + esc(s.limitation) + '</dd></div></dl>' +
      '<a class="ce-source" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.citation) + ' ↗</a></article>';
  }
  function clinicalEvidenceFormulaCard(formula, compact) {
    if (!formula) return '';
    var ev = window.clinicalEvidenceForFormula ? clinicalEvidenceForFormula(formula) : null;
    var meta = window.CLINICAL_EVIDENCE_META || { reviewedAt: '2026-12-25', formulaCount: 23 };
    var h = '<section class="clinical-evidence-card' + (compact ? ' compact' : '') + '" aria-label="' + esc(formula.name) + '现代临床证据">';
    if (!ev) {
      h += '<div class="ce-head"><span class="ce-seal">研</span><div><b>现代临床研究</b><small>首批 ' + meta.formulaCount + ' 方证据地图</small></div><span class="ce-level insufficient">待续补</span></div><p class="ce-empty">本方尚未纳入本轮证据库，未以相似方、动物实验或传统方证代填临床疗效。</p></section>';
      return h;
    }
    h += '<div class="ce-head"><span class="ce-seal">研</span><div><b>' + esc(formula.name) + ' · 现代研究</b><small>检索核对截至 ' + esc(meta.reviewedAt) + '</small></div><span class="ce-level ' + evidenceLevelClass(ev.level) + '">' + esc(ev.level) + '</span></div>';
    h += '<div class="ce-tags">' + ev.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div><p class="ce-summary">' + esc(ev.summary) + '</p>';
    if (!compact) h += '<p class="ce-application"><b>研究方向</b>' + esc(ev.application) + '</p>';
    h += '<details class="ce-details"><summary>查看 ' + ev.studies.length + ' 条代表性研究与有效性数据</summary><div class="ce-studies">' + ev.studies.map(clinicalStudyHtml).join('') + '</div></details>';
    h += '<div class="ce-note">研究方向 ≠ 推荐适应证。以上为代表性文献而非完整指南；传统方证不能直接换算成现代病名，不据此自行选方、停药或替换标准治疗。</div></section>';
    return h;
  }
  function clinicalEvidenceArticleCard(id) {
    var a = art(id); if (!a || !a.fangs.length) return '';
    var formulas = a.fangs.map(function (name) { var fid = formulaId(name); return fid >= 0 ? DATA.formulas[fid] : null; }).filter(Boolean);
    var covered = formulas.filter(function (f) { return clinicalEvidenceForFormula(f); });
    if (!covered.length) return '';
    var h = '<div class="hu-card evidence-card"><div class="hu-head"><span class="hu-avatar evidence">研</span><div class="hu-person"><div class="hu-title">现代临床研究</div><div class="hu-sub">应用方向 · 有效性数据 · 证据局限</div></div><span class="hu-tag">首批23方</span></div><div class="ce-intro">先看研究人群与对照，再看效应值；“总有效率”不等于治愈率，证据等级低时不作确定性结论。</div>';
    covered.forEach(function (f) { h += clinicalEvidenceFormulaCard(f, false); });
    if (covered.length < formulas.length) h += '<div class="ce-remaining">本条其余 ' + (formulas.length - covered.length) + ' 方暂未纳入本轮证据库。</div>';
    h += '</div>';
    return h;
  }
  function formulaMedicineCard(id) {
    var item = AS.formulaMedicine && AS.formulaMedicine[String(id)];
    if (!item) return '';
    var h = '<div class="hu-card medicine-card"><div class="hu-head"><span class="hu-avatar medicine">药</span><div class="hu-person"><div class="hu-title">方药解读</div><div class="hu-sub">选方理由 · 主要药物 · 药症对应</div></div><span class="hu-tag">方药</span></div>';
    Object.keys(item.formulas).forEach(function (name) {
      var f = item.formulas[name], fid = formulaId(name);
      h += '<section class="fm-formula"><div class="fm-formula-head"><div><small>本条用方</small>' + (fid >= 0 ? '<a href="#/fang/' + fid + '">' + esc(name) + ' ›</a>' : '<b>' + esc(name) + '</b>') + '</div><span>' + (f.hasPublicNote ? '公开方解 + 学习归纳' : '方证与药性学习归纳') + '</span></div>';
      h += '<div class="fm-why"><b>为什么用这个方</b><p>' + esc(f.why) + '</p></div>';
      if (f.herbs && f.herbs.length) {
        h += '<div class="fm-section-title">主要药物如何对应症状</div><div class="fm-role-list">';
        f.herbs.forEach(function (r) {
          h += '<div class="fm-role"><div class="fm-role-top"><span class="fm-herbs">' + r.names.map(function (n) { return '<a href="#/herb/detail/' + encodeURIComponent(n) + '">' + esc(n) + '</a>'; }).join('') + '</span><small>' + esc(r.basis) + '</small></div><p>' + esc(r.role) + '</p>';
          if (r.symptoms && r.symptoms.length) h += '<div class="fm-links"><i>对应</i>' + r.symptoms.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>';
          h += '</div>';
        });
        h += '</div>';
      }
      if (f.note) {
        h += '<details class="fm-note"><summary>查看方义节选与配伍说明</summary><p>' + esc(f.note) + '</p></details>';
        h += '<a class="fm-source" href="' + esc(f.noteSource) + '" target="_blank" rel="noopener noreferrer">来源：刘渡舟《伤寒论诠解》' + (Number(f.noteArticle) !== Number(id) ? ' · 方解引自第 ' + f.noteArticle + ' 条' : ' · 本条方解') + ' ↗</a>';
      } else {
        h += '<div class="fm-no-note">本方暂无足够的公开方解节选；以上仅据本条方证与应用内本草资料作学习归纳，不冒充名家原注。</div>';
      }
      if (f.caution) h += '<div class="fm-caution"><b>本条禁忌 / 注意</b><span>' + esc(f.caution) + '</span></div>';
      var evidence = fid >= 0 ? clinicalEvidenceForFormula(fid) : null;
      if (evidence) h += '<button type="button" class="fm-evidence-link" data-clinical-slide="3"><span>现代研究</span><b>' + esc(evidence.level) + ' · ' + evidence.studies.length + ' 条代表性文献</b><i>查看 ›</i></button>';
      h += '</section>';
    });
    h += '<div class="fm-disclaimer">药症对应是学习线索，不是单味药治病清单；全方功效不等于单味药功效简单相加，不据此自行选方用药。</div></div>';
    return h;
  }
  var carouselNames = ['胡希恕', '刘渡舟'], carouselArticle = 0, carouselPositions = {};
  function commentaryCard(id, hu) {
    if (!hu) return '';
    var l = AS.liu[String(id)], medicine = formulaMedicineCard(id), evidence = clinicalEvidenceArticleCard(id);
    carouselArticle = id;
    carouselNames = ['胡希恕', '刘渡舟'];
    if (medicine) carouselNames.push('方药解读');
    if (evidence) carouselNames.push('现代研究');
    var slides = ['<div class="interp-slide">' + hu + '</div>', '<div class="interp-slide"><div class="hu-card liu-card"><div class="hu-head"><span class="hu-avatar liu">刘</span><div class="hu-person"><div class="hu-title">刘渡舟解读</div><div class="hu-sub">《伤寒论诠解》· 公开注解节选</div></div><span class="hu-tag">节选</span></div><div class="hu-text">' + esc(l.summary) + '</div><div class="hu-foot"><span>第 ' + id + ' 条 · 保留原注观点</span><a href="' + esc(l.source) + '" target="_blank" rel="noopener noreferrer">查看公开出处 ↗</a></div></div></div>'];
    if (medicine) slides.push('<div class="interp-slide">' + medicine + '</div>');
    if (evidence) slides.push('<div class="interp-slide">' + evidence + '</div>');
    var h = '<section class="interp-carousel" id="interp-carousel" aria-label="条文多维解读，左右滑动切换"><div class="interp-top"><b>条文解读</b><span id="interp-count">1 / ' + slides.length + ' · 胡希恕</span></div>';
    h += '<div class="interp-viewport"><div class="interp-track" id="interp-track">' + slides.join('') + '</div></div>';
    h += '<div class="interp-nav"><button id="interp-prev" aria-label="上一个解读维度" onclick="ArticleStudy.slide(-1)">‹ 胡希恕</button><div class="interp-dots">' + slides.map(function (_, i) { return '<i class="' + (i === 0 ? 'on' : '') + '"></i>'; }).join('') + '</div><button id="interp-next" aria-label="下一个解读维度" onclick="ArticleStudy.slide(1)">刘渡舟 ›</button></div><div class="interp-help">在此卡片内左右滑动切换；上下滚动仍可正常阅读。</div></section>';
    return h;
  }
  var carouselIndex = 0;
  function slide(delta) { setSlide(carouselIndex + delta); }
  function syncCarouselHeight() {
    var track = document.getElementById('interp-track'); if (!track) return;
    var active = track.children[carouselIndex]; if (!active) return;
    track.parentNode.style.height = active.offsetHeight + 'px';
  }
  function setSlide(n) {
    carouselIndex = Math.max(0, Math.min(carouselNames.length - 1, n));
    carouselPositions[carouselArticle] = carouselIndex;
    var track = document.getElementById('interp-track'); if (!track) return;
    track.style.transform = 'translateX(' + (-carouselIndex * 100) + '%)';
    var count = document.getElementById('interp-count'); if (count) count.textContent = (carouselIndex + 1) + ' / ' + carouselNames.length + ' · ' + carouselNames[carouselIndex];
    var dots = document.querySelectorAll('.interp-dots i'); dots.forEach(function (d, i) { d.classList.toggle('on', i === carouselIndex); });
    var prev = document.getElementById('interp-prev'), next = document.getElementById('interp-next');
    if (prev) { prev.disabled = carouselIndex === 0; prev.textContent = carouselIndex > 0 ? '‹ ' + carouselNames[carouselIndex - 1] : '‹ 胡希恕'; }
    if (next) { next.disabled = carouselIndex === carouselNames.length - 1; next.textContent = carouselIndex < carouselNames.length - 1 ? carouselNames[carouselIndex + 1] + ' ›' : carouselNames[carouselIndex] + ' ›'; }
    syncCarouselHeight();
  }
  function bindCarousel() {
    var box = document.getElementById('interp-carousel'), track = document.getElementById('interp-track'); if (!box || !track) return;
    setSlide(carouselPositions[carouselArticle] || 0);
    var g = null;
    track.addEventListener('touchstart', function (e) {
      e.stopPropagation(); if (e.touches.length !== 1) { g = null; return; }
      if (e.target.closest('a,button')) { g = null; return; }
      var t = e.touches[0]; g = { x: t.clientX, y: t.clientY, dx: 0, dy: 0, horizontal: false };
    }, { passive: true });
    track.addEventListener('touchmove', function (e) {
      e.stopPropagation(); if (!g) return;
      var t = e.touches[0]; g.dx = t.clientX - g.x; g.dy = t.clientY - g.y;
      if (!g.horizontal) {
        if (Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx)) { g = null; return; }
        if (Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2) g.horizontal = true;
      }
      if (g.horizontal) { e.preventDefault(); track.style.transition = 'none'; track.style.transform = 'translateX(calc(' + (-carouselIndex * 100) + '% + ' + Math.max(-70, Math.min(70, g.dx * .35)) + 'px))'; }
    }, { passive: false });
    track.addEventListener('touchend', function (e) {
      e.stopPropagation(); if (!g) return;
      var go = g.horizontal && Math.abs(g.dx) > 45 && Math.abs(g.dx) > Math.abs(g.dy);
      var dir = g.dx < 0 ? 1 : -1; g = null; track.style.transition = '';
      if (go) setSlide(carouselIndex + dir); else setSlide(carouselIndex);
    }, { passive: true });
    track.addEventListener('touchcancel', function (e) { e.stopPropagation(); g = null; setSlide(carouselIndex); }, { passive: true });
  }
  function afterRender() {
    bindCarousel();
    requestAnimationFrame(syncCarouselHeight);
    document.querySelectorAll('.fm-note,.ce-details').forEach(function (el) { el.addEventListener('toggle', syncCarouselHeight); });
    document.querySelectorAll('[data-clinical-slide]').forEach(function (el) {
      el.addEventListener('click', function () { setSlide(parseInt(el.getAttribute('data-clinical-slide'), 10)); });
    });
    document.querySelectorAll('.term-mark').forEach(function (el) {
      el.addEventListener('click', function () { openTerm(parseInt(el.getAttribute('data-article'), 10), el.getAttribute('data-term')); });
    });
  }
  function mapOverview() {
    var h = '<div class="study-hero"><span>ARTICLE EVOLUTION</span><h1>条文演进脉络</h1><p>不只看“第几条”，也看“从哪一条来、向哪一条去”。34 条主题链与 10 段原书顺序可自由切换。</p></div>';
    h += '<div class="map-note">脉络用于建立学习路径：同一方证可跨篇互见，同一原文也可能同时属于多条主题链。刘渡舟《伤寒论十四讲》的“条文组织排列”是重要参考。</div>';
    AS.chains.filter(function (c) { return !c.fallback; }).forEach(function (c, i) {
      h += '<a class="map-chain-card" href="#/read/map/' + c.id + '"><span class="map-chain-no">' + String(i + 1).padStart(2, '0') + '</span><div><b>' + esc(c.title) + '</b><p>' + esc(c.desc) + '</p><small>第 ' + c.ids[0] + '—' + c.ids[c.ids.length - 1] + ' 条 · 共 ' + c.ids.length + ' 个节点</small></div><em>›</em></a>';
    });
    h += '<div class="sec-head"><h2>原书顺序</h2><span class="small muted">按十篇回看</span></div><div class="map-sections">' + AS.chains.filter(function (c) { return c.fallback; }).map(function (c) { return '<a href="#/read/map/' + c.id + '"><b>' + esc(c.title.replace(' · 原书顺序', '')) + '</b><span>' + c.ids.length + ' 条 ›</span></a>'; }).join('') + '</div>';
    h += '<a class="source-note" href="' + esc(AS.sources.liu14.url) + '" target="_blank" rel="noopener noreferrer">参考来源：' + esc(AS.sources.liu14.name) + ' ↗</a>';
    return h;
  }
  function mapDetail(cid, focus) {
    var c = chain(cid); if (!c) return '<div class="empty"><b>没有找到这条脉络</b><a href="#/read/map">返回脉络总览</a></div>';
    focus = parseInt(focus, 10); if (c.ids.indexOf(focus) < 0) focus = c.ids[0];
    var h = '<div class="study-hero compact"><span>前承 → 本条 → 后启</span><h1>' + esc(c.title) + '</h1><p>' + esc(c.desc) + '</p></div>';
    h += '<div class="map-note">点击任一条进入原文；原文中的下划线词语可继续点按查看注释。</div><div class="evo-timeline">';
    c.ids.forEach(function (id, i) {
      var a = art(id), ty = typeOf(id).primary;
      h += '<a class="evo-step ' + (id === focus ? 'focus' : '') + '" id="evo-step-' + id + '" href="#/read/' + id + '"><div class="evo-step-rail"><span>' + (i + 1) + '</span>' + (i < c.ids.length - 1 ? '<i></i>' : '') + '</div><div class="evo-step-body"><div><b>第 ' + id + ' 条</b>' + typeBadge(ty) + '</div><p>' + esc(a.text) + '</p><small>' + esc(transition(i ? c.ids[i - 1] : 0, id)) + '</small>' + (a.fangs.length ? '<div class="chips">' + a.fangs.map(function (f) { return '<span class="tag">' + esc(f) + '</span>'; }).join('') + '</div>' : '') + '</div></a>';
    });
    h += '</div><a class="source-note" href="' + esc(AS.sources.liu14.url) + '" target="_blank" rel="noopener noreferrer">脉络参考：' + esc(AS.sources.liu14.name) + ' ↗</a>';
    return h;
  }
  window.ArticleStudy = {
    typeOf: typeOf, typeDef: typeDef, typeBadge: typeBadge, evolutionCard: evolutionCard,
    therapyOf: therapyOf, therapyDef: therapyDef, therapyBadge: therapyBadge, therapyCard: therapyCard,
    annotatedText: annotatedText, termCount: termCount, openTerm: openTerm, closeTerm: closeTerm,
    commentaryCard: commentaryCard, afterRender: afterRender, mapOverview: mapOverview, mapDetail: mapDetail,
    slide: slide, primaryChain: primaryChain, transition: transition,
    clinicalEvidenceFormulaCard: clinicalEvidenceFormulaCard, clinicalEvidenceArticleCard: clinicalEvidenceArticleCard
  };
})();
