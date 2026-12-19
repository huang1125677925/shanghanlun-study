# -*- coding: utf-8 -*-
"""提取《伤寒论》398条原文与113方，清洗为学习用数据。"""
import json, re, os

BASE = os.path.dirname(os.path.abspath(__file__))
raw = json.load(open(f'{BASE}/shangHan_data.json', encoding='utf-8'))
fraw = json.load(open(f'{BASE}/shangHan_fang.json', encoding='utf-8'))

ALIAS = {'柴胡汤': '小柴胡汤', '小柴胡': '小柴胡汤'}  # 泻心汤不强行归方

def strip_x(s):
    for _ in range(6):
        s2 = re.sub(r'\$x\{[^{}]*\}', '', s)
        if s2 == s: break
        s = s2
    return s

def demark(s):
    s = strip_x(s)
    for _ in range(6):
        s2 = re.sub(r'\$\w\{([^{}]*)\}', r'\1', s)
        if s2 == s: break
        s = s2
    s = s.replace('\r', ' ').replace('\n', ' ').replace('\t', ' ')
    s = s.replace('$', '')
    s = re.sub(r'[ \u3000]+', '', s)
    return s

def cn_punct(s):
    """句读偏古，句号改逗号，更易读。"""
    s = s.strip()
    if not s: return s
    out = []
    for i, ch in enumerate(s):
        if ch == '。':
            # 最后才保留句号
            rest = s[i+1:].strip()
            if not rest:
                out.append('。')
            else:
                out.append('，')
        else:
            out.append(ch)
    r = ''.join(out)
    r = re.sub(r'，+', '，', r)
    r = r.replace('，。', '。').replace('，？', '？').replace('，！', '！')
    return r

def fangs_of(raw_text):
    names = re.findall(r'\$f\{([^{}]*)\}', raw_text)
    names += re.findall(r'\$h\{[^{}]*\$f\{([^{}]*)\}', raw_text)
    res = []
    for n in names:
        n = ALIAS.get(n, n)
        if n == '泻心汤':
            continue
        if n not in res:
            res.append(n)
    return res

# ---------- 条文 ----------
SECTIONS = [
    ('辨太阳病脉证并治（上）', '太阳病·上篇', '太阳'),
    ('辨太阳病脉证并治（中）', '太阳病·中篇', '太阳'),
    ('辨太阳病脉证并治（下）', '太阳病·下篇', '太阳'),
    ('辨阳明病脉证并治', '阳明病篇', '阳明'),
    ('辨少阳病脉证并治', '少阳病篇', '少阳'),
    ('辨太阴病脉证并治', '太阴病篇', '太阴'),
    ('辨少阴病脉证并治', '少阴病篇', '少阴'),
    ('辨厥阴病脉证并治', '厥阴病篇', '厥阴'),
    ('辨霍乱病脉证并治', '霍乱病篇', '霍乱'),
    ('辨阴阳易差后劳复病脉证并治', '差后劳复篇', '差后'),
]
sec_raw = raw[8:18]
assert len(sec_raw) == 10
articles = []
sections = []
for si, s in enumerate(sec_raw):
    title, short, mer = SECTIONS[si]
    nums = []
    for it in s['data']:
        t = it['text']
        m = re.match(r'^\s*(\d+)、', t)
        if not m:
            raise ValueError('no number: ' + t[:50])
        n = int(m.group(1))
        body = t[m.end():]
        fg = fangs_of(body)
        clean = cn_punct(demark(body))
        articles.append({'id': n, 'sec': si, 'text': clean, 'fangs': fg})
        nums.append(n)
    sections.append({'idx': si, 'title': title, 'short': short, 'meridian': mer,
                     'from': min(nums), 'to': max(nums), 'count': len(nums)})

articles.sort(key=lambda a: a['id'])
assert [a['id'] for a in articles] == list(range(1, 399)), '条文编号不连续'
art_by_id = {a['id']: a for a in articles}

# ---------- 方剂 ----------
formulas = []
for i, f in enumerate(fraw):
    name = f['name']
    herbs = []
    for y in f.get('standardYaoList', []):
        amt = demark(y.get('amount', ''))
        amt = re.sub(r'\([^)]*\)', '', amt).strip()
        proc = y.get('extraProcess', '')
        if proc in ('切',): proc = ''
        herbs.append({'name': y.get('showName', ''), 'amount': amt, 'proc': proc})
    text = f.get('text', '')
    lines = text.split('\n')
    prep_lines = lines[2:] if len(lines) > 2 else []
    # 去掉煎服法里的煎煮说明里的 $x 注释，保留正文
    prep_lines = [re.sub(r'\$x\{[^{}]*\}', '', ln) for ln in prep_lines]
    prep = cn_punct(demark(' '.join(prep_lines)))
    prep = prep.replace('。，', '，').strip()
    if not herbs:
        prep = '原方已佚，仅存方名。' if '佚' in text else prep
    formulas.append({'id': i, 'name': name, 'herbs': herbs, 'prep': prep})

for fm in formulas:
    fm['arts'] = [a['id'] for a in articles if fm['name'] in a['fangs']]
    if not fm['arts']:
        print('WARN no article ref:', fm['name'])
# 确保每首方都能被引用（除个别），统计
print('articles', len(articles), 'formulas', len(formulas), 'with refs', sum(1 for f in formulas if f['arts']))

# 保存中间结果
json.dump({'articles': articles, 'sections': sections, 'formulas': formulas},
          open(f'{BASE}/clean_core.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

for a in articles[:3] + [art_by_id[12], art_by_id[96], art_by_id[398]]:
    print(a['id'], a['text'], a['fangs'])
print(formulas[0])
print(formulas[37])