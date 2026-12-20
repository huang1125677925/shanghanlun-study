#!/usr/bin/env python3
"""联网维护脚本：从刘渡舟《伤寒论诠解》公开整章页提取方药学习短节选。
日常构建不联网；生成的 build/formula_medicine_sources.json 已随仓库保存。
"""
import difflib
import json
import re
import time
from pathlib import Path

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
raw = (ROOT / 'app/www/data.js').read_text('utf-8')
D = json.loads(raw[raw.index('{'):raw.rindex('}') + 1])
ARTS = D['articles']
ART = {a['id']: a for a in ARTS}
FORMULAS = {f['name']: f for f in D['formulas']}
HERBS = {h['name']: h for h in D['herbs']}
CHAPTERS = [f'https://www.diancang.xyz/xuanxuewushu/20014/{n}.html' for n in range(364196, 364206)]
SYMPTOMS = [
    '往来寒热', '胸胁苦满', '默默不欲饮食', '心烦喜呕', '骨节疼痛', '项背强几几', '项背强',
    '汗自出', '自汗出', '不汗出', '无汗', '汗出', '发热恶寒', '发热', '恶寒', '恶风', '头痛',
    '身疼痛', '身疼', '腰痛', '身重', '身黄', '烦躁', '虚烦', '心烦', '烦渴', '口渴', '口苦',
    '咽干', '咽痛', '目眩', '喘咳', '咳喘', '喘', '咳', '干呕', '喜呕', '呕吐', '呕', '下利清谷',
    '下利', '自利', '便秘', '不大便', '小便不利', '心下痞硬', '心下痞', '心下悸', '心动悸',
    '胸满', '腹满', '腹痛', '少腹急结', '手足厥逆', '四肢厥逆', '厥逆', '脉浮紧', '脉浮缓',
    '脉微弱', '脉沉迟', '脉结代', '脉微细', '不得眠', '但欲寐', '少气', '气逆欲吐', '谵语',
    '郑声', '发黄', '衄血', '便血', '如狂', '发狂', '筋惕肉瞤', '脚挛急', '鼻鸣', '水逆',
    '消渴', '饥不欲食', '气上撞心', '心中疼热', '吐涎沫', '吐蛔', '咽干口苦', '阴头寒',
]
ALIAS = {
    '芍药': ['白芍'], '甘草': ['炙甘草', '炙草'], '麦门冬': ['麦冬'], '干地黄': ['生地', '生地黄'],
    '栝楼根': ['天花粉'], '栝蒌实': ['瓜蒌', '栝楼实'], '麻子仁': ['麻仁'], '鸡子黄': ['蛋黄'],
    '代赭': ['代赭石'], '附子': ['炮附子'], '生姜': ['姜'], '大枣': ['枣'], '半夏': ['夏'],
}
ROLE_OVERRIDES = {
    '麻黄汤': [
        {'name': '麻黄', 'role': '发汗散寒、开表闭，兼宣肺平喘。', 'symptoms': ['无汗', '喘'], 'basis': '刘渡舟方解归纳'},
        {'name': '桂枝', 'role': '通阳并助麻黄发散风寒。', 'symptoms': ['发热', '恶寒'], 'basis': '刘渡舟方解归纳'},
        {'name': '杏仁', 'role': '利肺平喘，与麻黄宣降相配。', 'symptoms': ['喘'], 'basis': '刘渡舟方解归纳'},
        {'name': '甘草', 'role': '和中护正，调和诸药。', 'symptoms': [], 'basis': '刘渡舟方解归纳'},
    ],
    '大青龙汤': [
        {'name': '麻黄', 'role': '倍用麻黄，配桂枝、生姜辛温发汗散寒，以启表闭。', 'symptoms': ['不汗出', '发热恶寒', '身疼痛'], 'basis': '刘渡舟方解归纳'},
        {'name': '石膏', 'role': '辛寒清热，配麻黄开阳郁，重点针对郁热烦躁。', 'symptoms': ['烦躁'], 'basis': '刘渡舟方解归纳'},
        {'name': '杏仁', 'role': '利肺气，配合麻黄宣降。', 'symptoms': ['喘'], 'basis': '刘渡舟方解归纳'},
        {'name': '甘草', 'role': '与大枣和中扶正、资助汗源；本方发汗力峻，须同时注意禁忌。', 'symptoms': [], 'basis': '刘渡舟方解归纳'},
    ],
    '新加汤': [
        {'name': '芍药', 'role': '重用芍药养营血，针对汗后营血不足之身疼痛。', 'symptoms': ['身疼痛', '身疼'], 'basis': '刘渡舟方解归纳'},
        {'name': '生姜', 'role': '重用生姜辛散外达，领药力走表而治身疼。', 'symptoms': ['身疼痛', '身疼'], 'basis': '刘渡舟方解归纳'},
        {'name': '人参', 'role': '补汗后之虚，益气生津养营。', 'symptoms': [], 'basis': '刘渡舟方解归纳'},
        {'name': '桂枝', 'role': '以桂枝汤为基础调和营卫。', 'symptoms': [], 'basis': '刘渡舟方解归纳'},
    ],
    '小柴胡汤': [
        {'name': '柴胡', 'role': '柴胡配黄芩，疏解少阳经邪、清泄胆腑邪热，条达气机。', 'symptoms': ['往来寒热', '胸胁苦满'], 'basis': '刘渡舟方解归纳'},
        {'name': '半夏', 'role': '半夏配生姜，和胃降逆、散饮祛痰，针对喜呕。', 'symptoms': ['喜呕', '呕'], 'basis': '刘渡舟方解归纳'},
        {'name': '人参', 'role': '人参、甘草、大枣相配，扶中益气。', 'symptoms': ['嘿嘿不欲饮食'], 'basis': '刘渡舟方解归纳'},
        {'name': '黄芩', 'role': '与柴胡相配，清泄少阳胆腑邪热。', 'symptoms': ['心烦'], 'basis': '刘渡舟方解归纳'},
    ],
}

def norm(s):
    return re.sub(r'[（(]\d+[）)]|[\s，。；：、“”‘’？！,.!?;:\-—·\[\]【】]', '', s).replace('鞕', '硬').replace('杏人', '杏仁').replace('荣', '营')

def sentences(text):
    return [x.strip() for x in re.split(r'(?<=[。！？；])', text) if x.strip()]

def clip(text, limit=420):
    text = text.strip()
    if len(text) <= limit:
        return text
    out = ''
    for s in sentences(text):
        if out and len(out) + len(s) > limit:
            break
        out += s
    return (out or text[:limit]).rstrip('，；、') + '……'

def symptoms(text):
    return [s for s in SYMPTOMS if s in text]

def names_for(herb):
    h = HERBS.get(herb, {})
    return list(dict.fromkeys([herb] + h.get('aliases', []) + ALIAS.get(herb, [])))

def contains_herb(text, herb):
    return any(n and n in text for n in names_for(herb))

def load_segments():
    segments = {}
    for url in CHAPTERS:
        response = requests.get(url, timeout=45)
        response.raise_for_status()
        response.encoding = 'utf-8'
        soup = BeautifulSoup(response.text, 'html.parser')
        paras = [p.get_text(' ', strip=True) for p in soup.select('#content p')]
        paras = [p for p in paras if p]
        heads = [(i, t) for i, t in enumerate(paras) if re.search(r'[（(]\d+[）)]\s*$', t) and len(norm(t)) >= 8]
        for k, (start, heading) in enumerate(heads):
            end = heads[k + 1][0] if k + 1 < len(heads) else len(paras)
            block = paras[start:end]
            target = norm(re.sub(r'[（(]\d+[）)]\s*$', '', heading))
            ranked = []
            for a in ARTS:
                original = norm(a['text'])
                prefix = original[:min(18, len(original))]
                exact_prefix = int(target.startswith(prefix) or original.startswith(target[:min(18, len(target))]))
                ratio = difflib.SequenceMatcher(None, target, original).ratio()
                ranked.append((exact_prefix, ratio, a['id']))
            ranked.sort(reverse=True)
            _, ratio, aid = ranked[0]
            if ratio > .48 and (aid not in segments or len(''.join(block)) > len(''.join(segments[aid]['paras']))):
                segments[aid] = {'paras': block, 'source': url, 'match': round(ratio, 3)}
        time.sleep(.1)
    return segments

def best_rationale(paras, formula):
    candidates = []
    for para in paras[1:]:
        if re.search(r'曾治|我院|病案|上.{1,3}味|以水', para):
            continue
        ss = sentences(para)
        for i, sentence in enumerate(ss):
            if formula not in sentence:
                continue
            score = 5 + 2 * len(symptoms(sentence)) + (4 if re.search(r'故用|故与|治宜|治当|治以|当用|宜与|主之|宜用|应用', sentence) else 0)
            score -= 5 if re.search(r'方中|君|臣|佐|使|组成|剂量|比例', sentence) else 0
            score -= 9 if re.search(r'现代|临床|前人|医案|《|功效|已被', sentence) else 0
            text = sentence
            if i and len(sentence) < 105:
                before = ss[i - 1]
                if symptoms(before) and len(before) + len(sentence) <= 240:
                    text = before + sentence
            candidates.append((score, -abs(len(text) - 150), text))
    if not candidates:
        return ''
    return clip(max(candidates, key=lambda x: (x[0], x[1]))[2], 250)

def best_note(paras, formula):
    herbs = [h['name'] for h in FORMULAS[formula]['herbs']]
    candidates = []
    for para in paras[1:]:
        if any(g != formula and para.startswith(g) for g in FORMULAS):
            continue
        herb_count = sum(contains_herb(para, h) for h in herbs)
        strong = re.search(r'方中|本方|君药|臣药|佐药|使药|为君|为臣|为佐|为使|佐|配伍|相伍|相配|主方|方用', para)
        if not strong:
            continue
        if herb_count < 2 and not (formula in para and strong):
            continue
        score = herb_count * 5 + (8 if formula in para else 0)
        score += 8 if re.search(r'方中|本方|君|臣|佐|使|配伍|相伍|相配', para) else 0
        score += min(6, len(symptoms(para)))
        score -= 15 if re.search(r'^\s*上.{1,3}味|以水|曾治|我院|病案', para) else 0
        score -= 9 if re.search(r'现代|临床|虚劳|男子|女子|加减化裁|医案', para) else 0
        other_formulas = [g for g in FORMULAS if g != formula and g in para and (g in formula or formula in g or para.startswith(g))]
        score -= min(30, 14 * len(other_formulas))
        score -= 8 if re.search(r'变方|衍化|加减衍化', para) and not para.startswith(formula) else 0
        score -= len(para) / 140
        candidates.append((score, para))
    if not candidates:
        return {'text': '', 'score': 0}
    score, text = max(candidates, key=lambda x: x[0])
    return {'text': text, 'score': round(score, 2)}

def herb_roles(paras, note, formula):
    result = []
    all_sentences = sentences(note)
    if not all_sentences:
        all_sentences = [s for p in paras[1:] for s in sentences(p) if formula in p or '方中' in p]
    for h in FORMULAS[formula]['herbs']:
        herb = h['name']
        candidates = []
        for sentence in all_sentences:
            if not contains_herb(sentence, herb):
                continue
            score = 2 * len(symptoms(sentence)) + (4 if re.search(r'发汗|解表|平喘|清热|利水|补益|温阳|散寒|调营|调卫|和胃|降逆|泻火|化痰|养阴|通阳|止疼|止痛|除烦|疏解|清泄|条达|扶中|益气|滋阴|养血|安神|化饮|祛痰|消痞|散结|缓急|温经|逐湿|祛风|解肌', sentence) else 0)
            score += 2 if re.search(r'以|能|可|主|助|配|佐|用', sentence) else 0
            score -= 9 if re.search(r'注意|比例|以免|禁忌|不可|现代|曾治|我院|病案|《|用量', sentence) else 0
            score -= 4 if sentence.startswith(formula) else 0
            score -= max(0, len(sentence) - 180) / 100
            candidates.append((score, sentence))
        if not candidates:
            continue
        text = clip(max(candidates, key=lambda x: x[0])[1], 180)
        result.append({'name': herb, 'role': text, 'symptoms': symptoms(text), 'basis': '刘渡舟方解节选'})
    return result

def main():
    segments = load_segments()
    rationale_overrides = {
        (12, '桂枝汤'): '太阳中风见发热、汗自出、恶风，核心在营卫不和，故用桂枝汤解肌祛风、调和营卫；药后啜热稀粥、温覆取微汗，也是在资助汗源。',
        (96, '小柴胡汤'): '伤寒五六日后见往来寒热、胸胁苦满、嘿嘿不欲饮食、心烦喜呕，反映邪入少阳、枢机不利，治宜小柴胡汤和解少阳。',
        (177, '炙甘草汤'): '本条以脉结代、心动悸为核心，从气血不足、阴阳失调、脉道失养理解，故用炙甘草汤滋阴养血、益气温阳、复脉定悸。',
        (303, '黄连阿胶汤'): '少阴病见心中烦、不得卧，从肾阴不足、心火偏亢理解，故用黄连阿胶汤滋阴降火、除烦安神。',
    }
    # 每方选用全书中质量最高的一段方解；用于其他条文时保留实际来源条号。
    library = {}
    for formula in FORMULAS:
        candidates = []
        for aid, seg in segments.items():
            if formula not in ART[aid]['text']:
                continue
            choice = best_note(seg['paras'], formula)
            if choice['text']:
                candidates.append((choice['score'], aid, choice['text'], seg['source']))
        if candidates:
            score, aid, text, source = max(candidates, key=lambda x: x[0])
            library[formula] = {
                'note': clip(text, 460), 'noteScore': score, 'noteArticle': aid, 'noteSource': source,
                'herbs': herb_roles(segments[aid]['paras'], text, formula),
            }
    output = {}
    for a in ARTS:
        # 只处理本条原文实际出现的方名，避免把“本方禁忌”误当作本条已开方。
        formulas = [f for f in a.get('fangs', []) if f in a['text'] and f in FORMULAS]
        if not formulas:
            continue
        seg = segments.get(a['id'], {'paras': [], 'source': 'https://www.diancang.xyz/xuanxuewushu/20014/'})
        item = {'source': seg['source'], 'sourceName': '刘渡舟《伤寒论诠解》·公开方解节选', 'formulas': {}}
        for formula in formulas:
            why = rationale_overrides.get((a['id'], formula)) or best_rationale(seg['paras'], formula)
            f = FORMULAS[formula]
            if not why:
                why = f"本条从“{f['zheng']}”理解用方；全方以{f['eff']}为学习纲要。"
            own = best_note(seg['paras'], formula)
            if own['text']:
                lib = {'note': clip(own['text'], 460), 'herbs': herb_roles(seg['paras'], own['text'], formula),
                       'noteArticle': a['id'], 'noteSource': seg['source']}
            else:
                lib = library.get(formula, {'note': '', 'herbs': [], 'noteArticle': a['id'], 'noteSource': seg['source']})
            if formula in ROLE_OVERRIDES:
                lib = dict(lib)
                lib['herbs'] = ROLE_OVERRIDES[formula]
            cautions = [s for s in sentences(a['text']) if re.search(r'不可|禁|慎|勿|常须识此', s)]
            item['formulas'][formula] = {
                'why': clip(why, 250), 'note': lib['note'], 'herbs': lib['herbs'],
                'noteArticle': lib['noteArticle'], 'noteSource': lib['noteSource'],
                'caution': clip(''.join(cautions), 150) if cautions else '',
                'sourceType': '刘渡舟方解' if lib['note'] else '方证与药性学习归纳',
            }
        output[str(a['id'])] = item
    dest = ROOT / 'build/formula_medicine_sources.json'
    dest.write_text(json.dumps(output, ensure_ascii=False, indent=2) + '\n', 'utf-8')
    notes = sum(bool(x['note']) for item in output.values() for x in item['formulas'].values())
    refs = sum(len(item['formulas']) for item in output.values())
    roles = sum(len(x['herbs']) for item in output.values() for x in item['formulas'].values())
    linked = sum(bool(h['symptoms']) for item in output.values() for x in item['formulas'].values() for h in x['herbs'])
    print('formula library', len(library), 'of', len(FORMULAS))
    print('articles', len(output), 'formula references', refs, 'with public notes', notes)
    print('herb roles', roles, 'explicit herb-symptom links', linked)
    print('written', dest)

if __name__ == '__main__':
    main()
