# UI 风格集（UIStyleHub）

静态 CSS 卡片样式展示，14 种不同视觉风格，适合作为视频中 UI 元素的样式参考库或风格选择器。

## 核心设计

所有样式用纯 CSS 实现，无动画/时序依赖。每个卡片 190px 高，4 列网格布局。

## 文件结构

```
src/
├── UIStyleHub.tsx    # 主组件，纯展示
├── UIStyleHub.css    # 14 种卡片样式
└── Root.tsx          # 注册 Composition
```

依赖：`@remotion/google-fonts/Montserrat`

## 完整源码

### `UIStyleHub.tsx`

```tsx
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import './UIStyleHub.css';

const { fontFamily } = loadFont();

export const UIStyleHub: React.FC = () => {
    return (
        <AbsoluteFill className="container-root" style={{ fontFamily }}>
            <h1 className="title-h1">UI STYLE HUB</h1>

            <div className="grid-layout">
                {/* 1. 新拟态 */}
                <div className="card-inner style-neumorphism">
                    <h3>新拟态</h3>
                    <p>内凹点击反馈状态</p>
                </div>

                {/* 2. 现代极简 */}
                <div className="card-inner style-modern">
                    <h3>现代极简</h3>
                    <p>悬浮阴影展示</p>
                </div>

                {/* 3. 极简线框 */}
                <div className="card-inner style-wireframe">
                    <h3>极简线框</h3>
                    <p>粗边框结构美学</p>
                </div>

                {/* 4. 经典毛玻璃 */}
                <div className="card-inner style-classic-glass">
                    <h3>经典毛玻璃</h3>
                    <p>10px背景模糊效果</p>
                </div>

                {/* 5. 侧边强调 */}
                <div className="card-inner style-accent">
                    <h3>侧边强调</h3>
                    <p>视觉锚点引导</p>
                </div>

                {/* 6. 玻璃拟态 */}
                <div className="glass-wrap">
                    <div className="card-inner style-vibrant-glass">
                        <h3>玻璃拟态</h3>
                        <p>幻彩叠加效果</p>
                    </div>
                </div>

                {/* 7. 拟物化 (经典) */}
                <div className="card-inner style-skeuo-classic">
                    <h3>经典拟物</h3>
                    <p>暗黑金属质感</p>
                </div>

                {/* 8. 波普复古 */}
                <div className="card-inner style-pop-retro">
                    <h3>波普复古</h3>
                    <p>硬影偏移状态</p>
                </div>

                {/* 9. 3D 粘土 */}
                <div className="perspective-wrap">
                    <div className="card-inner style-3d-clay">
                        <h3>3D 粘土</h3>
                        <p>自动旋转浮动动画</p>
                    </div>
                </div>

                {/* 10. 酸性设计 */}
                <div className="card-inner style-acid">
                    <h3>酸性设计</h3>
                    <p>斜体扭曲与荧光色</p>
                </div>

                {/* 11. 墨色岩层 */}
                <div className="card-inner rock-card">
                    <div className="card-icon">⛰️</div>
                    <h3>墨色岩层</h3>
                    <p>深邃岩质 · 顶层微光复刻</p>
                </div>

                {/* 12. 琥珀 */}
                <div className="card-inner amber-card">
                    <div className="card-icon">🍂</div>
                    <h3>琥珀</h3>
                    <p>温暖通透 · 金色半透明复刻</p>
                </div>

                {/* 13. 粘土拟态 */}
                <div className="card-inner clay-card">
                    <div className="card-icon">🏺</div>
                    <h3>粘土拟态</h3>
                    <p>柔软厚实 · 14px底厚复刻</p>
                </div>

                {/* 14. 拟物化 */}
                <div className="card-inner skeuo-card">
                    <div className="card-icon">🎛️</div>
                    <h3>拟物化</h3>
                    <p>光影内嵌 · 现实纹理复刻</p>
                </div>
            </div>
        </AbsoluteFill>
    );
};
```

### `UIStyleHub.css`

完整样式见 `src/UIStyleHub.css`（200 行），包含 14 种卡片样式的 CSS。

## 14 种样式速查

| # | 名称 | CSS 类 | 核心特征 |
|---|------|--------|---------|
| 1 | 新拟态 | `style-neumorphism` | 内阴影，`inset box-shadow` |
| 2 | 现代极简 | `style-modern` | 白色卡片 + 大阴影悬浮 |
| 3 | 极简线框 | `style-wireframe` | `border: 2px solid #000`，无圆角 |
| 4 | 经典毛玻璃 | `style-classic-glass` | `backdrop-filter: blur(10px)` |
| 5 | 侧边强调 | `style-accent` | `border-left: 12px solid #4facfe` |
| 6 | 玻璃拟态 | `style-vibrant-glass` | 幻彩渐变背景 + blur 叠加 |
| 7 | 经典拟物 | `style-skeuo-classic` | 深色渐变 + 内发光，金属质感 |
| 8 | 波普复古 | `style-pop-retro` | 黄色底 + 黑色硬影偏移 14px |
| 9 | 3D 粘土 | `style-3d-clay` | 多向光影 + CSS `rotateX/Y` 动画 |
| 10 | 酸性设计 | `style-acid` | `#ccff00` 荧光绿 + skew 斜体 |
| 11 | 墨色岩层 | `rock-card` | 深色渐变 + 顶部微光，岩石纹理 |
| 12 | 琥珀 | `amber-card` | 金色半透明 + blur，温暖光泽 |
| 13 | 粘土拟态 | `clay-card` | 暖色底 + 底部 14px 实色阴影 |
| 14 | 拟物化 | `skeuo-card` | 内嵌光影 + 金属边框 |

## 如何在视频中使用

在 `Root.tsx` 注册：

```tsx
import { UIStyleHub } from './UIStyleHub';

<Composition id="UIStyleHub" component={UIStyleHub} durationInFrames={300} fps={30} width={1920} height={1080} />
```

### 嵌入其他合成

```tsx
import './UIStyleHub.css';

<div className="card-inner style-modern">
  <h3>标题</h3>
  <p>描述文字</p>
</div>
```

## 如何新增样式

在 `UIStyleHub.css` 追加一个新类，然后到 `UIStyleHub.tsx` 的 `<div className="grid-layout">` 中加一个卡片：

```css
.style-mynew {
    background: ...;
    border-radius: ...;
    box-shadow: ...;
    color: ...;
}
```

```tsx
<div className="card-inner style-mynew">
    <h3>新样式名称</h3>
    <p>描述</p>
</div>
```
