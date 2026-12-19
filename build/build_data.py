# -*- coding: utf-8 -*-
import json, sys, os
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, 'build'))
import content_extras as C

core = json.load(open(f'{BASE}/build/clean_core.json', encoding='utf-8'))
herb_data = json.load(open(f'{BASE}/build/herbs_built.json', encoding='utf-8'))
hu_notes = json.load(open(f'{BASE}/build/hu_notes.json', encoding='utf-8'))
assert len(hu_notes) == 398 and [x['id'] for x in hu_notes] == list(range(1, 399))
articles = core['articles']
sections = core['sections']
formulas = core['formulas']

name2group = {}
for g, ns in C.GROUP_MAP.items():
    for n in ns:
        name2group[n] = g

arts_by_id = {a['id']: a for a in articles}
for a in articles:
    a['note'] = C.ARTICLE_NOTES.get(a['id'], '')

for f in formulas:
    eff, _, zheng = C.FANG_GIST[f['name']].partition('｜')
    f['eff'] = eff
    f['zheng'] = zheng
    f['group'] = name2group[f['name']]
for s in sections:
    s['arts'] = [a['id'] for a in articles if a['sec'] == s['idx']]

# ---- 84 天计划 ----
days = []
for w in C.PLAN:
    ids = []
    for a, b in w['ranges']:
        ids += list(range(a, b + 1))
    if w.get('intro'):
        # 第 1 天为导论日，其余天均分条文
        days.append({'d': len(days) + 1, 'week': w['week'], 'arts': [], 'intro': True, 'review': False})
        rest_days = w['days'] - 1
        for k in range(rest_days):
            part = ids[k * len(ids) // rest_days:(k + 1) * len(ids) // rest_days]
            days.append({'d': len(days) + 1, 'week': w['week'], 'arts': part, 'intro': False, 'review': False})
    elif not ids:
        for k in range(w['days']):
            days.append({'d': len(days) + 1, 'week': w['week'], 'arts': [], 'intro': False, 'review': True})
    else:
        for k in range(w['days']):
            part = ids[k * len(ids) // w['days']:(k + 1) * len(ids) // w['days']]
            days.append({'d': len(days) + 1, 'week': w['week'], 'arts': part, 'intro': False, 'review': False})

assert len(days) == 84, len(days)
covered = [i for d in days for i in d['arts']]
assert covered == list(range(1, 399)), (len(covered), covered[:5], covered[-5:])
for d in days:
    d['arts'] = sorted(d['arts'])
print('days', len(days), 'first', days[0], 'last', days[-1])
print('per week days', [(w['week'], sum(1 for d in days if d['week'] == w['week'])) for w in C.PLAN])

data = {
    'articles': articles,
    'huNotes': hu_notes,
    'sections': sections,
    'formulas': formulas,
    'groups': [{'id': g, 'name': C.GROUP_DESC[g]['name'], 'desc': C.GROUP_DESC[g]['desc'],
                'names': C.GROUP_MAP[g]} for g in C.GROUP_MAP],
    'liujing': C.LIUJING,
    'fujian': C.FUJIAN,
    'methods': C.METHODS,
    'readSteps': C.READ_STEPS,
    'pitfalls': C.PITFALLS,
    'books': C.BOOKS,
    'plan': C.PLAN,
    'days': days,
    'glossary': C.GLOSSARY,
    'cloze': C.CLOZE,
    'quiz': C.QUIZ,
}
data.update(herb_data)
outputs = [f'{BASE}/app/www/data.js', f'{BASE}/android/assets/www/data.js']
for out in outputs:
    with open(out, 'w', encoding='utf-8') as fp:
        fp.write('window.DATA = ')
        json.dump(data, fp, ensure_ascii=False, separators=(',', ':'))
        fp.write(';\n')
    print('written', out, os.path.getsize(out))