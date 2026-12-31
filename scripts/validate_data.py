#!/usr/bin/env python3
"""Validate the generated offline datasets and synchronized WebView assets."""
import base64
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WWW = ROOT / 'app/www'
ANDROID = ROOT / 'android/assets/www'

def load_js_object(path, prefix):
    text = path.read_text(encoding='utf-8')
    m = re.search(prefix + r'\s*=\s*', text)
    assert m, path
    start = text.index('{', m.end())
    return json.JSONDecoder().raw_decode(text[start:])[0]

# --- 伤寒论 / 中药学 data.js ---
for path in [WWW / 'data.js', ANDROID / 'data.js']:
    text = path.read_text(encoding='utf-8')
    prefix = 'window.DATA = '
    assert text.startswith(prefix), path
    data = json.loads(text[len(prefix):].rstrip().rstrip(';'))
    assert len(data['articles']) == 398
    assert len(data['huNotes']) == 398
    assert [x['id'] for x in data['huNotes']] == list(range(1, 399))
    assert len(data['formulas']) == 113
    assert len(data['herbs']) == 150
    assert len(data['days']) == 84
    assert len(data['herbDays']) == 56
    assert all(x['summary'] and x['url'].startswith('http') for x in data['huNotes'])
    assert len({x['name'] for x in data['herbs']}) == 150
    assert [f['id'] for f in data['formulas']] == list(range(113))
    aliases = data.get('herbAliases', {})
    for f in data['formulas']:
        assert f['name'] and f['eff'] and f['zheng'] and f['group'], f['id']
        assert isinstance(f['herbs'], list) and isinstance(f['arts'], list), f['name']
        assert all(1 <= art <= 398 for art in f['arts']), f['name']
        assert all(h['name'] and 'amount' in h and 'proc' in h for h in f['herbs']), f['name']
        canonical = [aliases.get(h['name'], h['name']) for h in f['herbs']]
        assert len(canonical) == len(set(canonical)), f'duplicate canonical herb in {f["name"]}'
    print(f'{path.relative_to(ROOT)}: OK')

# --- 原生桌面小组件轻量数据 ---
widget_path = ROOT / 'android/assets/widget_articles.json'
widget = json.loads(widget_path.read_text(encoding='utf-8'))
assert widget['version'] == 1 and len(widget['articles']) == 398
for index, item in enumerate(widget['articles']):
    article = data['articles'][index]
    assert item['id'] == article['id'] == index + 1
    assert item['text'] == article['text']
    assert item['section'] == data['sections'][article['sec']]['short']
    assert item['formulas'] == ' · '.join(article['fangs'])
print(f'{widget_path.relative_to(ROOT)}: OK (398 widget articles)')

# --- 经络穴位 jingluo_data.js ---
jpath = WWW / 'jingluo_data.js'
J = load_js_object(jpath, r'window\.JINGLUO')
assert J['v'] == '4.0'
assert len(J['meridians']) == 14
assert len(J['points']) == 362
assert len(J['coords']) == 671
segs = sum(len(v) for m in J['lines'].values() for v in m.values())
assert segs == 66, segs
assert len(J['rulers']) == 20
assert len(J['readings']) == 8
assert len(J['lessons']) == 6
assert sum(1 for p in J['points'].values() if p.get('risk')) == 83
assert sum(1 for p in J['points'].values() if p.get('tags')) == 128
mids = {m['id'] for m in J['meridians']}
assert len(mids) == 14 and mids == set(J['lines'].keys())
for code, p in J['points'].items():
    assert p['c'] == code and p['n'] and p['m'] in mids and p.get('loc'), code
for c in J['coords']:
    assert len(c) == 5 and c[0] in J['points'] and c[1] in ('L', 'M', 'R'), c
assert isinstance(J.get('sources'), dict) and J['sources']
print(f'{jpath.relative_to(ROOT)}: OK ({len(J["points"])} points, {segs} line segments)')

# --- embedded GLB model ---
mpath = WWW / 'jingluo_model.js'
mt = mpath.read_text(encoding='utf-8')
m = re.search(r'window\.JINGLUO_MODEL_B64="([A-Za-z0-9+/=]+)"', mt)
assert m, 'missing JINGLUO_MODEL_B64'
glb = base64.b64decode(m.group(1))
assert glb[:4] == b'glTF' and len(glb) > 1_000_000, len(glb)
print(f'{mpath.relative_to(ROOT)}: OK ({len(glb)} bytes GLB)')

# --- vendored offline libraries ---
assert (WWW / 'three.min.js').stat().st_size > 500_000
assert 'SPDX-License-Identifier: MIT' in (WWW / 'three.min.js').read_text(encoding='utf-8')[:500]
assert (WWW / 'GLTFLoader.js').stat().st_size > 50_000
assert 'class GLTFLoader extends THREE.Loader' in (WWW / 'GLTFLoader.js').read_text(encoding='utf-8')

# --- 条文学习增强：类型、脉络、术语弹注、刘渡舟公开节选 ---
study = load_js_object(WWW / 'article_study_data.js', r'window\.ARTICLE_STUDY')
article_ids = {a['id'] for a in data['articles']}
assert len(study['types']) == 7
assert len(study['articleTypes']) == 398
assert set(study['articleTypes']) == {str(i) for i in range(1, 399)}
assert len(study['terms']) == 77
assert len(study['articleTerms']) == 162
assert sum(len(v) for v in study['articleTerms'].values()) == 240
assert len([c for c in study['chains'] if not c.get('fallback')]) == 34
assert len([c for c in study['chains'] if c.get('fallback')]) == 10
assert len(study['liu']) == 398
for aid in range(1, 399):
    a = data['articles'][aid - 1]
    typ = study['articleTypes'][str(aid)]
    assert typ['primary'] in study['types'] and set(typ['tags']) <= set(study['types']), aid
    assert study['articleChains'].get(str(aid)), f'条文缺少脉络: {aid}'
    pos = 0
    for sp in study['articleTerms'].get(str(aid), []):
        assert sp['start'] == pos or sp['start'] > pos, f'术语区间重叠: {aid}'
        assert a['text'][sp['start']:sp['end']] == sp['word'], f'术语原文不一致: {aid}'
        pos = sp['end']
    liu = study['liu'][str(aid)]
    assert liu['summary'] and liu['source'].startswith('http'), f'刘渡舟节选不完整: {aid}'
    assert len(liu['summary']) <= 250, f'节选应保持简短: {aid}'
for c in study['chains']:
    assert c['ids'] and len(c['ids']) == len(set(c['ids'])), c['id']
    assert set(c['ids']) <= article_ids, c['id']
for g in study['terms']:
    assert g['definition'] and g['background'] and g['source'] in study['sources'], g['key']
assert study['articleTypes']['17']['primary'] == 'treatment'
assert study['articleTypes']['18']['primary'] == 'formula'
assert study['articleTypes']['392']['primary'] == 'recovery'
assert study['liu']['96']['summary'].startswith('本条论述少阳病')
assert '荣卫不和' in study['liu']['53']['summary']
fm = study['formulaMedicine']
assert len(fm) == 220
assert sum(len(item['formulas']) for item in fm.values()) == 260
assert sum(f['hasPublicNote'] for item in fm.values() for f in item['formulas'].values()) == 230
for aid, item in fm.items():
    a = data['articles'][int(aid) - 1]
    assert item['source'].startswith('http') and item['formulas'], aid
    for name, f in item['formulas'].items():
        assert name in a['text'], f'方名不属于本条: {aid} / {name}'
        assert f['why'] and f['sourceType'], (aid, name)
        assert not f['hasPublicNote'] or f['note'], (aid, name)
        assert not f['hasPublicNote'] or f['noteSource'].startswith('http'), (aid, name)
        assert not f['noteArticle'] or name in data['articles'][f['noteArticle'] - 1]['text'], (aid, name)
        for role in f['herbs']:
            assert role['names'] and role['role'] and role['basis'], (aid, name)
            assert all(symptom in a['text'] for symptom in role['symptoms']), f'非本条药症: {aid} / {name} / {role}'
assert all(name in data['articles'][75]['text'] for name in fm['76']['formulas']), '第76条栀子剂多方关系应完整'
assert '往来寒热' in fm['96']['formulas']['小柴胡汤']['why']
assert '和解少阳' in fm['96']['formulas']['小柴胡汤']['why']
assert all('喘' not in r['symptoms'] for r in fm['38']['formulas']['大青龙汤']['herbs'])
assert '筋惕肉瞤' in fm['38']['formulas']['大青龙汤']['caution']
# 治法学习：13 类覆盖全部条文；一条可兼涉多法，主治法必须包含在分类中。
therapies = study.get('therapies', {})
article_therapies = study.get('articleTherapies', {})
assert len(therapies) == 13, '治法分类应为13类'
assert set(article_therapies) == {str(i) for i in range(1, 399)}, '治法总结必须覆盖398条'
for aid, item in article_therapies.items():
    assert item.get('summary') and item.get('basis'), f'第{aid}条治法总结或依据缺失'
    assert item.get('categories'), f'第{aid}条治法分类为空'
    assert item['primary'] in item['categories'], f'第{aid}条主治法不在兼涉分类中'
    assert len(item['categories']) == len(set(item['categories'])), f'第{aid}条治法分类重复'
    assert set(item['categories']) <= set(therapies), f'第{aid}条存在未知治法'
assert article_therapies['1']['primary'] == 'none', '总纲不得强行套方'
assert article_therapies['12']['primary'] == 'han' and '调和营卫' in article_therapies['12']['summary']
assert article_therapies['38']['primary'] == 'han' and 'rule' in article_therapies['38']['categories']
assert article_therapies['91']['primary'] == 'rule' and '先里后表' in article_therapies['91']['summary']
assert article_therapies['96']['primary'] == 'he'
assert article_therapies['398']['primary'] == 'rule'
print('Therapy study passed: 13 methods, 398 summaries, multi-method filtering and representative rules.')

# --- 现代临床证据地图：初筛36方，反向核验保留23方，逐项保留样本、结果、局限与来源 ---
ce = load_js_object(WWW / 'clinical_evidence_data.js', r'window\.CLINICAL_EVIDENCE(?=\s*=)')
ce_text = (WWW / 'clinical_evidence_data.js').read_text(encoding='utf-8')
ce_meta = json.loads(re.search(r'window\.CLINICAL_EVIDENCE_META\s*=\s*(\{.*?\});', ce_text, re.S).group(1))
assert ce_meta['formulaCount'] == 23 and ce_meta['reviewedAt'] == '2026-12-25'
ce_map = json.loads(re.search(r'window\.CLINICAL_EVIDENCE_FORMULA_IDS\s*=\s*(\{.*?\});', ce_text, re.S).group(1))
assert set(ce_map) == set(ce) and len(ce) == 23
assert len(set(ce_map.values())) == 23 and all(0 <= int(v) < len(data['formulas']) for v in ce_map.values())
assert len(ce) == 23 and all(0 <= int(k) < len(data['formulas']) for k in ce)
for fid, item in ce.items():
    assert item['level'] and item['summary'] and item['application'] and item['tags'], fid
    assert item['studies'], fid
    for study in item['studies']:
        for field in ('type', 'title', 'sample', 'result', 'limitation', 'citation', 'url'):
            assert study.get(field), (fid, field)
        assert study['url'].startswith('http'), (fid, study['url'])
print(f'Clinical evidence passed: {len(ce)} formulas, {sum(len(x["studies"]) for x in ce.values())} representative studies.')

# --- 方证模拟辨证：词典、35方、17案、来源与真实路由ID ---
dx_path = str(WWW / 'diagnosis_data.js')
dx_script = 'global.window=global;require(' + json.dumps(dx_path) + ');process.stdout.write(JSON.stringify(global.DIAGNOSIS_DATA))'
dx = json.loads(subprocess.check_output(['node', '-e', dx_script], text=True))
symptom_ids = set(dx['symptoms'])
redflag_ids = set(dx['redFlags'])
pattern_ids = {p['id'] for p in dx['patterns']}
case_ids = {c['id'] for c in dx['cases']}
assert len(dx['patterns']) == dx['meta']['patternCount'] == 35
assert len(dx['cases']) == dx['meta']['caseCount'] == 17
assert len(pattern_ids) == 35 and len(case_ids) == 17
for p in dx['patterns']:
    f = data['formulas'][p['formulaId']]
    assert f['name'] == p['name'], (p['id'], f['name'], p['name'])
    assert p['anchors'] and p['summary'] and p['articles'], p['id']
    assert set(p['anchors']) <= symptom_ids, p['id']
    assert set(p.get('supports', [])) <= symptom_ids, p['id']
    assert set(p.get('exclude', [])) <= symptom_ids, p['id']
    assert set(p.get('cases', [])) <= case_ids, p['id']
    assert all(1 <= aid <= 398 for aid in p['articles']), p['id']
for c in dx['cases']:
    assert data['formulas'][c['formulaId']]['name'], c['id']
    assert c['book'] and c['chapter'] and c['summary'] and c['lesson'] and c['url'].startswith('http'), c['id']
    assert set(c['symptoms']) <= symptom_ids, c['id']
    assert all(1 <= aid <= 398 for aid in c['articles']), c['id']
for b in dx['books']:
    assert b['title'] and b['author'] and b['usage'] and b['url'].startswith('http'), b['title']
for s in dx['symptoms'].values():
    assert s['cat'] in {c['id'] for c in dx['categories']} and s['q'] and s['aliases'], s['label']
print(f'Diagnosis dataset passed: {len(dx["patterns"])} patterns, {len(dx["cases"])} public-domain cases, {len(dx["books"])} books, {len(symptom_ids)} symptoms, {len(redflag_ids)} red flags.')

# --- app/www must be byte-identical to android/assets/www ---
assets = ['index.html', 'style.css', 'app.js', 'data.js', 'jingluo_data.js',
          'jingluo_model.js', 'jingluo_ui.js', 'three.min.js', 'GLTFLoader.js', 'pulse_data.js', 'pulse_ui.js',
          'article_study_data.js', 'article_study.js', 'clinical_evidence_data.js',
          'diagnosis_data.js', 'diagnosis_engine.js', 'diagnosis_ui.js']
for name in assets:
    a, b = WWW / name, ANDROID / name
    assert a.exists() and b.exists(), name
    assert a.read_bytes() == b.read_bytes(), f'App and Android assets out of sync: {name}'
print('Core datasets passed: 398 articles, 398 notes, 113 formulas, 150 herbs, 14 meridians, 362 acupoints.')

# 脉诊学习：完整分类、人工条文索引与生成产物同步。
pulse_source = json.loads((ROOT / 'build/pulse_sources.json').read_text())
pulses = pulse_source['pulses']
pulse_ids = [p['id'] for p in pulses]
article_ids = {a['id'] for a in data['articles']}
assert len(pulses) == 28 and len(set(pulse_ids)) == 28, "脉诊必须包含28个不重复脉象"
assert len(pulse_source['elements']) == 8, "脉诊八要素不完整"
assert len(pulse_source['methods']) == 6, "诊脉方法应为6讲"
assert len(pulse_source['compares']) == 10, "类脉鉴别应为10组"
assert len(pulse_source['compounds']) == 12, "相兼脉应为12组"
category_ids = [x for c in pulse_source['categories'] for x in c['pulses']]
assert sorted(category_ids) == sorted(pulse_ids), "六大类必须完整且无重复地覆盖28脉"
for pulse in pulses:
    for key in ('name', 'feature', 'main', 'mechanism', 'skill', 'els'):
        assert pulse.get(key), f"脉象字段缺失: {pulse['id']} / {key}"
    assert set(pulse.get('compare', [])) <= set(pulse_ids), f"类脉引用无效: {pulse['id']}"
    assert 'arts' not in pulse, f"单脉条文关联须由原文语境生成，不在内容源手填: {pulse['id']}"
expected_pulse_articles = [a['id'] for a in data['articles'] if '脉' in a['text']]
assert len(expected_pulse_articles) == 150, "含脉原文总数应为150"
for group in ('methods', 'compares', 'compounds', 'six'):
    for item in pulse_source[group]:
        assert set(item.get('arts', [])) <= article_ids, f"脉诊{group}条号无效"
        assert set(item.get('pulses', [])) <= set(pulse_ids), f"脉诊{group}脉名引用无效"
pulse_js = (WWW / 'pulse_data.js').read_text()
pm = re.search(r'window\.PULSE_DATA\s*=\s*(\{.*\});\s*$', pulse_js, re.S)
assert pm, "pulse_data.js 格式无效"
generated_pulse = json.loads(pm.group(1))
article_pulses = generated_pulse.get('articlePulses', {})
assert isinstance(article_pulses, dict) and len(article_pulses) == 138, "应有138条原文识别到具体脉名"
for aid_text, mention_ids in article_pulses.items():
    assert 1 <= int(aid_text) <= 398, f"脉证条号无效: {aid_text}"
    assert len(mention_ids) == len(set(mention_ids)), f"脉证脉名重复: {aid_text}"
    assert set(mention_ids) <= set(pulse_ids), f"脉证脉名无效: {aid_text}"
for pulse in generated_pulse['pulses']:
    expected_arts = sorted(int(aid) for aid, mids in article_pulses.items() if pulse['id'] in mids)
    assert pulse.get('arts') == expected_arts, f"脉象条文与条文脉证映射不一致: {pulse['id']}"
expected_pulse_source = json.loads(json.dumps(pulse_source))
expected_pulse_source['articleIds'] = expected_pulse_articles
expected_pulse_source['articlePulses'] = article_pulses
for pulse in expected_pulse_source['pulses']:
    pulse['arts'] = sorted(int(aid) for aid, mids in article_pulses.items() if pulse['id'] in mids)
assert generated_pulse == expected_pulse_source, "pulse_data.js 与内容源或原文索引不同步"

# 语境识别回归：浮紧同时得到浮、紧；分部脉、漏识反例与否定/异文/非脉名排除。
exact_mentions = {
    16: ['fu', 'jin'], 30: ['fu'], 38: ['fu', 'jin', 'wei', 'ruo'],
    50: ['fu', 'jin', 'chi'], 113: ['ruo', 'fu'], 116: ['wei', 'shu', 'fu'],
    134: ['fu', 'dong', 'shu', 'chi'], 148: ['xi', 'chen', 'jin'], 154: ['fu'],
    160: ['wei'], 178: ['jie', 'dai'], 281: ['wei', 'xi'], 357: ['chen', 'chi'],
    363: ['fu', 'shu', 'se'], 394: ['fu', 'chen', 'shi'],
}
for aid, want in exact_mentions.items():
    got = article_pulses.get(str(aid), [])
    assert got == want, f"第{aid}条脉证识别不符: {got} != {want}"
for aid in (53, 75, 186, 224, 271, 292, 298, 362, 368, 370, 391, 398):
    assert str(aid) not in article_pulses, f"第{aid}条不应识别出具体28脉名"
assert 'xu' not in article_pulses.get('30', []), "“大为虚”不应误作虚脉"
assert 'shi' not in article_pulses.get('94', []), "“一作尺脉实”异文不应计入"
assert 'jin' not in article_pulses.get('394', []), "“一作紧”异文不应计入"
assert 'xian' not in article_pulses.get('113', []) and 'jin' not in article_pulses.get('113', []), "“不弦紧”否定句不应计入"
assert 'dong' not in article_pulses.get('160', []) and 'dong' not in article_pulses.get('178', []), "经脉动惕/脉来动不应误作动脉"
assert 'duan' not in article_pulses.get('134', []) and 'duan' not in article_pulses.get('208', []), "短气不应误作短脉"
by_pulse = {p['id']: p for p in generated_pulse['pulses']}
for pid in ('ru', 'san', 'ge', 'v', 'lao', 'chang'):
    assert by_pulse[pid]['arts'] == [], f"当前原文没有直接依据的脉不应硬连条文: {pid}"
assert sum(1 for p in generated_pulse['pulses'] if p['arts']) == 22, "应有22脉在当前原文中有直接脉证关联"
for pid, ids in {'duan': [211], 'dong': [134], 'jie': [177, 178], 'dai': [177, 178], 'xian': [265], 'xi': [281], 'wei': [281], 'fu': [1, 16, 38, 50], 'jin': [16, 38, 50]}.items():
    assert all(x in by_pulse[pid]['arts'] for x in ids), f"重点脉证直链缺失: {pid} / {ids}"
for f in ('pulse_data.js', 'pulse_ui.js'):
    assert (WWW / f).is_file(), f"脉诊资源缺失: {f}"
print('Pulse dataset passed: 28 pulses, 6 methods, 10 comparisons, 12 compounds, 150 articles, 138 named mappings.')

# --- 六经方证思维导图 mindmap_data.js ---
mm_path = WWW / 'mindmap_data.js'
MM = load_js_object(mm_path, r'window\.MINDMAP_DATA')
assert len(MM['branches']) == 8
assert MM['stats']['covered'] >= 365
mm_ids = set()
mm_fnames = {f['name'] for f in data['formulas']}
def _mm_walk(n):
    assert n['id'] not in mm_ids, f'duplicate mindmap id {n["id"]}'
    mm_ids.add(n['id'])
    for aid in (n.get('arts') or []) + (n.get('ref') or []):
        assert 1 <= aid <= 398, aid
    for fn in n.get('fangs') or []:
        assert fn in mm_fnames, f'unknown formula {fn}'
    for c in n.get('children') or []:
        _mm_walk(c)
for _b in MM['branches']:
    _mm_walk(_b)
assert MM['stats']['nodes'] == len(mm_ids) and len(mm_ids) >= 250
for f in ('mindmap_data.js', 'mindmap_ui.js', 'style.css', 'app.js', 'index.html'):
    assert (WWW / f).read_bytes() == (ANDROID / f).read_bytes(), f'{f} 未同步到 android/assets/www'
print(f"Mindmap dataset passed: {MM['stats']['nodes']} nodes, {MM['stats']['covered']}/398 primary+ref coverage, 8 top branches.")
