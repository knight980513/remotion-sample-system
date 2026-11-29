import React from 'react';
import { AbsoluteFill } from 'remotion';
import { 本地字体 } from "../../../字体/本地字体";
import './UIStyleHub.css';

const fontFamily = 本地字体('Montserrat', 'fonts/Montserrat-Variable.ttf', { weight: '100 900' });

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
