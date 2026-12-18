# AI Recruiting Workbench · 全流程多行业招聘 BP 工作台与 AI 技能套件

> **零后端、零依赖、单文件 HTML 本地优先招聘工作台** + **全流程 6 大 HR AI Agent Skills**  
> 面向不同行业与岗位类型，打通 **「需求发掘 → JD 生成与合规自查 → 渠道寻访 → 简历筛选评分 → 面试题设计 → 面试纪要分析 → 谈薪防鸽 → 漏斗周报对账」** 端到端招聘闭环。

[![Live Demo](https://img.shields.io/badge/Live%20Demo-在线体验-08685d.svg)](https://wgaozlvis-ui.github.io/ai-recruiting-workbench/)
[![License: MIT](https://img.shields.io/badge/License-MIT-24634f.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Runtime%20Deps-0-173d41.svg)](#项目架构)
[![Local-First](https://img.shields.io/badge/Storage-Local--First-4f7a8b.svg)](#隐私与安全设计)

👉 **在线体验 Demo（内置 4 大行业全脱敏示例，可一键切换）**：https://wgaozlvis-ui.github.io/ai-recruiting-workbench/

---

## 界面预览

### 1. 工作总览 · 周期目标分格 + 实时招聘漏斗 + 优先跟进
![工作总览](docs/assets/preview-home.png)

### 2. 全流程招聘引擎 · 多行业 × 多岗位模板 + JD 生成与实时合规自查
![全流程招聘引擎与JD自查](docs/assets/preview-lifecycle-jd.png)

### 3. 简历结构化初筛 · 本地 JD 关键词覆盖分析 + 四维循证评分卡
![简历结构化初筛](docs/assets/preview-lifecycle-screen.png)

### 4. 周报与对账 · 岗位累计核对快照 + 一键导出 TXT / Markdown 周报
![周报与对账](docs/assets/preview-report.png)

---

## 核心特性

### 1. 多行业 × 多岗位模板一键切换（开箱适配不同业务）

内置 **4 大行业模板**，既可在「全流程招聘引擎」里按岗位随时切换，也可以一键将**整个工作台示例数据**切换为目标行业：

| 行业模板 | 内置岗位类型 | 典型业务场景与面试重点 |
|---|---|---|
| **互联网 / AI 产研** | 后端 / AI 全栈、B 端 SaaS / AI 产品、测开 QA | 高并发订单状态机、Agent/RAG 工程评测、SaaS 审批流、CI 自动化门禁 |
| **智能制造 / 电子硬件** | PIE 制程工艺、嵌入式软件（MCU/Linux）、品质 QE、硬件研发 | NPI 试产导入、4M1E 良率 8D 攻坚、RTOS/CAN 软硬联调、IATF16949 |
| **电商 / 内容消费与运营** | 信息流投放优化师（千川）、货架电商运营、短视频编导 / AI 内容 | 投产比 ROI 掉量归因、爆款素材迭代、前 3 秒留存与完播率复盘 |
| **企业职能 / 综合管理** | 招聘 BP / 人力资源专员、财务 BP / 经营分析专员 | 招聘漏斗异常诊断、AI 流程提效、业财融合预算与毛利拆解 |

### 2. 端到端全流程招聘闭环（8 大环节）

| 环节 | 工作台内置交互能力 | 对应 AI Agent Skill |
|---|---|---|
| **① 需求发掘** | Hiring Manager 访谈勾选清单、90 天交付与门槛对齐、一键写入「岗位需求」 | [`intake-discovery`](skills/intake-discovery/SKILL.md) |
| **② JD 生成自查** | 一键生成 BOSS直聘精简版 / 官网完整版 + **本地实时扫描就业歧视、年龄/院校硬限与空泛套话** | [`jd-auditor`](skills/jd-auditor/SKILL.md) |
| **③ 渠道寻访** | 行业专属布尔搜索表达式（猎聘/脉脉/GitHub）、对标企业画像、多风格破冰话术 | [`resume-jd-matcher`](skills/resume-jd-matcher/SKILL.md) |
| **④ 简历筛选** | 粘贴简历实时计算 **JD 核心词覆盖率 + 量化成果提取** + 四维打分卡 + 一键建档入库 | [`resume-jd-matcher`](skills/resume-jd-matcher/SKILL.md) |
| **⑤ 面试题设计** | 分行业高区分度业务场景题（附「✅ 高分信号 / 🚩 警惕红旗」），一键导出 Markdown 面试官评分卡 | [`interview-designer`](skills/interview-designer/SKILL.md) |
| **⑥ 面试纪要分析** | 粘贴逐字稿/飞书妙记自动检测 **STAR 完整度、量化证据与潜在风险信号**，一键回写候选人阶段 | [`interview-notes-analyzer`](skills/interview-notes-analyzer/SKILL.md) |
| **⑦ 谈薪与防鸽** | 交互式总包涨幅测算器、背调/防鸽检查清单、T+1 / T-7 / T-1 保温话术、一键创建入职待办 | [`recruiting-weekly-report`](skills/recruiting-weekly-report/SKILL.md) |
| **⑧ 漏斗对账周报** | 实时漏斗转化看板、周期累计对账（含历史核对快照）、自然周自动汇总并导出 TXT / Markdown | [`recruiting-weekly-report`](skills/recruiting-weekly-report/SKILL.md) |

> **工程细节**：单文件 HTML（零运行时依赖、断网可用）；内置 `navigator.locks` + `revision` 乐观并发锁防止多标签页编辑冲突；支持字段级变更审计历史、JSON 备份与自动防误操作回滚；完整桌面端与移动端响应式适配。

---

## 快速开始

### 方式一：直接体验（零环境要求）

1. 在线访问：https://wgaozlvis-ui.github.io/ai-recruiting-workbench/
2. 或克隆仓库后，直接用浏览器双击打开 [`docs/index.html`](docs/index.html) 即可离线使用。

### 方式二：接入你自己的团队数据并本地构建

环境要求：仅需 **Node.js 18+**（无需 `npm install`）。

```bash
# 1. 克隆仓库
git clone https://github.com/wgaozlvis-ui/ai-recruiting-workbench.git
cd ai-recruiting-workbench

# 2. 按需编辑 data/ 目录下的配置文件
#    - data/workspace.json : 团队名、负责人、周期、首页动态
#    - data/roles.json     : 个人目标岗位与部门编制需求
#    - data/business.json  : 业务场景与面试追问题库
#    - data/pipeline.json  : 候选人、跟进事项、复盘统计、初始对账
#    - data/presets.json   : 多行业全流程模板与行业示例包

# 3. 编译单文件 docs/index.html
npm run build

# 4. 运行完整构建与无头浏览器 E2E 自动化验证（14 项全链路 + 移动端溢出校验）
npm run verify

# 5. 推送前运行隐私与敏感信息扫描
npm run audit:privacy
```

### 方式三：将 6 个 HR Skills 接入你的 AI Agent

将 `skills/` 目录下的任意子文件夹复制到 Claude Code / Codex / Cursor / Antigravity 的 `skills/` 目录即可自动加载：
- `skills/intake-discovery/SKILL.md`
- `skills/jd-auditor/SKILL.md`
- `skills/resume-jd-matcher/SKILL.md`
- `skills/interview-designer/SKILL.md`
- `skills/interview-notes-analyzer/SKILL.md`
- `skills/recruiting-weekly-report/SKILL.md`

---

## 项目架构

```text
ai-recruiting-workbench/
├── data/                        # 可配置数据层与 4 大行业全流程模板
│   ├── workspace.json           # 空间元信息、周期配置、首页动态
│   ├── roles.json               # 周期目标与部门岗位需求
│   ├── business.json            # 业务场景、澄清要点与面试题
│   ├── pipeline.json            # 候选人、跟进事项、复盘统计、初始对账
│   └── presets.json             # 4 大行业全流程模板与一键切换行业示例包
├── src/                         # 零依赖前端源码
│   ├── index.template.html      # 单文件 HTML 骨架
│   ├── workbench.css            # 桌面端 + 移动端响应式样式
│   ├── base.js                  # 状态管理、并发锁、行业包切换、漏斗与总览
│   ├── edit.js                  # 表单校验、查重、字段级变更审计历史
│   ├── report.js                # 周期对账、自然周切片、TXT/Markdown 导出
│   ├── lifecycle.js             # 全流程招聘引擎（7 步交互工具 + 本地实时体检）
│   └── views.js                 # 8 大视图渲染与事件路由
├── scripts/
│   ├── build.cjs                # 单文件编译器 + Schema/语法校验
│   ├── verify.cjs               # 14 项全链路 E2E + 移动端响应式校验
│   ├── capture-screenshots.cjs  # Retina 高清界面截图生成脚本
│   └── audit-privacy.cjs        # 推送前隐私与敏感信息扫描脚本
├── skills/                      # 6 个全流程标准 HR AI Agent Skills
└── docs/
    ├── index.html               # 编译产出的单文件工作台（GitHub Pages 入口）
    └── assets/                  # README 高清界面预览图
```

---

## 隐私与安全设计

- **数据完全本地化**：无任何后端接口或统计埋点，粘贴的简历文本、面试逐字稿与台账编辑均只在浏览器本地计算并存储于 `localStorage`。
- **防误操作保护**：执行「恢复备份」或「重置示例数据」前，系统自动先下载一份当前数据的 JSON 快照。
- **防泄密防线**：Fork 用于真实公司招聘时，强烈建议设为 **Private** 仓库，并在每次推送前运行 `npm run audit:privacy`。

---

## License

[MIT](LICENSE)
