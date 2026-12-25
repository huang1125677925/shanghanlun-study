/* 经方现代临床研究证据地图：初筛36方，反向核验后保留23方。研究方向不等于推荐适应证。 */
window.CLINICAL_EVIDENCE_META = {
  "version": 1,
  "reviewedAt": "2026-12-25",
  "formulaCount": 23,
  "scope": "优先纳入系统综述、Meta分析与随机对照试验；保留阴性结果、偏倚风险及安全性限制。仅作学习用证据地图，不是临床指南。"
};
window.CLINICAL_EVIDENCE = {
  "0": {
    "level": "低确定性", "tags": ["慢性荨麻疹"],
    "summary": "慢性荨麻疹有总体反应与复发改善信号，但试验方法学质量较弱，不能外推为所有“表证”疾病的疗效。",
    "application": "研究多为桂枝汤单用或联合抗组胺药，与安慰剂、抗组胺药或其他疗法比较；“总体反应率”并非统一临床终点。",
    "studies": [
      {"type":"Cochrane系统综述 · 2023","title":"桂枝汤治疗急性、慢性或复发性荨麻疹","sample":"15项研究，1816例；不同结局仅纳入部分研究","result":"总体反应率 RR 1.27（95%CI 1.08–1.49，6项，528例）；复发 RR 0.43（0.24–0.77，4项，278例）。","limitation":"随机化、分配隐藏、盲法及安全性报告不足，证据为低至极低确定性；汇总反应率不能当作统一治愈率。","citation":"Cochrane Database of Systematic Reviews，CD013336","url":"https://doi.org/10.1002/14651858.CD013336"}
    ]
  },
  "12": {
    "level": "结果不一致", "tags": ["普通感冒"],
    "summary": "日本多中心随机研究未显示葛根汤优于对乙酰氨基酚；不能把传统使用经验写成已证实疗效。",
    "application": "研究使用标准化葛根汤制剂治疗普通感冒，与对乙酰氨基酚比较；结果不能直接外推到其他证型、疾病或加减汤剂。",
    "studies": [
      {"type":"多中心随机对照 · 2014","title":"葛根汤与对乙酰氨基酚治疗普通感冒","sample":"410例随机，340例纳入最终分析","result":"症状持续时间中位数22.6天 对25.0天，P=0.66，未见显著差异。","limitation":"开放标签、未设安慰剂，受试者退出较多；普通感冒自然病程和症状评价方式均会影响结果。","citation":"Internal Medicine，53:2157–2164；DOI 10.2169/internalmedicine.53.1943","url":"https://www.jstage.jst.go.jp/article/internalmedicine/53/19/53_1943/_article"}
    ]
  },
  "14": {
    "level": "低确定性", "tags": ["溃疡性结肠炎", "2型糖尿病"],
    "summary": "溃疡性结肠炎与2型糖尿病均有研究信号，但溃疡性结肠炎试验质量较弱，糖尿病结果也不能替代标准降糖治疗。",
    "application": "现代研究观察溃疡性结肠炎的症状、内镜与复发，以及2型糖尿病的血糖、血脂和胰岛素抵抗；病名研究不能替代方证辨析。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2020","title":"葛根芩连汤治疗溃疡性结肠炎","sample":"22项随机试验，2028例","result":"单用对西药的总有效率 RR 1.21（1.12–1.31，591例）；联合西药对西药 RR 1.21（1.16–1.27，1337例）。","limitation":"原文明确指出纳入研究方法学质量差，证据不足以得出确定结论；复发与内镜结局仅少数研究报告。","citation":"Medicine，98:e18512；PMID 32118820","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC6946546/"},
      {"type":"随机双盲安慰剂试验（综述所收） · 2015","title":"葛根芩连汤用于2型糖尿病","sample":"187例；由2021年同行评议综述的临床部分核对","result":"综述报告低、中、高剂量组空腹血糖、餐后血糖及糖化血红蛋白改善。","limitation":"此处通过临床综述二次核对，非独立重复试验；不同制剂和剂量结果不能外推到自行加减用药。","citation":"Frontiers in Pharmacology，12:668418（临床研究综述）","url":"https://www.frontiersin.org/journals/pharmacology/articles/10.3389/fphar.2021.668418/full"}
    ]
  },
  "16": {
    "level": "低确定性", "tags": ["社区获得性肺炎", "流感样疾病"],
    "summary": "肺炎与流感样疾病有联合治疗信号，但试验人群、制剂与结局差异大，不能作为发热咳嗽的通用方案。",
    "application": "研究包括麻杏石甘汤联合常规抗感染或对症治疗；重症感染仍须及时规范就医，不能据此延误抗感染与呼吸支持。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2020","title":"麻杏石甘汤辅助治疗成人社区获得性肺炎","sample":"15项随机试验，1350例","result":"总有效率 RR 1.15（1.09–1.22）；部分症状与炎症指标报告改善。","limitation":"纳入研究整体质量较低，盲法、分配隐藏和发表偏倚限制结论；多为联合常规治疗。","citation":"中国中药杂志，45:4475–4484","url":"http://m.qikan.cqvip.com/Article/ArticleDetail?id=7103149701"},
      {"type":"随机对照 · 2011","title":"麻杏石甘汤与银翘散加减用于甲型H1N1流感","sample":"410例，四种方案比较","result":"中药联合方案较单用奥司他韦缩短中位退热时间；单用中药与奥司他韦差异不显著。","limitation":"非安慰剂设计，特定病毒流行季与加减方结果不能外推到所有感冒或肺炎。","citation":"Annals of Internal Medicine，155:217–225","url":"https://www.acpjournals.org/doi/10.7326/0003-4819-155-4-201108160-00005"}
    ]
  },
  "18": {
    "level": "低确定性", "tags": ["过敏性鼻炎", "哮喘"],
    "summary": "过敏性鼻炎症状有改善信号，但研究质量与制剂差异限制结论；哮喘相关证据同样需要更严格试验。",
    "application": "常见研究为小青龙汤单用或联合常规药，对照抗组胺药等；观察鼻部症状、总有效率和不良反应。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2022","title":"小青龙汤治疗过敏性鼻炎","sample":"13项研究，878例","result":"总有效率 RR 1.18（1.11–1.25）；部分鼻部症状评分改善。","limitation":"多数试验存在偏倚风险，盲法不足、疗程及制剂不一致；总有效率并非统一客观终点。","citation":"Journal of Korean Medicine，43:74–94","url":"https://www.jkmood.org/download/download_pdf?pid=jkmood-33-4-74"}
    ]
  },
  "20": {
    "level": "获益不明确", "tags": ["慢性乙型肝炎"],
    "summary": "慢性乙肝未获得降低死亡、肝硬化或肝癌风险的明确证据；部分替代指标信号不能当作临床硬终点获益。",
    "application": "Cochrane综述评价小柴胡汤单用或联合常规治疗的随机试验；传统方证不能直接对应慢性乙肝这一病名。",
    "studies": [
      {"type":"Cochrane系统综述 · 2019","title":"小柴胡汤治疗慢性乙型肝炎","sample":"15项随机试验，1786例","result":"未显示降低全因死亡、肝硬化或肝癌风险的明确证据；部分病毒学或生化指标有信号。","limitation":"试验普遍存在高偏倚风险，样本小、随访短、临床硬终点不足；作者结论为获益与伤害仍不确定。","citation":"Cochrane Database of Systematic Reviews，CD013090","url":"https://findresearcher.sdu.dk/ws/files/156291605/Kong_et_al_2019_Cochrane_Database_of_Systematic_Reviews.pdf"}
    ]
  },
  "23": {
    "level": "证据不足", "tags": ["急性胰腺炎", "胆道疾病"],
    "summary": "临床研究多为加减方和联合治疗，尚不能确认大柴胡汤单独的临床获益；不能据此自行用于急腹症。",
    "application": "现代文献涉及急性胰腺炎、胆囊炎与胆石症，但方剂组成、合并治疗与结局差异大；急腹症须及时接受影像、监护及必要手术评估。",
    "studies": [
      {"type":"临床治疗进展综述 · 2026","title":"大柴胡汤在高脂血症性急性胰腺炎中的证据评价","sample":"综述性证据评价，非大柴胡汤单独疗效Meta分析","result":"综述将大柴胡汤列为“方剂特异性临床获益验证不足”，未给出可支持单独疗效的可靠效应值。","limitation":"区域小样本、组成变化和联合治疗限制解释；不能将其他承气类方或中医综合治疗的合并结果归于大柴胡汤。","citation":"Frontiers in Medicine，13:1820715","url":"https://www.frontiersin.org/journals/medicine/articles/10.3389/fmed.2026.1820715/full"}
    ]
  },
  "27": {
    "level": "有限信号", "tags": ["功能性消化不良"],
    "summary": "功能性消化不良有中等确定性的总有效率信号，但症状评分与安全性证据仍偏弱。",
    "application": "韩国系统综述纳入柴胡桂枝汤与促动力药比较；不同国家制剂、诊断标准和中医证型限制可迁移性。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2025","title":"柴胡桂枝汤治疗功能性消化不良","sample":"12项随机试验，805例","result":"总有效率 RR 1.28（1.19–1.37）；中医症状总分 SMD −1.10（−1.53 至 −0.68）。","limitation":"总有效率结局GRADE为中等，但症状评分为极低、不良事件为低确定性；纳入研究方法学仍有不足。","citation":"Frontiers in Pharmacology，16:1689132","url":"https://www.frontiersin.org/journals/pharmacology/articles/10.3389/fphar.2025.1689132/full"}
    ]
  },
  "30": {
    "level": "低确定性", "tags": ["腹泻型肠易激综合征", "慢性非萎缩性胃炎"],
    "summary": "腹泻型肠易激综合征有短期症状信号；观察性研究与机制结果不能替代安慰剂对照试验。",
    "application": "研究方向包括腹泻型肠易激、慢性胃炎和肝病；常见辨证限定，不能将病名直接视为用方依据。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2024","title":"柴胡桂枝干姜汤治疗腹泻型肠易激综合征","sample":"13项随机试验，1244例","result":"总有效率 RR 1.25（1.18–1.32）；部分症状量表与复发结局报告改善。","limitation":"纳入试验质量有限，结局与加减方案不一致，长期获益和安全性仍需研究。","citation":"Explore，20:103051","url":"https://www.sciencedirect.com/science/article/pii/S0264991X24000173"}
    ]
  },
  "37": {
    "level": "低确定性", "tags": ["失眠"],
    "summary": "失眠研究显示睡眠质量改善信号，但纳入试验均有偏倚风险，结论需要双盲随机试验进一步确认。",
    "application": "研究包括柴胡加龙骨牡蛎汤单用或联合常规治疗，对照常规药物、安慰剂或不治疗；不同干预不能混为单药疗效。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2020","title":"柴胡加龙骨牡蛎汤治疗失眠","sample":"22项研究，2029例","result":"单用对常规药物：PSQI MD −2.80（−5.48 至 −0.13）；临床有效率 RR 1.23（1.16–1.31）；总睡眠时间 MD 1.01小时（0.19–1.83）。","limitation":"所有纳入研究均有偏倚风险，尤其是实施与测量偏倚；作者明确要求未来双盲随机试验确认。","citation":"Medicine，99:e22462；PMID 33019437","url":"https://pubmed.ncbi.nlm.nih.gov/33019437/"}
    ]
  },
  "39": {
    "level": "低确定性", "tags": ["功能性消化不良", "胃炎", "胃食管反流"],
    "summary": "功能性消化不良有较多随机试验汇总，但高偏倚风险使“有效”只能理解为研究信号。",
    "application": "现代研究主要集中于功能性消化不良、慢性胃炎与反流相关症状，常联合促动力药或抑酸药。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2023","title":"半夏泻心汤治疗功能性消化不良","sample":"57项随机试验，5378例","result":"总有效率 RR 1.23（1.19–1.27）；部分症状评分及复发结局报告改善。","limitation":"多数研究存在高偏倚风险，随机、盲法和方案报告不足；不同总有效率定义与联合治疗降低可解释性。","citation":"Frontiers in Pharmacology，14:1130257","url":"https://www.frontiersin.org/articles/10.3389/fphar.2023.1130257/pdf?isPublishedV2=False"}
    ]
  },
  "40": {
    "level": "有限信号", "tags": ["复发性口腔溃疡", "白塞病"],
    "summary": "一项三组随机试验中，甘草泻心汤剂、颗粒与西药组总体疗效无显著差异；各组治疗后改善不等于特异疗效。",
    "application": "研究观察寒热错杂型复发性口腔溃疡，比较传统汤剂、配方颗粒和西药；自身免疫病不能仅据口腔溃疡表现判断。",
    "studies": [
      {"type":"随机对照 · 2025","title":"甘草泻心颗粒与传统汤剂治疗寒热错杂型复发性口腔溃疡","sample":"79例，汤剂25例、颗粒26例、西药28例","result":"三组总体疗效无显著差异（P=0.976）；各组治疗后疼痛及证候评分均下降。","limitation":"样本小、疗程短，缺少安慰剂；组内改善不能证明特异疗效，颗粒重金属结果也不等于整体安全性已确立。","citation":"Frontiers in Pharmacology，16:1668985","url":"https://www.frontiersin.org/journals/pharmacology/articles/10.3389/fphar.2025.1668985/pdf"}
    ]
  },
  "41": {
    "level": "低确定性", "tags": ["溃疡性结肠炎"],
    "summary": "黄芩汤联合美沙拉嗪有短期症状和总有效率信号，但盲法与随机报告不足。",
    "application": "主要研究为黄芩汤或颗粒联合美沙拉嗪，对照美沙拉嗪；不能将结果解释为单独替代标准诱导或维持治疗。",
    "studies": [
      {"type":"系统评价 / Meta分析 · 2022","title":"黄芩汤联合美沙拉嗪治疗溃疡性结肠炎","sample":"6项随机研究，565例","result":"总有效率 RR 1.24（1.14–1.35，5项，470例）；治愈率 RR 1.56（1.23–1.98）。","limitation":"三项研究随机方法不清，均未实施受试者盲法；腹痛评分差异未达统计学显著，长期复发资料有限。","citation":"Computational and Mathematical Methods in Medicine，2022:9666646","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC9388247/"}
    ]
  },
  "42": {
    "level": "低确定性", "tags": ["反流性食管炎", "胃食管反流病"],
    "summary": "反流性食管炎有症状与胃镜结局信号，但效应值可能受小样本、低质量试验和发表偏倚放大。",
    "application": "多为旋覆代赭汤加减单用或联合抑酸、促动力药；加减、合方与联合西药结果不能全部归于原方。",
    "studies": [
      {"type":"Meta分析 · 2019","title":"旋覆代赭汤加减治疗反流性食管炎","sample":"26项随机研究，3132例","result":"临床综合疗效 OR 4.07（3.28–5.04）；胃镜疗效 OR 2.02（1.27–3.19）。","limitation":"原文明确指出纳入研究数量与质量有限，需大样本、多中心、双盲试验；OR不是治愈率。","citation":"中国中医药信息杂志，2019","url":"https://yalu-lib.ynu.edu.cn/article/detail.aspx?id=7001395922"}
    ]
  },
  "54": {
    "level": "低确定性", "tags": ["急性胰腺炎", "肠梗阻"],
    "summary": "急性胰腺炎研究多为常规治疗基础上的联合干预，报告部分恢复指标改善，但不能证明降低死亡率。",
    "application": "研究多在常规支持、禁食及监护基础上加用大承气汤或加减方；峻下方绝不可据卡片自行用于腹痛、便秘或肠梗阻。",
    "studies": [
      {"type":"随机对照 · 2023","title":"大承气汤用于轻症急性胰腺炎的炎症与胃肠功能","sample":"48例完成分析，常规治疗组与大承气汤组各24例，治疗7天","result":"大承气汤组CRP、PCT、IL-6较低；首次排便3.12±0.75天 对4.39±0.76天，首次排气1.62±0.65天 对2.80±0.65天，均P<0.05。","limitation":"68例入组后仅48例进入分析，样本小、单中心、短疗程且联合常规治疗；不能证明降低死亡率或外推至中重症。","citation":"中华危重病急救医学，35:170–176","url":"https://rs.yiigle.com/cmaid/1449544"}
    ]
  },
  "56": {
    "level": "有限信号", "tags": ["功能性便秘"],
    "summary": "两项较高质量安慰剂试验支持功能性便秘的部分结局，但总体试验仍存在中高偏倚风险，东亚以外人群证据不足。",
    "application": "系统综述纳入功能性与非功能性便秘；主要结局包括完全自发排便、完全反应率和患者满意率，而非笼统总有效率。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2021","title":"麻子仁丸治疗便秘","sample":"17项试验，1681例","result":"两项较高质量试验：每周完全自发排便 MD 0.95次（0.56–1.35）；完全反应率 RR 1.43（1.20–1.71）。与不用麻子仁丸相比，不良事件未增加（P=0.99）。","limitation":"总体17项试验为中高偏倚风险；与常规药比较的患者满意率仅为低质量证据，东亚以外及非功能性便秘人群仍需研究。","citation":"Phytomedicine，82:153459；PMID 33486266","url":"https://pubmed.ncbi.nlm.nih.gov/33486266/"}
    ]
  },
  "66": {
    "level": "低确定性", "tags": ["冠心病心绞痛", "胃炎"],
    "summary": "冠心病心绞痛有联合常规治疗信号，但不能替代抗血小板、调脂、血运重建等循证治疗。",
    "application": "研究多为小陷胸汤加味联合常规西药，对照常规西药；胸痛须先排除急性冠脉综合征等急症。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2020","title":"小陷胸汤加味治疗冠心病心绞痛","sample":"12项随机试验，925例；纳入研究质量均为C级","result":"心绞痛总有效率 RR 1.209（1.129–1.295）；心电图总有效率 RR 1.223（1.104–1.354）。","limitation":"纳入研究质量均为C级，联合常规西药且使用加味方；短期症状与心电图改善不能证明减少心梗或死亡。","citation":"光明中医，35(19)","url":"http://m.qikan.cqvip.com/Article/ArticleDetail?id=7103246852"}
    ]
  },
  "73": {
    "level": "低确定性", "tags": ["慢性心力衰竭", "水肿"],
    "summary": "五苓散类方联合常规治疗有短期心功能指标信号，但不能替代指南导向药物和器械治疗。",
    "application": "系统评价纳入五苓散加减方，常见结局为总有效率、BNP和LVEF；原方与加味方、替代指标与临床硬终点须区分。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2022","title":"五苓散加减方治疗慢性心力衰竭","sample":"19项研究，1631例","result":"总有效率 RR 1.21（1.15–1.27）；BNP WMD −269.14（−349.25 至 −189.04）；LVEF WMD 8.80个百分点（5.93–11.68）。","limitation":"漏斗图提示潜在发表偏倚；加味方与短期替代指标不能证明减少住院或死亡，液体和电解质管理须由医生评估。","citation":"Journal of Thoracic Disease，14:1232–1242；PMID 35572882","url":"https://pubmed.ncbi.nlm.nih.gov/35572882/"}
    ]
  },
  "77": {
    "level": "低确定性", "tags": ["慢性心力衰竭", "眩晕"],
    "summary": "心衰汇总研究样本较小，仅能提示常规治疗基础上的辅助信号；不能证明长期生存获益。",
    "application": "常见研究为苓桂术甘汤加减联合常规心衰治疗，或用于眩晕症状；不同病名结果不能相互外推。",
    "studies": [
      {"type":"Meta分析 · 2011","title":"苓桂术甘汤及其加味辅助治疗慢性心力衰竭","sample":"4项随机试验，280例","result":"总有效率 OR 2.79（1.43–5.46）；原方亚组LVEF WMD 4.77个百分点（2.04–7.50），加味方亚组 WMD 11.50个百分点（6.39–16.61）。","limitation":"仅4项小样本研究，原方与加味方亚组差异大；短期替代指标不能证明减少住院或死亡。","citation":"中国实验方剂学杂志，17(16):243–247","url":"http://lib.cqvip.com/Qikan/Article/Detail?id=38884652"}
    ]
  },
  "78": {
    "level": "低确定性", "tags": ["慢性心力衰竭", "水肿"],
    "summary": "最新证据图谱显示研究数量不少，但全部系统综述均为极低方法学质量；含附子，安全性报告也不充分。",
    "application": "研究主要为真武汤或加味方联合常规心衰治疗；多数为中国单中心、小样本、短疗程试验，常见证型为心肾阳虚、阳虚水泛。",
    "studies": [
      {"type":"证据图谱 · 2026","title":"真武汤治疗慢性心力衰竭的临床证据图谱","sample":"166项随机试验、14篇系统综述/Meta分析","result":"研究报告方向以潜在辅助获益为主，常见结局为LVEF、NYHA心功能分级和利钠肽；证据图谱不给出统一合并疗效。","limitation":"全部系统综述AMSTAR-2均为极低质量；随机、盲法、随访和不良事件报告不足。附子需规范炮制、剂量与监护，不能把未报告毒性当作安全。","citation":"Frontiers in Cardiovascular Medicine，13:1866697","url":"https://www.frontiersin.org/journals/cardiovascular-medicine/articles/10.3389/fcvm.2026.1866697/full"}
    ]
  },
  "89": {
    "level": "低确定性", "tags": ["室性早搏", "心律失常"],
    "summary": "室性早搏等心律失常研究有症状和早搏次数信号，但心电图变化不能证明降低猝死或卒中风险。",
    "application": "研究多为炙甘草汤加减联合抗心律失常药或常规治疗；含甘草，长期或大剂量使用需关注血压、低钾与药物相互作用。",
    "studies": [
      {"type":"系统综述 / Meta分析 · 2022","title":"炙甘草汤治疗室性早搏","sample":"19项随机研究，1758例","result":"总有效率 RR 1.27（1.20–1.35）；不良反应 RR 0.20（0.10–0.40），部分早搏与症状指标改善。","limitation":"试验质量较低、盲法不足，干预与疗程异质；安全性报告有限，不能据此停药或替换抗心律失常治疗。","citation":"Frontiers in Cardiovascular Medicine，9:795903","url":"https://www.frontiersin.org/articles/10.3389/fcvm.2022.795903/pdf"}
    ]
  },
  "105": {
    "level": "结果不一致", "tags": ["偏头痛"],
    "summary": "双盲安慰剂试验显示部分疼痛强度时点有差异，但组间头痛天数、频率和止痛药用量未见显著差异。",
    "application": "研究使用改良吴茱萸汤颗粒，限定寒凝血瘀阻络证偏头痛患者；结果不能外推到任意加减、剂量或长期煎服。",
    "studies": [
      {"type":"双盲随机安慰剂对照 · 2018（2017在线）","title":"改良吴茱萸汤颗粒治疗偏头痛","sample":"78例，治疗组51例、安慰剂27例；治疗12周、随访4周","result":"第8周疼痛强度组间有差异（P<0.05）；头痛天数、发作频率和止痛药用量组间无显著差异（P>0.05）。","limitation":"样本小，主要组间结局多未显著；作者仅称“可能有效”。吴茱萸毒性及合并用药风险须专业评估。","citation":"Chinese Journal of Integrative Medicine，24:409–414；PMID 28741060","url":"https://pubmed.ncbi.nlm.nih.gov/28741060/"}
    ]
  },
  "110": {
    "level": "有限信号", "tags": ["病毒性上呼吸道感染"],
    "summary": "多中心双盲研究在48小时主要时点未达显著差异，较晚时点出现信号，应避免只截取阳性结果。",
    "application": "研究对象为特定中医证型的病毒性上呼吸道感染，使用标准化配方颗粒；含麻黄，心血管与特殊人群风险需评估。",
    "studies": [
      {"type":"多中心双盲随机对照 · 2025","title":"麻黄汤配方颗粒治疗病毒性上呼吸道感染","sample":"298例","result":"48小时临床治愈率21.95% 对14.29%，P=0.183，未达显著；60小时为55.49% 对39.46%，P<0.05。","limitation":"主要较早时点未显著，较晚分析需谨慎解释；特定制剂和证型结果不能外推到所有感冒，麻黄相关禁忌仍需评估。","citation":"Phytotherapy Research，39:1237–1247；DOI 10.1002/ptr.70023","url":"https://doi.org/10.1002/ptr.70023"}
    ]
  }
};
/* 证据条目键到 DATA.formulas 真实 id 的映射；不可把数组位置当方剂 id。 */
window.CLINICAL_EVIDENCE_FORMULA_IDS = {"0":0,"12":14,"14":16,"16":23,"18":20,"20":18,"23":40,"27":54,"30":55,"37":43,"39":56,"40":61,"41":66,"42":63,"54":73,"56":79,"66":51,"73":30,"77":27,"78":37,"89":109,"105":78,"110":17};
window.clinicalEvidenceForFormula = function (formula) {
  if (!window.CLINICAL_EVIDENCE) return null;
  var id = typeof formula === 'number' ? formula : formula && formula.id;
  if ((id == null || id < 0) && formula && formula.name && window.DATA) {
    for (var i = 0; i < DATA.formulas.length; i++) if (DATA.formulas[i].name === formula.name) { id = DATA.formulas[i].id; break; }
  }
  var map = window.CLINICAL_EVIDENCE_FORMULA_IDS || {};
  var keys = Object.keys(map);
  for (var k = 0; k < keys.length; k++) if (map[keys[k]] === id) return window.CLINICAL_EVIDENCE[keys[k]] || null;
  return null;
};
