# -*- coding: utf-8 -*-
import os, re, json, time, threading, requests
from concurrent.futures import ThreadPoolExecutor, as_completed
from bs4 import BeautifulSoup

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = BASE + '/build/hu_cache'
os.makedirs(CACHE, exist_ok=True)
sitemap = requests.get('https://shanghan.cn/sitemap.xml', timeout=60).text
IDS = sorted(set(map(int, re.findall(r'https://shanghan\.cn/jiedu/(\d+)', sitemap))))


def fetch(i):
    path = f'{CACHE}/{i}.html'
    if os.path.exists(path) and os.path.getsize(path) > 10000:
        return open(path, encoding='utf-8').read()
    err = None
    for k in range(4):
        try:
            r = requests.get(f'https://shanghan.cn/jiedu/{i}', timeout=45, headers={'User-Agent': 'Mozilla/5.0'})
            r.raise_for_status()
            if '胡希恕解读' not in r.text:
                raise ValueError('no Hu section')
            tmp = f'{path}.tmp{threading.get_ident()}'
            open(tmp, 'w', encoding='utf-8').write(r.text)
            os.replace(tmp, path)
            time.sleep(.08)
            return r.text
        except Exception as e:
            err = e
            time.sleep(.8 * (k + 1))
    raise RuntimeError((i, str(err)))


def parse(i, html):
    s = BeautifulSoup(html, 'html.parser')
    h1 = s.find('h1')
    if not h1:
        return None
    title = h1.get_text(' ', strip=True)
    m = re.match(r'【(\d+)】', title)
    if not m:
        return None
    n = int(m.group(1))
    hh = next((x for x in s.find_all('h3') if x.get_text(' ', strip=True) == '胡希恕解读'), None)
    if not hh:
        return None
    content = hh.find_next_sibling('div', class_='text-gray-900')
    if not content:
        return None
    ps = [re.sub(r'\s+', ' ', p.get_text(' ', strip=True)).strip() for p in content.find_all('p')]
    ps = [p for p in ps if p]
    return {'id': n, 'entry': i, 'original': title, 'url': f'https://shanghan.cn/jiedu/{i}', 'paragraphs': ps}

out = []
with ThreadPoolExecutor(max_workers=5) as ex:
    fs = {ex.submit(fetch, i): i for i in IDS}
    for k, f in enumerate(as_completed(fs), 1):
        i = fs[f]
        try:
            p = parse(i, f.result())
            if p:
                out.append(p)
        except Exception as e:
            print('ERROR', i, e, flush=True)
        if k % 40 == 0:
            print('processed', k, '/', len(IDS), flush=True)
out.sort(key=lambda x: x['id'])
json.dump(out, open(BASE + '/build/hu_sources.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
nums = [x['id'] for x in out]
print('parsed', len(out), 'range', nums[:3], nums[-3:])
print('missing', sorted(set(range(1, 399)) - set(nums)))
print('duplicates', len(nums) - len(set(nums)))
print('empty', [x['id'] for x in out if not x['paragraphs']])
print('chars', sum(len(''.join(x['paragraphs'])) for x in out))
