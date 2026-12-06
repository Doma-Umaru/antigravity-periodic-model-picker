# Antigravity Periodic Model Picker（模型元素周期表插件）

[![Version](https://img.shields.io/badge/version-1.3.0-3D6470.svg)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-4ade80.svg)](#)

面向 **Google Antigravity 2.0**（配合 [`chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch)）的非侵入式选模型弹窗增强插件：将原生「模型 / Model」弹出菜单实时重塑为 **118 号标准 IUPAC 元素周期表**，同时完整保留「编排器」、Claude / GPT 等非元素模型、「查看用量」入口及原生思考深度选项。

---

## 核心特性

- **完整 118 号标准元素周期表**：
  - 当前账户已开放的元素系列模型（如 `Gemini 4 Hydrogen (H)`、`Gemini 4 Carbon (C)`、`Gemini 4 Neon (Ne)`，以及未来的 `Argon` / `Titanium` / `Gold` 等）会自动在对应原子序数格内按化学族系高亮发光，其余未解锁元素以低干扰实色轮廓呈现。
  - **1–3 周期中庭检视卡（第 3–12 列空腔）**：悬停或聚焦任意元素（含未解锁元素）或停靠区模型，实时展示原子序数、元素符号、中英文名、化学类别、相对原子质量、思考深度及操作提示。
- **左键直选 · 右键调整思考深度（v1.3.0）**：
  - **左键单击**已解锁元素或底部停靠栏模型，直接切换为该模型。
  - **右键单击**任意模型，在鼠标旁弹出实色二级菜单，实时采集并代理触发该模型原生支持的全部思考深度档位（如 `最低 / 低 / 中 / 高 / 超高`），弹出期间自动锁定检视卡防止滑过其他元素误切。
- **编排器与非元素模型停靠区**：
  - `Orchestrator / 编排器`、`Claude Opus`、`Claude Sonnet`、`GPT` 等非元素系列自动收纳于周期表下方停靠区（编排器附带关联元素角标如 `Ne`），既不挤占元素格子，也保证零遗漏。
- **双维度瞬切与无损还原**：
  - `[ 1–18 | 1–118 ]`：一键在短周期精简视图（若存在更重元素会自动扩展周期）与完整 118 元素全表之间切换。
  - `[ 周期表 | 列表 ]`：随时无损切回原生垂直列表，偏好自动持久化在 `localStorage`。
- **纯前端非破坏式接入**：
  - 零外部 npm 依赖、零网络请求、不改客户端 `.asar`；支持深浅色主题变量与中英界面语言自动跟随。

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

1. 前往仓库的 [Releases 页面](https://github.com/Doma-Umaru/antigravity-periodic-model-picker/releases) 下载最新压缩包（如 `antigravity-periodic-model-picker-v1.3.0.zip`）。
2. 解压到本地任意目录后，在该目录打开终端并执行：

```bash
node install.mjs install
```

> 如需指定非默认的 `theme-patch/user` 路径（例如在 WSL 中操作 Windows 宿主客户端），可追加 `--target-dir <路径>`，加 `--json` 可输出机器可读 JSON。

---

## 离线交互预览与测试

- **浏览器离线预览**：直接双击或用浏览器打开仓库根目录的 [`preview.html`](preview.html)，即可体验深浅主题切换、中英切换、左键切模型、右键思考深度二级菜单以及「模拟未来更多元素模型」。
- **运行自动化测试**：

```bash
npm test
# 或
node --test test/test.mjs
```

---

## 目录结构

```text
antigravity-periodic-model-picker/
├── periodic-model-picker.js   # 前端注入脚本（兼容 theme-patch user/custom.js 沙箱）
├── periodic-model-picker.css  # 周期表、中庭检视卡与右键二级菜单样式
├── install.mjs                # 幂等安装 / 状态检查 / 无损卸载 CLI
├── preview.html               # 离线浏览器交互预览页
├── test/test.mjs              # Node 自动化测试套件（零依赖）
├── package.json               # 项目元信息与测试脚本
├── LICENSE                    # MIT 开源许可协议
└── README.md                  # 说明文档
```

## 特别鸣谢

- **船板（[@Anarcadia](https://github.com/Anarcadia)）** 与 **[`chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch)**：提供了精美稳定的 Antigravity 主题、字体与汉化底座，以及非侵入式的 `user/custom.{js,css}` 热重载社区扩展槽位，让各类衍生 UI 插件能够优雅共存。
- **Google Antigravity（反重力）**：从元素周期表选型创意、118 元素交互界面与右键思考深度子菜单实现，到实机调试与自动化测试全程协同完成本项目。

---

## 免责说明

本项目为非官方开源前端视觉扩展，仅通过本地 `chuanban-antigravity-theme-patch` 用户配置层对选模型弹窗做纯 UI 渲染增强，不修改客户端安装包、不拦截网络请求、不接触鉴权凭据，随时可通过 `node install.mjs uninstall` 一键还原。
