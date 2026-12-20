# 伤寒论修习

一款面向中医初学者的离线学习安卓 App：以《伤寒论》398 条原文与胡希恕解读为主线，配套中药学 150 味药、六经方证、84 天学习计划；提供可旋转的离线 3D 人体、十四经脉、362 经穴与《针灸大成》辅助讲解，并支持任选 113 方中的两首进行对比。**v5.2** 新增「显示胡希恕解读」全站总开关，并把条文页识别脉象改为与方剂同行的精简标签；v5.1 起支持任选两条原文对比，并按条文语境精准识别单脉与相兼脉；v5.0 起内置脉诊学习模块（诊脉 6 讲、二十八脉、10 组类脉鉴别、六经与 12 组相兼脉、150 条含脉原文索引和自测）。包名 `com.chuangge.shanghanlun`。

![伤寒论修习](docs/images/app-v5.2.1.png)

## 已实现的模块

- **条文学习**：宋本《伤寒论》398 条、10 篇分类、搜索、收藏、笔记和学习状态；详情页支持左滑下一条、右滑上一条。
- **条文对比（v5.1）**：从任一条文详情进入对比，可任选两条原文、交换左右，附常用对照预设。并排对读完整原文、篇章、关联方剂、识别脉象、胡希恕要点与学习状态，自动归纳共同/独有项，并可继续进入方剂对比或脉象详情；最近对比记录仅存本机。返回沿用来源页与滚动位置恢复。
- **胡希恕解读**：398 条学习精编与辨证要点，接入条文详情、每日一条、搜索、背诵卡和测验解析；附公开讲稿来源。v5.2 起「我的 → 设置」提供全站总开关，关闭后所有页面不再显示解读内容与相关要点，搜索也不再命中解读文本；开关状态保存在本机。
- **条文脉象标签（v5.2）**：条文页不再展示独立「脉诊联动」大卡片，识别出的脉象以精简标签与方剂放在同一行、靠右显示（如第 62 条：沉脉、迟脉），不单独占行，点击直达脉象详情。
- **六经与方证**：六经八纲对照、六经传变、类方比较、113 首方剂及方药互查。
- **方剂对比（v4.1）**：从方剂列表或详情页任选两方、交换左右，提供常用对比预设；自动分析共有药与各自独有药、药味重合度、共有药剂量/炮制差异，并排展示类方归属、功效、主治、煎服法和方后注。关联条文按两方共有与各自独有分组，可直接回到原文；最近对比记录仅保存在本机。
- **全局导航（v4.2）**：顶部返回按钮与手机系统返回键都沿应用内历史回到实际来源页，不再固定跳回模块首页；按历史项恢复滚动位置，并保留原文/方剂/本草筛选、方剂对比组合、测验答题状态、经络筛选及 3D 选穴。直接打开深层链接时，返回才会回对应模块首页，避免退出或形成返回循环。
- **中药学**：150 味药、22 个分类、7 课药性总论、16 组类药辨析和 56 天学习计划。
- **脉诊学习（v5.0）**：以脉位、脉率、脉律、脉力、脉长、脉宽、紧张度、流利度八要素组织知识；包含诊前准备、布指、举按寻、五十动、三部比较与四诊合参等 6 讲。二十八脉按六大类展示指下特征、主病纲要、机理、诊察技巧和相似脉；10 组类脉鉴别、六经脉证与 12 组相兼脉辅助对读。覆盖 150 条含“脉”原文；v5.1 起从原文“脉”字语境统一生成条文—脉象映射，相兼脉拆为单脉（如“脉浮紧”→浮、紧），并排除否定句、校注异文和“短气”“经脉动惕”等非脉名用字；当前 138 条识别到具体脉名、22 脉有直接条文。支持学习状态、收藏、笔记、自测和来源页返回。
- **经络穴位（v4.0）**：十四经脉、362 经穴（含印堂）、671 个三维坐标、66 段体表经线、20 条骨度分寸。支持 3D 拖动旋转/缩放、正背左右视图、经脉筛选、穴位搜索与点选定位；每穴附 GB/T 12346-2021 国标定位、现代主治关键词、特定穴标签、风险提示、《针灸大成》考正穴法与主治原文，可标记在学/已掌握、收藏、写笔记。另含《针灸大成》8 篇选读、入门六讲、经穴速查与经络自测。
- **学习系统**：84 天伤寒论计划、每日任务、背诵卡、随机与专项测验、错题本、连续打卡；经络与脉诊学习同样计入进度、笔记汇总与每日活动值。
- **完全离线**：条文、方剂、药材、脉诊、解读、三维模型、经线与古籍选读均内置；只有主动打开外部资料来源时才需要网络。

> 本项目仅用于中医经典、中药学、经络腧穴与脉诊知识学习，不构成诊断、处方、用药或自行针刺/艾灸指导。三维模型为示意；不得据单一脉名自我诊断、预测疾病或选方，明显不适或脉律异常应及时就医。

## 下载

- 安卓安装包见 [Releases](https://github.com/huang1125677925/shanghanlun-study/releases)。
- 覆盖升级时使用同一签名的安装包，**不要先卸载旧版**，以免清除本地学习记录。
- 数据键 `shl_state_v2` 沿用至 v5.2.1；旧版学习记录会在首次加载时自动补齐经络、方剂对比、条文对比、脉诊与设置字段（解读开关默认开启）。

## 仓库结构

```text
app/www/                     离线单页应用（HTML / CSS / JavaScript）
  three.min.js, GLTFLoader.js  Three.js r128 离线依赖（MIT）
  jingluo_data.js             生成的经络穴位数据
  jingluo_model.js            内嵌的离线 GLB 人体模型（base64）
  jingluo_ui.js               经络模块 UI、3D 查看器、测验与路由
  pulse_data.js               生成的二十八脉、方法课与条文索引
  pulse_ui.js                 脉诊学习、鉴别、自测与条文双向联动
android/                     原生 WebView 安卓壳、资源与清单
build/                       内容源数据、整理脚本和生成数据
  jingluo_sources.json        经络/古籍源数据（由标准与公开资料整理）
  jingluo_skin.glb            简化皮肤模型（来自 Acu361 / Z-Anatomy）
  build_jingluo.py            生成 jingluo_data.js
  build_jingluo_model.py      将 GLB 内嵌为 jingluo_model.js
  pulse_sources.json          脉诊内容源（单脉条号由原文语境生成，不手填）
  build_pulse.py              生成并校验 pulse_data.js
scripts/build_apk.sh         便携 APK 构建脚本（含数据生成与资源同步）
scripts/validate_data.py     内容完整性与资源同步检查
docs/images/                 README 预览图
.github/workflows/           自动构建与数据校验
```

`app/www/data.js`、`app/www/jingluo_data.js`、`app/www/jingluo_model.js`、`app/www/pulse_data.js` 是生成文件。迭代内容时，优先修改 `build/` 中的源数据或脚本后重新生成，避免只改生成文件被覆盖。

## 本地预览

只需要 Python，无需安装前端依赖：

```bash
python3 -m http.server 8765 --directory app/www
```

浏览器访问 `http://127.0.0.1:8765`。经络页建议使用支持 WebGL 的浏览器（Chrome / Edge / Safari）；不支持 WebGL 时会自动回退为文字版经穴速查提示，不影响阅读与检索。

## 重新生成应用数据

```bash
python3 build/build_data.py
python3 build/build_jingluo.py
python3 build/build_jingluo_model.py
python3 build/build_pulse.py
python3 scripts/validate_data.py
```

- `build_data.py` 生成 `app/www/data.js`；
- `build_jingluo.py` 读取 `build/jingluo_sources.json` 生成 `app/www/jingluo_data.js`；
- `build_jingluo_model.py` 将 `build/jingluo_skin.glb` 内嵌为 `app/www/jingluo_model.js`；
- `build_pulse.py` 校验 28 脉、分类、方法课和条文引用，按原文“脉”字语境生成条文—脉象映射与 `app/www/pulse_data.js`；
- `validate_data.py` 校验 398 原文、398 解读、113 方、150 药、84 天、56 天，以及 14 经、362 穴、671 坐标、66 段经线、8 篇选读、6 讲、20 条骨度，并检查脉诊 8 要素、28 脉、6 讲、10 组鉴别、12 组相兼脉、150 条原文索引、138 条具体脉名映射、关键误识排除案例与双向一致性，以及 `app/www` 与 `android/assets/www` 逐字节同步与 GLB 魔数。
- APK 构建脚本会自动运行上述步骤，并把全部前端资源复制到 `android/assets/www/`。

### 内容维护脚本

- `build/prep_data.py`：清洗条文与方剂，生成 `clean_core.json`。
- `build/build_herbs.py`：重新整理药材内容，需要 `requests`、`beautifulsoup4`，会访问公开药典接口。
- `build/build_hu.py`：维护胡希恕条文学习精编。
- `build/build_jingluo.py` / `build/build_jingluo_model.py`：维护经络源数据与离线 3D 模型资源；源数据已整理入库，正常构建无需联网。
- `build/build_pulse.py`：维护脉诊学习数据，按“脉”字语境自动识别单脉/相兼脉并生成双向条文映射；诊脉操作参照 GB/T 40665.4—2021，正常构建无需联网。

原始讲稿下载缓存不进入公开仓库。仓库已保留当前整理后的源数据与生成结果，因此正常构建 App 不需要重新抓取网站。

## 构建 APK

### 环境

- JDK 17（`javac`、`jar`）
- Python 3
- Node.js（用于 JavaScript 语法检查，可选）
- `zip`
- Android SDK：Platform `android-34`、Build Tools

标准 SDK 布局下：

```bash
export ANDROID_HOME=/path/to/android-sdk
bash scripts/build_apk.sh
```

也可以单独指定工具位置：

```bash
export ANDROID_BUILD_TOOLS_DIR=/path/to/build-tools/34.0.0
export ANDROID_PLATFORM_JAR=/path/to/platforms/android-34/android.jar
bash scripts/build_apk.sh
```

未提供签名配置时，脚本在 `dist/` 生成**未签名 APK**，仅供构建验证，不能直接用于覆盖升级。

### 可选签名

签名文件和密码只通过本机环境变量提供，禁止提交到仓库：

```bash
export SHL_KEYSTORE=/secure/path/shl.keystore
export SHL_KEY_ALIAS=shl
export SHL_STORE_PASS='your-store-password'
export SHL_KEY_PASS='your-key-password'
bash scripts/build_apk.sh
```

脚本会在 `dist/` 生成带版本号的签名 APK。正式发布时应始终使用同一签名，才能覆盖升级并保留用户数据。

## 推荐迭代流程

1. 从 `main` 新建功能分支。
2. 修改 `app/www/` 的界面，或修改 `build/` 的内容源。
3. 运行数据生成与校验，并在浏览器中回归主要学习流程。
4. 修改 `android/AndroidManifest.xml` 中的 `versionCode`、`versionName`。
5. 构建并检查 APK，再提交代码、推送分支。
6. 合并后创建对应 Git tag 与 Release，将签名 APK 作为 Release 附件上传。

**兼容性约定**：本地数据键 `shl_state_v2` 目前继续沿用。除非已经写好数据迁移逻辑，否则不要修改该键名、应用包名或正式签名。

## 自动构建

每次 push 和 pull request 都会运行 GitHub Actions：

- 重新生成并校验 398 条、398 条解读、113 方和 150 味药数据，以及 14 经、362 穴的经络数据、离线 3D 资源与完整脉诊数据；
- 检查 `app.js`、`jingluo_ui.js`、`pulse_ui.js` 的 JavaScript 语法；
- 构建未签名 APK，并作为 workflow artifact 保存。

正式 Release 的签名 APK 仍应在受控环境中构建，不建议把正式私钥直接放入公开仓库。

## 内容来源与许可证

内容来源、精编方式和版权说明见 [NOTICE.md](NOTICE.md)，其中包含脉诊操作规范与学习边界。经络三维坐标、经线与皮肤模型来自 Acu361（CC BY-SA 4.0），模型源自 Z-Anatomy（CC BY-SA 4.0）与 BodyParts3D（CC BY-SA 2.1 Japan）；Three.js r128 为 MIT。

当前仓库**尚未选择开源许可证**。代码公开不代表放弃版权；在接受外部贡献或二次分发前，建议另行确定合适的代码许可证与内容使用条款。
