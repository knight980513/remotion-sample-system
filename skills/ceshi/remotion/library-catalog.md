# Remotion 第三方组件库目录（非官方 · 可复制/可安装）

做 Remotion 动画时，需要现成组件（shader、转场、图表、粒子、产品演示等）先来这里找，避免重复造轮子。均为非官方第三方项目，**标注"画面类"的是视频画面组件**；文字/字幕类已剔除或标注。

---

## 一、注册表式组件库（源码直接拷进项目）

| 项目 | 链接 | 许可证 | 类型 |
|---|---|---|---|
| **remocn** | https://github.com/Remocn/remocn | MIT | 画面类·最佳（~170 组件：shader 特效、glitch、转场、图表、产品演示） |
| **remotion-ui** | https://github.com/riaz37/remotion-ui | MIT | 画面类（126 项：转场、进度条、logo-reveal、地图、音频条、字幕条） |
| **remotion-bits** | https://github.com/av/remotion-bits | MIT | 画面类（62 项：粒子、3D 场景、矩阵雨、转场） |
| **snapcn** | https://github.com/snapcndev/snapcn | MIT | 画面类（产品演示：AI 聊天流、终端、设备框） |
| **clippkit** | https://github.com/reactvideoeditor/clippkit | MIT | 画面类（intros、转场、overlays、完整场景） |

## 二、npm / 独立组件库

| 项目 | 链接 | 许可证 | 类型 |
|---|---|---|---|
| **remotion-scenes** | https://github.com/lifeprompt-team/remotion-scenes | MIT | 画面类·最佳（**201+ 场景**，带 Live Preview：lifeprompt-team.github.io/remotion-scenes） |
| **remotion-animated** | https://github.com/stefanwittwer/remotion-animated | MIT | 画面类（声明式 `<Animated />`） |
| **remotion-glitch-effect** | https://github.com/storybynumbers/remotion-glitch-effect | MIT | 画面类（故障特效） |
| **remotion-transitions** | https://github.com/Ashad001/remotion-transitions | MIT | 画面类（10+ 现成转场） |
| **creativly.ai brand video** | https://github.com/naveen-annam/creativly.ai-brand-video-remotion | MIT | 画面类（17 场景+13 转场，可整段拆用） |
| **zero-to-product-video-hero** | https://github.com/specstoryai/zero-to-product-video-hero | MIT | 画面类（Hero 动画+粒子） |
| **seo-components** | https://github.com/m13v/seo-components | MIT | 画面类（AnimatedBeam、NumberTicker、Particles 等 42 个） |
| **remotion-superpowers** | https://github.com/DojoCodingLabs/remotion-superpowers | MIT | 混合（3D、转场，Claude 插件偏工程） |

## 三、技能 / 模板混合型（可拆组件，偏项目级）

| 项目 | 链接 | 许可证 | 类型 |
|---|---|---|---|
| **video-shotcraft** | https://github.com/Vincentwei1021/video-shotcraft | Apache-2.0 | 模板/技能混合 |
| **claude-code-video-toolkit** | https://github.com/digitalsamba/claude-code-video-toolkit | MIT | 模板/技能混合 |
| **motion-skills** | https://github.com/iart-ai/motion-skills | MIT | 模板/技能混合 |
| **editor-pro-max** | https://github.com/Hainrixz/editor-pro-max | ⚠️ 许可证不明 | 模板/技能混合 |

---

## 使用建议

- **需要大量画面组件、先试后拷** → `remotion-scenes`（201+ 场景，带 Live Preview）
- **需要最活跃、注册表式组件** → `remocn`（~170 组件）
- **组件拼装最顺** → `clippkit`
- **专攻转场** → `remotion-transitions`（10+ 现成转场）
- **粒子/Hero 动效** → `zero-to-product-video-hero`、`remotion-bits`、`seo-components`
- **故障 glitch 特效** → `remotion-glitch-effect`
- **声明式动画 API** → `remotion-animated`

## 已剔除（勿用）

- `remotion-animate-text`、`remotion-captions-kit` — 文字/字幕类
- `itsjwill/vanta`、`marcusstenbeck/remotion-transition-series` — 许可证不明/旧版

---

## 相关技能

- `skills/render/remotion-export.md` — 手绘动画导出（高清/2K/4K、黑边、内存问题）
- `skills/render/remotion-transparent-bg.md` — 透明背景渲染（ProRes alpha）
- `skills/remotion/SKILL.md` — Remotion 开发规范
