#!/usr/bin/env python3
"""Validate the generated offline datasets and synchronized WebView assets."""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WWW = ROOT / 'app/www'
ANDROID = ROOT / 'android/assets/www'

def load_js_object(path, prefix):
    text = path.read_text(encoding='utf-8')
    m = re.search(prefix + r'\s*=\s*', text)
    assert m, path
    start = text.index('{', m.end())
    end = text.rindex('}')
    return json.loads(text[start:end + 1])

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

# --- app/www must be byte-identical to android/assets/www ---
assets = ['index.html', 'style.css', 'app.js', 'data.js', 'jingluo_data.js',
          'jingluo_model.js', 'jingluo_ui.js', 'three.min.js', 'GLTFLoader.js', 'pulse_data.js', 'pulse_ui.js']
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
    assert set(pulse.get('arts', [])) <= article_ids, f"脉诊条号无效: {pulse['id']}"
by_pulse = {p['id']: p for p in pulses}
for pid, ids in {'duan': [211], 'dong': [134], 'jie': [177, 178], 'dai': [177, 178], 'xian': [265], 'xi': [281], 'wei': [281]}.items():
    assert all(x in by_pulse[pid]['arts'] for x in ids), f"重点脉证直链缺失: {pid}"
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
expected_pulse_source = dict(pulse_source)
expected_pulse_source['articleIds'] = expected_pulse_articles
assert generated_pulse == expected_pulse_source, "pulse_data.js 与内容源或原文索引不同步"
for f in ('pulse_data.js', 'pulse_ui.js'):
    assert (WWW / f).is_file(), f"脉诊资源缺失: {f}"
print('Pulse dataset passed: 28 pulses, 6 methods, 10 comparisons, 12 compounds, 150 articles.')
