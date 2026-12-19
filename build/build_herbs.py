# -*- coding: utf-8 -*-
import os, re, json, sys, time, threading
from concurrent.futures import ThreadPoolExecutor, as_completed
import requests
from bs4 import BeautifulSoup

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, 'build'))
import herb_content as H

CACHE = BASE + '/build/herb_cache'
os.makedirs(CACHE, exist_ok=True)
children = json.load(open(BASE + '/build/chp_children.json', encoding='utf-8'))['data']['children']
source_ids = {x['title']: x['id'] for x in children}
core = json.load(open(BASE + '/build/clean_core.json', encoding='utf-8'))
ydata = json.load(open(BASE + '/build/yao.json', encoding='utf-8'))
ymap = {y['name']: y['text'] for y in ydata}

cat_of = {}
for c in H.CATEGORIES:
    for n in c['herbs']:
        assert n not in cat_of, n
        cat_of[n] = c['id']
NAMES = list(cat_of)

# 原方古名 -> 规范学习名；每味药保存实际出现的方剂、剂量和炮制。
aliases = {n: [] for n in NAMES}
fang_use = {n: [] for n in NAMES}
for f in core['formulas']:
    for x in f['herbs']:
        raw = x['name']
        n = H.ALIASES.get(raw, raw)
        assert n in cat_of, (f['name'], raw, n)
        if raw != n and raw not in aliases[n]:
            aliases[n].append(raw)
        fang_use[n].append({'fid': f['id'], 'raw': raw, 'amount': x.get('amount', ''), 'proc': x.get('proc', '')})
# 胶饴在原方已直接同名；若某古名与规范名相同，也保留供检索。
for n in NAMES:
    if fang_use[n] and n not in aliases[n]:
        aliases[n].insert(0, n)


def get_entry(name):
    source = H.SOURCE_NAME.get(name, name)
    eid = source_ids[source]
    path = CACHE + '/' + str(eid) + '.json'
    if os.path.exists(path):
        return json.load(open(path, encoding='utf-8'))
    err = None
    for k in range(4):
        try:
            r = requests.get('https://ydz.chp.org.cn/front-api/entry/' + str(eid), timeout=35,
                             headers={'User-Agent': 'Mozilla/5.0'})
            r.raise_for_status()
            j = r.json()
            assert j.get('code') == 200 and j.get('data'), j
            tmp = path + '.tmp' + str(threading.get_ident())
            with open(tmp, 'w', encoding='utf-8') as fp:
                json.dump(j['data'], fp, ensure_ascii=False)
            os.replace(tmp, path)
            time.sleep(0.08)
            return j['data']
        except Exception as e:
            err = e
            time.sleep(0.7 * (k + 1))
    raise RuntimeError((name, source, eid, str(err)))


def clean_text(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def parse_entry(entry, display_name):
    soup = BeautifulSoup(entry['htmlContent'], 'html.parser')
    ps = [clean_text(p.get_text(' ', strip=True)) for p in soup.find_all('p')]
    ps = [p for p in ps if p]
    labels = ['【性味与归经】', '【功能与主治】', '【用法与用量】', '【注意】']
    out = {}
    for lab in labels:
        chunks = []
        for i, t in enumerate(ps):
            if t != lab:
                continue
            vals = []
            for q in ps[i + 1:]:
                if q.startswith('【') or q == '饮片':
                    break
                vals.append(q)
            if vals:
                chunks.append(vals)
        flat = [p for chunk in chunks for p in chunk]
        # 地黄条目含鲜地黄、生地黄两个规格，只取生地黄对应段落。
        if display_name == '生地黄':
            chosen = [x for x in flat if x.startswith('生地黄')]
            out[lab] = re.sub(r'^生地黄\s*', '', chosen[0]) if chosen else (flat[0] if flat else '')
        else:
            out[lab] = ' '.join(flat) if flat else ''
    nm = out['【性味与归经】']
    nature, meridian = nm, ''
    m = re.match(r'(.+?)。归(.+?)。?$', nm)
    if m:
        nature, meridian = m.group(1), m.group(2).rstrip('。')
    func = out['【功能与主治】']
    efficacy, indications = func, ''
    if '。用于' in func:
        efficacy, indications = func.split('。用于', 1)
        indications = '用于' + indications
    return {
        'origin': ps[0] if ps else '', 'nature': nature.rstrip('。'), 'meridian': meridian,
        'efficacy': efficacy.rstrip('。') + '。', 'indications': indications,
        'dose': out['【用法与用量】'], 'caution': out['【注意】']
    }


def clean_classic(text):
    if not text:
        return ''
    s = text.replace('\r', '\n')
    s = re.sub(r'\$u\{([^}]*)\}', r'\1', s)
    s = re.sub(r'\$q\{([^}]*)\}', r'\1', s)
    s = re.sub(r'\$[a-zA-Z]\{([^}]*)\}', r'\1', s)
    s = re.sub(r'^\s*\d+、', '', s)
    s = re.sub(r'\n{2,}', '\n', s)
    return s.strip()


def classic_for(name):
    candidates = []
    if name in H.CLASSIC_NAME:
        candidates.append(H.CLASSIC_NAME[name])
    candidates += aliases.get(name, [])
    candidates.append(name)
    for n in candidates:
        if n in ymap:
            return clean_classic(ymap[n])
    return ''


def fetch_all():
    need = [n for n in NAMES if n not in H.SPECIAL]
    result, errors = {}, []
    with ThreadPoolExecutor(max_workers=6) as ex:
        fs = {ex.submit(get_entry, n): n for n in need}
        done = 0
        for f in as_completed(fs):
            n = fs[f]
            try:
                result[n] = f.result()
            except Exception as e:
                errors.append((n, str(e)))
            done += 1
            if done % 20 == 0:
                print('fetched', done, '/', len(need), flush=True)
    if errors:
        raise RuntimeError(errors)
    return result


entries = fetch_all()
herbs = []
for idx, name in enumerate(NAMES):
    cat = cat_of[name]
    if name in H.SPECIAL:
        p = dict(H.SPECIAL[name])
        source_title = '高校《中药学》通行内容与经典文献整理'
        entry_id = None
        source_url = ''
        source_type = 'special'
    else:
        p = parse_entry(entries[name], name)
        source_title = entries[name]['title']
        entry_id = entries[name]['entryId']
        source_url = 'https://ydz.chp.org.cn/#/item?bookId=1&entryId=' + str(entry_id)
        source_type = 'pharmacopoeia'
    cautions = []
    if p.get('caution'):
        cautions.append(p['caution'])
    if name in H.EXTRA_CAUTION and H.EXTRA_CAUTION[name] not in cautions:
        cautions.append(H.EXTRA_CAUTION[name])
    risk = ('毒' in p.get('nature', '') or name in ['铅丹','人尿','裈灰','猪胆汁','瓜蒂','巴豆','雄黄','甘遂','京大戟','芫花','商陆','附子','水蛭','虻虫','常山','蜀漆'])
    herbs.append({
        'id': idx, 'name': name, 'cat': cat, 'aliases': aliases.get(name, []),
        'origin': p.get('origin', ''), 'nature': p.get('nature', ''), 'meridian': p.get('meridian', ''),
        'efficacy': p.get('efficacy', ''), 'indications': p.get('indications', ''),
        'dose': p.get('dose', ''), 'caution': '；'.join(dict.fromkeys([s.strip() for s in re.split(r'[；。]', '；'.join(cautions)) if s.strip()])) + ('。' if cautions else ''),
        'decoct': H.DECOCT.get(name, ''), 'study': H.SH_NOTES.get(name, ''),
        'classic': classic_for(name), 'fangs': fang_use.get(name, []),
        'sourceTitle': source_title, 'entryId': entry_id, 'sourceUrl': source_url,
        'sourceType': source_type, 'risk': risk, 'classicHerb': bool(fang_use.get(name, []))
    })

# 56 天：7 天总论 + 42 天分类 + 7 天辨析复习。
# 涌吐、攻毒、拔毒三类内容少且风险高，合并为两天集中学习。
days = []
for i, t in enumerate(H.THEORY):
    days.append({'d': len(days) + 1, 'week': 1, 'kind': 'theory', 'theory': t['id'], 'title': t['title'], 'herbs': []})
cat_groups = [[c] for c in H.CATEGORIES[:18]] + [H.CATEGORIES[18:20], [H.CATEGORIES[20]], [H.CATEGORIES[21]]]
assert len(cat_groups) == 21
for cs in cat_groups:
    ns = [n for c in cs for n in c['herbs']]
    mid = (len(ns) + 1) // 2
    group_title = cs[0]['name'] if len(cs) == 1 else '涌吐与外用高风险药'
    for part in range(2):
        take = ns[part * mid:(part + 1) * mid]
        days.append({'d': len(days) + 1, 'week': 2 + (len(days) - 7) // 7,
                     'kind': 'category', 'cat': cs[0]['id'], 'cats': [c['id'] for c in cs],
                     'title': group_title + ('（上）' if part == 0 else '（下）'), 'herbs': take})
assert len(days) == 49, len(days)
for i in range(7):
    cmp = H.COMPARISONS[i * 2:(i + 1) * 2]
    ns = []
    for x in cmp:
        ns += [x['a'], x['b']]
    days.append({'d': 50 + i, 'week': 8, 'kind': 'review', 'title': '类药辨析与复习 ' + str(i + 1),
                 'compare': [H.COMPARISONS.index(x) for x in cmp], 'herbs': ns})
assert len(days) == 56

out = {'herbs': herbs, 'herbCategories': H.CATEGORIES, 'herbTheory': H.THEORY,
       'herbComparisons': H.COMPARISONS, 'herbDays': days, 'herbQuiz': H.HERB_QUIZ,
       'herbAliases': H.ALIASES}
with open(BASE + '/build/herbs_built.json', 'w', encoding='utf-8') as fp:
    json.dump(out, fp, ensure_ascii=False, separators=(',', ':'))
print('herbs', len(herbs), 'classic herbs', sum(x['classicHerb'] for x in herbs), 'days', len(days))
print('official', sum(x['sourceType'] == 'pharmacopoeia' for x in herbs), 'special', sum(x['sourceType'] == 'special' for x in herbs))
print('classic texts', sum(bool(x['classic']) for x in herbs))
print('missing fields', [(x['name'], k) for x in herbs for k in ['nature','meridian','efficacy','dose'] if not x[k]][:30])
print('json bytes', os.path.getsize(BASE + '/build/herbs_built.json'))
