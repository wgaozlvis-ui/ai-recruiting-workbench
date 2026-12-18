# AI Recruiting Workbench · 招聘 BP 轻量工作台与 AI 技能套件

> **零后端、零依赖、单文件 HTML 本地优先招聘工作台** + **开箱即用的 HR AI Agent Skills**  
> 为一线招聘 BP、校招/社招负责人与精益 HR 团队设计，解决“多表割裂、进展无留痕、周报对账耗时、AI 提效难落地”的日常痛点。

[![Live Demo](https://img.shields.io/badge/Live%20Demo-在线体验-08685d.svg)](https://wgaozlvis-ui.github.io/ai-recruiting-workbench/)
[![License: MIT](https://img.shields.io/badge/License-MIT-24634f.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Runtime%20Deps-0-173d41.svg)](#项目架构)
[![Local-First](https://img.shields.io/badge/Storage-Local--First-4f7a8b.svg)](#隐私与安全设计)

👉 **在线体验 Demo（内置全脱敏产研示例数据）**：https://wgaozlvis-ui.github.io/ai-recruiting-workbench/

---

## 为什么做这个项目？

一线招聘 BP 的真实工作流往往卡在两个极端之间：
- **重型 ATS 系统**：流程繁琐、字段僵硬，记录个临时跟进或业务对齐要点要跳五六层页面；
- **纯 Excel / 飞书多维表**：管得了清单，但很难把 **OKR 目标对账、候选人阶段变更审计、业务面试题沉淀、按周自动生成周报** 串成闭环。

本项目将一线产研校招 + 社招实战中跑通的工具链彻底脱敏并开源，包含两部分：
1. **单文件本地招聘 BP 工作台（`docs/index.html`）**：无需部署服务器、无需安装数据库，双击打开或挂在 GitHub Pages 即可完整运行；所有修改保存在浏览器本地 `localStorage`，自带变更日志与 JSON 备份恢复。
2. **3 个实战级 HR AI Agent Skills（`skills/`）**：标准 `SKILL.md` 规范，可直接接入 Claude Code、Codex、Cursor、Antigravity 等 AI Agent，打通「JD 体检 → 简历初筛 → 漏斗周报」高频链路。

---

## 核心功能一览

### 1. 本地招聘 BP 工作台（7 大视图）

| 模块 | 核心能力 |
|---|---|
| **工作总览** | 周期入职目标可视化分格图、按日期排序的优先跟进队列、业务动态时间线、个人岗位交付对账表、阶段复盘指标 |
| **岗位需求** | 区分个人目标 / 部门需求 / 评审储备，管理编制审批、HC、优先级、业务面试重点与推进状态 |
| **候选人跟进** | 按校招/社招与阶段筛选、关键词实时检索、新增/编辑候选人、**强制记录更新依据与完整字段级变更历史** |
| **跟进事项** | 待办与已设跟进日的候选人自动合并提醒，标记完成或重新打开均强制留痕结论 |
| **业务与面试** | 按真实业务场景沉淀「业务上下文 → 与用人方对齐要点 → 高区分度面试追问题」，帮 HR 摆脱“只背 JD 不懂业务” |
| **周报与对账** | 按周期分岗位核对 Offer 发放/签回/入职数（保留历史核对快照），一键按自然周生成、复制或导出 **TXT / Markdown 周报** |
| **资料与备份** | 关联文档索引（支持飞书 / Notion / Confluence 等任意链接）、一键导出/恢复 JSON 备份（恢复与重置前自动先备份）、一键重置示例数据 |

> **工程细节**：内置 `navigator.locks` + `revision` 乐观并发校验，防止多标签页同时编辑互相覆盖；支持 `storage` 事件跨标签页同步；移动端窄屏完整响应式适配。

### 2. 配套 HR AI Agent Skills（`skills/`）

| Skill | 路径 | 解决什么问题 |
|---|---|---|
| **JD 质量与合规自查** | [`skills/jd-auditor/SKILL.md`](skills/jd-auditor/SKILL.md) | 排查就业歧视/平台限流词、校社招混写、空泛套话，直接输出官网版 + BOSS直聘高转化整改稿 |
| **简历 × JD 结构化初筛** | [`skills/resume-jd-matcher/SKILL.md`](skills/resume-jd-matcher/SKILL.md) | 四维循证评分（拒绝脑补打高分）+ 3–5 个针对简历疑点的面试深挖题 + 个性化邀约话术 |
| **招聘数据去重与漏斗周报** | [`skills/recruiting-weekly-report/SKILL.md`](skills/recruiting-weekly-report/SKILL.md) | 清洗多渠道重复候选人、高亮超 24h 未反馈与审批卡点、生成可直接发群的周报与工作台 JSON 增量 |

---

## 快速开始

### 方式一：直接体验（无需安装任何环境）

1. 下载本仓库后，直接用浏览器双击打开 [`docs/index.html`](docs/index.html) 即可体验全部功能（内置 100% 虚构的产研招聘示例数据）。
2. 或者在 GitHub 仓库 `Settings → Pages` 中选择 `Deploy from a branch` → `main` → `/docs`，即可一键上线属于你的在线预览页。

### 方式二：接入你自己的招聘数据并构建

环境要求：仅需 **Node.js 18+**（零 `npm install` 依赖）。

```bash
# 1. 克隆仓库
git clone https://github.com/wgaozlvis-ui/ai-recruiting-workbench.git
cd ai-recruiting-workbench

# 2. 按需编辑 data/ 目录下的 4 个 JSON 配置文件
#    - data/workspace.json : 团队名、负责人、周期、首页动态
#    - data/roles.json     : 个人目标岗位与部门编制需求
#    - data/business.json  : 业务场景与面试追问题库
#    - data/pipeline.json  : 候选人、跟进事项、阶段复盘与初始对账

# 3. 编译生成单文件 docs/index.html
npm run build

# 4. 运行构建与自动化校验（若本机有 Playwright + Edge/Chrome 将自动执行完整 E2E 测试）
npm run verify

# 5. 推送前执行隐私敏感信息扫描
npm run audit:privacy
```

### 方式三：在 AI Agent 中使用 HR Skills

将 `skills/` 目录下的任意子文件夹复制到你的 Agent Skills 目录即可自动激活：
- **Claude Code / Codex / Antigravity**：将 `skills/jd-auditor`、`skills/resume-jd-matcher`、`skills/recruiting-weekly-report` 放入全局或工作区 `skills/` 目录。
- **任意大模型对话**：直接将对应 `SKILL.md` 全文作为系统提示词或附件发给模型即可按工作流执行。

---

## 项目架构

```text
ai-recruiting-workbench/
├── data/                        # 可配置的业务数据层（全脱敏示例数据）
│   ├── workspace.json           # 空间元信息、周期配置、首页动态
│   ├── roles.json               # 周期目标与部门岗位需求
│   ├── business.json            # 业务场景、澄清要点与面试题
│   └── pipeline.json            # 候选人、跟进事项、复盘统计、初始对账
├── src/                         # 零依赖前端源码
│   ├── index.template.html      # 单文件 HTML 骨架
│   ├── workbench.css            # 桌面端 + 移动端响应式样式
│   ├── base.js                  # 状态管理、并发锁、备份恢复、首页总览
│   ├── edit.js                  # 表单校验、查重、字段级变更审计历史
│   ├── report.js                # 周期对账、自然周切片、TXT/Markdown 导出
│   └── views.js                 # 7 大视图渲染与事件路由
├── scripts/
│   ├── build.cjs                # 单文件编译器 + Schema/语法校验
│   ├── verify.cjs               # 自动化构建与无头浏览器 E2E 校验
│   └── audit-privacy.cjs        # 推送前隐私与敏感信息扫描脚本
├── skills/                      # 标准 Agent Skills（SKILL.md）
│   ├── jd-auditor/SKILL.md
│   ├── resume-jd-matcher/SKILL.md
│   └── recruiting-weekly-report/SKILL.md
└── docs/
    └── index.html               # 编译产出的单文件工作台（可直接用于 GitHub Pages）
```

---

## 隐私与安全设计

- **数据不出本机**：工作台没有任何后端接口或埋点，所有新增和修改仅写入你当前浏览器的 `localStorage`。
- **防误操作保护**：执行「恢复备份」或「重置示例数据」前，系统会自动先为你下载一份当前数据的 JSON 快照。
- **防泄密防线**：如果你 Fork 本仓库用于真实工作，强烈建议将仓库设为 **Private**，并在每次提交前运行 `npm run audit:privacy` 检查手机号、私人邮箱、内网域名或本地绝对路径。

---

## License

[MIT](LICENSE)
