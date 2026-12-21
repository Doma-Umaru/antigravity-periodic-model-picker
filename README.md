# Antigravity Periodic Model Picker（模型元素周期表插件）

[![Version](https://img.shields.io/badge/version-1.6.1-3D6470.svg)](#)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-60a5fa.svg)](https://doma-umaru.github.io/antigravity-periodic-model-picker/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-4ade80.svg)](#)

面向 **Google Antigravity 2.0**（配合 [`chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch)）的非侵入式选模型弹窗增强插件：将原生「模型 / Model」弹出菜单实时重塑为 **118 号标准 IUPAC 元素周期表**，同时完整保留「编排器」、Claude / GPT 等非元素模型、「查看用量」入口及原生思考深度选项。

> **免安装在线试玩**：👉 **[打开 GitHub Pages 交互式 Live Demo](https://doma-umaru.github.io/antigravity-periodic-model-picker/)**（100% 纯前端离线同款代码，支持体验 `ne4`/`h1` 键盘召唤、右键思考深度与 `📌` 配方钉选、`Tab` 物理档案翻面、`18 Ar` 下线 / `22 Ti` 受限编年史、`101 Md` 门捷列夫冠名、`📜 1869 手稿` 皮肤与 `☢` 本地热力图）。

---

## 核心特性

### 1. 标准 118 号元素周期表 & 科学美学（v1.6.0）

- **1–18 精简 / 1–118 全表瞬切**：
  - 默认以 **1–18 前三周期精简视图** 打开，开放的元素模型（如 `Gemini 4 Hydrogen (H)`、`Gemini Helium (He)`、`Gemini 4 Carbon (C)`、`Gemini 4 Neon (Ne)`，以及未来更高周期的 `Titanium` / `Gold` 等）在对应原子序数格内按 **原生 IUPAC 化学族系配色** 立体高亮；切到 `1–118` 全表时采用懒挂载扩展模板与底部锚定无跳动视口同步，零卡顿、零上跳且无底部留白。
  - **严格尊重元素周期表配色**：包括历史归档与纪念元素在内的全部 118 个元素始终保持各自化学族系原生色带，绝不篡改周期表色彩体系。
- **真实光学狭缝发射光谱 & 玻尔轨道耦合**：
  - 中庭检视卡（第 3–12 列空腔）左侧展示状态徽章与含 **5 位有效数字 IUPAC 原子量** 的元素标本块；背景融入基于真实 NIST 发射波长（`380–740nm`）的极细光学狭缝竖线光谱，切换模型或思考深度时触发克制的 `290ms` 量子跃迁微光；
  - 右侧贴边半出画 **玻尔电子壳层 + 元素简称原子核 SVG**（轨道运动随思考深度耦合，超高档附加虚线激发态轨道）；编排器则展示 **双原子分子共价键合图**（键级随思考深度变化，点击可在「键合图 ↔ 化学式 `Neₓ + Hₘ`」间自由切换）；独立 `Claude` 模型展示精简水印（如 `Opus 5.5` / `Sonnet 5.5`）。
- **`Tab` / `档案` 物理档案翻面、模型编年史 & 门捷列夫冠名标记**：
  - 悬停任意元素按 `Tab` 或点右上角 **`档案`**，翻转查看全部 118 号元素的电子排布（含 `Cr`/`Cu`/`Au` 等 Aufbau 过渡金属特例）、鲍林电负性、常温物态与化学发现年份；
  - 内置 **Gemini 元素模型官方编年史**：在役元素（`1 H` `2026-11-12`、`2 He` `2026-12-18`、`6 C` `2026-11-10`、`10 Ne` `2026-11-18`）展示发布日期；已下线的首发元素 **`18 Ar`（Gemini 4 Argon）** 以原生稀有气体虚线框标记 **`已下线`** 与 **`2026-09-30 首发 → 2026-12-15 下线 · Carbon 接替`**；仅向授权安全防御机构定向开放的 **`22 Ti`（Gemini Titanium）** 以原生过渡金属点线框标记 **`受限开放`** 与 **`2026-12-16 发布 · Fairwind Beacon 安全防御专用`**；
  - 周期表唯一以门捷列夫命名的 **`101 Md`（钔 / Mendelevium）** 附带原生锕系配色的低调 **`✦ 门捷列夫冠名`** 纪念徽记。
- **双科学主题皮肤（`⚗ 实验室` ↔ `📜 1869 手稿`）**：
  - **`📜 1869 手稿`** 采用 100% 离线 SVG 纤维牛皮纸纹理 + 118 元素俄文手写体（`Опытъ системы элементовъ` / `1869 · СПб`），并专门针对深/浅色客户端分别调校为 **「深焙烟熏牛皮纸」**（深色护眼不刺眼）与 **「经典日光牛皮纸」**（浅色复古手稿质感）。

### 2. 极速交互、自定义配方、本地热力图 & 元素图鉴（v1.6.0）

- **左键直选 · 右键多级思考深度与编排器下钻**：
  - **左键单击**已解锁元素或停靠栏模型直接切换；**右键单击**任意模型在弹窗内智能避让边缘弹出实色二级菜单，配 **右侧 4 阶量子能级光点阵（`● ○ ○ ○` → `● ● ● ●`）**；支持防船板异步汉化竞态与编排器二/三级下钻（`编排模型` → `思考深度`，支持 `← 返回`）。
- **化学符号极速键盘召唤 & 方向键网格漫游**：
  - 打开弹窗直接盲打即可浮出紧凑命令条（未输入零占位）：输入 **`ne4`** / **`nex`** / **`h1`** / **`c3`** / **`op3`** / **`so2`** / **`or4`** + `Enter` 一步直切目标模型与思考深度（`0` 最低 / `1` 低 / `2` 中 / `3` 高 / `4` 超高，或 `l/m/h/x`）；输入任意未解锁元素符号（如 `au` / `md`）瞬查光谱与档案；`↑ ↓ ← →` 跨越中庭空腔漫游；有输入时按 `Esc` 先清空再关闭。
- **常用化学配方一键直达槽（3 槽自定义）**：
  - 停靠栏标题行右侧内置 3 个一键快捷配方（默认生成 `⚡ H·低`、`🧠 Ne·超高`、`🧩 编排`）；右键任意思考深度或编排器三级档位，点击右侧 **`📌`** 即可自由钉选/取消（满 3 槽自动轮换，持久化在 `localStorage`），点 `×` 或右键胶囊移除，清空后可一键恢复默认配方。
- **纯本地放射性使用热力图（100% 离线 `localStorage`）**：
  - 顶栏 **`☢ 热力`** 开关点亮 4 档相对频次热力发光与单行个人算力元素成分条（含总次数与一键 **`清空`**）；仅在浏览器本地记录切换计数，**零网络请求、不读取账户额度、不触碰后台接口**。
- **新元素合成图鉴（Elemental Dex）**：
  - 首次运行静默建档无打扰；未来账户中出现任何新解锁元素模型时，自动弹出可收起的 **`✨ 观测到新元素合成`** 纪念条与新元素微光提示，并在物理档案中记录首次观测日期。

---

## 前置要求

- 已安装 [Node.js](https://nodejs.org/) `>= 18.0.0`
- 已部署 [`chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch)（且 `user/config.json` 中 `enabled`、`modules.customJs`、`modules.customCss` 未关闭）

---

## 安装、查看状态与卸载

本插件采用 `chuanban-antigravity-theme-patch` 社区扩展的原子标记块协议（`/* __AG_PLUGIN_PERIODIC_MODEL_PICKER_START__ */`），会完整保留你现有的 `user/custom.js` 与 `user/custom.css` 自定义代码，并在首次写入前自动生成 `.periodic-picker.bak` 备份；保存后约 **2.5 秒**自动热重载生效，**无需重启 Antigravity**。

### 方式一：通过 Git 克隆安装

```bash
# 1. 克隆仓库
git clone https://github.com/Doma-Umaru/antigravity-periodic-model-picker.git
cd antigravity-periodic-model-picker

# 2. 安装（重复执行即可原地升级）
node install.mjs install

# 3. 查看安装状态与 config.json 模块检查
node install.mjs status

# 4. 无损卸载（仅剥离本插件标记块，保留你原有的自定义代码）
node install.mjs uninstall
```

### 方式二：直接下载 Release 压缩包

1. 前往仓库的 [Releases 页面](https://github.com/Doma-Umaru/antigravity-periodic-model-picker/releases) 下载最新压缩包（如 `antigravity-periodic-model-picker-v1.6.1.zip`）。
2. 解压到本地任意目录后，在该目录打开终端并执行：

```bash
node install.mjs install
```

> 如需指定非默认的 `theme-patch/user` 路径（例如在 WSL 中操作 Windows 宿主客户端），可追加 `--target-dir <路径>`，加 `--json` 可输出机器可读 JSON。

---

## 在线试玩 Demo、离线预览与测试

- **在线试玩（GitHub Pages）**：直接访问 [https://doma-umaru.github.io/antigravity-periodic-model-picker/](https://doma-umaru.github.io/antigravity-periodic-model-picker/)（由 `.github/workflows/pages.yml` 自动部署）。
- **本地离线预览**：双击或在浏览器打开仓库根目录的 [`preview.html`](preview.html)，即可完整体验深浅主题、中英切换、双皮肤、键盘直切、配方钉选、热力图与「模拟未来更多元素模型」。
- **运行自动化测试（16 项单元测试，零依赖）**：

```bash
npm test
# 或
node --test test/test.mjs
```

---

## 目录结构

```text
antigravity-periodic-model-picker/
├── periodic-model-picker.js     # 前端注入脚本（兼容 theme-patch user/custom.js 沙箱）
├── periodic-model-picker.css    # 周期表、中庭检视卡、1869 手稿皮肤与右键菜单样式
├── install.mjs                  # 幂等安装 / 状态检查 / 无损卸载 CLI
├── preview.html                 # GitHub Pages 在线 Demo & 本地离线交互预览页
├── test/test.mjs                # Node 自动化测试套件（16 项测试，零依赖）
├── .github/workflows/
│   ├── pages.yml                # GitHub Pages 在线 Demo 自动构建部署工作流
│   └── release.yml              # 打 tag 自动测试并发布 Release 压缩包工作流
├── package.json                 # 项目元信息与脚本
├── LICENSE                      # MIT 开源许可协议
└── README.md                    # 说明文档
```

## 特别鸣谢

- [chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch)：提供了精美稳定的 Antigravity 主题、字体与汉化底座，以及非侵入式的 `user/custom.{js,css}` 热重载社区扩展槽位，让各类衍生 UI 插件能够优雅共存。
- **Google Antigravity（反重力）**：从元素周期表选型创意、118 元素交互界面与右键思考深度子菜单实现，到科学美学、键盘直切、自定义配方、实机调试与自动化测试全程协同完成本项目。

---

## 免责说明

本项目为非官方开源前端视觉扩展，仅通过本地 `chuanban-antigravity-theme-patch` 用户配置层对选模型弹窗做纯 UI 渲染增强，不修改客户端安装包、不拦截网络请求、不接触鉴权凭据与账户额度接口，随时可通过 `node install.mjs uninstall` 一键还原。
