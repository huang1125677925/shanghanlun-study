# 内容来源与版权说明

## 经典原文

App 收录《伤寒论》通行条文、方剂组成与煎服法，用于经典学习、检索和背诵。古籍原文属于公共领域；项目中的整理、分类和学习界面由本项目维护。

## 胡希恕条文解读

“胡希恕解读”栏目依据公开讲稿进行压缩、清理与学习性整理，不是逐字原话，也不以整理文本替代原讲稿。少数原讲稿仅录原文或音频缺略的条文，已在 App 中明确标注；补充内容只作为胡老六经八纲方法的学习提示。

公开资料入口：

- 伤寒论百科讲稿索引：https://shanghan.cn/sitemap.xml
- 逐条讲稿示例：https://shanghan.cn/jiedu/15 、https://shanghan.cn/jiedu/125
- 中华典藏公开章回：https://www.diancang.xyz/xuanxuewushu/19625/356662.html
- 北京市中医药管理局相关资料：https://zyj.beijing.gov.cn/sy/whkp/201912/t20191219_1309458.html
- 北京中医药大学相关资料：https://www.bucm.edu.cn/kxyj/1d4d493151d84c4babf9bd8b10d6767c.htm

原始讲稿全文缓存、章回抓取缓存不纳入本仓库。讲稿及原有注释的权利归原作者、整理者或相关权利人所有。若后续计划商业分发，应另行核实内容授权。

## 中药学内容

药材的现代来源、性味归经、功能主治、用法用量和注意事项，主要参照《中国药典》公开条目整理；每味药在 App 中保留相应来源入口。

- 中国药典在线公开条目：https://ydz.chp.org.cn/#/database?bookId=1&directoryId=9
- 国家高等教育智慧教育平台课程框架：https://higher.smartedu.cn/course/68d76c8fb837bc2a2fe83f9b

《本经》《别录》等经典文本用于学习对照。现代规范、古代文献与项目学习提示分栏展示，不将不同来源混写成同一结论。

## 使用边界

本项目面向中医经典、中药学与经络腧穴学习，不提供个体化诊断、治疗方案或处方。高风险药材、剂量和煎服法均不得被理解为自行用药指导；三维经络与穴位内容不得被理解为自行针刺、艾灸或放血指导。

第三方内容、商标和网站名称仅用于注明来源，其权利归各自权利人所有。如权利人对整理内容有异议，可通过 GitHub Issues 联系仓库维护者处理。

## 经络穴位模块与《针灸大成》

经络穴位模块（v4.0）用于中医经络与腧穴知识的辅助学习，不用于自我针刺、艾灸、放血或替代临床诊疗。

- **国家标准定位**：经穴名称、归经与定位文字据 GB/T 12346-2021《经穴名称与定位》（362 个经穴，含印堂）及相关公开标准资料整理；App 仅作学习性编排，不能替代标准全文与专业取穴示教。
- **古籍原文**：明·杨继洲《针灸大成》为公版古籍，经穴位主文据公开整理本转简体；《灵枢·经脉》十二经病候为公共领域古籍。古籍中的针刺深度、留针呼吸、灸壮数仅作文献阅读，切勿照做。
- **现代主治关键词**：参考《Chinese Acupuncture and Moxibustion》（1999）及 WHO 2008 经穴定位资料，经 TARA / AcuAtlas 整理为学习检索关键词；不是诊断或自行治疗依据。
- **三维穴位坐标、经线与皮肤模型**：来自 Acu361 v1.0.1（https://github.com/Elwyn921/Acu361 ，DOI: 10.5281/zenodo.24448101 ，数据许可 CC BY-SA 4.0）。本项目将其 `data/points.json`、`meridians.json`、`rulers.json` 与 `data/body/skin.glb` 转为离线数据与内嵌模型，并在其上叠加学习界面；未修改原始皮肤网格几何。Acu361 数据改编自 Z-Anatomy，皮肤模型源自 Z-Anatomy 与 BodyParts3D。
- **Z-Anatomy**：Gauthier Kervyn 等，"Z-Anatomy - The libre 3D atlas of anatomy"，CC BY-SA 4.0，https://github.com/Z-Anatomy/Models-of-human-anatomy 。
- **BodyParts3D**：The Database Center for Life Science，CC BY-SA 2.1 Japan，https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html 。
- **Three.js**：r128 及其 GLTFLoader，MIT License，Copyright 2010-2021 Three.js Authors，https://github.com/mrdoob/three.js 。相关文件保留原始许可声明；本项目仅将其用于离线 WebView 内渲染三维人体。

上述 CC BY-SA 4.0 数据及改编内容按相同许可共享。若再分发本项目的经络三维数据或皮肤模型，请保留本署名、许可与来源说明。

## 经络模块使用边界

经络穴位页面所展示的三维人体、经线与穴位点为学习示意，存在模型简化、投影近似与个体差异，不能替代真实体表标志、骨度分寸与执业医师定位。穴位风险提示仅用于提醒眼周、颈部、胸背、会阴、孕期等部位的操作边界，不提供针刺深度教学。若有健康问题，请及时就医。

