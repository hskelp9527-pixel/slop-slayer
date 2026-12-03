# Slop Slayer（AI 味屠夫）

**让任何模型都有设计师的眼光。** 一个 Agent Skill，加一个零依赖的审查脚本：找出 AI 做的网页和 UI 原型为什么"一看就是 AI 做的"，并告诉模型每一处具体怎么改。

[English](README.md)

```
$ node skills/slop-slayer/scripts/audit.mjs bench/baseline/index.html
Craft 17/100 · AI-look 84/100 · 2 blocker · 25 major · 21 minor · gate FAIL
```

## 为什么有效

它建立在 [Contra Labs](https://contralabs.com/research) 公开的研究上。他们请职业设计师评判 AI 做的页面：几千次盲评、打分，以及 1500 多处逐个标出的问题。其中四条结论决定了这个 skill 的做法：

1. **让模型整体判断"设计好不好"基本是抛硬币。** 现成最好的评审模型和设计师组的一致率只有 54%，单个设计师是 74%，模型做大也没用。设计师之间一致性最高的，是一项一项能核对的标准。所以 skill 从不让模型一步到位地"判断审美"，而是逐条测量。
2. **"千篇一律"是一票否决。** 被标为"像模板"的页面，被判不能交付的概率和有严重 bug 一样高。skill 收录了设计师点名的 AI 味模式，附上出现率和替换方案。
3. **Brief 决定上限。** 给出真正的设计规格后，设计师愿意拿给客户看的页面比例从 31% 涨到 72%。skill 要求模型先填规格（字号阶梯、间距、栅格、配色角色、标志性元素），再写代码。
4. **问题最多的是布局、间距和可读性。** 莫名的大空白、对不齐的网格、过大的标题、又小又淡的字。这些都能测量，脚本就逐项测。

## 里面有什么

- `SKILL.md`：工作流程：brief → 规格 → 搭建 → 审查 → 修改 → 复查
- `scripts/audit.mjs`：用你本机的 Chrome/Edge 在 1440px 和 390px 两种宽度渲染页面，实测后输出报告（Markdown + JSON）和截图，不用 npm install
- `references/`：规格模板；10 个风格方向，每个 3 组对比度已校验的配色、3 种字体搭配，外加 6 种首屏构图；20 种 AI 味模式及替换方案；每条规则的修改配方、改稿流程、11 维评审量表、无浏览器时的手工检查表、App 界面专项
- `bench/`：一份客户 brief 和一个基准页面，用来比较模型用 skill 前后的效果

## 快速开始

```bash
git clone https://github.com/hskelp9527-pixel/slop-slayer.git
cp -r slop-slayer/skills/slop-slayer ~/.claude/skills/     # Claude Code
cp -r slop-slayer/skills/slop-slayer ~/.codex/skills/      # Codex
```

然后对 agent 说："用 slop-slayer 审查并修改 index.html"。不支持 skill 的工具，把 `SKILL.md` 作为附件发给它，并说"按这份说明执行"。

单独运行审查：

```bash
node skills/slop-slayer/scripts/audit.mjs page.html --brief BRIEF.md --out taste-audit
```

需要 Node.js 20.10 以上，以及任意 Chromium 内核浏览器（Chrome、Edge、Chromium、Brave，会自动查找，也可以用 `--browser` 指定）。每个页面约 5 秒。

## 两个分数

- **Craft（工艺分）**：0–100，越高越好。
- **AI-look（AI 味）**：0–100，越低越好。

通过标准：0 个 Blocker、0 个 Major，AI 味 ≤ 15。我们测过的几个职业设计的线上网站，AI 味在 0–20 之间；基准页是 84。

## 不是只有一种风格

skill 按 brief 选风格方向：餐厅工具、命令行工具、珠宝品牌的起点各不相同。选定后还必须在预设基础上至少改动三处：从品牌自身世界取强调色，有理由地选字体搭配和首屏构图，再加一个标志性元素。原样照搬预设配色会被审查报出来（G20）。第一版就出现过这个问题：同一个 brief，两个模型交出了同一套配色。

## 基准测试

见 [bench/PROMPT.md](bench/PROMPT.md)。**不要改动基准原文件**，每次测试都复制一份。

## 局限

- 脚本只做测量，不懂审美。它能抓出设计师有共识的硬伤和已知的 AI 味；方向是否适合品牌，仍要靠规格、风格方向和"换名测试"来把关。
- 遇到轮播、层叠的产品截图、canvas 背景等复杂页面，可能误报。改稿流程允许模型注明误报，不必反复修改。
- 压在照片或视频上的文字无法测对比度，会单独列出，需要人工确认。

## 致谢

研究来源：[Contra Labs](https://contralabs.com/research) 的 Frontier Design Benchmark、Design Crit、Human Creativity Benchmark 和一系列落地页研究。本项目独立开发，与 Contra 无关联，也未获其背书；引用的数字均来自其公开文章。字体栈参考 [Modern Font Stacks](https://github.com/system-fonts/modern-font-stacks)（CC0）。

## 许可

MIT
