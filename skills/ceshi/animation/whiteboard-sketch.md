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
