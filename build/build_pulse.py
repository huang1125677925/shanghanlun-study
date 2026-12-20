#!/usr/bin/env python3
"""Generate the offline pulse-diagnosis dataset from the maintained JSON source.

Pulse-to-article links are derived from the literal context around each 脉 in the
398 source articles. This keeps every article card and every pulse card on the
same result: a compound such as 脉浮紧 yields both 浮 and 紧, while 短气,
经脉动惕, textual variants and negated descriptors are not counted.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[1]
source = json.loads((ROOT / 'build/pulse_sources.json').read_text())
text = (ROOT / 'app/www/data.js').read_text()
match = re.search(r'window\.DATA\s*=\s*(\{.*\});\s*$', text, re.S)
if not match:
    raise SystemExit('cannot parse app/www/data.js')
data = json.loads(match.group(1))
ids = {int(a['id']) for a in data['articles']}
pulses = source['pulses']
pids = [p['id'] for p in pulses]
if len(pulses) != 28 or len(set(pids)) != 28:
    raise SystemExit(f'expected 28 unique pulses, got {len(pulses)}')
if len(set(pids) - {x for c in source['categories'] for x in c['pulses']}):
    raise SystemExit('pulse omitted from categories')
for p in pulses:
    if not all(p.get(k) for k in ('name', 'feature', 'main', 'mechanism', 'skill')):
        raise SystemExit(f'incomplete pulse: {p["id"]}')
    bad = set(p.get('compare', [])) - set(pids)
    if bad:
        raise SystemExit(f'bad comparison IDs for {p["id"]}: {bad}')
for group in ('methods', 'compares', 'compounds', 'six'):
    for item in source[group]:
        bad = set(item.get('arts', [])) - ids
        if bad:
            raise SystemExit(f'bad article IDs in {group}: {bad}')
for c in source['compares'] + source['compounds'] + source['six']:
    bad = set(c.get('pulses', [])) - set(pids)
    if bad:
        raise SystemExit(f'bad pulse link: {bad}')

# ---- literal-context pulse mention recognition ----
CHAR_ID = {
    '浮': 'fu', '沉': 'chen', '迟': 'chi', '数': 'shu', '缓': 'huan', '紧': 'jin',
    '弦': 'xian', '滑': 'hua', '涩': 'se', '细': 'xi', '微': 'wei', '弱': 'ruo',
    '虚': 'xu', '实': 'shi', '洪': 'hong', '结': 'jie', '促': 'cu', '代': 'dai',
    '芤': 'kou', '革': 'ge', '濡': 'ru', '散': 'san', '牢': 'lao', '伏': 'v', '动': 'dong',
    '短': 'duan', '长': 'chang', '疾': 'ji',
}
assert set(CHAR_ID.values()) == set(pids)
PULSE_CHARS = ''.join(CHAR_ID)
# Modifiers that can sit between 脉 and a pulse descriptor, or between descriptors.
MODIFIERS = set('而当又亦仍尚更俱甚但若乍暴续反兼虽见')
# Position / laterality markers: 脉阳微阴浮, 寸脉浮, 关脉小细沉紧, 关上浮.
POSITIONS = set('阴阳寸关尺部上')
# Non-28 descriptors that can co-occur with a pulse descriptor (急紧、小细沉紧、浮大).
OTHER_DESCRIPTORS = set('大小急坚软硬静停和平绝还解')


def clean_for_recognition(text_value):
    """Drop editorial parentheses and 一作… variant notes before parsing."""
    t = re.sub(r'（[^）]*）|\([^)]*\)', '', text_value)
    t = re.sub(r'一作[^，。；]*', '', t)
    return t


def extract_pulse_mentions(text_value):
    """Return pulse IDs explicitly mentioned in literal pulse context, in order."""
    t = clean_for_recognition(text_value)
    found = []

    def add(ch):
        pid = CHAR_ID.get(ch)
        if pid and pid not in found:
            found.append(pid)

    # Explicit definitions: 名曰结 / 名曰代. Two-character disease names do not match.
    for m in re.finditer(r'名曰([^\s，。；、者]{1,3})', t):
        if len(m.group(1)) == 1:
            add(m.group(1))

    # Pre-nominal descriptions: 微数之脉.
    for m in re.finditer(r'([%s]{1,4})之脉' % PULSE_CHARS, t):
        for ch in m.group(1):
            add(ch)

    # Post-nominal descriptions immediately after 脉.
    for m in re.finditer('脉', t):
        i = m.start()
        if i > 0 and t[i - 1] in '经血':
            continue
        tail = t[i + 1:]
        # 脉来动而中止 / 脉按之来缓 describe rhythm or definition; named definitions
        # above decide 结/代, avoiding a false 动脉 from the verb “动”.
        if tail.startswith('来') or tail.startswith('按之来'):
            continue
        negated = False
        j = 0
        while j < len(tail):
            ch = tail[j]
            if ch in '不无非':
                negated = True
                j += 1
                continue
            if ch == '而':
                negated = False
                j += 1
                continue
            if ch in MODIFIERS or ch in POSITIONS:
                j += 1
                continue
            if ch in CHAR_ID:
                if not negated:
                    add(ch)
                j += 1
                continue
            if ch in OTHER_DESCRIPTORS:
                j += 1
                continue
            break

    # Subsequent elliptical clauses: 脉弦者生，涩者死，微者… / 脉数…，设复紧.
    for sentence in re.split(r'[。；;]', t):
        if '脉' not in sentence:
            continue
        for clause in sentence.split('，'):
            c = clause.strip()
            m = re.match(r'^(?:而|但|若|又|反|设复|复)?([%s]{1,2})者' % PULSE_CHARS, c)
            if m:
                for ch in m.group(1):
                    add(ch)
            m = re.match(r'^设复([%s])' % PULSE_CHARS, c)
            if m:
                add(m.group(1))
            # 尺中迟者 / 尺中自涩者: pulse-position phrase without an explicit 脉.
            m = re.match(r'^(?:假令|设令)?(?:寸|关|尺)(?:中|上|部)?(?:自|反|亦|当)?([%s]{1,3})者' % PULSE_CHARS, c)
            if m:
                for ch in m.group(1):
                    add(ch)
        # 动数变迟: a pulse descriptor changes to another.
        for m in re.finditer(r'变([%s])' % PULSE_CHARS, sentence):
            add(m.group(1))
    return found


# Remove the obsolete per-pulse hand lists from the source schema on every run.
for p in pulses:
    p.pop('arts', None)

article_pulses = {}
for article in data['articles']:
    aid = int(article['id'])
    if '脉' in article['text']:
        mentions = extract_pulse_mentions(article['text'])
        if mentions:
            assert set(mentions) <= set(pids)
            assert aid in ids
            article_pulses[str(aid)] = mentions
for p in pulses:
    p['arts'] = sorted(int(aid) for aid, mention_ids in article_pulses.items() if p['id'] in mention_ids)

source['articleIds'] = [int(a['id']) for a in data['articles'] if '脉' in a['text']]
if len(source['articleIds']) != 150:
    raise SystemExit(f'unexpected pulse article count: {len(source["articleIds"])}')
source['articlePulses'] = article_pulses
out = '/* Generated by build/build_pulse.py; edit build/pulse_sources.json. */\n'
out += 'window.PULSE_DATA = ' + json.dumps(source, ensure_ascii=False, separators=(',', ':')) + ';\n'
(ROOT / 'app/www/pulse_data.js').write_text(out)
(ROOT / 'android/assets/www/pulse_data.js').write_text(out)
print(f'generated pulse_data.js: {len(pulses)} pulses, {len(source["methods"])} methods, '
      f'{len(source["compares"])} comparisons, {len(source["compounds"])} compounds, '
      f'{len(source["articleIds"])} pulse articles, {len(article_pulses)} with named pulses')