#!/usr/bin/env python3
"""《伤寒论》条文治法学习分类与简明总结。仅作经典学习归纳。"""
import re

METHODS = {
    'han': {'name': '汗法 · 解表', 'short': '解表', 'color': '#a66b2d', 'desc': '以解肌、发汗、解表等法疏散表邪；重点辨表虚表实、津液与禁汗条件。'},
    'tu': {'name': '吐法 · 涌吐', 'short': '涌吐', 'color': '#8a6545', 'desc': '针对痰涎、宿食等有形实邪壅滞上脘的治法；须严格结合原文禁忌理解。'},
    'xia': {'name': '下法 · 攻下', 'short': '攻下', 'color': '#98483b', 'desc': '包括泻热通便、峻下热结、攻逐水饮与逐瘀等；重点辨燥实、水结、瘀热及正气承受。'},
    'he': {'name': '和法 · 和解', 'short': '和解', 'color': '#55715d', 'desc': '和解少阳、调和营卫、寒热并调或疏肝理脾，处理枢机不利与寒热错杂等证。'},
    'wen': {'name': '温法 · 温阳', 'short': '温阳', 'color': '#9b4e37', 'desc': '温中散寒、温经扶阳或回阳救逆；重点辨里寒、阳虚与阴寒内盛的程度。'},
    'qing': {'name': '清法 · 清热', 'short': '清热', 'color': '#41726c', 'desc': '清热生津、清宣郁热、清热解毒或凉血止利；需辨无形郁热、气分热与湿热等。'},
    'xiao': {'name': '消法 · 散结', 'short': '消散', 'color': '#79604c', 'desc': '行气消痞、化痰散结、消满散滞等，针对痞、结、痰、滞等有形或无形壅滞。'},
    'bu': {'name': '补法 · 扶正', 'short': '扶正', 'color': '#6d7b48', 'desc': '益气、养血、滋阴、复脉或温中补虚；重视汗吐下后正虚与阴阳气血不足。'},
    'li': {'name': '利法 · 利水', 'short': '利水', 'color': '#477b88', 'desc': '化气行水、温阳利水、清热利湿等，围绕水饮、水气、湿热的停聚部位与兼证辨治。'},
    'se': {'name': '涩法 · 固脱', 'short': '固涩', 'color': '#7f6658', 'desc': '涩肠止利、固脱等，用于滑脱不禁等证；仍须辨寒热虚实，不可见利即涩。'},
    'external': {'name': '针灸 · 外治', 'short': '外治', 'color': '#67558b', 'desc': '条文明确提出针刺、艾灸等外治思路；仅作经典治法学习，不据此自行操作。'},
    'rule': {'name': '治禁 · 调护', 'short': '治禁', 'color': '#79558d', 'desc': '讨论可不可、先后缓急、误治禁忌、将息与饮食调护，是正确立法用方的前提。'},
    'none': {'name': '辨证 · 未立法', 'short': '未立法', 'color': '#6f746d', 'desc': '以提纲、脉证、传变或预后为主，原文未给出具体治法；不强行补充方药。'},
}

GROUP_MAP = {
    'guizhi': 'han', 'mahuang': 'han', 'gegen': 'han',
    'baihu': 'qing', 'zhizi': 'qing', 'chaihu': 'he', 'xiexin': 'he',
    'chengqi': 'xia', 'wenyang': 'wen', 'shuiyin': 'li', 'ziyin': 'bu',
    'xianxiong': 'xia', 'zafang': 'xiao', 'jueyin': 'he', 'liyan': 'qing',
}
FORMULA_MAP = {
    '瓜蒂散': 'tu', '赤石脂禹余粮汤': 'se', '桃花汤': 'se',
    '禹余粮丸': 'rule', '烧裈散': 'rule',
    '小陷胸汤': 'xiao', '文蛤散': 'xiao', '牡蛎泽泻散': 'li',
    '桂枝去桂加茯苓白术汤': 'li', '桂枝加芍药汤': 'he', '桂枝加大黄汤': 'xia',
    '桂枝附子汤': 'wen', '去桂加白术汤': 'wen', '甘草附子汤': 'wen',
    '新加汤': 'bu', '小建中汤': 'bu', '炙甘草汤': 'bu', '猪肤汤': 'bu',
    '半夏散及汤': 'xiao', '附子汤': 'wen', '真武汤': 'li',
    '茵陈蒿汤': 'li', '栀子檗皮汤': 'li', '麻黄连轺赤小豆汤': 'li',
    '白头翁汤': 'qing', '当归四逆汤': 'wen', '当归四逆加吴茱萸生姜汤': 'wen',
    '通脉四逆汤': 'wen', '通脉四逆加猪胆汁汤': 'wen',
    '四逆加人参汤': 'wen', '大柴胡汤': 'he', '柴胡加芒硝汤': 'he',
    '桂枝甘草汤': 'wen', '桂枝加附子汤': 'wen', '桂枝去芍药加附子汤': 'wen',
    '桂枝去芍药加蜀漆牡蛎龙骨救逆汤': 'wen', '桂枝加桂汤': 'wen',
    '桂枝甘草龙骨牡蛎汤': 'wen', '甘草干姜汤': 'wen',
    '芍药甘草汤': 'bu', '芍药甘草附子汤': 'bu',
}
POSITIVE_RULES = [
    ('external', r'当刺|可刺|宜刺|刺期门|当灸|可灸|(?<!反)灸之'),
    ('han', r'当发汗|可发汗|可小发汗|宜发汗|当解外|宜解外|急当救表|先解其外|当先解表'),
    ('tu', r'当吐之|可吐之|宜吐之'),
    ('xia', r'当下之|可下之|宜下之|急下之|当急下|厥应下之|然后复下之'),
    ('wen', r'当温之|可温之|宜温之|急温之|当救里|急当救里|宜服四逆辈|当温其上'),
    ('qing', r'当清之|可清之|宜清之'), ('he', r'当和之|可和之|宜和之'),
    ('bu', r'当补之|可补之|宜补之'), ('li', r'当利小便|宜利小便|当利水|宜利水'),
    ('xiao', r'当消之|可消之|宜消之'),
]
OVERRIDES = {
    12: {'primary': 'han', 'categories': ['han', 'he'], 'summary': '太阳中风见发热、汗出、恶风、脉浮缓，治以解肌发表、调和营卫，用桂枝汤；不是见发热便一概发汗。'},
    16: {'primary': 'rule', 'categories': ['rule'], 'summary': '本条强调坏病不可固守原方，应“观其脉证，知犯何逆，以法治之”；治法随误治后的实际脉证重新确定。'},
    35: {'primary': 'han', 'categories': ['han'], 'summary': '太阳伤寒见无汗、身疼、恶风而喘等表实证，治以发汗解表、宣肺平喘，用麻黄汤；表实无汗是重要辨别点。'},
    38: {'primary': 'han', 'categories': ['han', 'qing', 'rule'], 'summary': '外寒束表、里有郁热，见不汗出而烦躁，治以发汗解表、兼清里热，用大青龙汤；脉微弱、汗出恶风者不可服。'},
    48: {'primary': 'rule', 'categories': ['rule', 'han', 'external'], 'summary': '二阳并病须先辨太阳证是否已罢：太阳未罢不可下；表郁未解可小发汗，阳气怫郁在表又提出解之、熏之。重点在辨病势与治法次序。'},
    62: {'primary': 'bu', 'categories': ['bu', 'he'], 'summary': '汗后营血不足、身疼痛、脉沉迟，治以益气和营、缓急止痛，用新加汤；重点是汗后正虚，不再单纯峻汗。'},
    90: {'primary': 'rule', 'categories': ['rule', 'han', 'xia'], 'summary': '本条辨汗下先后：本应发汗而反先下为逆；应先下而反发汗也为逆。治法不在固定汗或下，而在依表里缓急确定先后。'},
    93: {'primary': 'rule', 'categories': ['rule', 'han', 'xia'], 'summary': '本条从误下复汗后的表里俱虚辨治：汗出表和而里未和时，再依法复下；重点在观察病势与先后次序，不连续机械攻治。'},
    91: {'primary': 'rule', 'categories': ['rule', 'wen', 'han'], 'summary': '误下后里阳虚、下利清谷，先温里救逆；里和而表未解时再解表。体现先里后表、缓急有序，不是见表证便先发汗。'},
    96: {'primary': 'he', 'categories': ['he'], 'summary': '邪入少阳、枢机不利，见往来寒热、胸胁苦满、心烦喜呕等，治以和解少阳，用小柴胡汤；不以汗、吐、下代替和解法。'},
    177: {'primary': 'bu', 'categories': ['bu'], 'summary': '阴血阳气不足、脉结代而心动悸，治以滋阴养血、益气复脉，用炙甘草汤；补养与通阳复脉相配。'},
    264: {'primary': 'rule', 'categories': ['rule'], 'summary': '本条明确少阳病不可发汗；少阳枢机不利应以和解为正治，汗法易伤津动火，须结合少阳治禁理解。'},
    303: {'primary': 'bu', 'categories': ['bu', 'qing'], 'summary': '少阴阴虚有热、心中烦而不得卧，治以滋阴降火、交通心肾，用黄连阿胶汤；清热与养阴并用。'},
    398: {'primary': 'rule', 'categories': ['rule'], 'summary': '本条以“损谷则愈”总结瘥后调护：胃气尚弱时节制饮食，使脾胃渐复，不另补方药。'},
}

def unique(items):
    return list(dict.fromkeys(x for x in items if x))

def formula_method(f):
    return FORMULA_MAP.get(f['name'], GROUP_MAP.get(f.get('group'), 'none'))

def no_formula_methods(text):
    clauses = re.split(r'[。；，]', text)
    positive = '。'.join(c for c in clauses if not re.search(r'不可(?!治)|禁|勿|不[可宜]以', c))
    methods = [key for key, pattern in POSITIVE_RULES if re.search(pattern, positive)]
    if re.search(r'不可(?!治)|禁|勿|将息|损谷|知犯何逆|若被|以医|医.*(?:汗|吐|下)|反灸|火劫|烧针|温针|此为逆|小逆|复发汗|复下之|反下之|若下之|虽下之', text):
        methods.append('rule')
    return unique(methods)

def article_rule_clauses(text):
    hits = re.findall(r'慎?不可(?!治)[^，。；]{0,8}|勿[^，。；]{0,8}|宜以汗解之|当解之熏之|可小发汗|知犯何逆|损谷则愈|当温之|急当救里', text)
    return '、'.join(unique(hits))[:70]

def build_therapies(D, article_types=None):
    formulas = {f['name']: f for f in D['formulas']}
    result = {}
    for a in D['articles']:
        aid, text = a['id'], a['text']
        fs = [formulas[name] for name in a.get('fangs', []) if name in formulas]
        cats = unique([formula_method(f) for f in fs if formula_method(f) != 'none'])
        if not fs:
            cats = no_formula_methods(text)
            main_type = (article_types or {}).get(str(aid), {}).get('primary')
            if not cats and main_type == 'mistreat':
                cats = ['rule']
        if re.search(r'不可(?!治)|禁|勿|将息|损谷', text) and 'rule' not in cats:
            cats.append('rule')
        if not cats:
            cats = ['none']
        item = {'primary': cats[0], 'categories': cats, 'basis': '原文与方剂功效学习归纳' if fs else '原文治则学习归纳'}
        if fs:
            effs = unique([f.get('eff', '') for f in fs if f.get('eff') and f.get('eff') != '原方已佚'])
            targets = unique([f.get('zheng', '') for f in fs if f.get('zheng')])
            names = [f['name'] for f in fs]
            if any(f.get('eff') == '原方已佚' for f in fs) and not effs:
                item['summary'] = '原文提及' + '、'.join(names) + '，但方已佚；本条只保留原文所提示的治则线索，不据残文补拟方药。'
                item['basis'] = '原文学习提示 · 方已佚'
            else:
                target = targets[0] if targets else '本条所述脉证'
                eff = '；'.join(effs[:3])
                item['summary'] = '针对' + target + '，以' + eff + '为法，用' + '、'.join(names) + '。'
                if len(fs) > 1:
                    item['summary'] = '本条按证候层次选用' + '、'.join(names) + '；相应治法为' + eff + '，须辨各方证的主次与先后。'
                if re.search(r'不可(?!治)|禁|勿|将息|损谷', text):
                    item['summary'] += '同时注意原文治禁与调护要求。'
        elif cats == ['none']:
            item['summary'] = '本条重在提纲、脉证、传变或预后判断，原文未给出具体方药治法；先明辨证与治禁，再到相关方证条文中学习治疗。'
        elif cats[0] == 'external':
            item['summary'] = '本条明确提出针刺或艾灸等外治思路，需结合原文脉证与病位理解；仅作经典治法学习，不据此自行操作。'
        elif cats[0] == 'rule':
            main_type = (article_types or {}).get(str(aid), {}).get('primary')
            if main_type == 'mistreat':
                item['summary'] = '本条重在辨析误治、变证及其禁忌；原文未给出明确救治方时，不补拟治法，应“知犯何逆”，按当前脉证另择相应条文。'
            else:
                rule = article_rule_clauses(text)
                if not rule and re.search(r'若被|以医|医.*(?:汗|吐|下)|反灸|火劫|烧针|温针|复发汗|复下之|反下之|若下之|虽下之', text):
                    item['summary'] = '本条重在识别误治、误治后的变证与禁忌；不把已发生的汗、吐、下、火法当作推荐治法，应按当前脉证另择救治条文。'
                else:
                    item['summary'] = '本条以治则、禁忌或调护为主：' + (rule or '先辨可不可、先后与体质') + '。重点是正确把握立法条件，不另补方药。'
        else:
            item['summary'] = '本条提出' + '、'.join(METHODS[x]['short'] for x in cats) + '的治疗方向，但未列具体方名；应结合上下文及相关方证条文理解。'
        if aid in OVERRIDES:
            item.update(OVERRIDES[aid])
        result[str(aid)] = item
    return METHODS, result
