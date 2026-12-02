# Agent Token 纪律（调研 + 本会话实测）

## 1. 本会话实测（tokenscope）

| 指标 | 数值 |
| --- | --- |
| provider 步骤 | 24 次 |
| 总 token | 2,041,406 |
| 其中 cache read | 1,644,544（81%） |
| fresh input | 380,907 |
| 单步平均输入 | ≈ 85,000 |
| 工具输出占比 | shell 66%、read 33% |
| 缓存后成本 | $0.035（不缓存 $0.268） |

结论：**贵不在“问问题”，在于每个工具调用都要把整段对话重发一次**。
一次小改动拆成 10 个 shell/read 往返 ≈ 85 万 token。少一次往返 = 省 8.5 万。

## 2. 主要浪费点

1. **往返次数**：每次调用都是一次完整请求；边查边改边问会线性放大成本。
2. **shell 输出过大**：`Select-String` 扫 HTML 全行，命中 base64 行一次就吐出几万字符。
3. **整文件读**：`read` 不设 `offset/limit`，一读 1000+ 行。
4. **重复验证**：每改一个小文件就跑一次类型检查 / 截图 / 浏览器断言。
5. **截图**：图片 token 不进文本统计，但同样计费。
6. **AGENTS.md 自身**：每次请求都会发送，长一行就贵一次。
7. **长会话**：compaction 之后摘要仍留在上下文里，历史越长每步越贵。

## 3. 外部调研要点（2026，GitHub / vLLM / arXiv）

- AGENTS.md 每次都随请求发送：**每个会话 40 次请求 = 文件 token × 40**。
- 官方与社区共识：**AGENTS.md < 200 行**，领域细节拆到 `docs/` 或 skill，正文只留指针。
- 不要写：仓库概览、目录清单、README 已有内容、格式化工具已强制的风格、泛泛的“写好代码”。
- 要写：非默认命令、非显然的坑、完成标准、必须遵守的硬约束。
- Codex 32 KiB 截断、Devin 16 KiB 截断，重要规则放最前面。
- 实测：一份精简的 AGENTS.md 可让工具调用 −34%、token −36%；写满废话反而 +20% 成本、成功率不升。
- 可执行检查（lint / CI / 脚本）优先，AGENTS.md 只负责指路。

来源：
- https://docs.vllm.ai/en/latest/contributing/editing-agent-instructions/
- https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md/
- https://arxiv.org/html/2601.20404
- https://agents.md

## 4. 本项目执行规则

1. **先定位再动手**：`grep -n` 一次拿到行号，`read` 只读命中附近 60–80 行。
2. **合并调用**：互不依赖的 read / grep / edit 放在同一轮，禁止“读一行→想一想→再读一行”。
3. **shell 必须限量**：`| Select-Object -First 20`；禁止对含 base64 / 大 JSON 的文件整行 `Select-String`。
4. **改完不复查**：同一文件连续 edit，全部完成后再统一校验一次。
5. **校验只跑一次**：`npm run test:types` 收尾跑；不逐个文件跑。
6. **绝对禁止截图 / 视觉验证**：不调 `browser.screenshot`、不开浏览器确认、不做浏览器断言；观感由用户自己看。只有用户明确说“截图 / still / render / 导出”才执行一次。
7. **不问废话**：能自行判断的直接做；必须问的一次问清，不用 `question` 做单点确认。
8. **一个任务一个会话**：换任务就开新会话，别在 2M token 的历史里继续。
9. **回复短**：结论 + 改了哪些文件 + 怎么验证，三行起步，不写长篇总结。
10. **AGENTS.md 保持 < 200 行**：新增规则时同步删掉过时条目。
