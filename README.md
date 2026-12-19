# 伤寒论修习

一款面向初学者的《伤寒论》与中药学离线学习安卓 App。当前版本 **v3.1**，包名 `com.chuangge.shanghanlun`。

![伤寒论修习](docs/images/app-v3.png)

## 已实现的模块

- **条文学习**：宋本《伤寒论》398 条、10 篇分类、搜索、收藏、笔记和学习状态；详情页支持左滑下一条、右滑上一条。
- **胡希恕解读**：398 条学习精编与辨证要点，接入条文详情、每日一条、搜索、背诵卡和测验解析；附公开讲稿来源。
- **六经与方证**：六经八纲对照、六经传变、类方比较、113 首方剂及方药互查。
- **中药学**：150 味药、22 个分类、7 课药性总论、16 组类药辨析和 56 天学习计划。
- **学习系统**：84 天伤寒论计划、每日任务、背诵卡、随机与专项测验、错题本、连续打卡。
- **完全离线**：条文、方剂、药材和解读均内置；只有打开外部资料来源时才需要网络。

> 本项目仅用于经典学习与知识整理，不构成诊断、处方或用药建议。

## 下载

- 安卓安装包见 [Releases](https://github.com/huang1125677925/shanghanlun-study/releases)。
- 覆盖升级时使用相同签名的安装包，**不要先卸载旧版**，以免清除本地学习记录。

## 仓库结构

```text
app/www/                 离线单页应用（HTML / CSS / JavaScript）
android/                 原生 WebView 安卓壳、资源与清单
build/                   内容源数据、整理脚本和构建后的数据
scripts/build_apk.sh     便携 APK 构建脚本
scripts/validate_data.py 内容完整性检查
docs/images/             README 预览图
.github/workflows/       自动构建与数据校验
```

`app/www/data.js` 是生成文件。迭代条文、药材或课程时，优先修改 `build/` 中的源数据或内容脚本，再重新生成，避免只改生成文件后被覆盖。

## 本地预览

只需要 Python，无需安装前端依赖：

```bash
python3 -m http.server 8765 --directory app/www
```

浏览器访问 `http://127.0.0.1:8765`。

## 重新生成应用数据

```bash
python3 build/build_data.py
python3 scripts/validate_data.py
```

该命令会同步生成 `app/www/data.js`。APK 构建脚本还会把它复制到 `android/assets/www/`。

### 内容维护脚本

- `build/prep_data.py`：清洗条文与方剂，生成 `clean_core.json`。
- `build/build_herbs.py`：重新整理药材内容，需要 `requests`、`beautifulsoup4`，会访问公开药典接口。
- `build/build_hu.py`：维护胡希恕条文学习精编。
- `build/build_data.py`：合并全部内容并生成 App 数据；日常迭代主要使用此脚本。

原始讲稿下载缓存不进入公开仓库。仓库已保留当前整理后的 `hu_notes.json` 与 `herbs_built.json`，因此正常构建 App 不需要重新抓取网站。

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

- 重新生成并校验 398 条、398 条解读、113 方和 150 味药数据；
- 检查 JavaScript 语法；
- 构建未签名 APK，并作为 workflow artifact 保存。

正式 Release 的签名 APK仍应在受控环境中构建，不建议把正式私钥直接放入公开仓库。

## 内容来源与许可证

内容来源、精编方式和版权说明见 [NOTICE.md](NOTICE.md)。

当前仓库**尚未选择开源许可证**。代码公开不代表放弃版权；在接受外部贡献或二次分发前，建议另行确定合适的代码许可证与内容使用条款。
