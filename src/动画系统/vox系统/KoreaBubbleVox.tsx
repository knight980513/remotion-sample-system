import { AbsoluteFill, Img, Sequence, continueRender, delayRender, interpolate, prefetch, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useEffect, useMemo, useState } from "react";

// 免费商用手写字体（OFL 1.1）：
//   Zhi Mang Xing 志莽行书（标题，行书书法笔势流畅，气势足）
//   Ma Shan Zheng 马善政毛笔楷书（正文大字/引文，端庄易读）
//   LXGW WenKai 霞鹜文楷（引文衬体，文艺手写感）
// 全部允许免费商用，无版权风险
const HAND_FONT_CSS = [
  ["Zhi Mang Xing", "fonts/ZhiMangXing-Regular.ttf"],
  ["Ma Shan Zheng", "fonts/MaShanZheng-Regular.ttf"],
  ["LXGW WenKai", "fonts/LXGWWenKai-Regular.ttf"],
]
  .map(([name, file]) => `@font-face{font-family:"${name}";src:url("${staticFile(file)}") format("truetype");font-display:swap}`)
  .join("");

const HandFontStyle: React.FC = () => <style>{HAND_FONT_CSS}</style>;

// 中景层：黑白半调角色抠图（8 种边缘变体 PNG），9 种入场动画各用一次
// 入场：strip 竖条揭幕 / wipe 横擦入 / feather-reveal 羽化遮罩 / card 卡片滑入 / fly 道具飞入 / weld 焊接脱离 / fadeup 淡入上浮 / shadowland 影子落地 / standup 立起
// 抽帧顿挫感应用于所有图像入场（图形元素卡片/柱状图保持平滑全帧率）
type ExitKind = "swipe-up" | "dissolve" | "shrink" | "wipe-out" | "fall";

// 档案化色彩分级：bw 纯黑白半调（现状）/ archive 泛黄档案感 / selective 选择性微降饱和（保留 8-15% 微弱色相）
type ColorGrade = "bw" | "archive" | "selective";

type LayerCutout = {
  type: "cutout";
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  depth?: number;
  zIndex?: number;
  entry: "strip" | "wipe" | "feather-reveal" | "card" | "fly" | "weld" | "fadeup" | "shadowland" | "standup" | "grow";
  // 多物体错峰：该物体直到 at 帧才出现（场景局部帧）
  at?: number;
  // 焊接与脱离专用：两物体分离时各自的脱离方向
  detachSide?: "left" | "right";
  // 离场动画（Vox 风格，5 种）
  exit?: ExitKind;
  // 档案化色彩分级映射
  grade?: ColorGrade;
};

// 文字层：大字标题逐词揭示 + 分层（kicker → title 逐词 → sub）+ 关键词黄条高亮
type LayerText = {
  type: "text";
  kicker?: string;
  title: string;
  sub?: string;
  x: number;
  y: number;
  width: number;
  align?: "left" | "center";
  depth?: number;
  // punch: kinetic typography 大字逐词砸入（scale 下落 + 抽帧顿挫 + 过冲回弹）
  variant?: "punch";
  // 每场景唯一强调色（Vox 色彩策略：单个亮色引导视线）
  accent?: string;
  // === 排版增强（editorial typography）===
  at?: number; // 多物体错峰：文字直到 at 帧才出现（场景局部帧），优先级高于 delay
  delay?: number; // 场景局部延迟（多物体错峰）
  // fit：字形宽度计量 + 二分字号缩放，自动适配容器宽度
  fit?: { maxSize?: number; minSize?: number; maxLines?: number };
  // reveal 模式：word 按空格逐词 / line 逐行 / group2 两字一组（默认）/ editPoint 绑定 editPoints 帧
  revealMode?: "word" | "line" | "group2" | "editPoint";
  editPoints?: number[];
  // 高亮词：逐词变色流动（marker 划痕）
  highlights?: { text: string; color: string; from?: number; duration?: number }[];
  // 文字特效：stroke 白描边 / shadow 落地投影 / halo 强调光晕
  effects?: { stroke?: boolean; shadow?: boolean; halo?: boolean };
  // pad：文字底衬（圆角纸卡 + 描边）
  pad?: { color?: string };
  // stamp：盖章落下（从上方掉落 + 落地压扁回弹 + 归正）
  stamp?: boolean;
};

// 引文场景层（Vox QuoteSlide）：大引文逐词 punch-in + 荧光扫描高亮条 + 来源
type LayerQuote = {
  type: "quote";
  quote: string;
  source?: string;
  accent?: string; // 扫描线/引文强调色，默认荧光黄
  x?: number;
  y?: number;
  width?: number;
};

// 报纸/文档高亮层（历史报道 + 荧光扫描线）：背景报纸图 + marker 荧光横扫 + 局部加亮
type LayerHighlight = {
  type: "highlight";
  src: string; // 报纸/文档背景图
  accent?: string; // 荧光扫描线颜色，默认荧光黄
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  depth?: number;
  zIndex?: number;
  scanStart?: number; // 扫描线开始帧（局部）
  scanDuration?: number; // 扫描时长
};

// 统一标注层：箭头生长 / 圆圈标注 / 涂鸦高亮（共用 strokeReveal 描边生长）
type LayerAnnotate = {
  type: "annotate";
  // 基础 kind：arrow / circle / doodle；扩展 kind：leader-line / label / badge / explainer-card / callout / bracket / numeric-counter / percentage-counter
  kind: "arrow" | "circle" | "doodle" | "leader-line" | "label" | "badge" | "explainer-card" | "callout" | "bracket" | "numeric-counter" | "percentage-counter";
  // arrow / leader-line / callout
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  // circle
  cx?: number;
  cy?: number;
  r?: number;
  // doodle（path d 数据，全屏 viewBox 0 0 100 56.25 的相对坐标）
  d?: string;
  color?: string;
  delay?: number;
  weight?: number;
  depth?: number;
  // === 语义化标注扩展 ===
  at?: number; // 多物体错峰：该标注直到 at 帧才出现（场景局部帧）
  label?: string; // label/badge/explainer-card/callout 的文字内容
  // 9 向锚点（相对目标图层 layers[targetIndex] 的 fxxywh）
  targetIndex?: number;
  anchor?: "tl" | "t" | "tr" | "l" | "c" | "r" | "bl" | "b" | "br";
  // 路由：straight 直线 / orthogonal 正交折线（配合 avoidZones 避障）
  route?: "straight" | "orthogonal";
  avoidZones?: { x: number; y: number; w: number; h: number }[];
  // 计数器（numeric-counter / percentage-counter）
  from?: number;
  to?: number;
  format?: string; // "num" | "pct"
  fontSize?: number; // viewBox 字号（默认 6）
};

// 时间轴层：四模式 —— 图标绘制 / 时间轴绘制 / 年份快速闪现（时间跳跃）/ 时间轴+快闪联动（jump）
type LayerTimeline = {
  type: "timeline";
  mode: "icon" | "axis" | "flash" | "jump";
  // icon: 单一路径描边生长绘制
  d?: string;
  x?: number;
  y?: number;
  size?: number;
  color?: string;
  // axis: 水平时间轴
  startYear?: number;
  endYear?: number;
  milestones?: { year: string; label: string }[];
  // flash: 年份快速闪现
  years?: string[];
  // jump: 时间轴主线生长 + 刻度逐点激活 + 中央快闪大字（共享同一 progress）
  jumpStartYear?: number;
  jumpEndYear?: number;
  axisX?: number; // 主线起点 x（viewBox 0-100）
  axisY?: number; // 主线 y
  axisWidth?: number; // 主线总长
  bigX?: number; // 快闪大字 x（百分比）
  bigY?: number; // 快闪大字 y
  accent?: string; // 激活刻度/大字强调色
  delay?: number;
  depth?: number;
};

// 高级纸纹卡片元素（S8）：卡片滑入 + 3D 透视 + 抽帧顿挫 + 轻微摆动
type LayerCard = {
  type: "card";
  kicker: string;
  title: string;
  body: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  depth?: number;
  // 禁用视差：镜头移动时与场景整体同步（S8 镜头转移场景，避免卡片相对画面滑动）
  noParallax?: boolean;
};

// 3D 柱状图元素（S9）：柱状图升起 + 3D 透视 + 抽帧顿挫
// 扩展 mode：column(3D柱默认) / line 折线 / table 对比表 / map 地图 / flow 流程图
type LayerChart = {
  type: "chart";
  title: string;
  unit: string;
  data: number[];
  labels: string[];
  x: number;
  y: number;
  width: number;
  height: number;
  depth?: number;
  at?: number; // 多物体错峰：该图表直到 at 帧才出现（场景局部帧）
  mode?: "column" | "line" | "table" | "map" | "flow";
  // line 专用
  focusIndex?: number; // 焦点数据点（其余降透明度）
  reveal?: "all" | "sequential";
  revealDelay?: number;
  accent?: string;
  // table 专用
  headers?: string[];
  rows?: string[][];
  focus?: number; // 高亮行
  // map 专用（省级 china-with-taiwan.svg）
  regions?: { name: string; value: number }[];
  // flow 专用
  steps?: { x: number; y: number; label: string; sub?: string }[];
  links?: { from: number; to: number }[];
  rotation?: number; // 卡片轻微旋转（拟物拼贴感，默认 -0.35deg）
  entry?: "drop" | "slide" | "flip-down" | "stick"; // 纸的放置入场：drop 丢落 / slide 桌面推入 / flip-down 翻压放平 / stick 贴膜贴入
};

// 面板切换层（editorial-switch）：同一位置多面板，按 changes 序列切换（card-switch 翻面 / panel-replace 平移替换 / data-state 缩放换态）
type LayerSwitch = {
  type: "switch";
  x: number;
  y: number;
  width: number;
  height: number;
  depth?: number;
  at?: number; // 多物体错峰：该面板直到 at 帧才出现（场景局部帧）
  panels: { kicker?: string; title: string; body: string; accent?: string }[];
  changes: { at: number; to: number; treatment: "card-switch" | "panel-replace" | "data-state"; duration?: number }[];
};

// 前景纸屑粒子层（参考动画 fg-dust，depth 1.0）：最快横向移动 + 自身缓慢漂浮，增强推镜纵深感
type LayerParticles = {
  type: "particles";
  depth?: number;
  zIndex?: number;
};

// 档案化色彩照片层（Vox 精髓）：整张照片先全灰，再选择性亮出目标色相（preserveColor），叠半调网点
type LayerArchive = {
  type: "archive";
  src: string; // 档案照片
  preserveColor: string; // 要保留的颜色，如 '#CC0000'（红旗）
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  depth?: number;
  zIndex?: number;
  // 色相门控时机（本场景局部帧）
  gateStart?: number;
  gateDuration?: number;
};

type Layer = LayerCutout | LayerCard | LayerChart | LayerText | LayerAnnotate | LayerTimeline | LayerParticles | LayerArchive | LayerQuote | LayerHighlight | LayerSwitch;

// 场景转场：相邻场景重叠（transition.durationFrames 帧），入场景开头渲染覆盖层揭示
type SceneTransitionType = "cut" | "paper-wipe" | "dip-to-paper" | "paper-slide" | "torn-wipe" | "paper-iris" | "page-turn" | "paper-shutters";

type CameraConfig = {
  preset: "push" | "pull" | "pan-left" | "pan-right" | "static" | "dolly";
  intensity: number;
  // 手持晃动幅度（px），低频小幅抖动，模拟纪录片紧张段
  handheld?: number;
  // 焦点变换（rack focus）：指定帧区间内把清晰层从前景切到背景（depth 决定 blur）
  focus?: { at: number; to: number; targetDepth: number };
  // 自定义相机关键帧：整段平移+推近（覆盖 preset，用于镜头转移/推近居中）
  frames?: { at: number; x: number; y?: number; zoom: number }[];
};

type SceneConfig = {
  durationFrames: number;
  layers: Layer[];
  camera: CameraConfig;
  // 场景底部是否渲染写实流动海洋（仅 S0 使用）
  ocean?: boolean;
  // 距场景结尾 N 帧开始离场（默认 24）
  exitStart?: number;
  // 场景整体离场动画（Vox 风格，每场景配一种）
  exit?: ExitKind;
  // 转场：该场景开头渲染揭示覆盖层（前场景尾部与其重叠）
  transition?: { type: SceneTransitionType; direction?: "left" | "right" | "up" | "down"; durationFrames?: number };
};

const SCENES: SceneConfig[] = [
  {
    durationFrames: 150,
    camera: { preset: "push", intensity: 0.6, handheld: 2.4 },
    ocean: true,
    exit: "swipe-up",
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_black.png", x: 0.07, y: 0.32, width: 0.19, height: 0.56, rotation: -2, depth: 0.6, entry: "strip" },
    ],
  },
  {
    durationFrames: 240,
    camera: { preset: "pan-right", intensity: 0.4 },
    exit: "wipe-out",
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_paper.png", x: 0.33, y: 0.1, width: 0.17, height: 0.52, rotation: 1.5, depth: 0.7, entry: "wipe", grade: "selective" },
    ],
  },
  {
    durationFrames: 210,
    camera: { preset: "pull", intensity: 0.3, focus: { at: 90, to: 150, targetDepth: 0.85 } },
    exit: "dissolve",
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_torn.png", x: 0.55, y: 0.3, width: 0.2, height: 0.58, rotation: 2, depth: 0.5, entry: "feather-reveal", grade: "archive" },
    ],
  },
  {
    durationFrames: 240,
    camera: { preset: "pan-left", intensity: 0.5 },
    exit: "shrink",
    transition: { type: "paper-wipe", direction: "left", durationFrames: 36 },
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_double.png", x: 0.18, y: 0.2, width: 0.16, height: 0.48, rotation: -2.5, depth: 0.6, entry: "card", grade: "archive" },
    ],
  },
  {
    durationFrames: 210,
    camera: { preset: "push", intensity: 0.4 },
    exit: "fall",
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_dots.png", x: 0.6, y: 0.15, width: 0.18, height: 0.54, rotation: -1, depth: 0.7, entry: "fly", grade: "selective" },
    ],
  },
  {
    durationFrames: 210,
    camera: { preset: "push", intensity: 0.55, focus: { at: 60, to: 130, targetDepth: 0.9 } },
    exit: "wipe-out",
    transition: { type: "page-turn", direction: "left", durationFrames: 36 },
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_feather.png", x: 0.37, y: 0.22, width: 0.17, height: 0.52, rotation: 1.5, depth: 0.6, entry: "weld", detachSide: "left", grade: "selective" },
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_black.png", x: 0.41, y: 0.20, width: 0.16, height: 0.50, rotation: -1, depth: 0.7, entry: "grow", grade: "selective" },
    ],
  },
  {
    durationFrames: 210,
    camera: { preset: "dolly", intensity: 0.5, handheld: 2.8 },
    exit: "swipe-up",
    transition: { type: "paper-shutters", durationFrames: 36 },
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_gradfade.png", x: 0.30, y: 0.22, width: 0.18, height: 0.55, rotation: 1, depth: 0.6, entry: "fadeup" },
    ],
  },
  {
    durationFrames: 210,
    camera: { preset: "static", intensity: 0.3 },
    exit: "dissolve",
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_chroma.png", x: 0.52, y: 0.28, width: 0.18, height: 0.55, rotation: -1.5, depth: 0.6, entry: "shadowland", grade: "selective" },
    ],
  },
  {
    durationFrames: 210,
    // 镜头转移：入场动画（卡片滑入/摆动、文字气泡）正常播放并在 frame 74 前收敛归零，
    // 然后仅镜头平移+推近将卡片带入画面中央（背景静止→镜头移动感；卡片 noParallax 与场景整体同步）
    camera: {
      preset: "static",
      intensity: 0.25,
      frames: [
        { at: 0, x: 0, y: 0, zoom: 1 },
        { at: 0.357, x: 0, y: 0, zoom: 1 },
        { at: 0.411, x: -172, y: -24, zoom: 1.046 },
        { at: 0.464, x: -315, y: -44, zoom: 1.083 },
        { at: 0.518, x: -432, y: -60, zoom: 1.114 },
        { at: 0.571, x: -532, y: -74, zoom: 1.141 },
        { at: 0.625, x: -604, y: -83, zoom: 1.16 },
        { at: 0.679, x: -648, y: -90, zoom: 1.172 },
        { at: 0.732, x: -673, y: -93, zoom: 1.178 },
        { at: 0.786, x: -680, y: -94, zoom: 1.18 },
        { at: 1, x: -680, y: -94, zoom: 1.18 },
      ],
    },
    exit: "shrink",
    layers: [
      {
        type: "text",
        kicker: "SEOUL · 2024",
        title: "韩国的引擎",
        x: 0.12,
        y: 0.18,
        width: 0.6,
      },
      {
        type: "card",
        kicker: "SEOUL · 2024",
        title: "韩国的引擎",
        body: "",
        x: 0.66,
        y: 0.4,
        width: 0.28,
        height: 0.36,
        depth: 0.9,
        noParallax: true,
      },
    ],
  },
  {
    durationFrames: 240,
    camera: { preset: "static", intensity: 0.3 },
    exit: "fall",
    layers: [
      {
        type: "chart",
        title: "半导体出口 (亿美元)",
        unit: "$B",
        data: [620, 800, 920, 980, 1280],
        labels: ["2020", "2021", "2022", "2023", "2024"],
        x: 0.28,
        y: 0.16,
        width: 0.44,
        height: 0.58,
        depth: 0.9,
      },
      {
        type: "timeline",
        mode: "flash",
        years: ["1992", "1998", "2004", "2011", "2017", "2021", "2024"],
        x: 78,
        y: 20,
        delay: 60,
      },
    ],
  },
  {
    durationFrames: 210,
    camera: { preset: "pan-right", intensity: 0.35 },
    exit: "swipe-up",
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_black.png", x: 0.36, y: 0.2, width: 0.17, height: 0.52, rotation: -1, depth: 0.6, entry: "standup" },
    ],
  },
  {
    durationFrames: 180,
    camera: { preset: "pan-right", intensity: 0.6, focus: { at: 18, to: 66, targetDepth: 0.95 } },
    exit: "dissolve",
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_torn.png", x: 0.1, y: 0.18, width: 0.14, height: 0.4, rotation: 2, depth: 0.25, zIndex: 1, entry: "feather-reveal", grade: "archive" },
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_double.png", x: 0.4, y: 0.14, width: 0.17, height: 0.5, rotation: -1, depth: 0.6, zIndex: 2, entry: "card" },
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_black.png", x: 0.7, y: 0.1, width: 0.2, height: 0.58, rotation: -1.5, depth: 0.95, zIndex: 3, entry: "grow", grade: "selective" },
      { type: "particles", depth: 1.0, zIndex: 4 },
      {
        type: "text",
        kicker: "DEMO · PARALLAX",
        title: "推镜",
        x: 0.12,
        y: 0.34,
        width: 0.4,
      },
    ],
  },
  {
    durationFrames: 210,
    camera: {
      preset: "dolly",
      intensity: 0.7,
      handheld: 3.2,
      focus: { at: 45, to: 105, targetDepth: 0.9 },
    },
    exit: "dissolve",
    layers: [
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_gradfade.png", x: 0.16, y: 0.2, width: 0.2, height: 0.6, rotation: -2, depth: 0.3, zIndex: 1, entry: "fadeup" },
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_feather.png", x: 0.4, y: 0.18, width: 0.18, height: 0.54, rotation: 1.5, depth: 0.6, zIndex: 2, entry: "strip" },
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_black.png", x: 0.66, y: 0.14, width: 0.2, height: 0.6, rotation: -1.5, depth: 0.9, zIndex: 3, entry: "standup" },
      { type: "particles", depth: 1.0, zIndex: 4 },
      {
        type: "text",
        kicker: "DOLLY · RACK FOCUS · HANDHELD",
        title: "焦点",
        x: 0.12,
        y: 0.34,
        width: 0.4,
      },
    ],
  },
  {
    durationFrames: 210,
    camera: { preset: "pan-right", intensity: 0.4, focus: { at: 60, to: 160, targetDepth: 0.85 } },
    exit: "wipe-out",
    layers: [
      {
        type: "timeline",
        mode: "jump",
        jumpStartYear: 1995,
        jumpEndYear: 2025,
        axisX: 10,
        axisY: 52,
        axisWidth: 80,
        bigX: 50,
        bigY: 24,
        accent: "#3B5A8C",
        delay: 14,
      },
      {
        type: "annotate",
        kind: "circle",
        cx: 80,
        cy: 52,
        r: 5.5,
        color: "#B8860B",
        delay: 160,
        weight: 4,
      },
      {
        type: "annotate",
        kind: "arrow",
        x1: 84,
        y1: 44,
        x2: 88.5,
        y2: 39,
        color: "#B8860B",
        delay: 172,
        weight: 4,
      },
      {
        type: "text",
        kicker: "TIMELINE · 1995–2025",
        title: "时间",
        x: 0.14,
        y: 0.72,
        width: 0.5,
      },
    ],
  },
  {
    durationFrames: 240,
    camera: { preset: "push", intensity: 0.45 },
    exit: "shrink",
    layers: [
      {
        type: "timeline",
        mode: "axis",
        milestones: [
          { year: "1995", label: "DRAM 量产" },
          { year: "2002", label: "全球第一" },
          { year: "2013", label: "3D NAND" },
          { year: "2017", label: "市场登顶" },
          { year: "2024", label: "AI 芯片" },
        ],
        x: 10,
        y: 46,
        delay: 30,
      },
      {
        type: "annotate",
        kind: "doodle",
        d: "M 34 40 C 38 36 40 30 38 24 C 40 20 42 16 40 12",
        color: "#B8860B",
        delay: 100,
        weight: 4,
      },
      {
        type: "annotate",
        kind: "circle",
        cx: 86,
        cy: 46,
        r: 4,
        color: "#3B5A8C",
        delay: 150,
        weight: 4,
      },
      {
        type: "text",
        kicker: "SEMICONDUCTOR · 30 YEARS",
        title: "跨越",
        x: 0.14,
        y: 0.72,
        width: 0.5,
      },
    ],
  },
  {
    durationFrames: 300,
    camera: { preset: "static", intensity: 0.25 },
    exit: "dissolve",
    layers: [
      { type: "archive", src: "kr-flag-photo.jpg", preserveColor: "#D22B2B", x: 0.08, y: 0.14, width: 0.36, height: 0.52, rotation: -1.5, depth: 0.5, zIndex: 1, gateStart: 30, gateDuration: 22 },
      { type: "archive", src: "korea-factory.jpg", preserveColor: "#3A7CA5", x: 0.32, y: 0.18, width: 0.36, height: 0.5, rotation: 1.5, depth: 0.7, zIndex: 2, gateStart: 108, gateDuration: 22 },
      { type: "archive", src: "seoul-night.jpg", preserveColor: "#2B6FB0", x: 0.56, y: 0.12, width: 0.36, height: 0.56, rotation: -1, depth: 0.9, zIndex: 3, gateStart: 186, gateDuration: 22 },
      {
        type: "text",
        kicker: "ARCHIVE · SELECTIVE COLOR",
        title: "档案",
        x: 0.12,
        y: 0.72,
        width: 0.4,
      },
    ],
  },
  {
    durationFrames: 240,
    camera: { preset: "push", intensity: 0.35 },
    exit: "dissolve",
    layers: [
      {
        type: "quote",
        quote: "韩国用了三十年，把芯片变成了国家战略",
        source: "—— 韩国半导体产业协会 · 2024",
        accent: "#FFD93D",
        x: 14,
        y: 30,
        width: 72,
      },
      {
        type: "annotate",
        kind: "arrow",
        x1: 40,
        y1: 60,
        x2: 46,
        y2: 52,
        color: "#FFD93D",
        delay: 90,
        weight: 4,
      },
    ],
  },
  {
    durationFrames: 210,
    camera: { preset: "pan-right", intensity: 0.4, focus: { at: 40, to: 120, targetDepth: 0.9 } },
    exit: "wipe-out",
    layers: [
      {
        type: "archive",
        src: "newspaper-finance.jpg",
        preserveColor: "#FFD93D",
        x: 0.14,
        y: 0.14,
        width: 0.72,
        height: 0.66,
        rotation: -1.2,
        depth: 0.7,
        gateStart: 30,
        gateDuration: 22,
      },
      {
        type: "annotate",
        kind: "circle",
        cx: 70,
        cy: 44,
        r: 4.5,
        color: "#FFD93D",
        delay: 120,
        weight: 4,
      },
      {
        type: "text",
        kicker: "NEWS · 历史报道",
        title: "报道",
        x: 0.14,
        y: 0.78,
        width: 0.4,
      },
    ],
  },
  {
    durationFrames: 300,
    camera: { preset: "dolly", intensity: 0.5 },
    exit: "dissolve",
    layers: [
      {
        type: "text",
        variant: "punch",
        kicker: "EPILOGUE · THE ENGINE",
        title: "芯片就是国家的引擎",
        accent: "#D22B2B",
        x: 0.12,
        y: 0.3,
        width: 0.76,
      },
      {
        type: "annotate",
        kind: "doodle",
        d: "M 20 74 C 24 70 28 66 34 66 C 42 66 48 70 54 66",
        color: "#D22B2B",
        delay: 170,
        weight: 5,
      },
      {
        type: "particles",
        depth: 1.0,
        zIndex: 4,
      },
    ],
  },
  // ===== 能力演示 E1：省级地图（chart map 模式，加载 china-with-taiwan.svg 按省染色）=====
  {
    durationFrames: 330,
    camera: { preset: "static", intensity: 0 },
    transition: { type: "paper-iris", durationFrames: 36 },
    exit: "dissolve",
    layers: [
      {
        type: "chart",
        mode: "map",
        title: "半导体产业集聚",
        unit: "",
        data: [],
        labels: [],
        x: 0.03,
        y: 0.05,
        width: 0.55,
        height: 0.8,
        depth: 0.55,
        accent: "#D22B2B",
        rotation: -1.1,
        entry: "drop",
        regions: [
          { name: "广东", value: 9 },
          { name: "江苏", value: 8 },
          { name: "上海", value: 7 },
          { name: "北京", value: 6 },
          { name: "台湾", value: 10 },
        ],
      },
      {
        type: "annotate",
        kind: "callout",
        label: "台湾 · 晶圆制造核心",
        x1: 43.5,
        y1: 38,
        x2: 59,
        y2: 33,
        color: "#D22B2B",
        delay: 170,
        weight: 0.25,
        fontSize: 2.4,
      },
      {
        type: "annotate",
        kind: "badge",
        label: "广东 · 第一制造大省",
        anchor: "bl",
        targetIndex: 0,
        color: "#D22B2B",
        delay: 130,
        fontSize: 2.2,
      },
      {
        type: "annotate",
        kind: "percentage-counter",
        label: "全球晶圆代工份额",
        from: 0,
        to: 62,
        format: "pct",
        x1: 63,
        y1: 39,
        color: "#D22B2B",
        delay: 210,
        fontSize: 2.6,
      },
      {
        type: "text",
        kicker: "DEMO · MAP CHART",
        title: "一张图看懂产业集聚",
        x: 0.62,
        y: 0.3,
        width: 0.34,
        revealMode: "word",
        at: 50,
        accent: "#D22B2B",
      },
    ],
  },
  // ===== 能力演示 E2：一个场景多物体各自动画（at 错峰入场）=====
  {
    durationFrames: 330,
    camera: { preset: "pan-right", intensity: 0.2 },
    transition: { type: "paper-slide", direction: "left", durationFrames: 36 },
    exit: "swipe-up",
    layers: [
      { type: "cutout", src: "korea-characters/cutout/businessman_suit_portrait_1_pexels.png", x: 0.07, y: 0.2, width: 0.24, height: 0.62, depth: 0.6, entry: "wipe", grade: "bw", at: 0 },
      { type: "text", title: "资金", x: 0.07, y: 0.85, width: 0.26, revealMode: "word", at: 40, accent: "#D22B2B" },
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_torn.png", x: 0.4, y: 0.14, width: 0.24, height: 0.62, rotation: 2, depth: 0.7, entry: "strip", grade: "archive", at: 110 },
      { type: "text", title: "技术", x: 0.4, y: 0.85, width: 0.26, revealMode: "word", at: 150, accent: "#D22B2B" },
      { type: "cutout", src: "korea-characters/halftone/businessman_suit_portrait_1_double.png", x: 0.72, y: 0.18, width: 0.24, height: 0.62, rotation: -2, depth: 0.8, entry: "fly", grade: "selective", at: 220 },
      { type: "text", title: "人才", x: 0.72, y: 0.85, width: 0.26, revealMode: "word", at: 260, accent: "#D22B2B" },
    ],
  },
  // ===== 能力演示 E3：图表全家桶（line / table / flow 同一场景错峰出现）=====
  {
    durationFrames: 330,
    camera: { preset: "static", intensity: 0.1 },
    transition: { type: "dip-to-paper", durationFrames: 40 },
    exit: "wipe-out",
    layers: [
      {
        type: "chart",
        mode: "line",
        title: "全球半导体市场规模",
        unit: "$B",
        data: [20, 32, 45, 60, 55, 78, 96],
        labels: ["2018", "2019", "2020", "2021", "2022", "2023", "2024"],
        x: 0.06,
        y: 0.1,
        width: 0.42,
        height: 0.4,
        depth: 0.5,
        accent: "#D22B2B",
        focusIndex: 6,
        reveal: "sequential",
        revealDelay: 16,
        rotation: -0.7,
        entry: "stick",
        at: 0,
      },
      {
        type: "chart",
        mode: "table",
        title: "市占率对比",
        unit: "%",
        data: [],
        labels: [],
        headers: ["企业", "份额", "排名"],
        rows: [
          ["三星", "11.8%", "#1"],
          ["台积电", "10.2%", "#2"],
          ["英特尔", "8.6%", "#3"],
        ],
        focus: 0,
        x: 0.55,
        y: 0.1,
        width: 0.4,
        height: 0.4,
        depth: 0.55,
        rotation: 0.7,
        entry: "flip-down",
        at: 70,
      },
      {
        type: "chart",
        mode: "flow",
        title: "芯片如何变成产品",
        unit: "",
        data: [],
        labels: [],
        steps: [
          { x: 10, y: 24, label: "设计", sub: "IP 授权" },
          { x: 30, y: 60, label: "制造", sub: "晶圆代工" },
          { x: 60, y: 24, label: "封测", sub: "先进封装" },
          { x: 90, y: 60, label: "出货", sub: "10 周" },
        ],
        links: [
          { from: 0, to: 1 },
          { from: 1, to: 2 },
          { from: 2, to: 3 },
        ],
        x: 0.06,
        y: 0.56,
        width: 0.89,
        height: 0.34,
        depth: 0.6,
        rotation: -0.4,
        entry: "drop",
        at: 150,
      },
    ],
  },
  // ===== 能力演示 E4：面板切换（card-switch 翻面 / panel-replace 平移 / data-state 换态）=====
  {
    durationFrames: 300,
    camera: { preset: "push", intensity: 0.15 },
    transition: { type: "torn-wipe", durationFrames: 40 },
    exit: "dissolve",
    layers: [
      {
        type: "switch",
        x: 0.3,
        y: 0.12,
        width: 0.4,
        height: 0.54,
        depth: 0.6,
        at: 0,
        panels: [
          { kicker: "阶段 · 01", title: "补贴起步", body: "1986–1997：政府主导研发，集中攻关 4M DRAM", accent: "#3B5A8C" },
          { kicker: "阶段 · 02", title: "财团转型", body: "1998–2008：从代工走向自主设计，大财团入场", accent: "#D22B2B" },
          { kicker: "阶段 · 03", title: "全球化领跑", body: "2009–至今：HBM 领跑，重塑全球存储版图", accent: "#2E7D32" },
        ],
        changes: [
          { at: 0, to: 0, treatment: "data-state", duration: 24 },
          { at: 100, to: 1, treatment: "card-switch", duration: 30 },
          { at: 200, to: 2, treatment: "panel-replace", duration: 30 },
        ],
      },
      {
        type: "text",
        kicker: "DEMO · PANEL SWITCH",
        title: "三阶段翻页",
        x: 0.12,
        y: 0.74,
        width: 0.76,
        revealMode: "word",
        at: 30,
      },
    ],
  },
];

// 需要预取的静态图片：全部抠图 + standupShadow 硬编码引用的纯黑投影图（不在 SCENES.cutout.src 内）
// + 档案场景照片（archive 层，与抠图分开收集）
// 由 KoreaBubbleVox 组件内的 delayRender/prefetch/pauseWhenLoading 三重机制加载，
// 消除 Studio 预览中"播放到某场景时图片才加载、该场景抠图空白"的问题。
const KOREA_STATIC_IMAGES = Array.from(
  new Set([
    ...SCENES.flatMap((s) => s.layers)
      .filter((l): l is LayerCutout => l.type === "cutout")
      .map((l) => l.src),
    ...SCENES.flatMap((s) => s.layers)
      .filter((l): l is LayerArchive => l.type === "archive")
      .map((l) => l.src),
    ...SCENES.flatMap((s) => s.layers)
      .filter((l): l is LayerHighlight => l.type === "highlight")
      .map((l) => l.src),
    "korea-characters/cutout/businessman_suit_portrait_1_pexels.png",
  ]),
);

const PAPER_TEXTURE = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="200" height="200" filter="url(#n)" opacity="0.12"/></svg>`)}`;

// 图表纸卡的撕边（底部锯齿 clip-path）——与地图撕边同款质感，让图表像贴在画面上的纸
const CHART_TORN_BOTTOM = "polygon(0 0, 100% 0, 100% 97%, 98.6% 98.4%, 96.1% 96.8%, 93.3% 99%, 90% 96.9%, 86.5% 98.6%, 82.9% 96.6%, 79.2% 99.1%, 75.4% 96.8%, 71.5% 98.8%, 67.6% 96.4%, 63.6% 99%, 59.7% 96.7%, 55.8% 98.7%, 51.9% 96.5%, 48% 99.1%, 44.1% 96.8%, 40.2% 98.9%, 36.4% 96.6%, 32.6% 99.1%, 28.9% 96.7%, 25.2% 98.7%, 21.6% 96.5%, 18% 99%, 14.5% 96.8%, 11% 98.8%, 7.6% 96.6%, 4.2% 99.1%, 1.4% 96.8%, 0 98.5%, 0 0)";

// 全片共用、保持静态的古老发黄纸张背景（1920x1080）：纸纤维 + 纸面斑驳 + 边缘老化泛黄
const BEIGE_BACKGROUND = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <radialGradient id="base" cx="50%" cy="45%" r="78%">
      <stop offset="0%" stop-color="#FCF6E2"/>
      <stop offset="50%" stop-color="#F6EAC8"/>
      <stop offset="80%" stop-color="#EDDBB2"/>
      <stop offset="100%" stop-color="#DCC292"/>
    </radialGradient>
    <radialGradient id="agedEdge" cx="50%" cy="50%" r="79%">
      <stop offset="0%" stop-color="rgba(110,78,35,0)"/>
      <stop offset="66%" stop-color="rgba(110,78,35,0.05)"/>
      <stop offset="90%" stop-color="rgba(110,78,35,0.20)"/>
      <stop offset="100%" stop-color="rgba(102,70,31,0.36)"/>
    </radialGradient>
    <filter id="fiber">
      <feTurbulence type="fractalNoise" baseFrequency="0.9 1.4" numOctaves="3" stitchTiles="stitch" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.27  0 0 0 0 0.13  1 0 0 0 0"/>
    </filter>
    <filter id="blotch">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.015" numOctaves="4" stitchTiles="stitch" seed="21" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.23  0 0 0 0 0.12  1 0 0 0 0"/>
    </filter>
  </defs>
  <rect width="1920" height="1080" fill="url(#base)"/>
  <rect width="1920" height="1080" filter="url(#blotch)" opacity="0.42"/>
  <rect width="1920" height="1080" filter="url(#fiber)" opacity="0.4"/>
  <rect width="1920" height="1080" fill="url(#agedEdge)"/>
</svg>`)}`;

const cameraKeyframes = (preset: SceneConfig["camera"]["preset"], intensity: number) => {
  const i = Math.max(0.6, intensity);
  switch (preset) {
    case "push": return [{ at: 0, x: 0, y: 0, zoom: 1.04 }, { at: 1, x: -8 * i, y: 0, zoom: 1.01 }];
    case "pull": return [{ at: 0, x: 0, y: 0, zoom: 1.01 }, { at: 1, x: 6 * i, y: 0, zoom: 1.045 }];
    case "pan-left": return [{ at: 0, x: 18 * i, y: 0, zoom: 1.02 }, { at: 1, x: -18 * i, y: 0, zoom: 1.04 }];
    case "pan-right": return [{ at: 0, x: -18 * i, y: 0, zoom: 1.04 }, { at: 1, x: 18 * i, y: 0, zoom: 1.02 }];
    // 推轨：直线推进 + 速度曲线（前段快、后段慢，Vox 纪录片推轨感）
    case "dolly": return [{ at: 0, x: 0, y: 0, zoom: 1.0 }, { at: 0.35, x: 0, y: 0, zoom: 1.035 }, { at: 1, x: -4 * i, y: 0, zoom: 1.09 }];
    default: return [{ at: 0, x: 0, y: 0, zoom: 1.015 }, { at: 1, x: 0, y: 0, zoom: 1.015 }];
  }
};

// 写实流动海洋（仅 S0 场景底部 1/3）：三层正弦叠加波浪（远浅近深）+ 渐变海水 + 波峰白沫描边 + 波光闪烁
// 每层波形静态（主波/次波/碎波三频叠加），外层容器按 layer.speed 循环平移实现无缝横向流动
type OceanLayer = {
  grad: [string, string];
  amp: number;
  len: number;
  speed: number;
  base: number;
  foam: number;
};
const OCEAN_LAYERS: OceanLayer[] = [
  { grad: ["#A9D7E9", "#6FA9C9"], amp: 16, len: 500, speed: 0.6, base: 34, foam: 2.5 },
  { grad: ["#5E9FC6", "#2C6D9B"], amp: 26, len: 620, speed: 0.9, base: 66, foam: 3 },
  { grad: ["#2A6FA6", "#0D3C68"], amp: 38, len: 780, speed: 1.3, base: 116, foam: 3.5 },
];
// 波光闪烁点（屏幕相对坐标 + 漂移速度 + 闪烁相位）
const SPARKLES: [number, number, number, number][] = [
  [0.2, 0.42, 1.1, 0.0], [0.42, 0.55, 1.5, 2.1], [0.55, 0.3, 0.9, 4.2],
  [0.7, 0.5, 1.3, 1.1], [0.85, 0.38, 1.7, 3.3], [0.3, 0.68, 0.8, 5.0],
  [0.62, 0.72, 1.2, 0.6], [0.93, 0.6, 1.0, 2.6],
];

const OceanFloor: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const H = height * 0.333;
  const W = width;
  const span = W * 2; // 双周期宽，配合平移无缝循环

  const waveY = (x: number, L: OceanLayer): number =>
    Math.sin(x / L.len) * L.amp +
    Math.sin(x / (L.len * 0.37)) * L.amp * 0.5 +
    Math.sin(x / (L.len * 0.13)) * L.amp * 0.22;

  const waveLine = (L: OceanLayer): string => {
    const steps = 120;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * span;
      pts.push(`${x.toFixed(1)},${(L.base + waveY(x, L)).toFixed(1)}`);
    }
    return pts.join(" L ");
  };

  // 波形路径只依赖静态参数，用 useMemo 跨帧缓存：每帧仅更新容器的 translateX 平移，
  // SVG path 字符串保持稳定引用（React diff 命中，DOM 不重建），画面内容完全不变
  const lines = useMemo(() => OCEAN_LAYERS.map((L) => waveLine(L)), [span]);

  const L0 = OCEAN_LAYERS[0];
  const redLine = lines[0];
  const redShift = (frame * L0.speed) % W;

  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H, overflow: "visible", zIndex: 100 }}>
      {/* 白色波峰描边：复制顶部波浪线改白色，随顶部波浪流动 */}
      <div
        key="red"
        style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, transform: `translateX(${-redShift}px)` }}
      >
        <svg width={span} height={H} viewBox={`0 0 ${span} ${H}`} style={{ display: "block" }}>
          <path d={`M${redLine}`} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={L0.foam + 40} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${redLine}`} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={L0.foam + 28} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M${redLine}`} fill="none" stroke="#ffffff" strokeWidth={L0.foam + 18} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {OCEAN_LAYERS.map((L, i) => {
        const line = lines[i];
        // 仅顶部（远层 L0）波浪流动，下面两层波面保持静态
        const shift = i === 0 ? (frame * L.speed) % W : 0;
        return (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, transform: `translateX(${-shift}px)` }}>
            <svg width={span} height={H} viewBox={`0 0 ${span} ${H}`} style={{ display: "block" }}>
              <defs>
                <linearGradient id={`oceanGrad${i}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={L.grad[0]} />
                  <stop offset="100%" stopColor={L.grad[1]} />
                </linearGradient>
              </defs>
              <path d={`M0,${H} L0,${(L.base + waveY(0, L)).toFixed(1)} ${line} L${span},${H} Z`} fill={`url(#oceanGrad${i})`} />
              {/* 波峰白色边缘包裹：仅顶部波面（i=0）有，下面两层波面只有纯色 fill 无描边 */}
              {i === 0 && (
                <>
                  <path d={`M${line}`} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={L.foam + 9} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={`M${line}`} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={L.foam + 5} strokeLinecap="round" strokeLinejoin="round" />
                  <path d={`M${line}`} fill="none" stroke="rgba(255,255,255,1)" strokeWidth={L.foam + 1.5} strokeLinecap="round" strokeLinejoin="round" />
                </>
              )}
            </svg>
          </div>
        );
      })}
      {/* 波光闪烁：水面阳光反射点，随水面漂移并闪烁 */}
      {SPARKLES.map(([fx, fy, sp, ph], i) => {
        const drift = (frame * sp + fx * W) % W;
        const twinkle = Math.pow(Math.sin(frame * 0.18 + ph) * 0.5 + 0.5, 2.5);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: drift,
              top: fy * H,
              width: 4,
              height: 4,
              borderRadius: "50%",
              background: "#fff",
              filter: "blur(1.2px)",
              opacity: 0.2 + 0.7 * twinkle,
              boxShadow: "0 0 10px 3px rgba(255,255,255,0.55)",
            }}
          />
        );
      })}
    </div>
  );
};

// 竖条揭幕：图片分 strips 条，从上往下逐段揭开，每条有阶梯延迟
const stripReveal = (frame: number, delay: number, strips = 6): string => {  const raw = Math.max(0, frame - delay);
  const stepDelay = 4; // 每条阶梯延迟 4 帧
  const perStrip = 5; // 每条揭开耗时 5 帧
  const parts: string[] = [];
  for (let i = 0; i < strips; i++) {
    const p = Math.max(0, Math.min(1, (raw - i * stepDelay) / perStrip));
    const y0 = (i / strips) * 100;
    const y1 = Math.min(100, y0 + p * (100 / strips));
    parts.push(`0% ${y0}%, 100% ${y0}%, 100% ${y1}%, 0% ${y1}%`);
  }
  return `polygon(${parts.join(", ")})`;
};

// 横擦入：从左侧横向展开，分 steps 步顿挫推进
const wipeReveal = (frame: number, delay: number, steps = 8): string => {
  const raw = Math.max(0, frame - delay);
  const progress = Math.min(1, raw / 36);
  const stepped = Math.floor(progress * steps) / steps;
  return `inset(0 ${(1 - stepped) * 100}% 0 0)`;
};

// 统一减速缓动（纪录片感：起步快、末段自然减速），绝不使用回弹
const easeOut = (p: number, k = 3): number => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), k);

// 抽帧顿挫感（五-7）：只适配前两张图片（竖条揭幕 S0、横擦入 S1），画面"手工制作"而非企业动画；其余图像与图形元素保持平滑全帧率
const stepped = (p: number, steps = 12): number => Math.floor(Math.max(0, Math.min(1, p)) * steps) / steps;

// ===== 排版字形计量（editorial typography）=====
// 字形宽度单位：汉/假名=1、空格=0.32、数字=0.68、小写=0.56、大写=0.78、全角标点=1、其余=0.62
const glyphWidth = (ch: string): number => {
  if (/[\u4e00-\u9fff\u3040-\u30ff\u3400-\u4dbf]/.test(ch)) return 1;
  if (/[0-9]/.test(ch)) return 0.68;
  if (/[a-z]/.test(ch)) return 0.56;
  if (/[A-Z]/.test(ch)) return 0.78;
  if (ch === " ") return 0.32;
  if (/[，。！？、；：""''（）《》·—…]/.test(ch)) return 1;
  return 0.62;
};

// 文本总字宽（em 单位）
const measureEditorialText = (text: string): number => {
  let w = 0;
  for (const ch of Array.from(text)) w += glyphWidth(ch);
  return w;
};

// 字号 fit 二分：在 [minSize, maxSize] 内找最大使单行宽不超过 budget 的字号
const fitFontSize = (text: string, budget: number, maxSize: number, minSize = 8): number => {
  let lo = minSize;
  let hi = maxSize;
  for (let iter = 0; iter < 12; iter++) {
    const mid = (lo + hi) / 2;
    const w = measureEditorialText(text) * mid;
    if (w <= budget) lo = mid;
    else hi = mid;
  }
  return lo;
};

// 角色微浮动（Character Boil，五-8）：极轻微持续上下浮动，观众不易察觉但画面"活的"
const boil = (frame: number, delay: number, amp = 2.5, period = 36): string =>
  `translateY(${Math.sin(((frame - delay) / period) * Math.PI * 2) * amp}px)`;

// 物体轻微摆动（五-12 灯具摆动）：持续正弦摆动，返回角度
const swing = (frame: number, delay: number, amp = 1.6, period = 46): number =>
  Math.sin(((frame - delay) / period) * Math.PI * 2) * amp;

// 手持晃动（Vox 纪录片紧张感）：2-3 个低频正弦叠加，幅度 2-3px，频率低
const handheldShake = (frame: number, amp: number): { x: number; y: number } => {
  const a = amp || 0;
  return {
    x: Math.sin(frame * 0.14) * a + Math.sin(frame * 0.31 + 1.7) * a * 0.6,
    y: Math.sin(frame * 0.19 + 0.8) * a * 0.8 + Math.sin(frame * 0.37 + 3.1) * a * 0.5,
  };
};

// 景深映射（模拟 f/1.8 镜头）：按 depth 与焦点层差距离散分档——前景清晰、中景适度、背景重模糊
// 注意：仅在显式配置 rack focus 的场景调用；数值刻意偏小（1.5/4px），避免大半径模糊拖垮 GPU
const dofBlur = (depth: number | undefined, focusTarget: number): number => {
  const d = depth ?? 0.6;
  const abs = Math.abs(d - focusTarget);
  if (abs < 0.12) return 0;
  if (abs < 0.22) return 1.5;
  return 4;
};

// 多层视差推进：前景层随镜头移动快、背景层慢（depth 越大越靠前），统一立体空间感
const parallaxFactor = (depth: number | undefined): number => {
  const d = depth ?? 0.6;
  return 1 + (d - 0.55) * 2.2;
};

// 前景纸屑粒子（参考动画 fg-dust，depth 1.0）：一组固定种子的小纸屑，
// 自身缓慢横向漂移 + 上下浮动；外层再叠 camera 视差快移（由调用方 translateX）。
// 粒子为静态 DOM 集合，仅改 transform，无重绘开销。
const PAPER_DUST: { x: number; y: number; s: number; drift: number; phase: number; rot: number }[] = Array.from({ length: 26 }, (_, i) => {
  const seed = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  const seed2 = Math.sin(i * 39.463 + 29.123) * 23456.6789;
  return {
    x: ((seed - Math.floor(seed)) * 100),
    y: ((seed2 - Math.floor(seed2)) * 62 + 12),
    s: 0.55 + ((seed - Math.floor(seed)) * 0.9),
    drift: 0.3 + ((seed2 - Math.floor(seed2)) * 0.9),
    phase: (i * 1.7) % (Math.PI * 2),
    rot: ((seed - Math.floor(seed)) * 360),
  };
});

const ParticlesLayer = ({ frame }: { frame: number }) => {
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {PAPER_DUST.map((p, i) => {
        const floatY = Math.sin(frame * 0.045 + p.phase) * 8;
        const floatX = (frame * p.drift * 0.4) % 40;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.s * 6,
              height: p.s * 2.4,
              background: "rgba(120,96,60,0.5)",
              transform: `translate(${floatX}px, ${floatY}px) rotate(${p.rot + frame * 0.12}deg)`,
            }}
          />
        );
      })}
    </div>
  );
};

// ===== 档案化色彩（Vox 精髓）：选择性保留 8-15% 目标色相饱和度 + 半调网点 =====
// 参考动画 ArchiveFilter：先 grayscale 压成黑白，再通过 SVG feColorMatrix 做色相门控——
// 只有落入 preserveColor 色相区间 ±24° 的像素保留原色，其余保持黑白。
// 色相门控：将目标色旋转到 0°（红），再用"红通道 > 绿/蓝"的矩阵提取该色相区域作为 alpha 蒙版，
// 通过 feComposite operator="in" 把原图的彩色只"裁"进目标色相区域，其余透明。
type ArchiveGateProps = {
  frame: number;
  gateStart: number;
  gateDuration: number;
  preserveColor: string;
  src: string;
};

// 把任意颜色转换成"色相旋转到红色"所需的 hueRotate 角度 + 提取矩阵（hex 解析）
const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
// 计算目标色相（0-360）：用 RGB → HSV 的色相公式，直接作为 hueRotate 的"目标→0"角度
const hueOf = ([r, g, b]: [number, number, number]): number => {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const d = max - min;
  if (d === 0) return 0;
  let h = 0;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h *= 60;
  return h < 0 ? h + 360 : h;
};

const ArchiveGate: React.FC<ArchiveGateProps> = ({ frame, gateStart, gateDuration, preserveColor, src }) => {
  const [r, g, b] = hexToRgb(preserveColor);
  const targetHue = hueOf([r, g, b]);
  // 把目标色旋转到 0°（红）：hueRotate 需要 -(hue)，SVG hueRotate 按 +deg 顺时针
  const rotateDeg = (360 - targetHue) % 360;
  // 提取矩阵：保留 rotated 的 RGB（不透明度用原值），alpha = R - (G+B)/2 近似"红色纯度"（旋转后目标色=纯红→alpha 高，其它色相→0）
  const gateMatrix = [
    "1 0 0 0 0",
    "0 1 0 0 0",
    "0 0 1 0 0",
    "1 -0.5 -0.5 0 0",
  ].join(" ");

  // 色相门控渐入：先全灰，然后目标色相"啪"地亮出
  const gateP = easeOut(Math.max(0, Math.min(1, (frame - gateStart) / gateDuration)), 2.5);
  const filterId = `karch-gate-${targetHue.toFixed(0)}`;
  // 半调网点渐入
  const halftoneOpacity = Math.max(0, Math.min(1, (frame - (gateStart - 4)) / 20)) * 0.4;

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {/* 内联 SVG filter：色相门控——hueRotate 把目标色转到纯红，alpha 提取矩阵（alpha=R-0.5G-0.5B）
          保留该色相区域，feComposite operator=in 把原图彩色只裁进目标色相区域，其余变透明 */}
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feColorMatrix type="hueRotate" values={`${rotateDeg.toFixed(2)}`} result="rotated" />
            <feColorMatrix type="matrix" values={gateMatrix} in="rotated" result="mask" />
            <feComposite operator="in" in="SourceGraphic" in2="mask" />
          </filter>
        </defs>
      </svg>

      {/* 底层：整张档案照全灰去饱和（图片已由 KOREA_STATIC_IMAGES prefetch，pauseWhenLoading 保证就绪才出帧） */}
      <Img
        src={staticFile(src)}
        pauseWhenLoading
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(1) contrast(1.15) brightness(0.95)" }}
      />
      {/* 色相门控层：彩色原图经 filter 只保留目标色相区域；gateP 控制整体渐显 */}
      <div style={{ position: "absolute", inset: 0, opacity: gateP }}>
        <Img
          src={staticFile(src)}
          pauseWhenLoading
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: `url(#${filterId}) contrast(1.15) brightness(0.95)` }}
        />
      </div>
      {/* 半调网点：印刷网点模拟 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: halftoneOpacity,
          backgroundImage: "radial-gradient(circle, rgba(30,22,15,0.9) 1.5px, transparent 2px)",
          backgroundSize: "9px 9px",
          mixBlendMode: "multiply",
          pointerEvents: "none",
        }}
      />
      {/* 档案暗角 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          boxShadow: "inset 0 0 120px rgba(20,15,10,0.55)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};

// 档案化色彩分级（CSS 全局近似）：bw 纯黑白 / archive 泛黄档案感 / selective 保留 8-15% 微弱色相
const gradeFilter = (g: ColorGrade): string =>
  g === "archive"
    ? "grayscale(0.75) sepia(0.35) saturate(0.5) contrast(1.05)"
    : g === "selective"
      ? "grayscale(0.85) saturate(0.12) sepia(0.08)"
      : "";

// 描边生长揭示：SVG stroke-dasharray / dashoffset 通用工具（配合 pathLength=100）
const strokeReveal = (frame: number, delay: number, dur: number): { dash: string; offset: number; opacity: number } => {
  const p = easeOut(Math.max(0, Math.min(1, (frame - delay) / dur)), 2.2);
  return { dash: "100 100", offset: 100 - p * 100, opacity: Math.min(1, (frame - delay) / 3) };
};

// 5 种 Vox 风格离场（快入慢出，与入场 easeOut 一致）；start = 距结尾帧数
const exitStyle = (exit: ExitKind, frame: number, totalFrames: number, start = 24): {
  transform: string;
  opacity: number;
  clipPath?: string;
  filter?: string;
  transformOrigin?: string;
} => {
  const raw = Math.max(0, frame - (totalFrames - start));
  const p = easeOut(Math.min(1, raw / 26), 2.2);
  switch (exit) {
    // 上卷抽走：像整页纸张被向上抽出——大幅上移出画 + 淡出（Vox 纪录片收尾）
    case "swipe-up":
      return { transform: `translateY(${-p * 720}px)`, opacity: Math.min(1, 1.35 - p) };
    // 溶解四散：淡出 + 放大 + 模糊
    case "dissolve":
      return { transform: `scale(${1 + p * 0.06})`, opacity: Math.min(1, 1.2 - p), filter: `blur(${p * 5}px)` };
    // 缩小消隐：缩小 + 淡出，底部为支点
    case "shrink":
      return { transform: `scale(${1 - p * 0.5})`, opacity: Math.min(1, 1.1 - p), transformOrigin: "50% 90%" };
    // 横擦出：入场 wipe 的逆，右缘从左往右擦掉
    case "wipe-out":
      return { transform: "none", opacity: 1, clipPath: `inset(0 ${p * 100}% 0 0)` };
    // 下坠消失：向下坠落 + 旋转出画
    case "fall":
      return { transform: `translateY(${p * 420}px) rotate(${p * 14}deg)`, opacity: Math.min(1, 1.2 - p) };
  }
};

// ===== 8 种场景转场覆盖层（相邻场景重叠揭示）=====
// 覆盖层为米黄纸面（复用 BEIGE 基调），入场景开头的 durationFrames 帧内由全盖 → 揭示出下层新场景。
// 类型：paper-wipe(inset 束) / dip-to-paper(0→1→0 不透明度) / paper-slide(平移卷出) / torn-wipe(9 点抖动折线撕边)
//      paper-iris(圆环光圈+描边环) / page-turn(rotateY 翻页+折叠渐变) / paper-shutters(上下合拢) / cut(无覆盖)
const TransitionOverlay = ({
  type,
  direction = "left",
  progress,
}: {
  type: SceneTransitionType;
  direction?: "left" | "right" | "up" | "down";
  progress: number; // 0 → 1 揭示进度
}) => {
  if (type === "cut") return null;
  const p = Math.max(0, Math.min(1, progress));
  const paperColor = "linear-gradient(160deg, #FBF6E2 0%, #F1E3C0 55%, #E3CDA0 100%)";
  // 纸面基础样式
  const Paper = ({ style, children }: { style?: React.CSSProperties; children?: React.ReactNode }) => (
    <div style={{ position: "absolute", inset: 0, background: paperColor, boxShadow: "0 0 60px rgba(60,40,10,0.28), inset 0 0 80px rgba(110,78,35,0.18)", ...style }}>
      {children}
    </div>
  );

  switch (type) {
    // 1. paper-wipe（纸面横切揭示）：p=0 全盖 → p=1 完全揭开
    case "paper-wipe": {
      const clip = direction === "left" ? `inset(0 ${p * 100}% 0 0)` : direction === "right" ? `inset(0 0 0 ${p * 100}%)` : direction === "up" ? `inset(${p * 100}% 0 0 0)` : `inset(0 0 ${p * 100}% 0)`;
      return (
        <div style={{ position: "absolute", inset: 0, zIndex: 1000, clipPath: clip, pointerEvents: "none" }}>
          <Paper style={{ width: "100%", height: "100%" }} />
        </div>
      );
    }
    // dip-to-paper：盖下再掀起（0→盖→0），中点最大覆盖
    case "dip-to-paper": {
      const cover = Math.sin(p * Math.PI); // 0→1→0
      return (
        <div style={{ position: "absolute", inset: 0, zIndex: 1000, opacity: cover, pointerEvents: "none" }}>
          <Paper style={{ width: "100%", height: "100%" }} />
        </div>
      );
    }
    // paper-slide：纸面整页平移卷出（方向化）：p=0 全盖 → p=1 卷走
    case "paper-slide": {
      const tx = direction === "left" ? `${p * 100}%` : direction === "right" ? `${-p * 100}%` : "0%";
      const ty = direction === "up" ? `${p * 100}%` : direction === "down" ? `${-p * 100}%` : "0%";
      return (
        <div style={{ position: "absolute", inset: 0, zIndex: 1000, pointerEvents: "none" }}>
          <div style={{ position: "absolute", inset: 0, transform: `translate(${tx}, ${ty})` }}>
            <Paper style={{ width: "100%", height: "100%" }} />
          </div>
        </div>
      );
    }
    // torn-wipe：9 点抖动折线撕边（polygon），纸面右缘撕裂，p=0 全盖 → p=1 撕开
    case "torn-wipe": {
      const torn = [0, -0.72, 0.48, -0.34, 0.82, -0.58, 0.3, -0.76, 0];
      const edgeX = (1 - p) * 100;
      const n = 9;
      const pts: string[] = [];
      pts.push(`0% 100%`);
      pts.push(`0% 0%`);
      for (let i = 0; i < n; i++) {
        const y = (i / (n - 1)) * 100;
        pts.push(`${(edgeX + torn[i] * 2).toFixed(2)}% ${y.toFixed(1)}%`);
      }
      pts.push(`0% 100%`);
      return (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1000,
            clipPath: `polygon(${pts.join(", ")})`,
            pointerEvents: "none",
          }}
        >
          <Paper style={{ width: "100%", height: "100%" }} />
          {/* 撕边残屑 */}
          <div style={{ position: "absolute", left: `${edgeX}%`, top: 0, bottom: 0, width: 2, background: "rgba(90,70,40,0.35)" }} />
        </div>
      );
    }
    // paper-iris：圆环光圈收束（p=0 全盖 → 中心光圈扩大到整屏外），中央先露出新场景 + 描边环
    case "paper-iris": {
      const r = (1 - p) * 120;
      return (
        <div style={{ position: "absolute", inset: 0, zIndex: 1000, pointerEvents: "none" }}>
          <div style={{ position: "absolute", inset: 0, clipPath: `circle(${r}% at 50% 50%)` }}>
            <Paper style={{ width: "100%", height: "100%" }} />
          </div>
          <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <circle cx="50" cy="50" r={Math.min(45, r * 0.92)} fill="none" stroke="rgba(120,90,50,0.5)" strokeWidth={0.6} />
          </svg>
        </div>
      );
    }
    // page-turn：perspective rotateY 翻页（左缘为轴），p=0 正盖 → 向左翻开，露出下页
    case "page-turn": {
      const fold = Math.sin(p * Math.PI);
      return (
        <div style={{ position: "absolute", inset: 0, zIndex: 1000, perspective: 1100, pointerEvents: "none" }}>
          <div style={{ position: "absolute", inset: 0, transform: `rotateY(${p * -80}deg)`, transformOrigin: "left center", transformStyle: "preserve-3d" }}>
            <Paper style={{ width: "100%", height: "100%" }} />
            {/* 折叠阴影 */}
            <div
              style={{
                position: "absolute",
                right: 0,
                top: 0,
                bottom: 0,
                width: `${fold * 12}%`,
                background: "linear-gradient(90deg, rgba(20,10,0,0.42), transparent)",
              }}
            />
          </div>
        </div>
      );
    }
    // paper-shutters：上下纸板合拢
    case "paper-shutters": {
      const topH = (1 - p) * 50;
      const botH = (1 - p) * 50;
      return (
        <div style={{ position: "absolute", inset: 0, zIndex: 1000, pointerEvents: "none" }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: `${topH}%`, overflow: "hidden" }}>
            <Paper style={{ width: "100%", height: `${50 / Math.max(0.001, topH)}%` }} />
          </div>
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: `${botH}%`, overflow: "hidden" }}>
            <Paper style={{ width: "100%", height: `${50 / Math.max(0.001, botH)}%`, transform: "translateY(-100%)" }} />
          </div>
        </div>
      );
    }
    default:
      return null;
  }
};

// 羽化遮罩：遮罩从左到右展开显示，右缘 18% 渐变软区柔消失（非硬切）
const featherMask = (progress: number): string => {
  const edge = Math.max(0, Math.min(100, progress * 100));
  const soft = 18;
  return `linear-gradient(90deg, rgba(0,0,0,1) 0%, rgba(0,0,0,1) ${Math.max(0, edge - soft)}%, rgba(0,0,0,0) ${edge}%, rgba(0,0,0,0) 100%)`;
};

type EntryStyle = {
  clipPath?: string;
  maskImage?: string;
  WebkitMaskImage?: string;
  maskSize?: string;
  WebkitMaskSize?: string;
  maskRepeat?: string;
  WebkitMaskRepeat?: string;
  transform: string;
  transformOrigin?: string;
  opacity: number;
};

// 9 种图像入场效果：每种只在一个场景使用一次
// 抽帧顿挫感（五-7）只适配前两张图片：竖条揭幕（S0）、横擦入（S1）；其余图像入场保持平滑全帧率
const entryStyle = (entry: LayerCutout["entry"], frame: number, delay: number, side?: LayerCutout["detachSide"]): EntryStyle => {
  const raw = Math.max(0, frame - delay);
  switch (entry) {
    // 1. 竖条揭幕：6 条阶梯延迟逐段揭开（Vox 标志性动作）—— 带抽帧顿挫
    case "strip": {
      const p = stepped(easeOut(raw / 44), 12);
      return { clipPath: stripReveal(frame, delay), transform: `scale(${0.85 + 0.15 * p})`, opacity: 1 };
    }
    // 2. 横擦入：8 步顿挫横向展开；scale 与擦入节奏同步——每擦入一步放大一档（0.85→1.0，中等→常规，不连续平滑）
    case "wipe": {
      const raw = Math.max(0, frame - delay);
      const steps = 8;
      const progress = Math.min(1, raw / 36);
      const step = Math.floor(progress * steps) / steps; // 与横擦入完全同步的 8 档
      const s = 0.85 + 0.15 * step; // 每次擦入变大一点点，小不要太大
      return { clipPath: wipeReveal(frame, delay, steps), transform: `scale(${s})`, opacity: 1 };
    }
    // 3. 羽化遮罩：渐变遮罩软消失（平滑）
    case "feather-reveal": {
      const p = easeOut(raw / 40);
      const mask = featherMask(p);
      return {
        maskImage: mask,
        WebkitMaskImage: mask,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        transform: `scale(${0.9 + 0.1 * p}) translateX(${(1 - p) * 40}px)`,
        opacity: 1,
      };
    }
    // 4. 卡片滑入：从右侧滑入 + 轻微上浮到位（平滑）
    case "card": {
      const p = easeOut(raw / 36, 3);
      return { transform: `translateX(${(1 - p) * 260}px) translateY(${(1 - p) * -36}px) scale(${0.9 + 0.1 * p}) rotate(${(1 - p) * 6}deg)`, opacity: 1 };
    }
    // 5. 道具飞入：报纸/文件飞入——从右上旋转快速飞入，到位后轻微落定（平滑）
    case "fly": {
      const p1 = easeOut(raw / 14, 2.5); // 快速飞入
      const p2 = easeOut(Math.max(0, (raw - 14) / 10), 2); // 到位落定
      return {
        transform: `translate(${(1 - p1) * 300}px, ${(1 - p1) * -220}px) rotate(${(1 - p1) * 32 + (1 - p2) * 5}deg) scale(${0.88 + 0.12 * p1})`,
        opacity: Math.min(1, raw / 3),
      };
    }
    // 6. 焊接与脱离（五-11）：两个物体初始"焊"在背景对齐 → 静止保持（镜头推近）→ 左右反向脱离展开（平滑）
    case "weld": {
      const weldP = Math.min(1, raw / 6); // 快速"焊"上（弹出出现）
      const hold = Math.max(0, raw - 22); // 焊住保持（配合镜头推近）
      const detachP = easeOut(hold / 26, 2); // 脱离展开
      const dir = side === "left" ? -1 : 1; // 分离方向：左物体向左、右物体向右
      return {
        transform: `translateX(${dir * detachP * 150}px) scale(${1 + 0.1 * detachP}) translateY(${detachP * 14}px) rotate(${(1 - weldP) * 4 + dir * detachP * 6}deg)`,
        opacity: weldP,
      };
    }
    // 7. 淡入 + 上浮（抠图合成版式：透明底人物从下方浮起，位移明显）（平滑）
    case "fadeup": {
      const p = easeOut(raw / 50, 3);
      return {
        transform: `translateY(${(1 - p) * 140}px) scale(${0.92 + 0.08 * p})`,
        opacity: p,
      };
    }
    // 8. 影子落地（五-10）：从上方落下 → 落地压扁（scaleY 缩小 / scaleX 加宽）→ 恢复站稳，带地面阴影（平滑）
    case "shadowland": {
      const fall = Math.min(1, raw / 16); // 快速下落
      const squash = Math.min(1, Math.max(0, (raw - 14) / 6)); // 落地瞬间压扁
      const recover = easeOut(Math.max(0, (raw - 16) / 10), 2); // 压扁后恢复
      return {
        transform: `translateY(${(1 - fall) * -320}px) scale(${1 + squash * 0.16 - recover * 0.16}, ${1 - squash * 0.22 + recover * 0.22})`,
        opacity: Math.min(1, raw / 4),
      };
    }
    // 9. 立起效果：像扶起一面躺倒的展示 KT 板——底部不动（transform-origin bottom），绕底边 rotateX 85°→0° 立起（更快），立起完成后绕脚底前后衰减晃动四下
    case "standup": {
      const q = easeOut(Math.min(1, raw / 12), 2.5);
      const rx0 = (1 - q) * 85;
      const ry = (1 - q) * -4;
      const t = Math.max(0, raw - 12);
      // 立起后前后交替晃动四下（幅度 1.9°→1.5°→1.0°→0.5°→0，1 秒内结束）
      const wobble =
        t >= 24
          ? 0
          : t < 6
            ? 1.9 * Math.sin((Math.PI * t) / 6)
            : t < 12
              ? -1.5 * Math.sin((Math.PI * (t - 6)) / 6)
              : t < 18
                ? 1.0 * Math.sin((Math.PI * (t - 12)) / 6)
                : -0.5 * Math.sin((Math.PI * (t - 18)) / 6);
      return {
        transform: `perspective(900px) rotateX(${rx0 + wobble}deg) rotateY(${ry}deg) scale(${0.92 + 0.08 * q})`,
        transformOrigin: "50% 100%",
        opacity: Math.min(1, raw / 2),
      };
    }
    // 10. 从小变大入场：物体从 25% 放大到 100%（平滑）；S5 焊接脱离的另一物体，脱离阶段轻微右移
    case "grow": {
      const p = easeOut(raw / 32, 2.5);
      const detach = easeOut(Math.max(0, (raw - 22) / 26), 2);
      const s = 0.25 + 0.75 * p;
      return {
        transform: `scale(${s}) translateX(${detach * 90}px)`,
        opacity: Math.min(1, raw / 3),
      };
    }
  }
};

// 影子落地的地面阴影（随落地出现并压扁变实）
const groundShadow = (frame: number, delay: number) => {
  const raw = Math.max(0, frame - delay);
  const p = easeOut(Math.max(0, (raw - 10) / 14), 2);
  return {
    opacity: 0.38 * p,
    transform: `scaleX(${0.7 + 0.5 * p})`,
  };
};

// KT 板立起的人形投影：复用原始抠图变纯黑作剪影，从脚部（图片脚部位置）向右上倾斜（skewX）、贴地压扁（scaleY）、收窄（scaleX）；不额外平移，脚部始终与人物脚底重合
const standupShadow = (frame: number, delay: number) => {
  const raw = Math.max(0, frame - delay);
  const p = easeOut(raw / 12, 2.5); // 与 standup 入场同步（12帧）
  return {
    opacity: 0.34 + 0.24 * p, // 立起越充分阴影越实（补偿更大模糊）
    transform: `skewX(-71deg) scaleY(${0.28 + 0.05 * p}) scaleX(1)`, // 绕脚部向右上倾斜拉长 + 贴地压扁 + 收窄
  };
};

// 高级纸纹卡片（六-3 卡片版式）：纸纹米黄底 + 深棕描边 + 3D 厚度；
// 动画 = 卡片滑入（五-4，平滑全帧率）+ 3D 透视 + 到位后轻微摆动（五-12）；不抽帧
const CardElement = ({ layer, frame }: { layer: LayerCard; frame: number }) => {
  const delay = 12;
  const raw = Math.max(0, frame - delay);
  const p = easeOut(raw / 40, 3); // 卡片滑入：平滑减速，无抽帧
  const xOff = (1 - p) * 340; // 从右侧滑入
  const yOff = (1 - p) * -46; // 同时轻微上浮
  const ry = (1 - p) * 12; // 3D 透视：滑入时侧倾，到位归正
  // 摆动收敛：滑入到位（frame 52）后短暂摆动，frame 74 前衰减归零 → 之后完全静止（S8 镜头转移场景需要物体静止）
  const settle = 1 - easeOut(Math.max(0, (frame - (delay + 40 + 12)) / 10), 2);
  const sw = swing(frame, delay + 40, 1.3, 46) * Math.max(0, settle); // 轻微摆动（灯具式）
  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x * 100}%`,
        top: `${layer.y * 100}%`,
        width: `${layer.width * 100}%`,
        height: `${layer.height * 100}%`,
        perspective: 1100,
        zIndex: layer.depth !== undefined ? Math.round(layer.depth * 10) : 9,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${xOff}px, ${yOff}px) rotateY(${ry}deg) rotate(${sw}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* 卡片面 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(160deg, #F6ECD2 0%, #EFDFBC 100%)",
            border: "2px solid rgba(88,66,32,0.9)",
            borderRadius: 12,
            boxShadow: "0 22px 34px rgba(28,18,8,0.30), inset 0 0 46px rgba(140,110,60,0.20)",
            padding: "6% 7%",
            display: "flex",
            flexDirection: "column" as const,
            justifyContent: "center",
          }}
        >
          <div style={{ fontFamily: "Consolas, monospace", fontSize: "1.4vw", letterSpacing: 4, textTransform: "uppercase", color: "rgba(88,66,32,0.85)", marginBottom: "4%" }}>
            {layer.kicker}
          </div>
          <div style={{ fontWeight: 800, fontSize: "2.6vw", color: "#2A2824", lineHeight: 1.25, marginBottom: "5%", fontFamily: "'Zhi Mang Xing', 'Noto Sans SC', sans-serif" }}>
            {layer.title}
          </div>
          <div style={{ fontSize: "1.25vw", color: "rgba(58,48,36,0.88)", lineHeight: 1.7, fontFamily: "'Noto Sans SC', sans-serif" }}>
            {layer.body}
          </div>
        </div>
        {/* 3D 厚度：右缘（侧）+ 下缘（底） */}
        <div style={{ position: "absolute", right: -9, top: 9, bottom: -9, width: 9, background: "#C9B180", transform: "rotateY(-90deg)", transformOrigin: "left center" }} />
        <div style={{ position: "absolute", bottom: -9, left: 9, right: 0, height: 9, background: "#D8C192", transform: "rotateX(90deg)", transformOrigin: "top center" }} />
      </div>
    </div>
  );
};

// 3D 柱状图（六-4 数据卡片）：纸纹 3D 等轴测柱（正面+顶面+侧面）+ 柱顶数字 + 底部标签
// 动画 = 柱状图升起（五-5，逐条延迟）+ 3D 透视 + 抽帧顿挫（五-7）；最后一根海军蓝强调
const ChartElement = ({ layer, frame }: { layer: LayerChart; frame: number }) => {
  const mode = layer.mode ?? "column";
  const baseAt = layer.at ?? 0;
  const raw = Math.max(0, frame - baseAt);
  const entry = layer.entry;
  const restRot = layer.rotation ?? -0.35;

  // === 纸的放置入场：卡片运动 + 独立阴影（阴影定位在落定处，悬浮时虚大、落定收紧，不随卡片运动）===
  let cardTransform: string;
  let cardOpacity: number;
  let origin: string | undefined;
  let shadow: { blur: number; y: number; o: number; sx: number; sy: number };
  if (entry === "drop") {
    // 丢落：重力加速（p²）下落 → 落地压扁回弹 → 8 帧衰减沉降晃动
    const fall = Math.min(1, raw / 16);
    const g = fall * fall;
    const sq = Math.min(1, Math.max(0, raw - 13) / 5);
    const rc = easeOut(Math.max(0, raw - 16) / 9, 2);
    const st = Math.max(0, raw - 20);
    const wob = Math.sin(st * 0.9) * 0.015 * Math.max(0, 1 - st / 12);
    cardTransform = `translateY(${(1 - g) * -140}px) scale(${1 - sq * 0.06 + rc * 0.06 + wob}, ${1 + sq * 0.12 - rc * 0.12 + wob}) rotate(${restRot}deg)`;
    cardOpacity = Math.min(1, raw / 3);
    const sp = Math.min(1, raw / 18);
    shadow = { blur: 22 - 14 * sp, y: 18 - 12 * sp, o: 0.38 + 0.18 * sp, sx: 1.06 - 0.06 * sp, sy: 1 };
  } else if (entry === "slide") {
    // 桌面推入：从左 380px 推入，摩擦减速 + 途中 ±3.5° 摇摆
    const p = easeOut(Math.min(1, raw / 34), 2.2);
    const x = (1 - p) * 380;
    const wob = Math.sin(Math.max(0, raw - 4) * 0.5) * 3.5 * Math.max(0, 1 - p);
    cardTransform = `translateX(${x}px) rotate(${restRot + wob}deg)`;
    cardOpacity = Math.min(1, raw / 3);
    const sp = Math.min(1, raw / 30);
    shadow = { blur: 20 - 12 * sp, y: 15 - 9 * sp, o: 0.32 + 0.24 * sp, sx: 1.05 - 0.05 * sp, sy: 1 };
  } else if (entry === "flip-down") {
    // 翻压放平：以左下角为支点从侧立 40° 翻倒压平，放平瞬间纸面颤动；阴影全程贴桌（接触阴影）
    const p = easeOut(Math.min(1, raw / 26), 2.6);
    const q = Math.min(1, Math.max(0, raw - 24) / 5);
    const quiver = Math.sin(q * 5) * 0.7 * (1 - q);
    cardTransform = `rotate(${restRot + (1 - p) * 40 + quiver}deg)`;
    cardOpacity = Math.min(1, raw / 3);
    origin = "0% 100%";
    const sp = Math.min(1, raw / 14);
    shadow = { blur: 12 - 6 * sp, y: 8 - 3 * sp, o: 0.3 + 0.26 * sp, sx: 0.75 + 0.25 * sp, sy: 1 };
  } else if (entry === "stick") {
    // 贴膜贴入：一脚（左下角）先滑入 → 整张纸带着柔顺感缓慢对角贴平 → 吸附微动
    // 1) 一脚进入（0-12）：薄片姿态（rotateX 75°/rotateY 45°，几乎边缘朝前）从下方偏左滑入，只露一角
    // 2) 缓慢贴平（12-42）：rotateX/rotateY 对角压平（右上角最后落下）；两段式缓动（前快后慢软尾）
    //    + 排气波纹（rotateZ ±2° + scaleX 微胀，幅度随贴平衰减）= 柔顺感
    // 3) 吸附微动（42-55）：衰减"呼吸"（scale ±0.5% / rotate ±0.3%）
    const enterP = easeOut(Math.min(1, raw / 12), 2); // 一脚进入
    const flatT = Math.max(0, raw - 12); // 贴平进度（raw 12 起）
    const flatD = 30; // 贴平总长（慢）
    // 两段式缓动：前 60% 快、后 40% 慢（软尾吸附）
    const ft = Math.min(1, flatT / flatD);
    const flatP = ft < 0.6 ? easeOut(ft / 0.6, 1.8) * 0.6 : 0.6 + easeOut((ft - 0.6) / 0.4, 2.6) * 0.4;
    const rx = 75 * (1 - flatP);
    const ry = 45 * (1 - flatP);
    // 排气波纹：贴平中幅度衰减的正弦（柔顺感核心）
    const ripple = Math.sin(flatP * Math.PI * 2.2) * 2 * (1 - flatP);
    const breatheT = Math.max(0, raw - 42);
    const breathe = Math.sin(breatheT * 0.8) * 0.005 * Math.max(0, 1 - breatheT / 12);
    cardTransform = `translate(${(1 - enterP) * -90}px, ${(1 - enterP) * 150}px) perspective(1100px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${restRot + (1 - enterP) * 7 + ripple * 0.4 + breathe * 0.6}deg) scale(${1 + breathe}, ${1 - breathe})`;
    cardOpacity = Math.min(1, raw / 3);
    origin = "0% 100%"; // 左下角 = 接触脚，全程钉在落定点
    // 阴影从接触脚展开：贴平前只有角下一小团，随贴平展开为全卡接触阴影
    const sp = Math.min(1, flatP * 1.15);
    shadow = { blur: 20 - 12 * sp, y: 10 - 4 * sp, o: 0.32 + 0.24 * sp, sx: 0.3 + 0.7 * sp, sy: 0.3 + 0.7 * sp };
  } else {
    // 默认（兼容旧场景）：软淡入 + 上浮
    const entP = Math.min(1, spring({ frame: raw, fps: 30, config: { damping: 16, stiffness: 140 } }));
    cardTransform = `rotate(${restRot}deg) translateY(${(1 - entP) * 30}px) scale(${0.93 + 0.07 * entP})`;
    cardOpacity = Math.min(1, entP * 1.6);
    shadow = { blur: 8, y: 6, o: 0.5, sx: 1, sy: 1 };
  }

  // 纸卡套件：外框（定位+入场）→ 独立接触阴影 → 垫底纸（下层微偏移露出边）→ 主纸卡（渐变+撕边+阴影）
  const ChartCard = ({ children }: { children: React.ReactNode }) => (
    <div
      style={{
        position: "absolute",
        left: `${layer.x * 100}%`,
        top: `${layer.y * 100}%`,
        width: `${layer.width * 100}%`,
        height: `${layer.height * 100}%`,
        zIndex: layer.depth !== undefined ? Math.round(layer.depth * 10) : 9,
        opacity: cardOpacity,
        transform: cardTransform,
        transformOrigin: origin ?? "50% 50%",
      }}
    >
      {/* 接触阴影：不随卡片运动，悬浮时虚大、落定收紧——"纸落在桌上"的关键信号；贴膜入场时从接触脚展开 */}
      <div
        style={{
          position: "absolute",
          left: "1%",
          right: "1%",
          bottom: "-3%",
          height: "14%",
          background: "radial-gradient(ellipse at center, rgba(40,25,8,0.5) 0%, rgba(40,25,8,0) 70%)",
          borderRadius: "50%",
          filter: `blur(${shadow.blur}px)`,
          transform: `translateY(${shadow.y}px) scale(${shadow.sx}, ${shadow.sy})`,
          transformOrigin: entry === "stick" ? "0% 100%" : "50% 50%",
          opacity: shadow.o,
        }}
      />
      {/* 垫底纸（下层：露出右下边，微微反旋，比主卡深一度） */}
      <div
        style={{
          position: "absolute",
          inset: "0.6% -1.6% -3% 1.8%",
          background: "linear-gradient(160deg, #EFE3C4 0%, #DAC49B 100%)",
          borderRadius: "18px 18px 8px 8px",
          transform: "rotate(1.2deg)",
          boxShadow: "0 12px 18px rgba(24,14,5,0.22)",
          border: "1.5px solid rgba(88,66,32,0.35)",
        }}
      />
      {/* 主纸卡：撕边（底部锯齿）+ 内阴影 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(158deg, #FCF8EA 0%, #F2E3BF 52%, #E5CF9F 100%)",
          border: "1.5px solid rgba(88,66,32,0.5)",
          borderRadius: "16px 16px 7px 7px",
          boxShadow:
            "0 20px 26px rgba(24,14,5,0.28), 0 3px 8px rgba(24,14,5,0.18), inset 0 0 0 1px rgba(255,255,255,0.55), inset 0 0 44px rgba(150,115,60,0.14)",
          padding: "1.4% 1.3% 2.4%",
          clipPath: CHART_TORN_BOTTOM,
        }}
      >
        {children}
      </div>
      {/* 透明胶贴角标 */}
      <div
        style={{
          position: "absolute",
          left: "-1.2%",
          top: "-1.6%",
          width: "11%",
          height: "3.6%",
          background: "rgba(214,196,158,0.55)",
          transform: "rotate(-7deg)",
          boxShadow: "0 1px 2px rgba(0,0,0,0.18)",
          borderLeft: "1px solid rgba(255,255,255,0.7)",
          borderRadius: 2,
        }}
      />
    </div>
  );

  // ===== line 折线图 =====
  if (mode === "line") {
    const max = Math.max(...layer.data);
    const min = Math.min(...layer.data);
    const range = Math.max(1, max - min);
    const n = layer.data.length;
    const padL = 9, padR = 7, padT = 12, padB = 14;
    const pts = layer.data.map((v, i) => {
      const xp = padL + (i / Math.max(1, n - 1)) * (100 - padL - padR);
      const yp = padT + (1 - (v - min) / range) * (72 - padT - padB);
      return { xp, yp, v };
    });
    const accent = layer.accent ?? "#D22B2B";
    const dur = (layer.revealDelay ?? 40) * 0.6 + layer.data.length * 6;
    const lineP = easeOut(Math.max(0, Math.min(1, (frame - 20) / dur)), 2.4);
    const focusIndex = layer.focusIndex;
    // 折线用 pathLength=100 逐百分比生长
    const lineD = `M ${pts.map((p, i) => `${i === 0 ? "" : "L"} ${p.xp} ${p.yp}`).join(" ")}`;
    return (
      <ChartCard>
        <svg viewBox="0 0 100 72" width="100%" height="100%" style={{ display: "block" }}>
          <text x={50} y={5.5} textAnchor="middle" fontSize={5} letterSpacing={2} fill="rgba(88,66,32,0.9)" fontFamily="Consolas, monospace" fontWeight={700}>
            {layer.title}
          </text>
          {/* 网格 */}
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1={padL} y1={padT + g * (72 - padT - padB)} x2={100 - padR} y2={padT + g * (72 - padT - padB)} stroke="rgba(88,66,32,0.12)" strokeWidth={0.3} />
          ))}
          {/* 折线：线性路径生长 */}
          <path
            d={lineD}
            fill="none" stroke={accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
            pathLength={100}
            strokeDasharray="100 100" strokeDashoffset={100 - lineP * 100} opacity={Math.min(1, (frame - 20) / 4)}
          />
          {/* 数据点 */}
          {pts.map((p, i) => {
            const popP = easeOut(Math.max(0, Math.min(1, (frame - 20 - i * 6) / 10)), 2.2);
            const isFocus = focusIndex === i;
            return (
              <g key={i}>
                <circle cx={p.xp} cy={p.yp} r={isFocus ? 2.2 : 1.4} fill={isFocus ? accent : "#3A2E1E"} opacity={popP * (focusIndex !== undefined && !isFocus ? 0.5 : 1)} />
                {isFocus && <circle cx={p.xp} cy={p.yp} r={4} fill="none" stroke={accent} strokeWidth={0.6} opacity={popP} />}
              </g>
            );
          })}
          {/* 底部标签 */}
          {layer.labels.map((l, i) => (
            <text key={i} x={pts[i].xp} y={69.5} textAnchor="middle" fontSize={3.4} fill="rgba(88,66,32,0.8)" fontFamily="Consolas, monospace">{l}</text>
          ))}
        </svg>
      </ChartCard>
    );
  }

  // ===== table 对比表 =====
  if (mode === "table") {
    const headers = layer.headers ?? [];
    const rows = layer.rows ?? [];
    const hcount = Math.max(1, headers.length);
    const colW = 100 / hcount;
    const rowH = (72 - 12) / Math.max(1, rows.length);
    const focus = layer.focus;
    const tBase = layer.at ?? 0; // 行/表头揭示也必须叠加 at，否则在 at 之前播完
    return (
      <ChartCard>
        <svg viewBox="0 0 100 72" width="100%" height="100%" style={{ display: "block" }}>
          <text x={50} y={5.5} textAnchor="middle" fontSize={5} letterSpacing={2} fill="rgba(88,66,32,0.9)" fontFamily="Consolas, monospace" fontWeight={700}>
            {layer.title}
          </text>
          {/* 表头 */}
          {headers.map((h, i) => {
            const hp = easeOut(Math.max(0, Math.min(1, (frame - tBase - 20 - i * 5) / 12)), 2.2);
            return (
              <g key={i} opacity={hp}>
                <rect x={i * colW + 0.8} y={7} width={colW - 1.6} height={4.6} rx={0.8} fill={i === focus ? "#3B5A8C" : "rgba(88,66,32,0.12)"} />
                <text x={i * colW + colW / 2} y={10.6} textAnchor="middle" fontSize={4} fontWeight={800} fill={i === focus ? "#FFF" : "#332B22"} fontFamily="'Noto Sans SC', sans-serif">
                  {h}
                </text>
              </g>
            );
          })}
          {/* 行 */}
          {rows.map((row, ri) => {
            const rp = easeOut(Math.max(0, Math.min(1, (frame - tBase - 30 - ri * 7) / 30)), 2.2);
            const yTop = 13 + ri * 8;
            const isFocus = focus === ri;
            return (
              <g key={ri} opacity={rp}>
                <rect x={0.8} y={yTop} width={100 - 1.6} height={7} rx={1} fill={isFocus ? "rgba(216,120,40,0.18)" : ri % 2 === 0 ? "rgba(246,236,210,0.4)" : "rgba(230,214,180,0.4)"} />
                {row.map((cell, ci) => {
                  const colX = ci * colW;
                  const isLastCol = ci === Math.max(0, row.length - 1);
                  return (
                    <text key={ci} x={colX + colW / 2} y={yTop + 5} textAnchor="middle" fontSize={isLastCol ? 5.2 : 3.9} fontWeight={isLastCol ? 900 : 600} fill={isLastCol ? "#C23B2E" : "#3A2E1E"} fontFamily="'Noto Sans SC', sans-serif">
                      {cell}
                    </text>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </ChartCard>
    );
  }

  // ===== flow 流程图（连线按序绘制 + 节点随连线相继弹出）=====
  if (mode === "flow") {
    const steps = layer.steps ?? [];
    const links = layer.links ?? [];
    const accent = layer.accent ?? "#3B5A8C";
    // 顺序链：node0 先弹出 → 连线 k 沿节点到节点绘制 → 目标节点在连线完成后弹出
    // 时间基准必须叠加 layer.at（图表整体延迟入场）：否则错峰动画会在 at 之前播完，出现时全部同时弹出
    const baseAt = layer.at ?? 0;
    const nodeAt = (i: number) => baseAt + 10 + i * 30; // 节点弹出帧
    const linkAt = (k: number) => baseAt + 10 + k * 30 + 18; // 连线绘制帧
    // 归一化省名函数供 flow 复用逻辑之外的纯坐标
    return (
      <ChartCard>
        <svg viewBox="0 0 100 72" width="100%" height="100%" style={{ display: "block" }}>
          <text x={50} y={5.5} textAnchor="middle" fontSize={5} letterSpacing={2} fill="rgba(88,66,32,0.9)" fontFamily="Consolas, monospace" fontWeight={700}>
            {layer.title}
          </text>
          {/* 连接线：直线形折线（edge-to-edge）+ pathLength 生长 + 方向箭头 */}
          {links.map((lk, k) => {
            const a = steps[lk.from];
            const b = steps[lk.to];
            if (!a || !b) return null;
            const lp = easeOut(Math.max(0, Math.min(1, (frame - linkAt(k)) / 20)), 2.2);
            const sx = a.x + 13 * Math.sign(b.x - a.x);
            const sy = a.y + 7 * Math.sign(b.y - a.y);
            const ex = b.x - 14 * Math.sign(b.x - a.x);
            const ey = b.y - 8 * Math.sign(b.y - a.y);
            const ang = (Math.atan2(ey - sy, ex - sx) * 180) / Math.PI;
            const midY = sy + (ey - sy) * 0.45;
            const d = `M ${sx} ${sy} L ${ex} ${midY} L ${ex} ${ey}`;
            return (
              <g key={k}>
                <path
                  d={d}
                  fill="none"
                  stroke={accent}
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={Math.min(1, lp * 3)}
                  pathLength={100}
                  strokeDasharray="100 100"
                  strokeDashoffset={100 - lp * 100}
                />
                {lp > 0.72 && (
                  <g transform={`translate(${ex} ${ey}) rotate(${ang})`}>
                    <polygon points="5,0 -3,-3.8 -3,3.8" fill={accent} />
                  </g>
                )}
              </g>
            );
          })}
          {/* 节点：pop at nodeAt(i)，文本随后淡入 */}
          {steps.map((s, i) => {
            const sp = spring({ frame: Math.max(0, frame - nodeAt(i)), fps: 30, config: { damping: 12, stiffness: 150 } });
            const labelP = easeOut(Math.max(0, Math.min(1, (frame - nodeAt(i) - 9) / 16)), 2.1);
            return (
              <g key={i} transform={`translate(${s.x} ${s.y})`}>
                <g transform={`scale(${sp})`} style={{ transformOrigin: "0 0" }}>
                  <rect x={-15} y={-9} width={30} height={18} rx={2.5} fill="#F6ECD2" stroke="#8A6D3B" strokeWidth={1.4} />
                  <text x={0} y={2.8} textAnchor="middle" fontSize={4.4} fontWeight={800} fill="#332B22" fontFamily="'Noto Sans SC', sans-serif" opacity={labelP}>
                    {s.label}
                  </text>
                  {s.sub && (
                    <text x={0} y={9.8} textAnchor="middle" fontSize={3.1} fill="rgba(88,66,32,0.75)" fontFamily="Consolas, monospace" opacity={labelP}>
                      {s.sub}
                    </text>
                  )}
                </g>
              </g>
            );
          })}
        </svg>
      </ChartCard>
    );
  }

  // ===== map 地图（省级 china-with-taiwan.svg，拼贴纸质感）=====
  if (mode === "map") {
    const accent = layer.accent ?? "#D22B2B";
    // 地图加载（GBK 解码省级 id 中文名）
    const [regions, setRegions] = useState<{ name: string; d: string }[] | null>(null);
    const [mapHandle] = useState(() => delayRender("MapChart: 加载省级地图"));
    useEffect(() => {
      fetch(staticFile("china-with-taiwan.svg"))
        .then((r) => r.arrayBuffer())
        .then((buf) => {
          // 文件为 UTF-8（id 为中文省名）；若出现替换符则说明编码判断有误，回退 GBK
          const utf8 = new TextDecoder("utf-8").decode(buf);
          if (utf8.includes("\uFFFD")) {
            try {
              return new TextDecoder("gbk").decode(buf);
            } catch {
              return utf8;
            }
          }
          return utf8;
        })
        .then((doc) => {
          const parsed = new DOMParser().parseFromString(doc, "image/svg+xml");
          const list: { name: string; d: string }[] = [];
          parsed.querySelectorAll("path[id]").forEach((p) => {
            const name = p.id;
            if (name) list.push({ name, d: p.getAttribute("d") || "" });
          });
          setRegions(list);
          continueRender(mapHandle);
        })
        .catch(() => continueRender(mapHandle));
      return () => {};
    }, [mapHandle]);

    // 质心估算：解析 path d 里的 M/L 坐标求均值（viewBox 800×772 坐标）
    const centroid = (d: string): { x: number; y: number } => {
      let x = 0;
      let y = 0;
      let n = 0;
      const re = /[ML]\s*([\d.]+)[,\s]\s*([\d.]+)/g;
      let m = re.exec(d);
      while (m) {
        x += parseFloat(m[1]);
        y += parseFloat(m[2]);
        n += 1;
        m = re.exec(d);
      }
      return { x: x / Math.max(1, n), y: y / Math.max(1, n) };
    };

    const maxVal = Math.max(1, ...(layer.regions ?? []).map((r) => r.value));
    const revealAll = easeOut(Math.max(0, Math.min(1, (frame - 30) / 50)), 2.4);
    // 匹配区域：按省名归一化（去 后缀）
    const norm = (n: string) => n.replace(/省|市|自治区|特别行政区/g, "");
    // 撕边剪影（底部锯齿）
    const tornBottom = "polygon(0 0, 100% 0, 100% 96.5%, 98.7% 97.8%, 96.2% 96%, 93.4% 98.6%, 90.1% 96.3%, 86.6% 98.2%, 82.9% 96.1%, 79% 98.9%, 74.8% 96.7%, 70.5% 98.4%, 66.1% 95.9%, 61.6% 98.3%, 57.4% 96.4%, 52.9% 98.8%, 48.2% 96.2%, 43.8% 98.1%, 39.4% 95.8%, 35.1% 98.6%, 30.9% 96.3%, 26.8% 98.4%, 22.6% 95.9%, 18.5% 98.2%, 14.9% 96.5%, 11.2% 98.8%, 7.8% 96.6%, 4.6% 98.1%, 1.8% 96.4%, 0 98.3%, 0 0)";
    // 横向拉伸：像素描边图是竖长的（137×213），横向 ×2 变成常规横版地图（274×213 ≈ 1.29:1）
    // 路径放 group 里拉伸；文字/名牌/光晕放 group 外，x 坐标手动换算，避免文字被拉伸变形
    const stretchX = (x: number) => 548 + (x - 548) * 2;
    return (
      <ChartCard>
        {/* 剪贴地图主纸（带轻微旋转 + 撕边） */}
        <div
          style={{
            position: "absolute",
            inset: "1.6%",
            clipPath: tornBottom,
            filter: "drop-shadow(0 6px 10px rgba(20,12,5,0.28))",
            transform: `rotate(${layer.rotation !== undefined ? layer.rotation + 0.4 : 0.4}deg)`,
          }}
        >
          {/* 像素描边地图：内容仅占 563-700 x 156-370，viewBox 必须收敛到实际范围；横向拉伸后覆盖 578-852 */}
          <svg viewBox="548 141 304 244" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: "block", background: "#F7F1DF", border: "1.5px solid rgba(88,66,32,0.35)" }}>
            <g transform="translate(548 0) scale(2 1) translate(-548 0)">
              {/* 全图省轮廓 */}
              {(regions ?? []).map((r, i) => (
                <path key={`base-${i}`} d={r.d} fill="rgba(232,222,192,0.92)" stroke="rgba(138,109,59,0.55)" strokeWidth={0.6} />
              ))}
              {/* 目标省份：按排名顺序 描边延展 → 色染（描边在拉伸组内，宽度自动横向加倍，基础宽度减半补偿） */}
              {(layer.regions ?? []).map((rg, idx) => {
                const hit = (regions ?? []).find((r) => norm(r.name) === norm(rg.name));
                if (!hit) return null;
                const base = 26 + idx * 30; // 逐省错峰
                const strokeP = easeOut(Math.max(0, Math.min(1, (frame - base) / 30)), 2.2);
                const washP = easeOut(Math.max(0, Math.min(1, (frame - base - 12) / 26)), 2.2);
                const ratio = rg.value / maxVal;
                return (
                  <g key={`hl-${idx}`}>
                    {/* 色染（填充渐变出现） */}
                    <path
                      d={hit.d}
                      fill={accent}
                      fillOpacity={washP * (0.12 + 0.6 * ratio)}
                      stroke={accent}
                      strokeWidth={0.8}
                      strokeLinejoin="round"
                      opacity={strokeP}
                    />
                    {/* 描边延展（pathLength 逐段绘制，叠加在填充之上） */}
                    <path
                      d={hit.d}
                      fill="none"
                      stroke={accent}
                      strokeWidth={0.8}
                      pathLength={100}
                      strokeDasharray="100 100"
                      strokeDashoffset={100 - strokeP * 100}
                      strokeLinejoin="round"
                      opacity={strokeP}
                    />
                  </g>
                );
              })}
            </g>
            {/* 图名 kicker（拉伸组外，位置按拉伸后的 x 手动换算） */}
            <text x={715} y={150} textAnchor="middle" fontSize={14} letterSpacing={4} fill="#3A2E1E" fontFamily="Consolas, monospace" fontWeight={800} opacity={revealAll}>
              {layer.title}
            </text>
            {/* 目标省份：质心脉冲 + 名牌（拉伸组外，x 手动换算） */}
            {(layer.regions ?? []).map((rg, idx) => {
              const hit = (regions ?? []).find((r) => norm(r.name) === norm(rg.name));
              if (!hit) return null;
              const base = 26 + idx * 30;
              const chipP = Math.max(0, Math.min(1, (frame - base - 46) / 16));
              const c = centroid(hit.d);
              const cx = stretchX(c.x);
              return (
                <g key={`hl-marker-${idx}`}>
                  {frame > base + 22 && (
                    <g>
                      <circle cx={cx} cy={c.y} r={5 + 6 * (1 - chipP)} fill="none" stroke={accent} strokeWidth={1} opacity={(1 - chipP) * 0.7} />
                      <circle cx={cx} cy={c.y} r={2.2} fill="#FFF7E4" stroke={accent} strokeWidth={1.1} />
                    </g>
                  )}
                  {chipP > 0 && (
                    <g transform={`translate(${cx - 20} ${c.y - 23}) scale(${chipP})`} style={{ transformOrigin: "0 0" }}>
                      <rect width={40} height={13} rx={2.4} fill="rgba(251,246,230,0.97)" stroke={accent} strokeWidth={1} />
                      <text x={20} y={9} textAnchor="middle" fontSize={7.6} fontWeight={900} fill={accent}>
                        {rg.name}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        {/* 透明胶贴标签（角标 ×2） */}
        <div style={{ position: "absolute", left: "5%", top: "-1.4%", width: "12%", height: "4%", background: "rgba(214,196,158,0.55)", transform: "rotate(-6deg)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)", borderLeft: "1px solid rgba(255,255,255,0.7)", borderRadius: 2 }} />
        <div style={{ position: "absolute", right: "6%", top: "-1.6%", width: "9%", height: "3.4%", background: "rgba(214,196,158,0.5)", transform: "rotate(5deg)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)", borderLeft: "1px solid rgba(255,255,255,0.7)", borderRadius: 2 }} />
        {/* 竖向名片（右下角小注） */}
        <div style={{ position: "absolute", right: "1.6%", bottom: "1.4%", padding: "0.2% 1%", background: "rgba(61,46,32,0.92)", color: "#F3E8CE", fontSize: "0.8rem", fontFamily: "Consolas, monospace", letterSpacing: 1.5, transform: "rotate(-0.5deg)", boxShadow: "0 3px 6px rgba(0,0,0,0.3)" }}>
          SOURCE · CN STATISTICS
        </div>
      </ChartCard>
    );
  }

  // ===== 默认 column：3D 柱状图 =====
  const max = Math.max(...layer.data);
  const n = layer.data.length;
  const barW = 10; // 柱正面宽（viewBox 单位）
  const depth = 7; // 3D 深度
  const baseY = 60;
  const maxH = 46;
  const gap = (100 - n * barW) / (n + 1);
  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x * 100}%`,
        top: `${layer.y * 100}%`,
        width: `${layer.width * 100}%`,
        height: `${layer.height * 100}%`,
        perspective: 900,
        zIndex: layer.depth !== undefined ? Math.round(layer.depth * 10) : 9,
      }}
    >
      <svg viewBox="0 0 100 72" width="100%" height="100%" style={{ display: "block" }}>
        <text x={50} y={6} textAnchor="middle" fontSize={5.4} letterSpacing={2.5} fill="rgba(88,66,32,0.9)" fontFamily="Consolas, monospace" fontWeight={700}>
          {layer.title}
        </text>
        {layer.data.map((v, i) => {
          const raw = Math.max(0, frame - 22 - i * 9); // 逐条升起：每条延迟 9 帧
          const p = easeOut(raw / 24, 2); // 平滑减速，无抽帧
          const h = (v / max) * maxH * p;
          const bx = gap + i * (barW + gap);
          const by = baseY - h;
          const topY = by - depth / 2;
          const isLast = i === n - 1;
          return (
            <g key={i}>
              {/* 3D 侧面（右） */}
              <path d={`M${bx + barW} ${by} l${depth / 2} ${-depth / 2} v${h} l${-depth / 2} ${depth / 2} Z`} fill={isLast ? "#2C4A72" : "#C9B180"} />
              {/* 3D 顶面 */}
              <path d={`M${bx} ${by} l${depth / 2} ${-depth / 2} h${barW} l${-depth / 2} ${depth / 2} Z`} fill={isLast ? "#4C6E9E" : "#E9DDBF"} />
              {/* 正面 */}
              <path d={`M${bx} ${by} h${barW} v${h} h-${barW} Z`} fill={isLast ? "#3B5A8C" : "#A08E6C"} />
              {/* 柱顶数字（随柱升起，平滑） */}
              {h > 2 && (
                <text x={bx + barW / 2 + depth / 4} y={topY - 2.5} textAnchor="middle" fontSize={5} fill="#332B22" fontFamily="Consolas, monospace" fontWeight={700}>
                  {v}
                </text>
              )}
              {/* 底部标签 */}
              <text x={bx + barW / 2 + depth / 4} y={baseY + 7} textAnchor="middle" fontSize={4.2} fill="rgba(88,66,32,0.8)" fontFamily="Consolas, monospace">
                {layer.labels[i]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// 面板切换层（editorial-switch）：同一位置多面板，按 changes 序列切换
// card-switch：rotateY 翻面（perspective 1100）；panel-replace：左右平移替换；data-state：缩放 0.92→1
// 同一时刻只渲染一个面板（非透明度堆叠）
const SwitchElement = ({ layer, frame }: { layer: LayerSwitch; frame: number }) => {
  // 当前激活面板 = 最后一条 at <= frame 的 changes
  let activeIdx = 0;
  let activeChange: (typeof layer.changes)[number] | null = null;
  for (const c of layer.changes) {
    if (frame >= c.at) {
      activeIdx = c.to;
      activeChange = c;
    }
  }
  const panel = layer.panels[activeIdx];
  const changeStart = activeChange ? activeChange.at : 0;
  const changeDur = activeChange ? (activeChange.duration ?? 30) : 24;
  const p = easeOut(Math.max(0, Math.min(1, (frame - changeStart) / changeDur)), 2.4);
  const treatment = activeChange?.treatment ?? "data-state";
  const accent = panel.accent ?? "#D22B2B";

  // 切换动画（每次换面板重新播放入场）
  let anim: React.CSSProperties = { opacity: 1, transform: "none" };
  if (frame >= changeStart) {
    if (treatment === "card-switch") {
      anim = {
        transform: `perspective(1100px) rotateY(${(1 - p) * -90}deg)`,
        transformOrigin: "left center",
        opacity: Math.min(1, p * 3),
      };
    } else if (treatment === "panel-replace") {
      anim = {
        transform: `translateX(${(1 - p) * 100}%)`,
        opacity: 1,
      };
    } else {
      anim = {
        transform: `scale(${0.92 + 0.08 * p})`,
        opacity: p,
      };
    }
  }

  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x * 100}%`,
        top: `${layer.y * 100}%`,
        width: `${layer.width * 100}%`,
        height: `${layer.height * 100}%`,
        perspective: 1100,
        zIndex: layer.depth !== undefined ? Math.round(layer.depth * 10) : 9,
      }}
    >
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(160deg, #F6ECD2 0%, #EFDFBC 100%)", border: "2px solid rgba(88,66,32,0.9)", borderRadius: 12, boxShadow: "0 22px 34px rgba(28,18,8,0.30), inset 0 0 46px rgba(140,110,60,0.20)", padding: "6% 7%", display: "flex", flexDirection: "column", justifyContent: "center", ...anim }}>
        {panel.kicker && (
          <div style={{ fontFamily: "Consolas, monospace", fontSize: "1.3vw", letterSpacing: 4, textTransform: "uppercase", color: accent, marginBottom: "4%" }}>
            {panel.kicker}
          </div>
        )}
        <div style={{ fontWeight: 800, fontSize: "2.4vw", color: "#2A2824", lineHeight: 1.25, marginBottom: "5%", fontFamily: "'Zhi Mang Xing', 'Noto Sans SC', sans-serif" }}>
          {panel.title}
        </div>
        <div style={{ fontSize: "1.2vw", color: "rgba(58,48,36,0.88)", lineHeight: 1.7, fontFamily: "'Noto Sans SC', sans-serif" }}>
          {panel.body}
        </div>
      </div>
      {/* 切换指示灯：显示当前面板序号 */}
      <div style={{ position: "absolute", bottom: "-7%", left: 0, right: 0, display: "flex", justifyContent: "center", gap: 8 }}>
        {layer.panels.map((_, i) => (
          <div key={i} style={{ width: i === activeIdx ? 20 : 8, height: 6, borderRadius: 3, background: i === activeIdx ? accent : "rgba(88,66,32,0.25)", transition: "none" }} />
        ))}
      </div>
    </div>
  );
};

type SceneProps = {
  scene: SceneConfig;
  progress: number;
  frame: number;
  fps: number;
};

// Vox 文字块：分层时序（kicker → title 逐词揭示 → sub → 黄条高亮）
// 逐词入场用 clipPath 从左到右逐块裁开（快入慢出，同步旁白节奏），不用整体淡入
// Vox 对话气泡标题：不规则手撕纸质气泡 + 底部尾巴指向人物 + 贴纸字体逐词遮罩揭示
// 分层：z-40 文字层（气泡与文字整块盖在标注层之上）
const VOX_BUBBLE_PATH = `M8 4
C16 1 26 3 34 2
C42 4 52 2 60 3
C70 1 78 3 84 5
C92 3 96 7 95 12
C97 18 96 22 94 26
C95 30 93 32 88 32
C80 34 72 31 64 33
C56 35 48 31 40 33
C32 35 24 31 16 33
C8 34 3 30 4 24
C3 18 4 12 8 4 Z`;

const VoxTextBlock = ({ layer, frame }: { layer: LayerText; frame: number }) => {
  const kickerDelay = 8;
  const titleDelay = kickerDelay + 8;
  const subDelay = titleDelay + 17;

  const kickerP = easeOut(Math.max(0, Math.min(1, (frame - kickerDelay) / 16)), 2.2);
  const subP = easeOut(Math.max(0, Math.min(1, (frame - subDelay) / 20)), 2.2);
  // 气泡整体入场：从下冒出 + 到位轻微回弹（对话气泡感）
  const bubbleP = spring({ frame, fps: 30, config: { damping: 15, stiffness: 130 }, delay: 6 });
  // 剪纸边缘轻微"呼吸"抖动（幅度极小，让纸有活气）；frame 70 后收敛归零（S8 镜头转移场景需要物体静止）
  const breatheSettle = 1 - easeOut(Math.max(0, (frame - 70) / 20), 2);
  const breathe = Math.sin(frame * 0.06) * 0.18 * Math.max(0, breatheSettle);

  // 中文标题按 2 字一组逐组揭示（Vox 逐词感，遮罩从左到右裁开）
  const chars = Array.from(layer.title);
  const groups: string[] = [];
  for (let i = 0; i < chars.length; i += 2) groups.push(chars.slice(i, i + 2).join(""));

  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x * 100}%`,
        top: `${layer.y * 100}%`,
        width: `${layer.width * 100}%`,
        zIndex: 40,
        fontFamily: "'Noto Sans SC', sans-serif",
        transform: `translateY(${(1 - bubbleP) * 26}px) scale(${0.92 + bubbleP * 0.08}) rotate(${breathe}deg)`,
        filter: "drop-shadow(0 12px 16px rgba(25,25,25,0.28))",
      }}
    >
      {/* 气泡外围：拟真剪纸（feTurbulence 撕边 + 纸纹颗粒 + 云影褶皱） */}
      <div style={{ position: "absolute", inset: "-4% -9% -6% -9%", zIndex: 1 }}>
        <svg viewBox="0 0 100 40" width="100%" height="100%" preserveAspectRatio="none" style={{ display: "block" }}>
          <defs>
            <linearGradient id="voxPaperGrad" x1="0" y1="0" x2="0.6" y2="1">
              <stop offset="0%" stopColor="#FBF9F5" />
              <stop offset="55%" stopColor="#ECEAE3" />
              <stop offset="100%" stopColor="#DAD6CC" />
            </linearGradient>
            {/* 撕边：低频噪声驱动边缘位移 */}
            <filter id="voxCut" x="-12%" y="-12%" width="124%" height="124%">
              <feTurbulence type="fractalNoise" baseFrequency="0.022 0.035" numOctaves="3" seed="11" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            {/* 纸纹颗粒：高频噪点，半透明灰，裁进纸形后再撕边 */}
            <filter id="voxGrain" x="-12%" y="-12%" width="124%" height="124%">
              <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="2" result="g" />
              <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.45 0 0 0 0 0.45 0 0 0 0 0.45 0 0 0 0.4 0" result="gc" />
              <feComposite in="gc" in2="SourceGraphic" operator="in" result="gm" />
              <feTurbulence type="fractalNoise" baseFrequency="0.022 0.035" numOctaves="3" seed="11" result="n2" />
              <feDisplacementMap in="gm" in2="n2" scale="7" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            {/* 云影褶皱：低频大块光斑，产生纸面斑驳 */}
            <filter id="voxCloud" x="-12%" y="-12%" width="124%" height="124%">
              <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="2" seed="5" result="c" />
              <feColorMatrix in="c" type="matrix" values="0 0 0 0 0.42 0 0 0 0 0.42 0 0 0 0 0.42 0 0 0 0.35 0" result="cc" />
              <feComposite in="cc" in2="SourceGraphic" operator="in" result="cm" />
              <feTurbulence type="fractalNoise" baseFrequency="0.022 0.035" numOctaves="3" seed="11" result="n3" />
              <feDisplacementMap in="cm" in2="n3" scale="7" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
          {/* 纸底 */}
          <path d={VOX_BUBBLE_PATH} fill="url(#voxPaperGrad)" filter="url(#voxCut)" />
          {/* 纸纹颗粒 */}
          <path d={VOX_BUBBLE_PATH} fill="#BFBDB5" filter="url(#voxGrain)" opacity={0.8} />
          {/* 云影褶皱 */}
          <path d={VOX_BUBBLE_PATH} fill="#C7C5BD" filter="url(#voxCloud)" opacity={0.75} />
        </svg>
      </div>

      {/* 气泡内文字（置于气泡之上） */}
      <div style={{ position: "relative", zIndex: 2, padding: "5% 12% 8% 12%" }}>
        {layer.kicker && (
          <div
            style={{
              fontFamily: "Consolas, monospace",
              letterSpacing: 4,
              textTransform: "uppercase",
              color: "rgba(70,70,70,0.92)",
              fontSize: "1.3vw",
              opacity: kickerP,
              transform: `translateY(${(1 - kickerP) * 14}px)`,
              marginBottom: "1.2%",
            }}
          >
            {layer.kicker}
          </div>
        )}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            fontFamily: "'Zhi Mang Xing', 'Noto Sans SC', sans-serif",
            fontSize: "3.4vw",
            color: "#2A2824",
            lineHeight: 1.25,
            letterSpacing: 2,
            // 贴纸字体：四向白描边 + 落地投影
            textShadow: "-1.5px -1.5px 0 #FFFFFF, 1.5px -1.5px 0 #FFFFFF, -1.5px 1.5px 0 #FFFFFF, 1.5px 1.5px 0 #FFFFFF, 0 5px 6px rgba(20,20,20,0.22)",
          }}
        >
          {groups.map((g, gi) => {
            const gp = easeOut(Math.max(0, Math.min(1, (frame - titleDelay - gi * 3) / 10)), 2.2);
            return (
              <span
                key={gi}
                style={{
                  clipPath: `inset(0 ${(1 - gp) * 100}% 0 0)`,
                  transform: `translateY(${(1 - gp) * 10}px)`,
                  opacity: Math.min(1, gp * 1.8),
                }}
              >
                {g}
              </span>
            );
          })}
        </div>
        {layer.sub && (
          <div
            style={{
              fontSize: "1.4vw",
              color: "rgba(60,60,60,0.9)",
              lineHeight: 1.6,
              marginTop: "2%",
              opacity: subP,
              transform: `translateY(${(1 - subP) * 12}px)`,
              textShadow: "-1px -1px 0 #FFFFFF, 1px 1px 0 #FFFFFF",
            }}
          >
            {layer.sub}
          </div>
        )}
      </div>
    </div>
  );
};

// kinetic typography 大字 punch-in：旁白说到时大字逐词"啪"地砸进画面
// 粗黑 + scale 1.35→1.0 下落 + 抽帧顿挫（12fps 量化模拟 on-twos）+ 轻微过冲回弹
// 每词独立砸入（stagger 8 帧），只有当前词是强调色，其余字为深墨色（Vox 色彩策略：每场景唯一强调色）
const PunchTextElement = ({ layer, frame }: { layer: LayerText; frame: number }) => {
  const accent = layer.accent ?? "#D22B2B";
  const words = Array.from(layer.title);
  const kickerDelay = 8;
  const baseDelay = layer.kicker ? kickerDelay + 10 : 10;
  const stagger = 8;
  // 纸面呼吸（极轻微）
  const breathe = Math.sin(frame * 0.05) * 0.05;

  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x * 100}%`,
        top: `${layer.y * 100}%`,
        width: `${layer.width * 100}%`,
        zIndex: 40,
        fontFamily: "'Ma Shan Zheng', 'Noto Sans SC', sans-serif",
        transform: `rotate(${breathe}deg)`,
      }}
    >
      {layer.kicker && (
        <div
          style={{
            fontFamily: "Consolas, monospace",
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "rgba(88,66,32,0.85)",
            fontSize: "1.4vw",
            opacity: easeOut(Math.max(0, Math.min(1, (frame - kickerDelay) / 16)), 2.2),
            transform: `translateY(${(1 - easeOut(Math.max(0, Math.min(1, (frame - kickerDelay) / 16)), 2.2)) * 14}px)`,
            marginBottom: "2%",
          }}
        >
          {layer.kicker}
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "0.02em" }}>
        {words.map((ch, i) => {
          const t = Math.max(0, frame - baseDelay - i * stagger);
          const dur = 20;
          // 抽帧顿挫：前段每 2 帧一跳（on-twos），后段平滑收尾
          const raw = t / dur;
          const p = stepped(easeOut(raw, 3), 14);
          // 过冲回弹：scale 从 1.35 冲到 1.0 再轻微回弹 1.04，模拟"砸"的物理
          const scale = 1.35 - p * 0.45 + Math.sin(p * Math.PI) * 0.09;
          const fall = (1 - p) * 60;
          const isNow = i === Math.min(words.length - 1, Math.floor(t / stagger));
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontSize: "7vw",
                lineHeight: 1.08,
                letterSpacing: 2,
                color: isNow && p < 1 ? accent : "#2A2824",
                textShadow: `4px 4px 0 rgba(201,177,128,0.55), 0 0 40px ${isNow && p < 1 ? accent : "transparent"}66`,
                transform: `translateY(${fall}px) scale(${scale})`,
                opacity: Math.min(1, p * 3),
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      {layer.sub && (
        <div
          style={{
            fontSize: "1.5vw",
            color: "rgba(58,48,36,0.9)",
            lineHeight: 1.7,
            marginTop: "3%",
            opacity: easeOut(Math.max(0, Math.min(1, (frame - baseDelay - words.length * stagger - 6) / 20)), 2.2),
            transform: `translateY(${(1 - easeOut(Math.max(0, Math.min(1, (frame - baseDelay - words.length * stagger - 6) / 20)), 2.2)) * 12}px)`,
          }}
        >
          {layer.sub}
        </div>
      )}
    </div>
  );
};

// 排版增强文字层（editorial typography）：fit 字号自适应 + reveal 模式（word/line/group2/editPoint）
// + 高亮词流动变色 + 文字特效（stroke 白描边 / shadow 投影 / halo 光晕）+ pad 纸卡底衬 + stamp 盖章落下
const EditorialTextElement = ({ layer, frame, vw }: { layer: LayerText; frame: number; vw: number }) => {
  const accent = layer.accent ?? "#D22B2B";
  const delay = layer.delay ?? 8;
  const kickerDelay = delay;
  const titleDelay = kickerDelay + (layer.kicker ? 10 : 0);
  const subDelay = titleDelay + Math.max(20, Array.from(layer.title).length * 3 + 8);
  const containerW = (layer.width * vw) || vw * 0.6;
  const baseSizePx = vw * 0.034; // 3.4vw

  // fit：字号二分（容器宽 - 内边距）
  const fontSize = layer.fit
    ? fitFontSize(layer.title, containerW * 0.94, layer.fit.maxSize ?? vw * 0.08, layer.fit.minSize ?? 18)
    : baseSizePx;

  // reveal 分组
  const chars = Array.from(layer.title);
  let units: { text: string; at: number }[] = [];
  if (layer.revealMode === "word") {
    const words = layer.title.split(/(\s+)/);
    let gi = 0;
    units = words.map((w) => ({ text: w, at: titleDelay + gi++ * 4 }));
  } else if (layer.revealMode === "line") {
    const lines = layer.title.split("\n");
    units = lines.map((l, i) => ({ text: l, at: titleDelay + i * 10 }));
  } else if (layer.revealMode === "editPoint") {
    units = chars.map((ch, i) => ({ text: ch, at: layer.editPoints?.[i] ?? titleDelay + i * 4 }));
  } else {
    // 默认 2 字一组
    for (let i = 0; i < chars.length; i += 2) units.push({ text: chars.slice(i, i + 2).join(""), at: titleDelay + (i / 2) * 3 });
  }

  // 高亮词：命中则高亮并流动变色（marker 划痕）
  const highlightFor = (unit: string): { color?: string; flow?: number } => {
    if (!layer.highlights) return {};
    const hl = layer.highlights.find((h) => unit.includes(h.text));
    if (!hl) return {};
    const hp = easeOut(Math.max(0, Math.min(1, (frame - (hl.from ?? titleDelay)) / (hl.duration ?? 18))), 2.2);
    return { color: hl.color, flow: hp };
  };

  // 文字特效
  const textShadows: string[] = [];
  if (layer.effects?.stroke) {
    textShadows.push("-2px -2px 0 #FFFFFF", "2px -2px 0 #FFFFFF", "-2px 2px 0 #FFFFFF", "2px 2px 0 #FFFFFF");
  }
  if (layer.effects?.shadow) {
    textShadows.push("0 6px 10px rgba(30,25,15,0.35)");
  }
  if (layer.effects?.halo) {
    textShadows.push(`0 0 24px ${accent}88`);
  }

  // stamp 盖章落下：从上方掉落 + 落地压扁 + 回弹归正
  const stampStart = titleDelay;
  const stampRaw = Math.max(0, frame - stampStart);
  const stampFall = easeOut(Math.min(1, stampRaw / 10), 2);
  const stampSquash = Math.min(1, Math.max(0, (stampRaw - 10) / 4));
  const stampRecover = easeOut(Math.max(0, (stampRaw - 14) / 8), 2);
  const stampStyle = layer.stamp
    ? {
        transform: `translateY(${(1 - stampFall) * -460}px) rotate(${(1 - stampFall) * 8}deg) scale(${1.25 - 0.25 * stampFall + stampSquash * 0.18})`,
        opacity: Math.min(1, stampRaw / 3),
        transformOrigin: "50% 80%",
      }
    : {};

  const kickerP = easeOut(Math.max(0, Math.min(1, (frame - kickerDelay) / 16)), 2.2);
  const subP = easeOut(Math.max(0, Math.min(1, (frame - subDelay) / 20)), 2.2);

  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x * 100}%`,
        top: `${layer.y * 100}%`,
        width: `${layer.width * 100}%`,
        zIndex: 40,
        fontFamily: "'Zhi Mang Xing', 'Noto Sans SC', sans-serif",
        ...stampStyle,
      }}
    >
      {layer.kicker && (
        <div
          style={{
            opacity: kickerP,
            transform: `translateY(${(1 - kickerP) * 14}px)`,
            fontFamily: "Consolas, monospace", letterSpacing: 4, textTransform: "uppercase",
            color: "rgba(88,66,32,0.85)", fontSize: `${vw * 0.016}px`, marginBottom: "1.4%",
          }}
        >
          {layer.kicker}
        </div>
      )}
      <div style={layer.pad ? {
        background: layer.pad.color ?? "rgba(246,236,210,0.92)",
        border: "1.5px solid rgba(88,66,32,0.4)",
        borderRadius: 10,
        padding: "1.6% 2.4%",
        boxShadow: "0 12px 20px rgba(40,28,12,0.18)",
      } : undefined}>
        <div style={{ display: "flex", flexWrap: "wrap", fontSize, lineHeight: 1.25, color: "#2A2824", textShadow: textShadows.length ? textShadows.join(",") : undefined, letterSpacing: 2 }}>
          {units.map((u, i) => {
            const p = easeOut(Math.max(0, Math.min(1, (frame - u.at) / 9)), 2.4);
            const relate = highlightFor(u.text);
            return (
              <span
                key={i}
                style={{
                  clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
                  transform: `translateY(${(1 - p) * 14}px)`,
                  opacity: Math.min(1, p * 2.2),
                  color: relate.color ?? undefined,
                  textShadow: relate.color ? undefined : undefined,
                }}
              >
                {u.text}
              </span>
            );
          })}
        </div>
      </div>
      {layer.sub && (
        <div
          style={{
            fontSize: `${vw * 0.018}px`,
            color: "rgba(58,48,36,0.9)", lineHeight: 1.7, marginTop: "2.4%",
            opacity: subP, transform: `translateY(${(1 - subP) * 12}px)`,
            fontFamily: "'Noto Sans SC', sans-serif",
          }}
        >
          {layer.sub}
        </div>
      )}
    </div>
  );
};
// 荧光扫描线：从左到右扩展的 marker 黄（multiply 叠加），配合引文出现（Vox 招牌动作）
const QuoteElement = ({ layer, frame }: { layer: LayerQuote; frame: number }) => {
  const accent = layer.accent ?? "#FFD93D";
  const words = Array.from(layer.quote);
  const delay = 12;
  const stagger = 4;
  const x = layer.x ?? 14;
  const y = layer.y ?? 28;
  const width = layer.width ?? 72;

  // 荧光高亮条：从引文第一字出现后开始横扫，扫过全宽，尾部停留（Vox marker sweep）
  const sweepStart = delay + 12;
  const sweepP = easeOut(Math.max(0, Math.min(1, (frame - sweepStart) / 40)), 2.4);

  return (
    <div
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        width: `${width}%`,
        zIndex: 40,
        fontFamily: "'LXGW WenKai', 'Noto Sans SC', sans-serif",
      }}
    >
      <div style={{ fontSize: "2.4vw", lineHeight: 1.5, color: "#2A2824" }}>
        {words.map((ch, i) => {
          const t = Math.max(0, frame - delay - i * stagger);
          const p = stepped(easeOut(Math.min(1, t / 12), 3), 10);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                transform: `translateY(${(1 - p) * 24}px) scale(${1.3 - p * 0.3})`,
                opacity: Math.min(1, p * 2.5),
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      {/* 荧光高亮扫描条：位于引文首行下方，marker 黄横扫（Vox 招牌），normal 混合保持高饱和 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: "40%",
          height: "20%",
          width: `${sweepP * 100}%`,
          background: accent,
          opacity: 0.3,
          mixBlendMode: "normal",
          zIndex: -1,
        }}
      />
      {layer.source && (
        <div
          style={{
            marginTop: "4%",
            fontFamily: "Consolas, monospace",
            fontSize: "1.3vw",
            letterSpacing: 3,
            color: "rgba(88,66,32,0.85)",
            opacity: easeOut(Math.max(0, Math.min(1, (frame - sweepStart - 30) / 18)), 2.2),
            transform: `translateY(${(1 - easeOut(Math.max(0, Math.min(1, (frame - sweepStart - 30) / 18)), 2.2)) * 10}px)`,
          }}
        >
          {layer.source}
        </div>
      )}
    </div>
  );
};

// 报纸/文档高亮层：背景报纸图 + marker 荧光扫描线横扫 + 扫描线扫到之处局部加亮
// 历史报道被"现在请看这里"的荧光标记框出来，配合 AnnotateElement 圈注关键数据
const HighlightElement = ({ layer, frame }: { layer: LayerHighlight; frame: number }) => {
  const accent = layer.accent ?? "#FFD93D";
  const delay = layer.scanStart ?? 30;
  const dur = layer.scanDuration ?? 50;
  const p = easeOut(Math.max(0, Math.min(1, (frame - delay) / dur)), 2.2);
  const scanX = p * 100;
  // 扫描线扫过区加亮（brightness 增强），制造"高亮掠过"效果
  const lead = Math.max(0, scanX - 18);

  return (
    <div
      style={{
        position: "absolute",
        left: `${(layer.x ?? 12) * 100}%`,
        top: `${(layer.y ?? 12) * 100}%`,
        width: `${(layer.width ?? 76) * 100}%`,
        height: `${(layer.height ?? 76) * 100}%`,
        transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
        overflow: "hidden",
        border: "1.5px solid rgba(88,66,32,0.4)",
        boxShadow: "0 18px 34px rgba(40,28,12,0.35)",
        zIndex: layer.zIndex ?? 3,
        background: "#F7F1DF",
      }}
    >
      <Img
        src={staticFile(layer.src)}
        pauseWhenLoading
        style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(0.85) contrast(1.05)" }}
      />
      {/* 荧光扫描线：marker 黄竖条横扫，跟随扫描位置（normal 混合，保持高饱和荧光感） */}
      <div
        style={{
          position: "absolute",
          left: `${scanX}%`,
          top: 0,
          bottom: 0,
          width: "10%",
          background: `linear-gradient(90deg, transparent, ${accent}e6 28%, ${accent} 55%, ${accent}e6 78%, transparent)`,
          opacity: Math.max(0, Math.min(1, (frame - delay) / 4)),
          mixBlendMode: "normal",
          boxShadow: `0 0 40px ${accent}88`,
        }}
      />
      {/* 扫描线前缘加亮带：扫过的内容短暂提亮 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: `${lead}%`,
          background: "#FFFFFF",
          opacity: 0.14,
          mixBlendMode: "overlay",
        }}
      />
      {/* 残留高亮：扫描线尾部轻微残留，Vox marker 的"划过去留痕" */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: `${Math.max(0, scanX - 40)}%`,
          background: accent,
          opacity: 0.12,
          mixBlendMode: "multiply",
        }}
      />
    </div>
  );
};


// 统一标注层：箭头生长 / 圆圈标注 / 涂鸦高亮 / 领线 / 标签 / 徽章 / 说明卡 / 引注 / 括号 / 计数器
// （共用 strokeReveal 描边生长，viewBox 0 0 100 56.25 全屏坐标；支持 9 向锚点 + 正交路由 + 避障）
const ANCHOR_OFFSETS: Record<string, [number, number]> = {
  tl: [0, 0], t: [0.5, 0], tr: [1, 0],
  l: [0, 0.5], c: [0.5, 0.5], r: [1, 0.5],
  bl: [0, 1], b: [0.5, 1], br: [1, 1],
};

const AnnotateElement = ({ layer, frame, sceneLayers }: { layer: LayerAnnotate; frame: number; sceneLayers?: Layer[] }) => {
  const delay = layer.delay ?? 30;
  const dur = 22;
  const color = layer.color ?? "#B8860B";
  const weight = layer.weight ?? 6;
  const s = strokeReveal(frame, delay, dur);
  const W = 100;
  const H = 56.25;
  const headP = easeOut(Math.max(0, Math.min(1, (frame - delay - dur) / 6)), 2.2);
  const fs = layer.fontSize ?? 6;

  // 9 向锚点解析：目标图层（layers[targetIndex]）的 x/y/width/height（百分比坐标系）→ 锚点坐标
  const anchorPoint = (): { x: number; y: number } | null => {
    if (layer.targetIndex === undefined) return null;
    const target = sceneLayers?.[layer.targetIndex];
    if (!target) return null;
    const t = target as { x?: number; y?: number; width?: number; height?: number };
    if (t.x === undefined || t.y === undefined) return null;
    const off = ANCHOR_OFFSETS[layer.anchor ?? "c"];
    const w = (t.width ?? 0) * 100;
    const h = (t.height ?? 0) * H;
    return { x: t.x * 100 + w * off[0], y: t.y * H + h * off[1] };
  };
  const ap = anchorPoint();

  // 正交点：源→锚 的 L 形折线（带简单避障：跳过 avoidZones 内折点）
  const orthogonalPath = (x1: number, y1: number, x2: number, y2: number): string => {
    let mx = (x1 + x2) / 2;
    let my = (y1 + y2) / 2;
    const zones = layer.avoidZones ?? [];
    for (const z of zones) {
      const zx = z.x * 100, zy = z.y * H, zw = z.w * 100, zh = z.h * H;
      const hitH = Math.min(x1, x2) < zx + zw && Math.max(x1, x2) > zx;
      const hitV = Math.min(y1, y2) < zy + zh && Math.max(y1, y2) > zy;
      if ((hitH && my > zy && my < zy + zh) || (hitV && mx > zx && mx < zx + zw)) {
        // 折点落在障碍内 → 绕到障碍下方
        my = zy + zh + 3;
      }
    }
    return `M ${x1} ${y1} L ${x1} ${my} L ${x2} ${my} L ${x2} ${y2}`;
  };

  // 标注目标点（优先锚点，其次 x2/y2）
  const tx = ap?.x ?? layer.x2 ?? layer.x1 ?? 50;
  const ty = ap?.y ?? layer.y2 ?? layer.y1 ?? 25;
  const sx = layer.x1 ?? tx - 10;
  const sy = layer.y1 ?? ty - 10;

  // 标签文字落点（根据锚点方向推偏移，避免压住目标）
  const labelOff = ap ? (() => {
    const off = ANCHOR_OFFSETS[layer.anchor ?? "c"];
    return { x: tx + (off[0] - 0.5) * 2 + 6, y: ty + (off[1] - 0.5) * 2 };
  })() : { x: tx, y: ty };

  // 计数器（numeric-counter / percentage-counter）
  const counterValue = (() => {
    if (layer.from === undefined || layer.to === undefined) return "";
    const cp = easeOut(Math.max(0, Math.min(1, (frame - delay - 10) / 40)), 2.2);
    const v = layer.from + (layer.to - layer.from) * cp;
    return layer.format === "pct" ? `${v.toFixed(0)}%` : `${Math.round(v)}`;
  })();

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 50 }}>
      {/* 基础 kind 保留原有 */}
      {layer.kind === "arrow" && layer.x1 !== undefined && layer.y1 !== undefined && layer.x2 !== undefined && layer.y2 !== undefined && (
        <g>
          <line
            x1={layer.x1} y1={layer.y1} x2={layer.x2} y2={layer.y2}
            pathLength={100} stroke={color} strokeWidth={weight}
            strokeDasharray={s.dash} strokeDashoffset={s.offset}
            strokeLinecap="round" opacity={s.opacity}
          />
          {headP > 0 && (() => {
            const ang = (Math.atan2(layer.y2! - layer.y1!, layer.x2! - layer.x1!) * 180) / Math.PI;
            return (
              <g transform={`translate(${layer.x2} ${layer.y2}) rotate(${ang})`} opacity={headP} fill={color}>
                <polygon points="0,0 6,-3.4 6,3.4" />
              </g>
            );
          })()}
        </g>
      )}
      {layer.kind === "circle" && layer.cx !== undefined && layer.cy !== undefined && layer.r !== undefined && (
        <circle
          cx={layer.cx} cy={layer.cy} r={layer.r}
          pathLength={100} stroke={color} strokeWidth={weight} fill="none"
          strokeDasharray={s.dash} strokeDashoffset={s.offset}
          strokeLinecap="round" opacity={s.opacity}
        />
      )}
      {layer.kind === "doodle" && layer.d && (
        <path
          d={layer.d} pathLength={100} stroke={color} strokeWidth={weight} fill="none"
          strokeDasharray={s.dash} strokeDashoffset={s.offset}
          strokeLinecap="round" strokeLinejoin="round" opacity={s.opacity}
        />
      )}
      {/* leader-line：领线（直/正交）+ 尾端小点 */}
      {(layer.kind === "leader-line" || layer.kind === "callout") && (
        <g>
          {layer.route === "orthogonal" ? (
            <path d={orthogonalPath(sx, sy, tx, ty)} fill="none" stroke={color} strokeWidth={weight * 0.7}
              pathLength={100} strokeDasharray={s.dash} strokeDashoffset={s.offset} strokeLinecap="round" opacity={s.opacity} />
          ) : (
            <line x1={sx} y1={sy} x2={tx} y2={ty} stroke={color} strokeWidth={weight * 0.7}
              pathLength={100} strokeDasharray={s.dash} strokeDashoffset={s.offset} strokeLinecap="round" opacity={s.opacity} />
          )}
          <circle cx={sx} cy={sy} r={weight * 0.45} fill={color} opacity={Math.min(1, s.opacity)} />
          {layer.kind === "callout" && layer.label && (
            <g transform={`translate(${labelOff.x + 2} ${labelOff.y})`} opacity={s.opacity}>
              <text x={0} y={0} fontSize={fs} fill="#3A2E1E" fontFamily="'Noto Sans SC', sans-serif" fontWeight={700}>{layer.label}</text>
            </g>
          )}
        </g>
      )}
      {/* label：静态文字标签（小纸片底） */}
      {layer.kind === "label" && layer.label && (
        <g transform={`translate(${labelOff.x} ${labelOff.y})`} opacity={s.opacity}>
          <rect x={-2} y={-fs - 1} width={measureEditorialText(layer.label) * fs + 6} height={fs + 4} rx={1.4} fill="rgba(246,236,210,0.92)" stroke="rgba(88,66,32,0.5)" strokeWidth={0.5} />
          <text x={1} y={1} fontSize={fs} fill="#3A2E1E" fontFamily="'Noto Sans SC', sans-serif" fontWeight={700}>{layer.label}</text>
        </g>
      )}
      {/* badge：胶囊徽章（圆角药丸 + 强调色描边） */}
      {layer.kind === "badge" && layer.label && (
        <g transform={`translate(${labelOff.x} ${labelOff.y})`} opacity={s.opacity}>
          <rect x={-2} y={-fs - 1} width={measureEditorialText(layer.label) * fs + 8} height={fs + 4} rx={(fs + 4) / 2} fill={color} opacity={0.92} />
          <text x={2} y={1} fontSize={fs * 0.9} fill="#FFF9EC" fontFamily="'Noto Sans SC', sans-serif" fontWeight={800}>{layer.label}</text>
        </g>
      )}
      {/* explainer-card：说明小卡（纸面 + 标题 + 正文） */}
      {layer.kind === "explainer-card" && layer.label && (
        <g transform={`translate(${labelOff.x - 4} ${labelOff.y})`} opacity={s.opacity}>
          <rect x={-2} y={-fs * 1.6} width={measureEditorialText(layer.label) * fs + 8} height={fs * 2.4} rx={2.4} fill="rgba(250,244,228,0.95)" stroke="rgba(88,66,32,0.55)" strokeWidth={0.7} />
          <text x={2} y={-fs * 0.4} fontSize={fs * 0.72} fill="rgba(88,66,32,0.7)" fontFamily="Consolas, monospace" letterSpacing={1}>NOTE</text>
          <text x={2} y={fs * 0.62} fontSize={fs * 0.92} fill="#3A2E1E" fontFamily="'Noto Sans SC', sans-serif" fontWeight={700}>{layer.label}</text>
        </g>
      )}
      {/* bracket：括号括注（左右双竖 + 下折脚，包围目标宽度） */}
      {layer.kind === "bracket" && ap && (
        <g opacity={s.opacity}>
          {(() => {
            const target = sceneLayers?.[layer.targetIndex!] as { width?: number; height?: number } | undefined;
            const w = (target?.width ?? 0.15) * 100;
            const h = (target?.height ?? 0.3) * H;
            const bx = ap.x;
            const by = ap.y - h / 2;
            const boxH = h;
            return (
              <g stroke={color} strokeWidth={weight * 0.6} fill="none" strokeLinecap="round">
                <path d={`M ${bx - w / 2 - 1.5} ${by} L ${bx - w / 2 - 1.5} ${by + boxH} L ${bx - w / 2} ${by + boxH}`} />
                <path d={`M ${bx + w / 2 + 1.5} ${by} L ${bx + w / 2 + 1.5} ${by + boxH} L ${bx + w / 2} ${by + boxH}`} />
              </g>
            );
          })()}
          {layer.label && (
            <text x={ap.x} y={ap.y + 2} textAnchor="middle" fontSize={fs * 0.85} fill="#3A2E1E" fontFamily="'Noto Sans SC', sans-serif" fontWeight={700}>{layer.label}</text>
          )}
        </g>
      )}
      {/* numeric-counter / percentage-counter：数字滚动 + 标签 */}
      {(layer.kind === "numeric-counter" || layer.kind === "percentage-counter") && (
        <g transform={`translate(${labelOff.x} ${labelOff.y})`} opacity={s.opacity}>
          <text x={0} y={0} fontSize={fs * 1.6} fill={color} fontFamily="Consolas, monospace" fontWeight={900}>{counterValue}</text>
          {layer.label && (
            <text x={0} y={fs * 1.1} fontSize={fs * 0.8} fill="rgba(88,66,32,0.8)" fontFamily="'Noto Sans SC', sans-serif">{layer.label}</text>
          )}
        </g>
      )}
    </svg>
  );
};

// 时间轴层：三模式 —— icon 图标绘制 / axis 时间轴绘制 / flash 年份快速闪现（时间跳跃）
const TimelineElement = ({ layer, frame }: { layer: LayerTimeline; frame: number }) => {
  const delay = layer.delay ?? 25;
  const W = 100;
  const H = 56.25;
  const s = strokeReveal(frame, delay, 30);

  // 时间跳跃：大号年份每 2 帧换一个快速闪现，带轻微脉冲与残影
  if (layer.mode === "flash") {
    const years = layer.years ?? [];
    const p = Math.max(0, frame - delay);
    const idx = Math.floor(p / 2) % Math.max(1, years.length);
    const pulse = 1 + Math.sin(frame * 0.6) * 0.02;
    return (
      <div
        style={{
          position: "absolute",
          left: `${(layer.x ?? 40) * 100}%`,
          top: `${(layer.y ?? 30) * 100}%`,
          opacity: Math.min(1, p / 3),
          transform: `translate(-50%, -50%) scale(${pulse})`,
          zIndex: 45,
          fontFamily: "Consolas, monospace",
          fontWeight: 800,
          fontSize: "6vw",
          color: "#3B5A8C",
          textShadow: "3px 3px 0 rgba(201,177,128,0.7), 0 0 22px rgba(59,90,140,0.35)",
          letterSpacing: 4,
        }}
      >
        {p > 0 ? years[idx] : ""}
      </div>
    );
  }

  // jump 模式：时间轴主线描边生长 + 30 个年份刻度逐点激活 + 中央大字号快闪
  // 三件事共享同一个 progress（easeOut 非线性 → 前快后慢），保证同步
  if (layer.mode === "jump") {
    const start = layer.jumpStartYear ?? 1995;
    const end = layer.jumpEndYear ?? 2025;
    const count = end - start + 1;
    const years = Array.from({ length: count }, (_, i) => start + i);
    const x0 = layer.axisX ?? 10;
    const x1 = (layer.axisX ?? 10) + (layer.axisWidth ?? 80);
    const yBase = layer.axisY ?? 45;
    const accent = layer.accent ?? "#3B5A8C";
    // 快闪总时长：主线生长 40 帧后进入快闪；整体 easeOut 使年份前快后慢
    const jDelay = delay;
    const jDur = Math.max(1, 40 + count * 5.5);
    const jp = easeOut(Math.max(0, Math.min(1, (frame - jDelay) / jDur)), 2.2);
    // 主线长度 = progress（前半程快速画完，后半程停在全长）
    const lineP = easeOut(Math.max(0, Math.min(1, (frame - jDelay) / 60)), 2.2);
    const lineX = x0 + (x1 - x0) * lineP;
    // 当前激活年份索引（与主线 progress 同步：年份点亮 = 主线走到该位置）
    const activeIdx = Math.min(count - 1, Math.floor(jp * count));
    // 快闪大字：每个年份 ~5.5 帧切换，前 0.6 帧淡入后即切走 → 无重叠
    const bigIdx = Math.max(0, Math.min(count - 1, Math.floor((frame - jDelay - 4) / 5.5)));
    const bigFade = Math.max(0, Math.min(1, (frame - jDelay - 4 - bigIdx * 5.5) / 1.4));
    const bigScale = 1 + (1 - bigFade) * 0.15;
    const bigX = layer.bigX ?? 46;
    const bigY = layer.bigY ?? 24;
    return (
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 46 }}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
          {/* 主线（描边生长） */}
          <line
            x1={x0} y1={yBase} x2={lineX} y2={yBase}
            stroke="#8A6D3B" strokeWidth={3} strokeLinecap="round" opacity={lineP}
          />
          {/* 刻度：已激活的亮、未激活的暗 */}
          {years.map((year, i) => {
            const x = x0 + ((x1 - x0) * i) / (count - 1);
            const lit = i <= activeIdx && frame >= jDelay;
            return (
              <g key={year}>
                <line x1={x} y1={yBase - 6} x2={x} y2={yBase + 6} stroke={lit ? accent : "#C9B180"} strokeWidth={lit ? 2.4 : 1.4} opacity={lit ? 1 : 0.35} />
                <text x={x} y={yBase + 18} textAnchor="middle" fontSize={2.7} fontFamily="Consolas, monospace" fill={lit ? accent : "rgba(88,66,32,0.45)"} fontWeight={lit ? 700 : 400}>
                  {year}
                </text>
              </g>
            );
          })}
        </svg>
        {/* 中央快闪大字（时间轴上方，不与刻度重叠） */}
        {frame >= jDelay + 4 && (
          <div
            style={{
              position: "absolute",
              left: `${bigX}%`,
              top: `${bigY}%`,
              transform: `translate(-50%, -50%) scale(${bigScale})`,
              opacity: bigFade,
              fontFamily: "Consolas, monospace",
              fontWeight: 900,
              fontSize: "8.5vw",
              color: accent,
              letterSpacing: 4,
              textShadow: `4px 4px 0 rgba(201,177,128,0.6), 0 0 30px ${accent}55`,
            }}
          >
            {years[bigIdx]}
          </div>
        )}
      </div>
    );
  }

  if (layer.mode === "axis") {
    const x0 = layer.x ?? 10;
    const x1 = (layer.x ?? 10) + 80;
    const yBase = layer.y ?? 45;
    const milestones = layer.milestones ?? [];
    const gap = (x1 - x0) / Math.max(1, milestones.length);
    return (
      <svg viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 45 }}>
        <line
          x1={x0} y1={yBase} x2={x1} y2={yBase}
          pathLength={100} stroke="#8A6D3B" strokeWidth={3}
          strokeDasharray={s.dash} strokeDashoffset={s.offset}
          strokeLinecap="round" opacity={s.opacity}
        />
        {milestones.map((m, i) => {
          const mp = easeOut(Math.max(0, Math.min(1, (frame - delay - 16 - i * 6) / 10)), 2.2);
          const cx = x0 + gap * i;
          return (
            <g key={i} opacity={mp}>
              <circle cx={cx} cy={yBase} r={3.2} fill="#3B5A8C" stroke="#F6ECD2" strokeWidth={1.2} />
              <text x={cx} y={yBase - 7} textAnchor="middle" fontSize={4.6} fontWeight={700} fontFamily="Consolas, monospace" fill="#332B22">
                {m.year}
              </text>
              <text x={cx} y={yBase + 9} textAnchor="middle" fontSize={3.3} fontFamily="'Noto Sans SC', sans-serif" fill="rgba(58,48,36,0.9)">
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // icon 模式：单一路径描边生长绘制
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 45 }}>
      <g transform={`translate(${layer.x ?? 40} ${layer.y ?? 28}) scale(${layer.size ?? 3})`}>
        <path
          d={layer.d} pathLength={100} stroke={layer.color ?? "#B8860B"} strokeWidth={1.1} fill="none"
          strokeDasharray={s.dash} strokeDashoffset={s.offset}
          strokeLinecap="round" strokeLinejoin="round" opacity={s.opacity}
        />
      </g>
    </svg>
  );
};

// 场景全程序号（纪录片式角标）：固定左上角纸片衬底，不随镜头运动
const SceneNumber = ({ idx }: { idx: number }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div
      style={{
        position: "absolute",
        left: 40,
        top: 32,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 16px",
        background: "rgba(246,236,210,0.78)",
        border: "1.5px solid rgba(88,66,32,0.45)",
        borderRadius: 4,
        boxShadow: "0 3px 8px rgba(60,44,20,0.15)",
      }}
    >
      <span
        style={{
          fontFamily: "Consolas, monospace",
          fontSize: 21,
          fontWeight: 700,
          letterSpacing: 4,
          color: "rgba(88,66,32,0.85)",
        }}
      >
        {String(idx + 1).padStart(2, "0")}
      </span>
    </div>
  </AbsoluteFill>
);

const SceneRenderer = ({ scene, progress, frame, fps }: SceneProps) => {
  const frames = scene.durationFrames;
  const cam = scene.camera.frames ?? cameraKeyframes(scene.camera.preset, scene.camera.intensity);
  const zoom = interpolate(frame, cam.map(k => k.at * frames), cam.map(k => k.zoom), { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const camX = interpolate(frame, cam.map(k => k.at * frames), cam.map(k => k.x), { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const camY = interpolate(frame, cam.map(k => k.at * frames), cam.map(k => k.y ?? 0), { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const enterSpring = spring({ frame, fps, config: { damping: 30, stiffness: 80 } });
  const enterOpacity = interpolate(frame, [0, Math.round(0.3 * fps)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 焦点变换（rack focus）：focus.at→to 帧区间内，清晰层从前景(0.55)渐切到 targetDepth
  const cam0 = scene.camera.focus;
  // 景深仅在显式配置 focus 的场景启用；默认 null = 全场景各层保持清晰，不产生任何 blur 合成层
  const focusTarget = cam0
    ? interpolate(frame, [cam0.at, cam0.to], [0.55, cam0.targetDepth], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : null;

  // 手持晃动：叠加在镜头 transform 上（只动内容，背景静止）
  const shk = handheldShake(frame, scene.camera.handheld ?? 0);

  // 场景整体离场动画（Vox 风格，每场景配一种）
  const sceneExit = scene.exit ? exitStyle(scene.exit, frame, frames, scene.exitStart ?? 24) : null;

  return (
    <AbsoluteFill style={{ transform: `translate3d(${camX + shk.x}px, ${camY + shk.y}px, 0) scale(${zoom})`, transformOrigin: "50% 54%" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: enterOpacity * (sceneExit?.opacity ?? 1),
          transform: sceneExit?.transform,
          transformOrigin: sceneExit?.transformOrigin,
          clipPath: sceneExit?.clipPath,
          filter: sceneExit?.filter,
        }}
      >
        {scene.layers.map((layer, i) => {
          // 多物体单场景：at 错峰出场（隐藏直到该帧），每个物体各自 delay/effects
          const atDelay = (layer as { at?: number }).at ?? 0;
          if (frame < atDelay) return null;
          // 文字块 / 标注 / 时间轴：全屏坐标层，置于顶层（不参与镜头视差，保持画面稳定）
          if (layer.type === "text") {
            if (layer.variant === "punch") {
              return <PunchTextElement key={i} layer={layer} frame={frame} />;
            }
            // 排版增强（fit/revealMode/highlights/effects/stamp）走 EditorialTextElement
            if (layer.fit || layer.revealMode || layer.highlights || layer.effects || layer.stamp || layer.pad) {
              return <EditorialTextElement key={i} layer={layer} frame={frame} vw={1920} />;
            }
            return <VoxTextBlock key={i} layer={layer} frame={frame} />;
          }
          // 引文场景：全屏坐标层，置于顶层
          if (layer.type === "quote") {
            return <QuoteElement key={i} layer={layer} frame={frame} />;
          }
          // 报纸/文档高亮：带视差位移 + 旋转
          if (layer.type === "highlight") {
            const pfx = parallaxFactor(layer.depth);
            return (
              <div key={i} style={{ position: "absolute", inset: 0, pointerEvents: "none", transform: `translateX(${camX * pfx}px)` }}>
                <HighlightElement layer={layer} frame={frame} />
              </div>
            );
          }
          if (layer.type === "annotate") {
            return <AnnotateElement key={i} layer={layer} frame={frame} sceneLayers={scene.layers} />;
          }
          if (layer.type === "timeline") {
            return <TimelineElement key={i} layer={layer} frame={frame} />;
          }
          // 面板切换：视差 + 单面板渲染
          if (layer.type === "switch") {
            const pfx = parallaxFactor(layer.depth);
            return (
              <div key={i} style={{ position: "absolute", inset: 0, pointerEvents: "none", transform: `translateX(${camX * pfx}px)` }}>
                <SwitchElement layer={layer} frame={frame} />
              </div>
            );
          }
          // 前景纸屑粒子：depth 1.0 最快视差移动 + 自身漂浮（参考动画 fg-dust）
          if (layer.type === "particles") {
            const pfx = parallaxFactor(layer.depth);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  inset: 0,
                  pointerEvents: "none",
                  zIndex: layer.zIndex ?? 4,
                  transform: `translateX(${camX * pfx}px)`,
                }}
              >
                <ParticlesLayer frame={frame} />
              </div>
            );
          }
          // 档案化色彩照片：全灰→色相门控亮出目标色 + 半调网点（Vox 精髓）
          if (layer.type === "archive") {
            const pfx = parallaxFactor(layer.depth);
            const parallax = `translateX(${camX * pfx}px)`;
            const rotation = layer.rotation ?? 0;
            const transform = rotation ? `${parallax} rotate(${rotation}deg)` : parallax;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: `${layer.x * 100}%`,
                  top: `${layer.y * 100}%`,
                  width: `${layer.width * 100}%`,
                  height: `${layer.height * 100}%`,
                  transform,
                  zIndex: layer.zIndex ?? 3,
                }}
              >
                <ArchiveGate
                  frame={frame}
                  gateStart={layer.gateStart ?? 30}
                  gateDuration={layer.gateDuration ?? 22}
                  preserveColor={layer.preserveColor}
                  src={layer.src}
                />
              </div>
            );
          }
          // 卡片 / 柱状图：独立渲染 + 视差位移（随镜头移动快慢与深度成正比；卡片 noParallax 时与场景整体同步）
          if (layer.type === "card" || layer.type === "chart") {
            const pfx = layer.type === "card" && layer.noParallax ? 0 : parallaxFactor(layer.depth);
            // 图表内部时序（入场/节点错峰/色染）从转场揭示结束后起算：转场覆盖层盖住场景头部，
            // 若从 0 起算，入场动画会在纸面下播完，揭示时直接看到终态（同 flow baseAt 问题的场景级版本）
            const transFrames = (scene.transition?.durationFrames ?? 0);
            const chartFrame = layer.type === "chart" ? frame - transFrames : frame;
            return (
              <div key={i} style={{ position: "absolute", inset: 0, pointerEvents: "none", transform: `translateX(${camX * pfx}px)` }}>
                {layer.type === "card" ? <CardElement layer={layer} frame={frame} /> : <ChartElement layer={layer} frame={chartFrame} />}
              </div>
            );
          }
          const delay = i * 6;
          const entry = entryStyle(layer.entry, frame, delay, layer.detachSide);
          const rotation = layer.rotation ?? 0;
          // 多层视差：层随镜头横向位移 = camX × parallaxFactor(depth)
          const pfx = parallaxFactor(layer.depth);
          const parallax = `translateX(${camX * pfx}px)`;
          // 景深映射：仅在启用 rack focus 的场景生效；blur=0 时不下发 filter，避免空 filter 合成层拖慢预览
          const dof = focusTarget !== null ? dofBlur(layer.depth, focusTarget) : 0;
          const transform = rotation ? `${entry.transform} ${parallax} rotate(${rotation}deg)` : `${entry.transform} ${parallax}`;
          const shadow = layer.entry === "shadowland" ? groundShadow(frame, delay) : layer.entry === "standup" ? standupShadow(frame, delay) : null;
          const isStandup = layer.entry === "standup";
          return (
            <div key={i} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
              {/* 影子落地：脚下椭圆投影，随落地压扁变实 */}
              {/* KT 板立起：人形剪影投影，向右上角倾斜拉长；置于人物图层后方 */}
              {shadow &&
                (isStandup ? (
                  <div
                    style={{
                      position: "absolute",
                      left: `${layer.x * 100}%`,
                      top: `${layer.y * 100}%`,
                      width: `${layer.width * 100}%`,
                      height: `${layer.height * 100}%`,
                      zIndex: (layer.zIndex ?? (layer.depth !== undefined ? Math.round(layer.depth * 10) : 2)) - 1,
                    }}
                  >
                    <div style={{ width: "100%", height: "100%" }}>
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          transform: shadow.transform,
                          transformOrigin: "50% 100%",
                          opacity: shadow.opacity,
                        }}
                      >
                        <Img
                          src={staticFile("korea-characters/cutout/businessman_suit_portrait_1_pexels.png")}
                          pauseWhenLoading
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                            filter: "brightness(0) blur(18px)",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      position: "absolute",
                      left: `${layer.x * 100}%`,
                      top: `${layer.y * 100}%`,
                      width: `${layer.width * 100}%`,
                      height: `${layer.height * 100}%`,
                      zIndex: layer.zIndex ?? (layer.depth !== undefined ? Math.round(layer.depth * 10) : 2),
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: "6%",
                        right: "6%",
                        bottom: "3%",
                        height: "12%",
                        borderRadius: "50%",
                        background: "rgba(30,22,15,0.9)",
                        filter: "blur(10px)",
                        opacity: shadow.opacity,
                        transform: shadow.transform,
                        transformOrigin: "50% 100%",
                      }}
                    />
                  </div>
                ))}
              <div
                style={{
                  position: "absolute",
                  left: `${layer.x * 100}%`,
                  top: `${layer.y * 100}%`,
                  width: `${layer.width * 100}%`,
                  height: `${layer.height * 100}%`,
                  transform,
                  transformOrigin: entry.transformOrigin,
                  opacity: entry.opacity,
                  zIndex: (layer.zIndex ?? (layer.depth !== undefined ? Math.round(layer.depth * 10) : 2)) + 1,
                  filter: dof > 0 ? `blur(${dof}px)` : undefined,
                }}
              >
                {/* 角色微浮动（Character Boil）：人物全帧率持续极轻微浮动，画面"活的" */}
                <div style={{ width: "100%", height: "100%", transform: boil(frame, delay) }}>
                  <div style={{ width: "100%", height: "100%", clipPath: entry.clipPath, maskImage: entry.maskImage, WebkitMaskImage: entry.WebkitMaskImage, maskSize: entry.maskSize, WebkitMaskSize: entry.WebkitMaskSize, maskRepeat: entry.maskRepeat, WebkitMaskRepeat: entry.WebkitMaskRepeat }}>
                    <Img
                      src={staticFile(layer.src)}
                      pauseWhenLoading
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        filter: `${gradeFilter(layer.grade ?? "bw")} drop-shadow(0 14px 10px rgba(20,15,12,0.3))`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {/* 海洋动画放最顶层：盖在场景元素之上 */}
        {scene.ocean && <OceanFloor />}
        {/* 转场覆盖层：叠在当前场景开头，纸面揭开揭示本场景（放在内容最顶层，zIndex 由组件内部处理） */}
        {scene.transition && (
          <TransitionOverlay
            type={scene.transition.type}
            direction={scene.transition.direction}
            progress={frame / (scene.transition.durationFrames ?? 30)}
          />
        )}
      </div>
    </AbsoluteFill>
  );
};

export const KOREA_VOX_TOTAL_FRAMES = SCENES.reduce((a, s) => a + s.durationFrames, 0);

// 全局缓存：跨挂载复用，避免切走再切回时的二次白屏与重复预取
let KOREA_PREFETCHED = false;
let KOREA_PREFETCH_PROMISE: Promise<void> | null = null;

export const KoreaBubbleVox = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 首帧门控：首次挂载时 delayRender 阻塞首帧直到关键抠图预取完成；已预取过则瞬时通过，解决“切走再回来空白”问题
  // 优化：method "blob-url" 比 "base64" 快 3-5 倍，超时 8s→3s，卸载时不 free 以保留缓存
  const [handle] = useState(() => !KOREA_PREFETCHED ? delayRender("KoreaBubbleVox: prefetching cutout images") : (null as unknown as number));
  const [assetsReady, setAssetsReady] = useState(KOREA_PREFETCHED);

  useEffect(() => {
    if (KOREA_PREFETCHED) return;
    if (KOREA_PREFETCH_PROMISE) {
      KOREA_PREFETCH_PROMISE.then(() => setAssetsReady(true));
      return;
    }
    const jobs = KOREA_STATIC_IMAGES.map((src) => prefetch(staticFile(src), { method: "blob-url" }));
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      KOREA_PREFETCHED = true;
      if (handle) continueRender(handle);
      setAssetsReady(true);
    };
    // 兜底：3 秒后放行，避免大图（如 2.5MB VideoScribe）阻塞过久；失败也放行
    const timeoutId = setTimeout(release, 3000);
    KOREA_PREFETCH_PROMISE = Promise.all(jobs.map((j) => j.waitUntilDone()))
      .then(() => {
        clearTimeout(timeoutId);
        release();
      })
      .catch(() => {
        clearTimeout(timeoutId);
        release();
      });
    return () => {
      clearTimeout(timeoutId);
      // 不 free：保留 blob URL 缓存，切回时瞬时可用；Studio 切换 composition 不会泄漏
    };
  }, [handle]);

  let currentFrame = 0;
  const scenes = SCENES.map((scene, idx) => {
    const from = currentFrame;
    currentFrame += scene.durationFrames;
    return { ...scene, from, idx };
  });
  const totalFrames = currentFrame;

  const drift = interpolate(frame, [0, totalFrames], [1, 1.008]);
  // 暗角恒定为固定值，确保背景层全程逐像素静止
  const vignetteOpacity = 0.12;

  if (!assetsReady) {
    return <AbsoluteFill style={{ background: "#F1E6CF" }} />;
  }

  return (
    <AbsoluteFill style={{ background: "#F1E6CF" }}>
      {/* 手写字体注入（全局 @font-face） */}
      <HandFontStyle />
      {/* 背景层：米黄纸底拼贴设计，全片保持静态不变 */}
      <AbsoluteFill style={{ backgroundImage: `url("${BEIGE_BACKGROUND}")`, backgroundSize: "100% 100%" }} />

      {/* 内容层：镜头运动只作用于中景/前景，背景不参与移动 */}
      <AbsoluteFill style={{ transform: `scale(${drift})` }}>
        {scenes.map((scene, idx) => {
          // 转场重叠：若下一个场景带 transition，本场景续播其 durationFrames 帧，让纸面覆盖层揭幕时仍可见下层旧场景
          const incomingOverlap = (SCENES[idx + 1]?.transition?.durationFrames ?? 0);
          return (
            <Sequence key={scene.from} from={scene.from} durationInFrames={scene.durationFrames + incomingOverlap} premountFor={15}>
              <SceneNumber idx={scene.idx} />
              <SceneRenderer
                scene={scene}
                progress={Math.min(1, (frame - scene.from) / Math.max(1, scene.durationFrames))}
                frame={Math.min(frame - scene.from, scene.durationFrames - 1)}
                fps={fps}
              />
            </Sequence>
          );
        })}
      </AbsoluteFill>

      <AbsoluteFill style={{ mixBlendMode: "multiply", opacity: 0.15, backgroundImage: `url("${PAPER_TEXTURE}")`, backgroundSize: "200px 200px", pointerEvents: "none" }} />

      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", opacity: vignetteOpacity }}>
        <defs>
          <radialGradient id="v">
            <stop offset="60%" stopColor="transparent" />
            <stop offset="100%" stopColor="rgba(92,72,42,0.6)" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#v)" />
      </svg>
    </AbsoluteFill>
  );
};
