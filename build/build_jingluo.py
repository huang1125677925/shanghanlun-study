#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build app/www/jingluo_data.js from build/jingluo_sources.json (offline data pack)."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'build', 'jingluo_sources.json')
OUT = os.path.join(ROOT, 'app', 'www', 'jingluo_data.js')
ANDROID_OUT = os.path.join(ROOT, 'android', 'assets', 'www', 'jingluo_model.js')

S = json.load(open(SRC, encoding='utf-8'))
for p in S['points']:
    if p['code'] == 'SP16' and len(p['pinyin']) < 4:
        p['pinyin'] = 'Fù’āi'
    if p['code'] == 'GV24+':
        p['dcMain'] = '治小儿惊风。'

META = [
    ('LU','手太阴肺经','肺经','手三阴','金','寅时 03–05','LI','大肠经','LI','手阳明大肠经','#c55a48','肺司呼吸、主气，外合皮毛；经脉起于胸中，行上肢内侧前缘，止于拇指。'),
    ('LI','手阳明大肠经','大肠经','手三阳','金','卯时 05–07','LU','肺经','ST','足阳明胃经','#d58b3b','大肠传导糟粕；经脉起于食指，行上肢外侧前缘，上肩入面，止于鼻旁。'),
    ('ST','足阳明胃经','胃经','足三阳','土','辰时 07–09','SP','脾经','SP','足太阴脾经','#c0993e','胃主受纳腐熟水谷；经脉起于鼻旁，下行胸腹，循下肢外侧前缘至第二趾。'),
    ('SP','足太阴脾经','脾经','足三阴','土','巳时 09–11','ST','胃经','HT','手少阴心经','#a67a45','脾主运化、统血；经脉起于大趾，循下肢内侧前缘上行至胸胁。'),
    ('HT','手少阴心经','心经','手三阴','火','午时 11–13','SI','小肠经','SI','手太阳小肠经','#b5493c','心主血脉、藏神；经脉起于心中，循上肢内侧后缘，止于小指。'),
    ('SI','手太阳小肠经','小肠经','手三阳','火','未时 13–15','HT','心经','BL','足太阳膀胱经','#be6c47','小肠受盛化物、泌别清浊；经脉起于小指，循上肢外侧后缘，绕肩胛入耳。'),
    ('BL','足太阳膀胱经','膀胱经','足三阳','水','申时 15–17','KI','肾经','KI','足少阴肾经','#426d8e','膀胱主贮尿排尿，背俞集中；经脉起于内眼角，上头下项，夹脊下行至小趾。'),
    ('KI','足少阴肾经','肾经','足三阴','水','酉时 17–19','BL','膀胱经','PC','手厥阴心包经','#3c5f79','肾藏精、主水；经脉起于小趾，循足心、下肢内侧后缘上行至胸。'),
    ('PC','手厥阴心包经','心包经','手三阴','相火','戌时 19–21','TE','三焦经','TE','手少阳三焦经','#a94e62','心包为心之外卫；经脉起于胸中，循上肢内侧中线，止于中指。'),
    ('TE','手少阳三焦经','三焦经','手三阳','相火','亥时 21–23','PC','心包经','GB','足少阳胆经','#8d5c85','三焦通行元气、运行水液；经脉起于无名指，循上肢外侧中线，绕耳至眉梢。'),
    ('GB','足少阳胆经','胆经','足三阳','木','子时 23–01','LR','肝经','LR','足厥阴肝经','#4f8a69','胆主决断、贮藏胆汁；经脉起于外眼角，循头侧、胁肋、下肢外侧至第四趾。'),
    ('LR','足厥阴肝经','肝经','足三阴','木','丑时 01–03','GB','胆经','LU','手太阴肺经','#4f7c58','肝主疏泄、藏血；经脉起于大趾，循下肢内侧上行，环阴器，布胁肋。'),
    ('GV','督脉','督脉','督脉','—','—','CV','任脉','CV','任脉','#9b3a45','“阳脉之海”，行于背正中线，总督一身之阳；与脑、脊髓关系密切。'),
    ('CV','任脉','任脉','任脉','—','—','GV','督脉','GV','督脉','#8f5a48','“阴脉之海”，行于腹正中线，总任一身之阴；与妊娠、生殖密切相关。'),
]
NAME = S['meridianNames']
ROUTE_EXTRA = {
    'GV': '脉起下极之腧，并于脊里，上至风府，入脑上巅，循额至鼻柱，属阳脉之海。',
    'CV': '脉起中极之下，以上毛际，循腹里，上关元，至喉咙，属阴脉之海。',
}
CHANNEL_EXTRA = {
    'GV': '督脉者，总督诸阳，行于背正中，入络于脑。其病候多见于脊强、头痛、癫疾等；学习时宜与足太阳膀胱经背部循行互参。',
    'CV': '任脉者，总任诸阴，行于腹正中，上至咽喉。其病候多与胸腹、咽喉及生殖泌尿相关；学习时宜与足少阴肾经、足阳明胃经腹部经穴互参。',
}
meridians = []
for (mid,name,short,cat,element,hour,pair,pshort,nxt,nname,color,clue) in META:
    is_extra = mid in ('GV','CV')
    route = ROUTE_EXTRA[mid] if is_extra else (S['xuegePref'].get(name) or '').strip()
    channel = CHANNEL_EXTRA[mid] if is_extra else (S['channels'].get(mid) or '')
    if not is_extra and len(route) > 170:
        route = route[:168].rstrip('，。；') + '……'
    meridians.append({
        'id':mid,'name':name,'short':short,'cat':cat,'catGroup':('extra' if is_extra else 'regular'),
        'element':element,'hour':hour,'pair':pair,'pairName':pshort,'next':nxt,'nextName':nname,
        'color':color,'clue':clue,'route':route,'channel':channel,'xuege':S['xuege'].get(name,'')
    })
assert len(meridians) == 14

# ---- special-point tags ----
TAGS = {p['code']: [] for p in S['points']}
def tag(code, *labels):
    for x in labels:
        if x not in TAGS[code]:
            TAGS[code].append(x)

SHU = {
 'LU': ['LU11','LU10','LU9','LU8','LU5'],
 'LI': ['LI1','LI2','LI3','LI4','LI5','LI11'],
 'ST': ['ST45','ST44','ST43','ST42','ST41','ST36'],
 'SP': ['SP1','SP2','SP3','SP5','SP9'],
 'HT': ['HT9','HT8','HT7','HT4','HT3'],
 'SI': ['SI1','SI2','SI3','SI4','SI5','SI8'],
 'BL': ['BL67','BL66','BL65','BL64','BL60','BL40'],
 'KI': ['KI1','KI2','KI3','KI7','KI10'],
 'PC': ['PC9','PC8','PC7','PC5','PC3'],
 'TE': ['TE1','TE2','TE3','TE4','TE6','TE10'],
 'GB': ['GB44','GB43','GB41','GB40','GB38','GB34'],
 'LR': ['LR1','LR2','LR3','LR4','LR8'],
}
YIN = {'LU','SP','HT','KI','PC','LR'}
for mid, codes in SHU.items():
    names = ['井','荥','输','经','合']
    els = ['木','火','土','金','水'] if mid in YIN else ['金','水','木','火','土']
    for i, code in enumerate(codes[:5]):
        tag(code, '五输·%s（%s）' % (names[i], els[i]))
    if mid in YIN:
        tag(codes[2], '原穴（以输为原）')
    else:
        tag(codes[3], '原穴')

LUO = {'LU7':'列缺','LI6':'偏历','ST40':'丰隆','SP4':'公孙','HT5':'通里','SI7':'支正','BL58':'飞扬',
       'KI4':'大钟','PC6':'内关','TE5':'外关','GB37':'光明','LR5':'蠡沟','GV1':'长强','CV15':'鸠尾'}
for c in LUO: tag(c, '络穴')
tag('SP21', '脾之大络')
XI = ['LU6','LI7','ST34','SP8','HT6','SI6','BL63','KI5','PC4','TE7','GB36','LR6','GV3','CV6','GB34','KI9']
for c in XI: tag(c, '郄穴')
MU = ['LU1','ST25','CV12','LR13','CV14','CV4','CV3','GB25','CV17','CV5','GB24','LR14']
# 十二募穴（肺中府、大肠天枢、胃中脘、脾章门、心巨阙、小肠关元、膀胱中极、肾京门、心包膻中、三焦石门、胆日月、肝期门）
for c in MU:
    tag(c, '募穴')
BACK = ['BL13','BL25','BL27','BL20','BL15','BL19','BL23','BL28','BL14','BL22','BL18','BL16']
for c in BACK: tag(c, '背俞穴')
for c in ['ST36','ST39','ST37','BL40','BL39','GB34']: tag(c, '下合穴')
HUI = {'CV17':'八会穴·气会','GB34':'八会穴·筋会','LR13':'八会穴·脏会','LU9':'八会穴·脉会','BL17':'八会穴·血会','CV12':'八会穴·腑会','GB39':'八会穴·髓会','BL11':'八会穴·骨会'}
for c,l in HUI.items():
    if c in TAGS: tag(c,l)
CONF = {'SP4':'冲脉','PC6':'阴维脉','GB41':'带脉','TE5':'阳维脉','SI3':'督脉','BL62':'阳跷脉','LU7':'任脉','KI6':'阴跷脉'}
for c,v in CONF.items(): tag(c, '八脉交会（通%s）' % v)
for c in ['ST36','BL40','LU7','LI4']: tag(c, '四总穴')
for c in ['ST36','ST44','LI11','LI4','BL40','BL57','LR3','BL60','GB30','GB34','HT5','LU7']:
    tag(c, '天星十二穴')

# ---- risk tags ----
RISK = {
 'eye': {'BL1','BL2','ST1','ST2','GB1','TE23'},
 'neck': {'ST9','ST10','ST11','LI17','LI18','CV22','CV23','GV15','GV16','SI16','SI17','TE16'},
 'chest': set(['LU1','LU2','HT1','PC1','GB22','GB21','SI14','SI15','TE15','ST12','ST17','ST18']) |
          {'ST%d'%i for i in range(12,19)} | {'SP%d'%i for i in range(17,21)} |
          {'KI%d'%i for i in range(22,28)} | {'CV%d'%i for i in range(16,23)} |
          {'BL%d'%i for i in range(11,29)},
 'perineal': {'CV1','GV1','ST30','LR12'},
 'preg': {'LI4','SP6','BL60','BL67','GB21','ST12','BL31','BL32','BL33','BL34','CV4','CV5','LR12'},
 'infant': {'GV22'},
}
RISK_TEXT = {
 'eye':'眼周邻近眼球，禁止自行针刺或挤压眼球。',
 'neck':'颈前邻近气管与大血管，禁止自行针刺。',
 'chest':'胸背部邻近胸膜与肺，针刺有气胸风险，严禁自行操作。',
 'perineal':'会阴或腹股沟邻近重要血管及器官，禁止自行针刺。',
 'preg':'孕期慎用或禁用，须由专业医师评估。',
 'infant':'婴幼儿囟门未闭者禁刺。',
}

points = {}
coords = []
for c in S['coords']:
    coords.append([c['code'], c['side'], round(c['pos'][0],1), round(c['pos'][1],1), round(c['pos'][2],1)])
for p in S['points']:
    code = p['code']
    if code not in TAGS: print('tag code not found:', code)
    dc_detail = (p.get('dcDetail') or '').replace('。，','。').strip()
    dc_main = (p.get('dcMain') or '').replace('。，','。').strip().rstrip('，,；;、 ')
    dc_note = (p.get('dcNote') or '').strip()
    if code == 'ST38':
        dc_note = '《针灸大成》卷六考正穴法未单列条口；页下“他经参考”仅作文献对读。'
    elif code in ('LR12','GV7'):
        dc_note = '《针灸大成》卷六考正穴法未单列%s；本页以国标定位为准，不补写古籍原文。' % p['name']
    elif code == 'GV24+':
        dc_note = '《针灸大成》将印堂列于经外奇穴，本页保留该条原文。'
    risks = [RISK_TEXT[k] for k, codes in RISK.items() if code in codes]
    other = None
    if p.get('otherTech'):
        o = p['otherTech']
        other = {'needle':o.get('needle',''), 'moxa':o.get('moxa',''), 'excerpt':o.get('excerpt',''), 'source':o.get('source','')}
    points[code] = {
        'c':code, 'n':p['name'], 'py':p['pinyin'], 'm':p['mer'], 's':p['seq'], 'loc':p['loc'],
        'no':p.get('locNotes') or [], 'mod':p.get('modern') or '',
        'dcl':dc_detail, 'dcm':dc_main, 'dcn':dc_note,
        'tags':TAGS[code], 'risk':risks,
        'approx': (code == 'GV24+'),
    }
    if other: points[code]['other'] = other

# ---- rulers: dedupe repeated left/right rows ----
seen=set(); rulers=[]
for r in S['rulers']:
    key=(r['label'], r['cun'])
    if key in seen: continue
    seen.add(key)
    rulers.append({'r':r['region'], 'l':r['label'], 'c':r['cun'], 'n':r['note']})

# ---- readings with learning notes ----
GUIDES = {
 '手足阴阳流注论': '先读“手之三阴从胸走手、手之三阳从手走头、足之三阳从头走足、足之三阴从足入腹”四句，建立十二经走向总图；再按原文顺序把十二经流注背成一个环。可与本模块“十二经流注顺序”对照。',
 '四总穴歌': '四句四穴：肚腹—足三里，腰背—委中，头项—列缺，面口—合谷。先记穴名与归经，再体会“经脉所过，主治所及”的选穴思路；歌诀是提纲，不是自我治疗处方。',
 '马丹阳天星十二穴治杂病歌': '先认十二穴名及其归经，再读每穴的主治韵文。原文中“担”“截”属于古籍配穴法术语，含义与操作都有专业门槛；本模块只作文献学习，不据此自行针灸。',
 '井荥俞原经合歌': '把歌诀按十二经拆开读：每经依次对应井、荥、输、原（阳经）、经、合。结合本模块穴位页的“五输”标签记忆，先记五输名称与位置，再理解五行配属，不必一次背全。',
 '八脉配八卦歌': '核心是八脉交会穴四组配对：公孙—内关、足临泣—外关、后溪—申脉、列缺—照海。原文以八卦配穴，可先记四组穴位，八卦对应留作文化源流了解。',
 '奇经八脉歌': '总览督、任、冲、跷、维、带八脉的起止与功能。本模块的 3D 经络图聚焦十二正经加任督二脉；冲脉、带脉、维脉、跷脉可先通过本歌建立方位印象，再结合八脉交会穴学习。',
 '行针指要歌': '按“风、水、结、劳、虚、气、嗽、痰、吐”等关键词读古人的选穴举例，重点在“辨证—选穴”的对应思路，而非照方操作。涉及的针、灸字样均为古籍原文。',
 '百症赋（节选）': '对偶句适合慢读：每联先找出病位或症状词，再找两个穴名，最后回到经络循行理解为什么选它。遇到生僻字或古病名先跳过，读熟三至五联即可。',
}
READING_FIX = {
 '手足阴阳流注论': [],
 '八脉配八卦歌': [('干属公孙','乾属公孙')],
 '井荥俞原经合歌（《医经小学》）': [('阳谿','阳溪'),('解谿','解溪'),('后谿','后溪'),('太谿','太溪'),('侠谿','侠溪')],
 '奇经八脉歌（《医经小学》）': [('阳𫏋','阳跷'),('阴𫏋','阴跷')],
 '百症赋（节选）': [('顖会','囟会'),('耳鸣','耳鸣')],
}
readings=[]
for r in S['readings']:
    txt=r['text'].strip()
    for a,b in READING_FIX.get(r['title'],[]): txt=txt.replace(a,b)
    readings.append({'t':r['title'],'text':txt,'chars':len(txt),'guide':GUIDES.get(r['title'],'先通读原文，再围绕其中的经络、穴位与病机关键词做摘记；古籍内容仅供学习。')})

lessons = [
 {'n':'01','t':'先认清十四经','body':'十二正经分手三阴、手三阳、足三阳、足三阴，左右对称，构成气血运行的主体；任脉行于胸腹正中，督脉行于腰背正中，二者合称“十四经”。先在世界地图里认方向，再去记单条经的细节。','link':'#/meridian/3d','label':'打开3D经络图'},
 {'n':'02','t':'十二经流注顺序','body':'《手足阴阳流注论》给出的顺序是：肺 → 大肠 → 胃 → 脾 → 心 → 小肠 → 膀胱 → 肾 → 心包 → 三焦 → 胆 → 肝 → 复注肺。可借助十二时辰记住循环，但“某时某经当令”是传统理论框架，不能代替辨证，也不等于其他经停止运行。','link':'#/meridian/mer/LU','label':'从肺经开始'},
 {'n':'03','t':'阴阳表里与走向','body':'手三阴从胸走手，手三阳从手走头，足三阳从头走足，足三阴从足入腹。表里相配为：肺—大肠、脾—胃、心—小肠、肾—膀胱、心包—三焦、肝—胆。记配对时把“里经在四肢内侧、表经在外侧”一起记，定位会顺很多。','link':'#/meridian/guide','label':'读《手足阴阳流注论》'},
 {'n':'04','t':'穴位怎样定位','body':'顺序是：先找体表标志，再用骨度分寸，最后用同身寸微调。骨度分寸是把一段身体距离折成固定“寸数”的比例尺，不是固定厘米数。3D 模型是示意，皮肤模型与点位的误差、个体体型差异都可能影响位置；正式定位应以国家标准文本和专业示教为准。','link':'#/meridian/bone','label':'查看骨度分寸'},
 {'n':'05','t':'特定穴的记法','body':'先在穴位页认标签：五输穴（井、荥、输、经、合）是四肢肘膝以下的常用分类；原穴、络穴、郄穴各管一类联系；募穴、背俞穴多在躯干；八会、八脉交会、下合穴是后面读歌赋的抓手。一次先掌握一个体系，不要同时硬背。','link':'#/meridian/points','label':'去经穴速查'},
 {'n':'06','t':'怎样读《针灸大成》','body':'《针灸大成》为明代杨继洲辑著，是集前代针灸文献之大成的公版经典。建议顺序：先读经穴歌认一经的穴序；再读“考正穴法”对照定位与主治；最后选读歌赋体会配穴思路。书中的针刺深度、灸壮数有时代与文本背景，只可当文献阅读，不可照做。','link':'#/meridian/dacheng','label':'打开选读'},
]

out = {
 'v':'4.0','gen':'2026-12-19',
 'title':'经络穴位 · 三维学习',
 'notice':'本模块供中医经络穴位与古籍文献学习。3D模型为示意，不能替代国家标准定位、执业医师取穴和临床诊疗；严禁依古籍自行针刺、艾灸或放血。',
 'meridians':meridians, 'points':points, 'coords':coords,
 'lines':S['lines'], 'rulers':rulers, 'readings':readings, 'lessons':lessons,
 'sources':{
   'GB/T 12346-2021':'《经穴名称与定位》（362个经穴，含印堂）',
   'Acu361':'三维穴位坐标、经线与简化皮肤模型（CC BY-SA 4.0）',
   'Z-Anatomy / BodyParts3D':'皮肤模型解剖来源（CC BY-SA 4.0 / CC BY-SA 2.1 Japan）',
   '《针灸大成》':'明·杨继洲，公版古籍，WikiTCM整理本转简体',
   '《灵枢·经脉》':'十二经是动所生病候（公共领域古籍）',
   '主治关键词':'参考《Chinese Acupuncture and Moxibustion》1999 经 TARA 整理，仅作学习提示'
 }
}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
js = '/* generated by build/build_jingluo.py — offline dataset */\nwindow.JINGLUO=' + json.dumps(out, ensure_ascii=False, separators=(',',':')) + ';\n'
open(OUT,'w',encoding='utf-8').write(js)
print('wrote', OUT, len(js), 'bytes')
print('meridians',len(meridians),'points',len(points),'coords',len(coords),'rulers',len(rulers),'readings',len(readings))
print('tagged',sum(1 for p in points.values() if p['tags']),'risk',sum(1 for p in points.values() if p['risk']))
print('dc missing',[(c,p['n']) for c,p in points.items() if not p['dcm'] and not p['dcl']])
assert len(points)==362 and len(coords)==671 and len(meridians)==14 and len(readings)==8
for p in points.values():
    assert p['loc'] and len(p['loc'])<160, (p['c'],p['loc'])
    assert not re.search(r'GB/T|附录|专用',p['loc']), p['c']
