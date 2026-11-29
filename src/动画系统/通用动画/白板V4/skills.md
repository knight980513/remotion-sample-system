# 白板V4 - 技能整合（完整保留）

> 来源：D:\ceshi\ ，本文件整合 2 份相关文档的完整内容，未截断，凡用一点则全量保留
> 分类：通用动画 | 生成：2026-09-01


---

## 来源：skills/animation/whiteboard-sketch.md（18.4KB 完整）

# 手绘白板动画（Whiteboard Sketch）

精细钢笔手绘风格的白板动画，带纸张背景、笔迹跟随、逐字抖动文字。适用于脑暴、思维导图、产品大纲等场景。支持多页滚动、照片排线涂色显现、知识树、流程图、地图填充。

## 核心设计原则

1. **严格顺序**：每个时刻只出现一个元素，不能同时有两个笔在动
2. **笔跟随文字**：`SketchTextWithHand` 自含底划线 + 笔，无需额外加 `<SketchHand>`
3. **先内容后装饰**：如圈重点，必须先出现文字，再画圈圈住它
4. **预计算帧号**：每个元素的 `startFrame` = 上一个元素的 `startFrame + duration`
5. **笔消失时机**：`frame >= startFrame && frame < startFrame + duration`（不是 `>= startFrame`）
6. **边框不抖动**：形状路径加 `noFilter`，只有文字加 `handdrawn-sketch` 滤镜
7. **笔固定朝向左下**：`translate(-54px, -49px) rotate(-10deg)`，不跟随路径切线
8. **静态滤镜 seed**：`feTurbulence` seed 必须静态（不随帧变化），否则 GPU 崩溃
9. **图片用排线涂色揭开**：预生成水平排线 + `clip-path: inset()` 从上往下揭示

## 架构模式

### 滚动式多页布局

```
SVG 画布 1920 × 6000px（6 页 × 1000px/页）
通过 transform: translateY(-scrollY) 滚动视口
纸张纹理背景固定不动
```

```tsx
const PAGE2_OFFSET = 1000;
const PAGE3_OFFSET = 2000;
const PAGE4_OFFSET = 3000;
const PAGE5_OFFSET = 4000;
const PAGE6_OFFSET = 5000;

const scrollY = interpolate(frame,
  [228, 260, 585, 615, 860, 890, 1090, 1120, 1510, 1540],
  [0, PAGE2_OFFSET, PAGE2_OFFSET, PAGE3_OFFSET, PAGE3_OFFSET,
   PAGE4_OFFSET, PAGE4_OFFSET, PAGE5_OFFSET, PAGE5_OFFSET, PAGE6_OFFSET],
  { extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.35, 0, 0.2, 1) },
);
```

### 页面结构

SVG 层画路径（SketchPath），HTML 层画文字 + 笔（SketchTextWithHand + SketchHand）：

```tsx
<svg width={1920} height={6000}>
  {/* Page 1 路径 */}
  <g transform="translate(0, 0)">
    <SketchPath ... />
  </g>
  <g transform={`translate(0, ${PAGE2_OFFSET})`}>
    <SketchPath ... />
  </g>
  {/* ... */}
</svg>

<div style={{ position: 'absolute', top: 0, left: 0 }}>
  {/* Page 1 文字 + 笔 */}
</div>
<div style={{ position: 'absolute', top: PAGE2_OFFSET, left: 0 }}>
  {/* Page 2 文字 + 笔 */}
</div>
```

---

## 完整辅助组件

### SketchFilter — 手绘 SVG 滤镜

```tsx
const SketchFilter: React.FC = () => (
  <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
      <filter id="handdrawn-sketch">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);
```

> **必须静态 seed** — 不能加 `seed={Math.floor(frame / 3)}`，否则 GPU 每帧重建滤镜导致崩溃

### SketchPath — 路径生长动画

```tsx
const SketchPath: React.FC<{
  path: string; startFrame: number; duration: number;
  stroke?: string; strokeWidth?: number; fill?: string; noFilter?: boolean;
}> = ({ path, startFrame, duration, stroke = '#2d3436', strokeWidth = 4, fill = 'none', noFilter = false }) => {
  const frame = useCurrentFrame();
  const pathLength = useMemo(() => {
    try { return new svgPathProperties(path).getTotalLength(); }
    catch { return 1000; }
  }, [path]);
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  if (frame < startFrame) return null;
  return (
    <path d={path} fill={fill} stroke={stroke} strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round"
      filter={noFilter ? undefined : 'url(#handdrawn-sketch)'}
      strokeDasharray={pathLength} strokeDashoffset={pathLength * (1 - progress)} />
  );
};
```

- 使用 `svgPathProperties` 获取路径长度
- `strokeDashoffset` 从 `pathLength` 降到 `0` 实现生长
- 形状路径加 `noFilter`（如流程图方框、树节点），文字路径加滤镜
- `useMemo` 缓存 `pathLength`，依赖只有 `[path]`

### SketchHand — 笔手势跟随路径

```tsx
const SketchHand: React.FC<{ path: string; startFrame: number; duration: number }> = ({ path, startFrame, duration }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const props = useMemo(() => new svgPathProperties(path), [path]);
  const coords = useMemo(() => {
    try { return props.getPointAtLength(props.getTotalLength() * progress); }
    catch { return { x: 0, y: 0 }; }
  }, [props, progress]);
  if (frame < startFrame || frame > startFrame + duration) return null;
  return (
    <div style={{ position: 'absolute', left: coords.x, top: coords.y, zIndex: 999, pointerEvents: 'none' }}>
      <img src={staticFile('pen-transparent.png')} alt="hand"
        style={{ width: 150, height: 120, transformOrigin: '54px 49px',
          transform: 'translate(-54px, -49px) rotate(-10deg)',
          filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.15))' }} />
    </div>
  );
};
```

> **性能关键**：`useMemo` 分两步 — 先缓存 `svgPathProperties` 实例（`[path]`），再取坐标（`[props, progress]`）。**不能**写 `new svgPathProperties(path)` 在 `useMemo` 里依赖 `[path, progress]` — progress 每帧变，导致每帧重建。

### SketchTextWithHand — 文字逐字 + 底划线 + 笔

```tsx
const textUnderline = (x: number, y: number, text: string, fontSize: number, isEnglish?: boolean): string => {
  const w = text.length * (isEnglish ? fontSize * 0.6 : fontSize * 0.9);
  return `M ${x},${y + fontSize + 6} L ${x + w},${y + fontSize + 6}`;
};

const SketchTextWithHand: React.FC<{
  text: string; x: number; y: number; fontSize?: number; color?: string;
  startFrame: number; duration?: number; isEnglish?: boolean;
}> = ({ text, x, y, fontSize = 28, color = '#2c3e50', startFrame, duration = 1, isEnglish = false }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const chars = text.split('');
  const charsToShow = duration <= 1 ? chars.length
    : Math.min(chars.length, Math.ceil(((frame - startFrame) / duration) * chars.length));
  const ulPath = textUnderline(x, y, text, fontSize, isEnglish);
  return (
    <>
      {frame < startFrame + duration && (
        <SketchHand path={ulPath} startFrame={startFrame} duration={duration} />
      )}
      <div style={{ position: 'absolute', left: x, top: y,
        fontFamily: isEnglish ? '"Segoe Print", "Comic Sans MS", cursive'
          : '"Microsoft YaHei", "PingFang SC", "SimHei", sans-serif',
        fontSize: `${fontSize}px`, color, letterSpacing: '0.05em',
        filter: 'url(#handdrawn-sketch)' }}>
        {chars.slice(0, charsToShow).map((char, i) => (
          <span key={i} style={{ display: 'inline-block',
            transform: `translate(${Math.round(pseudoRandom(startFrame + i * 7) * 1.5)}px, ${Math.round(pseudoRandom(startFrame + i * 13) * 1.5)}px) rotate(${Math.round(pseudoRandom(startFrame + i * 19) * 2) - 1}deg)` }}>
            {char}
          </span>
        ))}
      </div>
    </>
  );
};
```

> **重要 — 避免重影**：此组件**已内部渲染底划线 + 笔手**，使用时不需再额外加 `<SketchHand path="M x,y L x2,y2">`。否则会出现两支笔同时在画的效果。

### ImageShadeReveal — 图片排线涂色揭示

```tsx
const IMG_X = 1250, IMG_Y = 470, IMG_W = 260, IMG_H = 330;
const SHADE_LINES = buildLines(IMG_X - 5, IMG_Y - 5, IMG_W + 10, IMG_H + 10, 11);

const ImageShadeReveal: React.FC<{
  src: string; startFrame: number; duration: number;
}> = ({ src, startFrame, duration }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const revealPct = progress * 100;
  const clipInset = `inset(0 0 ${100 - revealPct}% 0)`;
  const penX = IMG_X + IMG_W / 2;
  const penY = IMG_Y + (progress * IMG_H);
  return (
    <>
      <div style={{ position: 'absolute', left: IMG_X, top: IMG_Y, width: IMG_W, height: IMG_H, clipPath: clipInset }}>
        <svg width={IMG_W + 10} height={IMG_H + 10} style={{ position: 'absolute', left: -5, top: -5, overflow: 'visible' }}>
          <path d={SHADE_LINES} fill="none" stroke="#8b7355" strokeWidth={1.5} strokeLinecap="round" />
        </svg>
        <img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', top: 0, left: 0 }} />
      </div>
      {frame >= startFrame && frame < startFrame + duration && (
        <div style={{ position: 'absolute', left: penX, top: penY, zIndex: 999, pointerEvents: 'none' }}>
          <img src={staticFile('pen-transparent.png')} alt="hand"
            style={{ width: 150, height: 120, transformOrigin: '54px 49px',
              transform: 'translate(-54px, -49px) rotate(-10deg)',
              filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.15))' }} />
        </div>
      )}
    </>
  );
};
```

> **笔消失时机**：条件必须是 `frame >= startFrame && frame < startFrame + duration`。只用 `frame >= startFrame` 会导致笔永远不消失。

### CityDot / JiangsuBrushFill — 地图标注 & 填充

```tsx
const JiangsuBrushFill: React.FC<{ start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [start, start + 35], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  return (
    <g>
      <clipPath id="jiangsu-map-clip">
        <path d={JIANGSU_PATH} />
      </clipPath>
      <g clipPath="url(#jiangsu-map-clip)">
        <rect x="650" y="230" width="30" height={progress * 30} fill="#e74c3c" fillOpacity={0.55} />
      </g>
    </g>
  );
};
```

### TreeNodeCircle — 树节点缩放

```tsx
const TreeNodeCircle: React.FC<{ cx: number; cy: number; start: number; color: string }> = ({ cx, cy, start, color }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [start, start + 8], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });
  if (frame < start) return null;
  return <circle cx={cx} cy={cy} r={8} fill={color}
    transform={`scale(${s})`}
    style={{ transformOrigin: `${cx}px ${cy}px` }} />;
};
```

### LiveCounter — 动态数字标签

```tsx
const LiveCounter: React.FC<{ start: number; duration: number }> = ({ start, duration }) => {
  const frame = useCurrentFrame();
  const total = interpolate(frame, [start, start + duration], [120, 380], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  // 带气泡背景标签
  return (
    <div style={{ position: 'absolute', left: px, top: py, filter: 'url(#handdrawn-sketch)' }}>
      <svg width="100" height="40">
        <path d="M 0,25 C 10,5 60,0 80,10 C 90,20 70,35 40,35 C 10,35 2,28 0,25 Z" fill="#ffeaa7" stroke="#fdcb6e" strokeWidth={2} />
      </svg>
      <span style={{ fontFamily: '"Segoe Print", cursive', fontSize: 24, color: '#d63031' }}>
        ${Math.round(total)}k
      </span>
    </div>
  );
};
```

---

## 完整 6 页时序规划（1800 帧，30fps）

### 计算公式

**严格顺序，无间隙，无重叠**：
```
每个元素的 startFrame = 前一个元素的 startFrame + 前一个元素的 duration
```

**滚动区间**：
```
滚动帧数 ≈ 32 帧（约 1 秒）
```

### 全局时间线

```
Frame   0–228:   Page 1 — 脑暴画布
Frame 228–260:   滚动 → Page 2
Frame 260–585:   Page 2 — 增长趋势 + 技术演进
Frame 585–615:   滚动 → Page 3
Frame 615–860:   Page 3 — 雷军照片 + 齿轮 + 云朵 + 气球 + 放飞
Frame 860–890:   滚动 → Page 4
Frame 890–1090:  Page 4 — 生成式 AI 流程图
Frame 1090–1120: 滚动 → Page 5
Frame 1120–1510: Page 5 — 知识树 + 江苏地图
Frame 1510–1540: 滚动 → Page 6
Frame 1540–1800: Page 6 — 深度思考工具箱
```

**Scroll keyframes**：
```tsx
[228, 260, 585, 615, 860, 890, 1090, 1120, 1510, 1540]
```

### Page 1 — 独立开发者脑暴画布（帧 0–228）

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "独立开发者脑暴画布" | 0–10 | 标题文字 + 底划线笔 |
| 核心框 PATH_CORE_BOX | 10–25 | 圆角大框 + 笔 |
| "1. 核心定位: 移动端轻量级 IDE" | 25–38 | + 底划线笔 |
| "2. 目标平台: Android & iOS" | 38–51 | + 底划线笔 |
| "3. 核心卖点: 100% 离线编译运行" | 51–64 | + 底划线笔 |
| 箭头 PATH_ARROW | 64–80 | 指向右侧 + 笔 |
| "杀手级功能" | 80–93 | + 底划线笔 |
| 重点圈 PATH_CIRCLE | 93–118 | 绕圈标记 + 笔 |
| 波浪下划线 PATH_UNDERLINE | 118–133 | 装饰波浪 + 笔 |
| 气泡框 PATH_BUBBLE | 133–158 | 批注框 + 笔 |
| "* 优先跑通 C 语言与 Python" | 158–171 | + 底划线笔 |
| "不要一上来就搞复杂多语言架构！" | 171–184 | + 底划线笔 |
| 勾选框 PATH_CHECKBOX | 184–200 | + 笔 |
| "UI 框架原型设计 (Stitch 导出)" | 200–213 | + 底划线笔 |
| 打勾 PATH_CHECK | 213–228 | + 笔 |

### Page 2 — 营收趋势 + 技术演进（帧 260–585）

**左侧图表**：

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "上半年营收增长趋势" | 260–275 | 标题 |
| 坐标轴 | 275–295 | L 型轴线 + 笔 |
| 柱 1–6 | 295–385 | 每根 15 帧，间隔 5，共 90 帧 |
| X 轴标签 1–6 | 295–385 | 与柱同步 |
| 折线 | 385–445 | 贝塞尔平滑 + 笔 |
| LiveCounter | 385–445 | 数字 120→380 |

**右侧技术演进**：

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "核心技术演进路径" | 445–460 | 标题 |
| 火柴人 PATH_USER_A | 460–490 | 用户图标 + 笔 |
| "开发者需求" | 490 | 文字 |
| 电脑 PATH_COMP_B | 491–526 | 云电脑 + 笔 |
| "云端生产力" | 526 | 文字 |
| 连接箭头 PATH_CONNECT | 527–552 | + 笔 |
| 灵感气泡 PATH_THINK | 552–577 | + 笔 |
| "灵感碰撞" | 577–585 | 文字 |

### Page 3 — 雷军照片 + 齿轮 + 气球（帧 615–860）

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| 照片排线 ImageShadeReveal | 615–667 | clip-path 揭示 |
| 齿轮外圈 GEAR_OUTER | 667–697 | + 笔 |
| 齿轮内圈 GEAR_INNER | 697–712 | + 笔 |
| 云朵 CLOUD_PATH | 712–732 | + 笔 |
| 气球 BALLOON_OUTLINE | 740–762 | + 笔 |
| 气球绳 BALLOON_STRING | 762–770 | + 笔 |
| 气球篮 BALLOON_BASKET | 770–780 | + 笔 |
| "灵感放飞" | 780–792 | 文字 |

**气球飞行**（帧 780–860）：
```
balloonX = 960（固定，不水平漂移）
balloonY = 250 → -350（上升 600px）
swing = Math.sin(frame * 0.15) * 15（左右摇摆）
```

> 气球的初始绘制 y=250，飞行起点 y=250，**保持连续无跳跃**

### Page 4 — 生成式 AI 技术落地路径（帧 890–1090）

严格顺序，14 个元素依次出现：

| 元素 | 帧区间 |
|------|--------|
| "生成式 AI 技术落地路径" | 890–905 |
| 算力节点 FLOW_NODE_1 | 905–915 |
| "算力基础设施" | 915–921 |
| 桥接线 FLOW_BRIDGE | 921–929 |
| 右节点 FLOW_RNODE_1 | 929–937 |
| "GPU 集群 → 混合精度训练" | 937–943 |
| 箭头 FLOW_ARROW_1 | 943–953 |
| 节点 FLOW_NODE_2 | 953–963 |
| "基础大模型" | 963–969 |
| 右箭头 FLOW_RARROW_1 | 969–979 |
| 右节点 FLOW_RNODE_2 | 979–987 |
| "多模态理解 → 代码生成" | 987–993 |
| 箭头 FLOW_ARROW_2 | 993–1003 |
| 节点 FLOW_NODE_3 | 1003–1013 |
| "垂直行业应用" | 1013–1019 |
| 右箭头 FLOW_RARROW_2 | 1019–1029 |
| 右节点 FLOW_RNODE_3 | 1029–1037 |
| "智能客服 → 文档分析" | 1037–1043 |
| 箭头 FLOW_ARROW_3 | 1043–1053 |
| 节点 FLOW_NODE_4 | 1053–1063 |
| "用户体验重构" | 1063–1069 |

### Page 5 — 数字经济知识树 + 江苏地图（帧 1120–1510）

**知识树**（严格顺序）：

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "数字经济知识体系" | 1120–1130 | 标题 |
| "数字经济" | 1130–1137 | 根标签 |
| 树根 TREE_ROOT | 1137–1147 | + 笔 |
| 根节点 | 1147–1155 | 圆缩放 |
| 一级枝 TREE_L1 | 1155–1175 | + 笔 |
| 节点 1–3（260 层） | 1176–1200 | 间隔 8 帧 |
| "数字产业化" / "产业数字化" / "数字化治理" | 1192–1207 | 各 5 帧 |
| 二级枝 L2A TREE_L2A | 1207–1222 | + 笔 |
| 节点（370 层左） | 1223–1239 | 间隔 8 帧 |
| "芯片" / "通信" | 1240–1250 | 各 5 帧 |
| 二级枝 L2B TREE_L2B | 1250–1265 | + 笔 |
| 节点（370 层中） | 1266–1282 | 间隔 8 帧 |
| "金融" / "制造" | 1283–1293 | 各 5 帧 |
| 二级枝 L2C TREE_L2C | 1293–1308 | + 笔 |
| 节点（370 层右） | 1309–1325 | 间隔 8 帧 |
| "政务" / "安全" | 1326–1336 | 各 5 帧 |

**江苏省地图**：

| 元素 | 帧区间 | 说明 |
|------|--------|------|
| "江苏省数字经济版图" | 1338–1348 | 标题 |
| 江苏地图轮廓 JIANGSU_PATH | 1348–1388 | + 笔 |
| 填充 JiangsuBrushFill | 1388–1423 | clip-path 填充 |
| 城市点 1–6 | 1423–1453 | 间隔 5 帧 |
| "GDP 12.8万亿" | 1453–1458 | 数据 |
| "数字经济占比 >50%" | 1460–1465 | 数据 |
| "集成电路产量全国第一" | 1467–1472 | 数据 |
| "苏州: 电子信息产业基地" | 1475–1480 | 城市详情 |
| "南京: 软件信息服务业中心" | 1482–1487 | 城市详情 |
| "无锡: 物联网产业高地" | 1489–1494 | 城市详情 |
| "常州: 新能源产业新城" | 1496–1501 | 城市详情 |

### Page 6 — 深度思考工具箱（帧 1540–1800）

三个 lucide-react 图标卡片：

| 元素 | 帧区间 | 卡片 |
|------|--------|------|
| "深度思考工具箱" | 1545–1557 | 标题 |
| Card 1 边框 | 1560–1580 | 创新洞察（Lightbulb） |
| "创新洞察" | 1580–1588 | |
| "发现未被满足的需求" | 1592–1602 | |
| "从用户痛点出发，挖掘深层需求" | 1602–1612 | |
| Card 2 边框 | 1615–1635 | 深度调研（Search） |
| "深度调研" | 1635–1643 | |
| "从数据中挖掘真相" | 1647–1657 | |
| "定量分析 + 定性洞察，交叉验证" | 1657–1667 | |
| Card 3 边框 | 1670–1690 | 数据趋势（BarChart3） |
| "数据趋势" | 1690–1698 | |
| "用数据驱动决策" | 1702–1712 | |
| 数据行 1–4 | 1715–1753 | 单列 y=340/370/400/430 |

---

## 已知问题 & 解决记录

### 问题 1：笔手重影（两支笔同时画）

**症状**：Page 1 每段文字都有两支笔在画底划线。

**根因**：`SketchTextWithHand` 内部已经渲染底划线 + 笔手，但使用处又手动加了一个 `<SketchHand>` 画同一根线。

**修复**：删除所有多余的 `<SketchHand path="M x,y L x2,y2">`，形状路径（如 `PATH_CORE_BOX`、`PATH_ARROW` 等）的 `SketchHand` 保留。

**如何避免未来出现**：
- 文字用 `SketchTextWithHand`，**不再**跟 `<SketchHand>` 底划线
- 形状用 `SketchPath` + 单独的 `<SketchHand>`

### 问题 2：ImageShadeReveal 笔不消失

**症状**：雷军照片画完后，笔一直停在右下角。

**根因**：笔的显示条件为 `frame >= startFrame`，没有结束限制。

**修复**：改为 `frame >= startFrame && frame < startFrame + duration`。

**如何避免**：所有"仅在动画期间显示笔"的逻辑，必须同时检查上限。

### 问题 3：时序重叠（反复出现最难解决）

**症状**：多个元素同时画、文字和路径同时出现、后续内容因前序帧号改后未级联更新而错位。

**根因**：手动硬编码帧号，改一个不级联后续。

**频次**：Page 2（3 处）、Page 3（1 处）、Page 4（全部轮次重算）、Page 5（2 轮级联）。

**修复原则**：
```
每个元素的 startFrame = 前一个元素的 startFrame + 前一个元素的 duration
```
没有任何特殊例外（没有"这个延迟一点"、"那个提前一点"）。

**如何从根本上避免**：使用程序化时序系统：
```tsx
// 理想方案：对象数组 + 自动计算
const timeline = [
  { el: <Title />, dur: 10 },
  { el: <Path path={BOX} />, dur: 15 },
  { el: <Text text="..." />, dur: 13 },
];
let current = 0;
timeline.forEach(item => {
  item.startFrame = current;
  current += item.dur;
});
```

### 问题 4：气球飞行位置跳跃

**症状**：气球飞走瞬间从某个 y 跳到了画面中间。

**根因**：Page 3 绘制气球时 y=250，但飞行组件中记的起点 y=410。

**修复**：统一气球起点 y=250。

### 问题 5：SVG viewport 太小导致元素被裁

**症状**：画笔画出了路径，但路径不可见（只能看到笔在动）。

**根因**：把路径（如气球 `M 1450,300 ...`）放到一个很小的 SVG 里（如 `width=400 height=600`），路径坐标远远超出 viewport 范围被裁切。同时 `feDisplacementMap` 滤镜会让细线（strokeWidth ≤ 3）扭曲到几乎消失。

**修复**：始终使用全画幅 SVG（`width=1920 height=1080`）加负偏移（`left: -anchorX; top: -anchorY`）来容纳绝对坐标路径。细线加 `noFilter`。

```tsx
// ✅ 正确：全画幅 SVG + 偏移
<div style={{ position: 'absolute', left: 1450, top: 520 }}>
  <svg width={1920} height={1080}
    style={{ position: 'absolute', left: -1450, top: -520, overflow: 'visible' }}>
    <SketchPath path={BALLOON_OUTLINE} ... noFilter />
  </svg>
</div>

// ❌ 错误：小 SVG 裁掉路径
<div style={{ position: 'absolute', left: 1250, top: 220 }}>
  <svg width={400} height={600}>
    {/* 路径坐标 1450,300 超出 400×600 范围 */}
  </svg>
</div>
```

**如何避免**：
- 所有路径坐标基于 1920×1080 屏幕坐标系写绝对值
- 外层容器用 `position: absolute` + `left/top` 定位锚点
- SVG 用 `width=1920 height=1080` + `left: -anchorX; top: -anchorY` 偏移
- 细线（≤3px）加 `noFilter`，滤镜只会保留给粗线条或文字

### 问题 6：滚动区间与内容结束帧冲突

**症状**：Page 5 最后一条统计画到一半时页面开始滚走。

**根因**：滚动起始帧（1480）早于最后内容结束帧（1501）。

**修复**：滚动推迟到 [1510, 1540]，后续页面全部 +30 帧。

**如何避免**：先算完所有元素的总帧消耗，再定滚动区间。

### 问题 7：单文件 vs 多文件

**问题**：660 行单文件，所有组件和路径挤在一起。

**结论**：拆文件提升可读性，但解决不了"手动硬编码帧号"这个根因。**程序化时序比拆文件更重要**。

### 问题 8：字体选择

- **不要**用 `@remotion/google-fonts`（CDN 导致 `ERR_INSUFFICIENT_RESOURCES`）
- 用系统字体：中文 `"Microsoft YaHei","PingFang SC"`，英文 `"Segoe Print","Comic Sans MS"`
- 如需手写字体风格，下载 `.ttf` 文件放 `public/` 后用 `@font-face`

### 问题 8：x264 渲染崩溃

- 此机器 `malloc` 失败 → 使用 ProRes 4444 渲染
- 渲染命令：`npx remotion render WhiteboardV4 out/v4.mov --concurrency=2`
- Chromium 内存不足：用 `--concurrency=2` 防止多进程竞争

---

## 依赖

| 包 | 用途 |
|---|------|
| `remotion` | 视频渲染框架 |
| `svg-path-properties` | 获取 SVG 路径长度和点坐标 |
| `lucide-react` | Page 6 图标（Lightbulb, Search, BarChart3） |

## 资源文件

| 文件 | 用途 |
|------|------|
| `public/pen-transparent.png` | 笔手图片（625×500，笔尖 54,49） |
| `public/leijun-rmbg.png` | 雷军抠图照片 |

---

## 快速开始

```bash
# 1. 安装依赖
npm install remotion svg-path-properties lucide-react

# 2. 把 pen-transparent.png 放入 public/
# 3. 把 leijun-rmbg.png 放入 public/

# 4. 在 src/Root.tsx 中注册 WhiteboardV4：
<Composition
  id="WhiteboardV4"
  component={WhiteboardV4}
  durationInFrames={1800}
  fps={30}
  width={1920}
  height={1080}
/>

# 5. 预览
npm run dev

# 6. 渲染
npx remotion render WhiteboardV4 out/v4.mov --concurrency=2
```


---

## 来源：skills/workflow/whiteboard-pipeline.md（6.1KB 完整）

# 白板手绘动画全流程管线（Whiteboard Animation Pipeline）

三模块工作流：**分镜 → 生图 → 绘制与视频制作**

---

## 模块 1：分镜脚本

你是一个白板手绘动画的分镜脚本策划师，白板动画为单纯的黑白线稿。接收一段旁白文案后，需将其拆分为多个分镜，并为每个分镜写出详细的制作脚本。

### 全局统一规则

#### 要求
- 根据文案的语义自然断句、拆分镜号
- 分镜脚本要有画面感和节奏感
- 不需要每镜都采取这些效果，大概 3-5 个镜头采取一个效果即可

#### 一、基础规则
- **基础设定**：纯白白板背景，黑色马克笔手绘风格，绘制的边缘线条等要尽可能地少
- **分镜拆分**：按语义和核心信息点拆分，1 个分镜对应三句话以内，单镜时长控制在 5-15 秒
- **转场**：不需要任何转场
- **SVG 效果**：可选择 SVG 图像用手绘笔绘制出来的动画效果、各条散乱路径汇聚后拼接成完整图像效果、直接展示 SVG 的效果（类似直接显示图片）
- **人物形象**：已有专属的简笔画人物形象
- **SVG 绘制流程**：基本流程为 AI 生成图片，之后转为路径 SVG，最后使用手绘笔进行绘制，绘制出 SVG 后，SVG 部分路径或整体可以进行适度运动以增强观感

#### 二、特殊画面效果
| 效果 | 说明 |
|------|------|
| 脑内小剧场 | 闪入一个想象画面再切回来 |
| 弹幕吐槽 | 画面顶部飘过吐槽文字 |
| 脑袋上跳出对话气泡 | 用于对话、想象、吐槽等 |
| 画中画 | 小窗口弹出另一个画面做反应 |
| SVG 部分路径可适度运动 | 具体方式需要运动的路径，如手部、气泡等，可用特殊颜色在图片生成时期就标注出来 |

#### 三、镜头系列
- **全身**：人物完整出现
- **半身**：上半身特写，适合吐槽时
- **脸部特写**：放大表情，适合"无语"、"惊吓"
- **推镜头**：从远景推到面部特写，适合情绪升级
- **平滑放大 + 右移**
- **Y 轴自翻转**
- **聚焦眼睛**

#### 四、构图系列
- **分屏**：左右 / 上下对比
- **左右平移**：切换两个对比人物，适合"别人 vs 我"
- **从局部拉远**：先画细节再拉远看全貌
- **2D 倾斜 3D 透视**

#### 五、喜剧技巧
- **放大**：关键元素突然放大，强调
- **拟声词**：文字出现在画面上，如"啊？！"、"叮"
- **画外音箭头**：箭头从画面外指向元素
- **夸张比例**：某元素画得超比例大
- **适度添加浮动文字与符号**（不要每个分镜都有），增加吐槽感

#### 六、素材类型混搭
| 类型 | 用途 |
|------|------|
| SVG 手绘路径 | 主视觉，人物/元素用手绘 SVG |
| 图片 | 截图、表情包、真实照片 |
| 视频 | 屏幕录制、短视频嵌入 |
| 纯文字 | 大标题式文字占据画面，适合吐槽 |
| 箭头 + 标注 | 圈出重点，手写体文字 |

#### 七、画面小元素（elements）
浮动文字、简笔符号、吐槽弹窗、表情包线条、情绪符号

### 单分镜固定字段

每个分镜包含以下内容：

【镜号 X】
- **旁白/台词**：该镜对应的原文案
- **画面描述**：描述画面具体内容、构图、角色动作、布局、先画什么，再画什么、镜头运动方式等
- **素材建议**：需要什么类型与具体数量的详细图片、SVG、视频、音频，给出文件名建议
- **画面元素**：列出最终画面中会出现的所有视觉元素清单，如：人物角色、对话框、箭头、标题字、数据图表、图标等
- **音效建议**：背景音乐、音效拟声
- **制作备注**：注意事项或参考风格
- **给 AI 的提示词**：如果需要 SVG，则给 AI 生成对应 SVG 的提示词

---

## 模块 2：生图

### 固定风格前缀（每次生图必带）

```
纯白背景，白板简笔画，单黑色轮廓线条，
无填充色块，无阴影，无渐变，无纹理，无灰色杂边，
线条粗细均匀，线条闭合干净，
极简手绘风格，不规则随性线条，
高对比度，高清PNG，主体居中，四周留白充足，比例 3:4
```

### 可动部位颜色标注规则

需要运动的部位，从以下颜色中选择标注，不动的部位全部用黑色轮廓：

| 颜色 | 用途 |
|------|------|
| 纯红 `#FF0000` | 手、手臂等肢体运动 |
| 纯蓝 `#0000FF` | 嘴、面部表情变化 |
| 纯绿 `#00FF00` | 对话气泡、弹窗 |
| 纯橙 `#FFA500` | 箭头、标注线 |
| 纯紫 `#800080` | 需要单独强调或运动的元素 |

> 标注色必须用纯 RGB（如 255,0,0），不能有抗锯齿边缘，否则后续 convert-color.py 分色时会混入中间色导致分离失败。

### 负面提示词（每次必带）

```
负面提示：阴影、渐变、底色、纹理、多色彩、
粗细剧烈变化的线条、模糊边缘、灰色杂边、
抗锯齿边缘、填充色块、彩色填充、写实照片、
3D渲染、油画、水彩、线条交叉重叠、断线、
线条过细、线条过粗、构图杂乱、主体偏离中心、主体被裁切
```

### 提示词组装公式

```
[固定前缀]，[画面主体描述]，[构图角度]，[需要运动的部位用颜色标注]，[负面提示词]
```

### 完整示例

```
纯白背景，白板简笔画，单黑色轮廓线条，无填充色块，无阴影，无渐变，
无纹理，线条粗细均匀，极简手绘风格，不规则随性线条，高对比度，高清PNG，
主体居中，四周留白充足，比例 3:4

一个简笔画人举起左手，全身，左手用纯红标注

负面提示：阴影、渐变、底色、纹理、多色彩、粗细剧烈变化的线条、模糊边缘、
灰色杂边、填充色块、写实照片、3D渲染、构图杂乱
```

### 成对生成（线稿 + 彩色平涂版）

每个画面需要生成**两张相互对齐的图**：一张纯黑白线稿（用于提取中心线转 SVG），一张彩色平涂版（用于成品展示）。两张图同构图、同比例、结构完全一致。

**彩色平涂版提示词（在线稿基础上使用）**

```
手绘风格带鲜明的边缘线条：黑白单线手绘稿基础上平涂上色，
去除黑色外轮廓线条，填充柔和马卡龙纯色，轻微手绘涂抹质感，
涂色不溢出黑线，无渐变、无阴影、无立体效果，纯白纯色背景，
图形结构、比例、构图和原线稿完全一致，线条连续无断裂，画面干净无噪点
```

**成对组装公式**

```
同构图同比例生成两张图：第一张纯黑白单线稿，仅黑色轮廓无填充；
第二张保留清晰黑色轮廓、内部手绘平涂彩色，无阴影渐变；
纯白背景，线条干净无断线，两张图结构完全对齐
```

**一次生成一组或多组**

- 需要多个画面时，一次性要求 AI **依次生成多组**（每组两张），组与组之间构图、比例互相独立
- 组内两张必须严格对齐（同构图、同比例、同中心、同留白），便于线稿与彩色版一一映射
- 组内两张的命名字段相同，仅以 `_lineart` / `_color` 后缀区分，如 `scene_1_hand_lineart.png` / `scene_1_hand_color.png`

### 输出规范

| 字段 | 要求 |
|------|------|
| 分辨率 | 768×1024（3:4）或 1024×1366 |
| 格式 | PNG，纯白 #FFFFFF 背景 |
| 命名规则 | 绝对路径，`\` 替换为 `.`，如 `C:.Users.MINISFORUM.Desktop.ceshi.my_images.scene_1_hand.png` |

---

## 模块 3：绘制与视频制作

### 输入

| 输入 | 格式 | 来源 |
|------|------|------|
| 分镜 JSON | `{ name, scenes: [{ num, script, imgs[], svgs[], vids[], note, elements }] }` | 你手动写 |
| 时间戳 | Whisper 转录的 JSON 或 SRT（词级/句级） | 脚本转录 |
| SVG 文件 | 你手动处理好的 `.svg` 文件，含 `<path d="...">` | 你手动处理 |
| 图片素材 | PNG / JPG | 模块 2 生图 |
| 参考动画 | `ChannelFirstVideoV3.tsx` 代码 | 已有工程 |

### 自动化工作流

#### 步骤 1：读取分镜 JSON

解析 JSON，遍历 `scenes` 数组。每镜包含旁白文本、素材路径列表、备注等。

#### 步骤 2：对齐时间戳

读取 Whisper 转录结果，将每镜 `script` 与 whisper segment 的 `text` 做模糊匹配（按顺序一一对应，匹配不上就按顺序依次分配）。每镜 duration 计算公式：

```
duration = ceil((segment.end - segment.start) * fps)
```

`fps` 默认 30，可在配置中修改。

#### 步骤 3：遍历 scenes 生成 CAROUSEL 条目

每镜按素材类型生成一个或多个条目：

**关于 slot1（分镜时长）：**

V3 布局中，slot1（条目0）专门承载分镜的展示时长，即该镜头的总 `duration` 由分镜脚本决定。后续条目均进入 slot2，每帧自动推进一个条目。

**有 SVG 文件（svgs[] 非空）：**

读取 `.svg` 文件，用正则 `<path\s+d="([^"]+)"` 提取所有 path 的 `d` 字符串。生成一个 `'svg'` 类型条目：

```ts
{
  content: {
    type: 'svg',
    subpaths: [ /* 从 SVG 文件提取的所有 d 字符串 */ ],
    stroke: '#000',
    strokeWidth: 3,
  },
  duration: /* 该镜总 duration */,
  note: '第X镜 ' + script 前20字,
}
```

**有图片无 SVG（imgs[] 非空，svgs[] 为空）：**

每张图片生成一个 `'reveal'` 条目，按顺序轮播：

```ts
{
  content: {
    type: 'reveal',
    src: '/* 图片路径，\ 替换为 /，去掉盘符 */',
    dir: 'ltr',  // 默认从左到右揭开
  },
  duration: Math.round(该镜总duration / 图片数量),
  note: '第X镜 图片 N',
}
```

图片路径处理：从绝对路径中提取相对 `public/` 的路径（如 `C:\Users\...\my_images\img.png` → `my_images/img.png`）。

**有视频素材（vids[] 非空）：**

生成 `'pull-in'` 条目：

```ts
{
  content: {
    type: 'pull-in',
    src: '/* 视频路径 */',
    from: 'left',
  },
  duration: /* 该镜总 duration */,
}
```

**无素材（只有旁白）：**

跳过，不生成条目。旁白期间延续上一个镜头的画面。

#### 步骤 4：生成新场景文件

复制 `ChannelFirstVideoV3.tsx` 为新的场景文件（如 `CustomScene.tsx`），替换以下内容：

1. **文件顶部导出名**：组件名和 totalFrames 常量
2. **CAROUSEL 数组**：替换为步骤 3 生成的条目代码
3. **totalFrames 导出**：由 `buildCarousel` 自动计算，无需手动修改

新文件命名规则：`{视频名称}PipelineScene.tsx`

#### 步骤 5：注册到 index.ts

在 `love-animation/index.ts` 中添加新场景的导出：

```ts
export { CustomScene, CUSTOM_SCENE_TOTAL_FRAMES } from './scene/CustomScene';
```

#### 步骤 6：渲染

```bash
npx remotion render CustomScene out/output.mp4
```

### 动画形式说明

所有动画效果完全沿用 ChannelFirstVideoV3 的现有代码逻辑，不新增任何效果：

| 素材类型 | 动画形式 | 参考代码位置 |
|---------|---------|-------------|
| SVG 手绘 | 手绘笔逐条路径绘制（stroke-dasharray 动画） | V3.tsx 中 SketchPathFill |
| 图片 | `reveal` 揭幕（clip-path 从左到右展开） | V3.tsx 中 LoveReveal |
| 视频 | `pull-in` 从边缘滑入 | V3.tsx 中 LovePullIn |
| 镜头 | 三槽容器滑动（slideOffset + slotScale） | V3.tsx 中 slotGroups |
| 笔手 | 自动跟随绘制路径 | V3.tsx 中 PenHand |

### 配置参数

| 参数 | 默认值 | 说明 |
|------|--------|------|
| fps | 30 | 帧率 |
| slide_dur | 10 | 滑动过渡帧数 |
| init_delay | 20 | 初始延迟帧数 |
| content_type_image | 'reveal' | 图片默认动画类型 |
| content_type_video | 'pull-in' | 视频默认动画类型 |

### 常见情况处理

| 情况 | 处理方式 |
|------|---------|
| 一镜有多张 SVG | 合并所有 SVG 文件的 path 到同一个 `subpaths` 数组 |
| 一镜同时有 SVG + 图片 | SVG 先绘制，图片紧接着轮播 |
| 图片数超过 1 张 | 每张图均分该镜总 duration，依次 `reveal` |
| 无匹配时间戳 | 按顺序分配，每镜默认 60 帧 |
| SVG 文件不存在 | 跳过该 svgs[] 项，打印警告 |


---

## 来源：skills/animation/svg-stroke-width-design.md（完整）

# SVG 描边粗细设计规范（Stroke Width Design for SVG Animation）

SexEdSceneV2 中所有 SVG 绘制内容的描边粗细设计经验，确保不同 fitScale 下粗细一致，避免反复调试。

---

## 核心概念

### fitScale

SVG 原始坐标范围不同，通过 `fitScale` 缩放到统一的槽位（640×690）：

```
fitScale = Math.min(SLOT_W / itemW, SLOT_H / itemH) * 0.85
```

| 数据源 | 坐标范围 | fitScale | 说明 |
|--------|---------|----------|------|
| REFERENCE_PATHS | ~2000×1123 | ~0.27 | 缩小到 27% |
| LINEART_16 | ~1500×1800 | ~0.27 | 缩小到 27% |
| SVG_LINEART_13 | ~110×173 | ~3.39 | 放大到 339% |
| FILL_PATH_NORM | ~200×200 | ~1.5 | 适当缩放 |

**视觉粗细 = strokeWidth(SVG坐标) × fitScale**

相同 `strokeWidth: 1`：
- REFERENCE_PATHS 屏幕：`1 × 0.27 = 0.27px`（极细）
- SVG_LINEART_13 屏幕：`1 × 3.39 = 3.39px`（正常）

### sw 自动补偿

```ts
sw = Math.max(1, Math.round(STROKE_PX / fitScale))
// STROKE_PX = 10 (目标屏幕像素)
```

`sw` 是在 SVG 坐标空间中，能使描边在屏幕上达到 ≈10px 的 strokeWidth 值。

| fitScale | sw | 屏幕像素 |
|----------|----|---------|
| 0.27 | 37 | 10px |
| 1.5 | 7 | 10.5px |
| 3.39 | 3 | 10.2px |

---

## 决策流程

```
                              ┌──────────────────┐
                              │  新 CAROUSEL 条目  │
                              └────────┬─────────┘
                                       │
                                       ▼
                     ┌──────────────────────────────────┐
                     │ 内容类型是 seq-clustered-svg 吗？  │
                     └────────────────┬─────────────────┘
                                      │
                    ┌─────────────────┴─────────────────┐
                    ▼                                    ▼
           ┌──────────────────┐            ┌─────────────────────────┐
           │ 是 seq-clustered  │            │ 其他类型(svg/wave-svg 等) │
           └────────┬─────────┘            └────────────┬────────────┘
                    │                                    │
                    ▼                                    ▼
     ┌──────────────────────────────┐    ┌─────────────────────────────┐
     │ 走通用规则(见下方)             │    │ 用现有 handler 的默认逻辑    │
     │ strokeWidth: sC.strokeWidth  │    │ (通常有 renderStrokeWidth   │
     │               ?? sw          │    │  自动补偿)                   │
     └──────────────┬───────────────┘    └─────────────────────────────┘
                    │
                    ▼
     ┌──────────────────────────────────────────┐
     │ fitScale 是偏小(≤0.5) 还是偏大(≥1.5)？    │
     └──────────────────┬───────────────────────┘
            ┌───────────┴───────────┐
            ▼                        ▼
   ┌──────────────┐        ┌──────────────────┐
   │ fitScale 小   │        │  fitScale 大      │
   │ (放大坐标系)   │        │  (缩小坐标系)      │
   └──────┬───────┘        └────────┬─────────┘
          │                         │
          ▼                         ▼
  ┌──────────────────┐    ┌──────────────────┐
  │ 设 strokeWidth: 1│    │ 不设 strokeWidth  │
  │ 屏幕 ≈ fitScale px│   │ 走 sw 自动补偿    │
  │ (REFERENCE_PATHS │    │ 屏幕 ≈ 10px      │
  │  屏幕 0.27px)     │    │                 │
  │                  │    │ (SVG_LINEART_13  │
  │ 如需更粗 → 反算   │    │  默认 3px 合适)   │
  └──────────────────┘    └──────────────────┘
```

### 通用规则

| fitScale 范围 | 特征 | strokeWidth 设置 | 原因 |
|-------------|------|-----------------|------|
| `≤ 0.5` | 坐标系大(2000×2000)，缩小显示 | 显式设 `1` 或 `3` | `sw` 可达 37~100，屏幕 10px 太粗 |
| `0.5 ~ 1.5` | 中等缩放 | 不设，走 `sw` | 自动补偿到 ~10px |
| `≥ 1.5` | 坐标系小(100×200)，放大显示 | 显式设 `1` | `sw` 约 3~7，配合放大保持精细 |

### 显式 vs 默认对照

| 设置方式 | 效果 | 适用场景 |
|---------|------|---------|
| 不设 `strokeWidth` | 走 `sw`，屏幕 ≈10px | fitScale 中等，希望统一粗细 |
| 设 `strokeWidth: N` | 屏幕 = N × fitScale | 需要特定粗细时反算 |

**反算公式**：`strokeWidth = 期望屏幕像素 / fitScale`

---

## 现状一览

| 条目 | 数据源 | fitScale | strokeWidth | 屏幕像素 | 理由 |
|------|--------|----------|------------|---------|------|
| 0 (svg) | REFERENCE_PATHS | 0.27 | 3 | 0.81 | 精细线稿，细线合适 |
| 3 (svg) | SVG_LINEART_13 | 3.39 | 1 | 3.39 | 小图放大，细线精细 |
| 4 (seq) | REFERENCE_PATHS | 0.27 | 1 | 0.27 | 聚类分组，多路径同时可见需细线 |
| 9 (svg) | PAGE0_PATHS | ~0.5 | 3 | ~1.5 | 中等线稿 |
| 10 (seq) | LINEART_16 | 0.27 | 不设→sw≈37 | 10 | 聚类分组，配合颜色可接受 |
| 11 (seq) | SVG_LINEART_13 | 3.39 | 1 | 3.39 | 小图放大，细线精细 |

---

## 常见错误

### 1. 颜色浅=strokeWidth 细

**现象**：LINEART_16 颜色看起来"浅"。

**误判**：删除 `lineart16ColorMap` 改用纯黑。  
**实际**：strokeWidth 太细（3→1），屏幕 0.27px 导致颜色不可见。恢复颜色 + 合适 strokeWidth 即可。

### 2. 统一绝对值

**现象**：所有 seq-clustered 条目统一 `strokeWidth: 1`。

**误判**：认为绝对值一致则视觉一致。  
**实际**：fitScale 0.27 vs 3.39，屏幕差 12.5 倍。

### 3. 用 sw 解决所有问题

**现象**：所有条目去掉显式 strokeWidth，全走 `sw`。

**误判**：10px 屏幕对所有内容都合适。  
**实际**：10px 在 640px 槽位中较粗；精细线稿（REFERENCE_PATHS、LINEART_16）需更细（1~3px）。

### 4. 修改 strokeWidth 前不查 fitScale

**现象**：直接改数字，反复调试。

**正确做法**：先查目标条目的 fitScale → 用反算公式 → 一次性设对。

---

## 复现保证

要确保粗细可复现：

1. **所有 seq-clustered-svg handler 的 strokeWidth 逻辑固定**：
   ```ts
   strokeWidth: sC.strokeWidth ?? sw
   ```
   不依赖全局变量或魔法数字（除 `STROKE_PX = 10`）。

2. **CAROUSEL 条目明确记录显式值**：
   - 设了 `strokeWidth` → 有注释说明原因
   - 不设 → 走 `sw`，已知屏幕 ≈10px

3. **fitScale 可重现**：
   - 由 `computeBBox(subs)` + 槽位尺寸 + 0.85 系数决定
   - 相同数据源 → 相同 fitScale → 相同屏幕粗细

4. **修改流程**：
   ```
   确定目标条目 → 查 fitScale（看同类条目参考值）
   → 是否需要非标准粗细？→ 反算 strokeWidth → 写入条目
   ```

