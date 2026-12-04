# Agent 约束（全局生效）

> 此文件为本项目的硬性代理指令，新开聊天窗口时自动读取，优先级高于所有文档示例。

## 1. 铁律：禁止截图 / 禁止视觉验证（最高优先级，覆盖一切文档）

- **Agent 一律不截图、不开浏览器、不做视觉确认。** 视觉验证 100% 由用户自己完成（`npm run studio` 或自己开页面）。
- 未获用户消息中明确包含“截图”“still”“render”“导出视频/图片”等关键词时，**禁止** `browser.screenshot`、浏览器断言、`npx remotion still`、`npx remotion render`、任何写 `out/` 的命令。
- 即使用户报了“画面不对”，也只改代码 + 说明改了什么，**不截图自证**；需要看图由用户提供。
- 唯一允许的自动校验：`npm run test:types`（`tsc --noEmit`），收尾跑一次；需要时再加一次 `npx remotion compositions src/index.ts`（只列 composition，不落盘）。
- 其余验证（观感、交互、录屏、导出）全部交给用户。

## 1.1 少往返 / 少输出

- 独立调用同一轮发出；先 `grep` 拿行号，再 `read` 命中附近 60–80 行。
- 改完不复查文件；同一文件连续 edit，最后统一校验一次。
- shell 必须限量 `-First 20`；禁止对含 base64 / 大 JSON 的文件整行输出。
- 不主动跑多余命令；回复只写「结论 / 改动文件 / 需要你验证什么」。

## 2. 拆分与 Token
- 日常改动画只读 `src/动画系统/<系统>/动画说明.md` + 目标文件 60-80 行，不读全量。

## 2.1 素材规范（原归档规范§6）
- 素材路径 `public/素材/<系统名>/<文件>`，代码 `staticFile("素材/...")`，禁止 `C:\Users\...` 绝对路径。

## 2.2 新动画迁移（原归档规范§7）
1. 复制 TSX 到 `src/动画系统/<新系统>/` 2. 图片/视频移至 `public/素材/` 并改 `staticFile()` 3. 补 `视频配置` 与 `export default` 4. `src/根入口.tsx` 加一行 `<Composition>` 5. `npm run lint` + `npx remotion compositions src/index.ts` 通过。

## 2.3 禁止事项（原归档规范§9）
- 不提交 `node_modules/`、`out/`、大尺寸预览图；不为每系统重复 `package.json`；不在 `根入口.tsx` 写动画逻辑。

## 3. 主线
- 本项目主线为 `上下滑动巡航`（`配置.ts 29行 + 引擎.tsx 134行 + 上下滑动巡航.tsx 357行`），其余系统为单文件模板。

## 4. 动画规则
- 不使用 CSS `transition/animation`、Tailwind 动画类、`Math.random()`。
- 素材一律 `staticFile("素材/...")`，禁止绝对路径。

## 5. 指线 / 连线锚点规范（全项目强制）
详见 `skills/bbox-anchoring/SKILL.md` —— 隐藏方形框紧贴四边，侧中点起止，角度选边。

## 6. 图标 / 人物素材获取、抠图与配置（全项目强制）
详见 `skills/image-matting/SKILL.md` —— 搜索→curl→Format-Hex→rembg→staticFile，回退兜底。

## 6.1 Token 纪律（高频，详见 `docs/agent-token-discipline.md`）

- 每次工具调用 = 一次全量请求（实测单步 ≈ 85k token），**少一次往返就省 8.5 万**。
- 先 `grep` 拿行号，再 `read` 命中附近 60–80 行；禁止整文件 / 整段 HTML 读。
- 互不依赖的调用同一轮发出；改完不复查，全部改完只跑一次 `npm run test:types`。
- shell 输出必须限量（`-First 20`）；禁止对含 base64 的大文件整行 `Select-String`。
- 默认不截图、不 render；必须问的一次问清，不用 `question` 做单点确认。
- 换任务开新会话；回复只写「结论 / 改动文件 / 验证方式」，不写长总结。

## 7. 全局复用技能与文档（来源于 D:\ceshi，已落盘）
- 本样本系统内未命中对应 md，**已全部写入** `skills/ceshi/` 与 `docs/`，Agent 按需指向：
- 文档1：`docs/map-highlight-city-localization.md`（800×772 两点校准 `x=1.3816*lng+500.34`）
- 技能28：`skills/ceshi/animation/{api-explainer,apple-to-earth,carousel-lineart-timeline,continuous-svg-animation,flag-waving,flying-quotes,flying-text-effect,hand-drawn,irregular-edge-mask,knowledge-membrane,liquid-glass,love-hand-drawn-scene,potrace-to-handdrawn,slanted-entry,stickman-runner,svg-lineart-png-overlay,svg-stroke-width-design,vox-slideshow,whiteboard-sketch}.md`；`component/{agess-config,premium-glass-studio,ui-style-hub}.md`；`media/{ai-video-generators,png-to-svg-workflow}.md`；`remotion/library-catalog.md`；`render/remotion-export.md`；`style-analysis/workflow.md`；`workflow/whiteboard-pipeline.md`
- 检索示例：需“手绘流程”读 `skills/ceshi/animation/hand-drawn.md`，需“3D旗帜”读 `skills/ceshi/animation/flag-waving.md`，需“导出”读 `skills/ceshi/render/remotion-export.md`。

## 8. 回答格式（强制）

每次回答必须包含「改动定位」和「具体改动」两部分：

- **问题出在哪些代码**：列出文件路径，尽量带函数名/行号/关键常量；
- **详细改了什么代码**：说明改了哪个字段、哪个分支、哪个 UI、哪个参数，不能只写“已优化”；
- 多个文件就分条列，不要合并成一句；
- 最后再写验证方式和需要用户验证什么。

## 9. Git 提交与推送（长期规则，用户已授权）

- 用户说「可以 / 好 / 上传到 git / 提交」时，**立即**执行 `git add`（只加本次改动）→ `git commit` → `git push`，不要再问一遍。
- 本仓库：`knight980513/remotion-sample-system`（分支 `main`）。
- `白板App/` 是**独立仓库** `knight980513/whiteboard-studio`，本仓库已忽略它；两边都有改动时要分别提交、分别推送。
- 提交信息用中文写清「改了什么 + 为什么」。
- 不提交本地临时物：`素材原始备份/`、`备份/`、`out/`、`src.zip`、`game-preview.png` 等。
- 推送失败（网络/认证）时保留已完成的本地提交，把报错原文告诉用户。
