#!/usr/bin/env python3
"""生成条文类型、主题脉络、原文术语弹注和刘渡舟公开注解节选。"""
import json,re
from pathlib import Path
from therapy_rules import build_therapies
ROOT=Path(__file__).resolve().parents[1]
raw=(ROOT/'app/www/data.js').read_text('utf-8')
D=json.loads(raw[raw.index('{'):raw.rindex('}')+1])
ART={a['id']:a for a in D['articles']}
HERBS={h['name']:h for h in D['herbs']}

TYPES={
 'outline':{'name':'提纲总论','short':'总纲','desc':'确立六经提纲、基本概念、分类与全书性原则。','color':'#9b6a2f'},
 'formula':{'name':'方证主治','short':'方证','desc':'以方证对应为核心，学习主证、治法、方药及加减。','color':'#a63728'},
 'syndrome':{'name':'证候辨析','short':'辨证','desc':'补充脉证、病机、鉴别诊断及类似证的差别。','color':'#436657'},
 'progress':{'name':'传变预后','short':'传变','desc':'观察病势进退、传经转属、欲解与吉凶预后。','color':'#4e6f91'},
 'treatment':{'name':'治法禁忌','short':'治禁','desc':'辨析可汗、不可下、先表后里等治则和禁忌。','color':'#79558d'},
 'mistreat':{'name':'误治变证','short':'误治','desc':'从汗吐下火等失治误治切入，学习变证与救误。','color':'#9a5142'},
 'recovery':{'name':'瘥后调理','short':'调理','desc':'病解后的饮食、劳复、余邪与正气恢复。','color':'#647449'}
}
OUTLINE={1,2,3,6,7,8,9,10,11,180,181,182,184,186,263,264,273,281,282,283,326,327,328,329,382,383}
RECOVERY=set(range(392,399))|{393,394,395,396,397,398}

def classify(a):
 i,t,f=a['id'],a['text'],a.get('fangs',[])
 tags=[]
 if i in OUTLINE or re.search(r'之为病|名曰|何谓|问曰',t):tags.append('outline')
 if f or re.search(r'主之|宜[^，。；]{1,12}(汤|丸|散)|可与',t):tags.append('formula')
 if re.search(r'误|反下|复下|下之后|下后|发汗后|吐后|若吐|若下|医以|烧针|火逆|被火|温针|重发汗|复发汗|汗吐下',t):tags.append('mistreat')
 if re.search(r'不可|禁|当先|先与|后下|急下|急温|勿|宜服四逆辈',t):tags.append('treatment')
 if re.search(r'传|转属|转入|欲解|欲已|难治|不治|死|自愈|愈者|愈也|为顺|为逆|病进|病退',t):tags.append('progress')
 if i in RECOVERY or re.search(r'瘥后|劳复|食复|大病差后|新瘥',t):tags.append('recovery')
 if re.search(r'脉|证|候|所以然|此为|此属|辨|当|似|非',t):tags.append('syndrome')
 # 主类型：先抓全书/六经纲领，再抓误治与治禁；有主方者以方证为主。
 if i in RECOVERY:primary='recovery'
 elif i in OUTLINE:primary='outline'
 elif 'mistreat' in tags and (f or re.search(r'变|坏病|逆|后',t)):primary='mistreat'
 elif 'treatment' in tags and re.search(r'不可|禁|勿',t):primary='treatment'
 elif 'treatment' in tags and not f:primary='treatment'
 elif f:primary='formula'
 elif 'treatment' in tags:primary='treatment'
 elif 'progress' in tags:primary='progress'
 else:primary='syndrome'
 order=list(TYPES)
 return {'primary':primary,'tags':[x for x in order if x in tags or x==primary]}
ARTICLE_TYPES={str(a['id']):classify(a) for a in D['articles']}

CHAINS=[
 ('taiyang-outline','太阳提纲：从总纲到传变','先辨太阳、中风、伤寒与温病，再观察传与不传、欲解时间。',[1,2,3,4,5,6,7,8,9,10,11]),
 ('guizhi-main','桂枝汤：主证、将息与禁忌','从典型表虚证进入煎服调护，再辨坏病、酒客与内热等不可机械套用之处。',[12,13,16,17,18,19]),
 ('guizhi-variants','桂枝汤兼证：随证加减','以营卫不和为主线，比较项背强、汗出阳虚、胸满、身痛等兼证。',[14,15,20,21,22,28,62]),
 ('guima-combine','桂麻合方：小发汗与权衡','从日久表郁到桂麻各半、桂二麻一、桂二越婢一，比较病势与汗法轻重。',[23,25,27]),
 ('guizhi-after','服桂枝汤后：未解、转热与虚证','由药后反烦、洪大、白虎加参，到虚寒与阴阳两虚的连续变化。',[24,26,29,30]),
 ('mahuang-main','麻黄汤：主证、药后反应与禁忌','由伤寒提纲进入无汗表实，再辨衄解、亡血与津亏等禁汗情况。',[31,32,33,34,35,36,37,46,47,49,50,51,52,55]),
 ('qinglong','大小青龙：同见表证，兼热与兼饮','大青龙抓不汗出而烦躁，小青龙抓表不解而心下有水气，并读药后转归。',[38,39,40,41]),
 ('surface-order','表证与汗下：先后、缓急与转机','围绕外证未解、喘、下利和汗下先后，学习治法次序而非见症套方。',[42,43,44,45,48,56,57,58,59,60,90,91,92,93,94]),
 ('yingwei','营卫不和：自汗与定时发热','两条互参，理解无外感典型脉证时也可从营卫失和辨治。',[53,54,95]),
 ('sweat-yang-water','汗后变证：阳虚、气冲与水饮','从过汗伤阳到心下悸、奔豚、脾虚水停，再看真武汤阳虚水泛。',[61,63,64,65,66,67,68,69,70,75,82]),
 ('wuling-water','五苓散水证：渴、小便不利与水逆','由脉浮微热、烦渴到水入即吐，兼辨与白虎加人参汤的不同。',[71,72,73,74,156]),
 ('zhizi-vex','栀子豉汤：虚烦与胸膈郁热','从汗吐下后的虚烦不得眠，扩展至少气、呕、腹满及禁忌，并联络阳明与厥阴篇。',[76,77,78,79,80,81,221,228,375]),
 ('chest-bind','结胸与脏结：成因、鉴别与治法','先辨结胸、脏结，再看大陷胸、小陷胸及寒实结胸，最后落实到禁忌与预后。',[128,129,130,131,132,133,134,135,136,137,138,139,140,141,149,150]),
 ('blood-amass','蓄血与热入血室：如狂、发狂与谵语','比较太阳蓄血轻重、阳明蓄血及热入血室，抓神志与血行异常。',[106,124,125,126,143,144,145,216,237]),
 ('chaihu','柴胡剂：少阳枢机与兼变','从小柴胡主证到兼表、兼里、兼水饮和误治坏病，再联络少阳篇。',[96,97,98,99,100,101,103,104,105,107,146,147,148,165,166,229,230,231,266,267]),
 ('pi-xiexin','心下痞与泻心汤：寒热错杂的层次','由气痞、热痞到半夏、生姜、甘草泻心，比较水饮、食滞、虚痞与滑脱。',[151,152,153,154,155,157,158,159,160,161,162,163,164]),
 ('fire-reverse','火逆变证：伤津、亡阳与动血','集中比较火攻、烧针、温针后的烦躁、惊狂、奔豚与血证。',[110,111,112,113,114,115,116,117,118,119]),
 ('sweat-ban','不可发汗：体质与素疾','由咽喉、淋、疮、衄、亡血、汗家等素疾，认识因人制宜的禁汗原则。',[83,84,85,86,87,88,89]),
 ('taiyang-misc','太阳篇收束：脉证、风湿与结代','补齐太阳下篇的疑难脉证、风湿相搏及结代脉，连接后六经。',[102,108,109,120,121,122,123,127,167,174,175,177,178]),
 ('yangming-origin','阳明提纲：胃家实与三条来路','先立胃家实，再辨太阳阳明、正阳阳明、少阳阳明及转属过程。',[179,180,181,182,183,184,185,186,187,188,189,190]),
 ('yangming-heat','阳明无形热：白虎与栀豉法','从三阳合病、脉浮发热到烦渴、谵语，辨热在气分而尚未燥结成实。',[168,169,170,176,219,220,222,223,224,225,226,227]),
 ('yangming-fu','阳明腑实：燥屎、潮热与承气法','从攻下条件、试探法与缓急，到大、小、调胃承气及急下存阴。',[207,208,209,212,213,214,215,217,218,238,239,240,241,242,247,248,249,250,251,252,253,254,255,256,257]),
 ('yangming-bian','阳明辨证：虚实寒热与治禁','围绕能食不能食、汗、小便、脉象及攻下禁忌，避免见阳明便一味攻下。',[191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,210,211]),
 ('yangming-huang','阳明湿热与兼变：发黄、血证及后期','由湿热发黄、蓄血、衄血到热入血室，再辨后期津亏与余热。',[232,233,234,235,236,237,258,259,260,261,262]),
 ('shaoyang','少阳提纲：枢机、治禁与传变','从口苦咽干目眩到不可汗下，再辨太阳转少阳、误治坏病与欲解。',[263,264,265,266,267,268,269,270,271,272]),
 ('taiyin','太阴病：脏寒、下利与转属','以太阴提纲为中心，辨自利、腹满时痛、发黄及欲解时间。',[273,274,275,276,277,278,279,280]),
 ('shaoyin-outline','少阴提纲：寒化热化与生死机转','先抓脉微细、但欲寐，再辨咽痛、下利、厥逆及阳回阴竭。',[281,282,283,284,285,286,287,288,289,290,291,292,293,294,295,296,297,298,299,300]),
 ('shaoyin-cold','少阴寒化：阳虚、水泛与下利','由麻黄附子细辛、附子汤、真武汤到桃花、四逆与通脉诸方，比较寒化轻重。',[301,302,304,305,306,307,314,315,316,317,323,324,325]),
 ('shaoyin-heat','少阴热化：阴虚、水热与急下','从黄连阿胶汤、猪苓汤到三急下，兼顾阴虚有热与阴伤燥实。',[303,310,311,312,313,319,320,321,322]),
 ('jueyin-outline','厥阴提纲：寒热错杂与厥热胜复','从消渴、气上撞心到饥不欲食，再辨厥热往来、除中与自愈。',[326,327,328,329,330,331,332,333,334,335,336,337,338,339,340,341,342]),
 ('jueyin-jue','厥阴厥证：寒热虚实与四逆','围绕四逆、脏厥、蛔厥、血虚寒厥与热厥，比较脉证、治法和预后。',[343,344,345,346,347,348,349,350,351,352,353,354,355,356,357]),
 ('jueyin-li','厥阴呕利：寒利、热利与阳回','从下利清谷、通脉四逆到白头翁汤、小承气及差后虚烦，观察阴阳消长。',[358,359,360,361,362,363,364,365,366,367,368,369,370,371,372,373,374,376,377,378,379,380,381]),
 ('cholera','霍乱：吐利、脱水与阳复','由霍乱提纲进入五苓、理中、四逆等分层救治，最后落实到饮食调护。',list(range(382,392))),
 ('recovery','差后劳复：余热、水气与饮食','从阴阳易、劳复到余热水气、虚烦少气，最后以“损谷则愈”收束全书。',list(range(392,399)))
]
chain_objs=[]; article_chains={}
for n,(cid,title,desc,ids) in enumerate(CHAINS):
 ids=[i for i in ids if i in ART]
 chain_objs.append({'id':cid,'title':title,'desc':desc,'ids':ids,'source':'liu14'})
 for i in ids:article_chains.setdefault(str(i),[]).append(cid)
# 每条至少有所属篇章的顺序脉络，主题链优先显示。
sec_chains={}
for s in D['sections']:
 ids=[a['id'] for a in D['articles'] if a['sec']==s['idx']]
 cid='section-'+str(s['idx']);sec_chains[str(s['idx'])]=cid
 chain_objs.append({'id':cid,'title':s['short']+' · 原书顺序','desc':'按原书条号顺序回看前承与后启；主题关系可同时查看其他脉络。','ids':ids,'source':'liu14','fallback':True})
 for a_id in ids:article_chains.setdefault(str(a_id),[]).append(cid)

SOURCES={
 'hospital':{'name':'安康市中医医院·张展峰名中医工作室《伤寒论》条文名词解释','url':'http://mzy.sxakzy.com.cn/show.asp?id=354&user=zhangzhanfeng'},
 'hubei':{'name':'湖北中医药大学·李培生名老中医工作室《伤寒论》的读法（二）','url':'https://www.hbucm.edu.cn/lips/info/1008/1025.htm'},
 'cheng':{'name':'成无己《注解伤寒论》·识典古籍','url':'https://www.shidianguji.com/book/SBCK076/chapter/SBCK076_11'},
 'liu14':{'name':'刘渡舟《伤寒论十四讲》·条文组织排列的意义','url':'http://tcm.szmdata.com/liuDZ/index.html'},
 'liubook':{'name':'刘渡舟《伤寒论诠解》·杏拾经方公开页','url':'https://tcmxs.com/book/11'},
 'mingli':{'name':'成无己《伤寒明理论》·诸药方论','url':'https://www.shidianguji.com/book/HY1630/chapter/1knywyau3g6ix'},
 'formulaEdu':{'name':'安徽中医药大学·方剂配伍课程（麻黄汤君臣佐使）','url':'https://www.ahtcm.edu.cn/kcsz/info/1026/2881.htm'}
}
# term, aliases, definition, background, source
G=[
('头项强痛',[], '头痛而颈项强硬、不柔和。','“项”指后颈；既是症状描述，也承接太阳经脉循行背景。','hospital'),
('脉阴阳俱紧',[], '寸、关、尺三部脉均见紧象。','此处“阴阳”按关前为阳、关后为阴理解，不可只作寒热代名词。','hospital'),
('风家',[], '平素容易感受风邪、罹患伤风的人。','“家”在古医籍中常指具有某种素疾或体质倾向的人。','hospital'),
('不了了',[], '病势虽减而身体、精神仍不爽利，未完全恢复。','“了”有明了、完毕之意；若作“目中不了了”，则专指视物不清。','hospital'),
('外证',[], '相对于里证而言，此处主要指表证。','须结合上下文判断，不是现代“外科证候”。','hospital'),
('合病',[], '两经或三经的证候同时出现。','与“并病”相别：合病偏同时，并病是一经未罢又见另一经。','hospital'),
('并病',[], '一经证候未罢，又出现另一经证候。','重点在先后相继与两经证候重叠。','hospital'),
('三阳合病',[], '太阳、阳明、少阳三经证候同时出现。','需从腹满、身重、口不仁、面垢、谵语等整体脉证理解。','hospital'),
('淋家',[], '平素患有小便淋沥、尿道疼痛等淋证的人。','提示禁汗须考虑素疾与津液状态。','hospital'),
('疮家',[], '久患疮疡、脓血耗伤的人。','“家”指素有此病者。','hospital'),
('衄血家',['衄家'], '平素常有鼻衄或失血倾向的人。','此处不是仅指本条当下的一次鼻出血。','hospital'),
('亡血家',[], '平素经常失血或失血较多的人。','“亡”通“失”，指血液耗失。','hospital'),
('汗家',[], '平素容易出汗的人，包括自汗、盗汗。','与一时药后汗出不同，强调平时体质。','hospital'),
('脉促',[], '本条语境指脉势急促、上壅于寸部。','古注与后世“数而时止”的促脉定义有差异，应随条文语境辨析。','hospital'),
('噎',[], '咽喉有气逆、梗塞不顺的感觉。','不是单指吞咽食物困难。','hospital'),
('清谷',[], '大便中夹有未消化的食物。','“清”在此通“圊”，与厕所、排便相关。','hospital'),
('坏病',[], '失治、误治后发生变证，已难再用原来的六经常法概括。','关键是“知犯何逆，以法治之”，不是固守原方。','hospital'),
('叉手自冒心',[], '两手交叉覆按在心胸部。','“冒”是覆盖、按覆；此动作与汗后心阳不足、悸动不安合看。','hospital'),
('火逆',[], '熏、灸、熨、烧针、温针等火法误用所致的变证。','“火”指火疗，“逆”指误治，不等同于一般“上火”。','hospital'),
('奔豚',[], '自觉有气从少腹上冲心胸，甚则至咽喉，阵作后缓解。','以小猪奔突作比，描述气冲之势；是证候名。','hospital'),
('甘澜水',[], '反复扬洒使水面起珠的水，又称劳水。','属传统煎药用水与制备背景，不宜自行据此替代现代用水要求。','hospital'),
('动经',[], '经气受到扰动。','须与“发汗则动经”及随后的振摇等证合读。','hospital'),
('身为振振摇',[], '身体震颤摇动，不能自持。','“振振”形容动摇不宁的样子。','hospital'),
('遂漏不止',[], '于是汗出像渗漏一样持续不止。','“漏”形容汗液不断外泄，提示过汗伤阳。','hospital'),
('脚挛急',[], '小腿肌肉拘急痉挛、屈伸不利。','古文中“脚”在此偏指小腿。','hospital'),
('虚烦',[], '无形郁热扰于胸膈所致的烦躁。','“虚”是与有形实结相对而言，不等于气血阴阳俱虚。','hospital'),
('心中懊憹',['懊憹','懊恼'], '心中烦乱郁闷、难以名状，甚则反复不宁。','属热扰胸膈的典型神情描述，须结合不得眠、反复颠倒等。','hospital'),
('少气',[], '气息微弱，似有不能接续之感。','与“短气”的呼吸短促概念有别。','hospital'),
('血室',[], '历代注家解释不一，常见指胞宫，也有肝、冲任等说。','热入血室条须合经水适来适断及昼明暮谵语理解。','hospital'),
('消渴',[], '条文语境为口渴显著、急欲饮水。','不直接等同现代糖尿病病名；厥阴提纲中的消渴亦须结合全条。','hospital'),
('白饮',[], '米汤或米粥汤。','古代服药调护用语，与白米、米汤相关。','hospital'),
('烦渴',[], '口渴明显而难以忍受，并常兼烦躁。','需结合饮水多少、汗吐下及小便情况辨别。','hospital'),
('水逆',[], '水饮内停，水入即吐。','核心是渴欲饮水而饮入即吐，非一般呕吐的统称。','hospital'),
('不可余药',[], '服后不可使药有剩余，即按法尽剂。','古注也有“不可再用其他药”的异说，应标明非唯一解释。','hospital'),
('晬时',[], '一周时，即一昼夜。','属古时间词。','hospital'),
('脏结',['藏结'], '脏气虚衰、阴寒凝结所形成的一类证候。','须与结胸对照，不能只凭“心下硬”判断。','hospital'),
('日晡所',['日晡'], '约指申时，即午后三点至五点左右。','“所”表约略时间；与日晡潮热合读。','hospital'),
('潮热',[], '发热定时而作，像潮水有期。','常见于阳明里实证语境，但仍须合腹满、汗、便等辨证。','hospital'),
('气痞',[], '心下痞塞而按之较濡软，偏无形气机壅滞。','与按之硬的结胸、痞硬相鉴别。','hospital'),
('麻沸汤',[], '刚刚沸腾的水。','“麻沸”形容水泡翻滚如麻子；为传统浸渍法用语。','hospital'),
('干噫食臭',[], '嗳气而带有饮食积滞的气味。','“噫”通“嗳”，“食臭”指食物气味。','hospital'),
('脾约',[], '条文语境指脾津不足、胃热肠燥而便秘。','是特定病机术语，不可简单理解为现代医学脾脏疾病。','hospital'),
('更衣',[], '解大便的委婉说法。','属古生活用语。','hospital'),
('口不仁',[], '言语不利、食不知味，口中黏腻不清爽。','“不仁”在此不是道德义，而是感觉、功能失于灵活。','hospital'),
('面垢',[], '面部像蒙有油垢，晦暗不洁。','为望诊形态描述。','hospital'),
('蒸蒸发热',[], '发热像热气由内向外蒸腾。','与翕翕发热偏于浅表的形象不同。','hospital'),
('目中不了了',[], '视物模糊不清。','“了了”为清楚、明了。','hospital'),
('睛不和',[], '眼球转动不灵活。','属重症望诊语境，须与直视、目中不了了合看。','hospital'),
('面合色赤',['面合赤色'], '满面通红。','“合”有整个、满面的意思。','hospital'),
('固瘕',[], '古注多指大便初硬后溏或硬溏混杂。','本条用于胃阳不足、寒湿不化的语境。','hospital'),
('热越',[], '热邪向外发泄。','“越”有外越、发散之意。','hospital'),
('潦水',[], '地面所积的雨水。','为传统煎药用水背景，不等同现代饮用水标准。','hospital'),
('往来寒热',[], '恶寒与发热交替出现。','与恶寒发热同时并见不同，是少阳主证之一。','hospital'),
('胸胁苦满',[], '以胸胁满闷不舒为苦，满可读作“懑”。','“苦”是苦于、为患之意，重点常在胁下。','hospital'),
('嘿嘿',['默默'], '神情沉默、抑郁，不欲言语。','与默默不欲饮食合看，描述少阳郁滞状态。','hospital'),
('后必下重',[], '排便时肛门重坠、急迫而不爽。','“后”指大便、后阴语境。','hospital'),
('啬啬恶寒',['啬啬'], '畏缩怯冷、恶寒不舒的样子。','属叠词摹状，强调风寒在表、卫外不舒。','hubei'),
('淅淅恶风',['淅淅'], '如寒风冷雨突然吹淋肌肤般怕风。','形容卫外不和时遇风即觉凛冽。','hubei'),
('翕翕发热',['翕翕'], '如羽毛轻覆、温温发热，热势偏于浅表。','与阳明由里向外的蒸蒸发热对读。','hubei'),
('漐漐微似有汗',['漐漐'], '周身微微持续汗出、皮肤湿润的样子。','强调微汗而非大汗淋漓。','hubei'),
('项背强几几',['强几几'], '项背拘强、俯仰转侧不灵活。','“几几”多读“殊殊”，为摹状词，不是几案之义。','hubei'),
('濈然汗出',['濈濈然汗出'], '汗出连续不断的样子。','在阳明条文里常与里热、燥实等脉证合读。','hubei'),
('谵语',['讝语'], '神识不清时言语错乱、声高有力，多从邪实扰神理解。','与“郑声”虚实对举；不能只作一般说梦话。','cheng'),
('郑声',[], '神识不清时语声低微、重复断续。','古注以“重语”释之，与谵语相对，多从精气亏虚理解。','cheng'),
('荣弱卫强',['营弱卫强'], '营阴不能内守、卫气浮盛于外，形成营卫失和。','与“阳浮而阴弱”互参；荣、营在传本中常通用。','cheng'),
('荣卫',['营卫'], '营主内守滋养，卫主外固温煦，二者相互协调。','是桂枝汤证多条互参的核心背景，不等同现代单一解剖结构。','cheng'),
('胃家实',[], '阳明病提纲，概括胃肠燥热、实邪内结的病理状态。','“胃家”偏指胃肠系统，不等于仅胃部有实体病变。','hospital'),
('转属',[], '病邪与证候由一经转入另一经，并以后一经证候为主。','与“传入”相近，但更强调病证归属已经变化。','liu14'),
('转系',[], '病证与另一经发生联系、出现其倾向，未必已完全转属。','应与“转属”比较，注意仲景用词轻重。','liu14'),
('心下',[], '古代腹部分区用语，通常指胃脘及其附近。','心下痞、心下悸等须结合具体条文，不可都理解为现代心脏部位。','hospital'),
('心下痞',[], '自觉胃脘部痞塞满闷。','“痞”是堵塞不通的感觉；还要结合按之软硬、痛与不痛鉴别。','hospital'),
('客气',[], '条文语境指外来或暂时扰动之病邪。','不是礼貌用语；“客气动膈”即邪气扰动胸膈。','cheng'),
('热入血室',[], '外感热邪在经水适来、适断等背景下内陷血室的证候。','昼日明了、暮则谵语等是其重要语境，治法随证而异。','hospital'),
('除中',[], '古医籍术语，指中气衰败而反见能食的危候。','在厥利病程中尤须结合能否食、食后反应及脉证辨认。','liu14'),
('脏厥',['藏厥'], '脏阳衰微所致的严重厥逆证候。','应与蛔厥、寒厥、热厥等鉴别。','liu14'),
('蛔厥',['蚘厥'], '因蛔虫内扰而见厥逆、吐蛔等的证候。','与脏厥的静而复时烦、得食而呕等表现互参。','liu14'),
('欲解时',[], '古人据六经与时辰关系提出的病势可能缓解时段。','是学习传统时间医学的线索，不应单独用于判断疾病转归。','liu14')
]
terms=[]; term_index={}
for idx,(term,aliases,definition,background,source) in enumerate(G):
 key='t'+str(idx);term_index[key]=term
 terms.append({'key':key,'term':term,'aliases':aliases,'definition':definition,'background':background,'source':source})
article_terms={}
for a in D['articles']:
 text=a['text']; spans=[]
 for g in terms:
  for word in [g['term']]+g['aliases']:
   for m in re.finditer(re.escape(word),text):
    spans.append({'start':m.start(),'end':m.end(),'key':g['key'],'word':word})
 # 同一位置优先长词，过滤相互覆盖，避免“目中不了了”里再嵌“不了了”。
 spans.sort(key=lambda x:(x['start'],-(x['end']-x['start'])))
 chosen=[];used_until=-1
 for sp in spans:
  if sp['start']>=used_until:
   chosen.append(sp);used_until=sp['end']
 if chosen:article_terms[str(a['id'])]=chosen

liu=json.loads((ROOT/'build/liu_excerpts.json').read_text('utf-8'))
liu['53']={'summary':'本条论述荣卫不和、常自汗出的证治。经常自汗，是营气本身无病而在外卫气不能与营气相和；桂枝汤复发其汗，使营卫调和，是发汗以止汗之法。','source':'https://www.tcmxs.com/showrepost-137-6011.html','sourceName':'刘渡舟《伤寒论诠解》·公开节选'}
liu['129']={'summary':'本条采用问答形式，通过结胸与脏结主要脉证的对比，阐明二者的鉴别要点：虽都有心下硬满疼痛，但病机的阴阳寒热、脉象与饮食下利表现不同。','source':'https://www.diancang.xyz/xuanxuewushu/20014/364198.html','sourceName':'刘渡舟《伤寒论诠解》·中华典藏公开页'}
liu['267']={'summary':'本条承上文论述少阳误治变证及救治法则。误用吐、下、发汗、温针后，柴胡汤证已罢而见谵语，即属坏病；应审察脉证变化，知犯何逆，以法治之。','source':'https://www.tcmxs.com/showrepost-525-6157.html','sourceName':'刘渡舟《伤寒论诠解》·公开节选'}
assert len(liu)==398 and all(str(i) in liu for i in range(1,399))

# 方药解读：本条选方理由 + 主要药物作用 + 可核验的药症学习对应。
formula_medicine=json.loads((ROOT/'build/formula_medicine_sources.json').read_text('utf-8'))
def caution_text(text):
 clauses=re.findall(r'[^，。；]+[，。；]?',text)
 hits=[i for i,c in enumerate(clauses) if re.search(r'不可|禁|勿|常须识此',c)]
 if not hits:return ''
 first=hits[0]
 while first>0 and (clauses[first-1].startswith('若') or (first-1>0 and clauses[first-2].startswith('若'))):first-=1
 last=len(clauses)
 return ''.join(clauses[first:last])[:150]
for aid,item in formula_medicine.items():
 a=ART[int(aid)]
 for fname,entry in item['formulas'].items():
  assert fname in a['text'],(aid,fname)
  roles=list(entry['herbs']);have={r['name'] for r in roles}
  # 原注没有逐味展开时，用药性学习提要补足，但不冒充刘渡舟原话。
  if len(roles)<4:
   for h in next(f for f in D['formulas'] if f['name']==fname)['herbs']:
    name=h['name'];herb=HERBS.get(name)
    if name in have or not herb:continue
    study=herb.get('study','') if fname in herb.get('study','') else herb.get('efficacy','')
    if not study:continue
    roles.append({'name':name,'role':study[:180],'symptoms':[],'basis':'本草学习提要'});have.add(name)
    if len(roles)>=4:break
  groups={}
  for r in roles:
   linked=[s for s in r.get('symptoms',[]) if s in a['text']];text=r['role']
   rules=[('不汗出',r'表闭|发汗散寒|开毛窍'),('无汗',r'表闭|发汗散寒|开毛窍'),('喘',r'平喘|利肺|宣肺'),('呕',r'止呕|和胃降逆'),('小便不利',r'利水|利小便|淡渗'),('烦躁',r'除烦|清热除烦'),('身疼痛',r'止疼痛|治身疼|止疼')]
   for sym,pattern in rules:
    if sym in a['text'] and re.search(pattern,text) and sym not in linked:linked.append(sym)
   key=text
   if key not in groups:groups[key]={'names':[],'role':text,'symptoms':[],'basis':r['basis']}
   groups[key]['names'].append(r['name']);groups[key]['basis']=r['basis']
   groups[key]['symptoms']=list(dict.fromkeys(groups[key]['symptoms']+list(linked)))
  entry['herbs']=list(groups.values())[:4]
  entry['caution']=caution_text(a['text'])
  entry['hasPublicNote']=bool(entry['note'])

therapy_methods, article_therapies = build_therapies(D, ARTICLE_TYPES)
OBJ={'v':3,'types':TYPES,'articleTypes':ARTICLE_TYPES,'chains':chain_objs,'articleChains':article_chains,'terms':terms,'articleTerms':article_terms,'liu':liu,'formulaMedicine':formula_medicine,'therapies':therapy_methods,'articleTherapies':article_therapies,'sources':SOURCES}
js='/* generated by build/build_article_study.py; public short excerpts, see source links */\nwindow.ARTICLE_STUDY='+json.dumps(OBJ,ensure_ascii=False,separators=(',',':'))+';\n'
for p in [ROOT/'app/www/article_study_data.js',ROOT/'android/assets/www/article_study_data.js']:
 p.write_text(js,'utf-8')
counts={k:sum(1 for x in ARTICLE_TYPES.values() if x['primary']==k) for k in TYPES}
print('types',counts)
print('terms',len(terms),'annotated articles',len(article_terms),'spans',sum(map(len,article_terms.values())))
print('chains',len(chain_objs),'themed',len(CHAINS),'themed coverage',len({i for _,_,_,ids in CHAINS for i in ids}))
print('liu',len(liu),'bytes',len(js.encode('utf-8')))
print('formula medicine',len(formula_medicine),'articles',sum(len(x['formulas']) for x in formula_medicine.values()),'formula references')
print('therapies', {k:sum(1 for x in article_therapies.values() if k in x['categories']) for k in therapy_methods})
print('therapy samples', {str(i):article_therapies[str(i)] for i in [1,12,38,91,96,398]})
print('sample article12',article_terms.get('12'))
print('sample liu96',liu['96']['summary'][:120])
