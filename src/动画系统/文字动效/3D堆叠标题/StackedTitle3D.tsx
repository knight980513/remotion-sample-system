import React from 'react';
import {
    AbsoluteFill,
    Audio,
    Sequence,
    staticFile,
    interpolate,
    useCurrentFrame,
    useVideoConfig,
    spring,
    random,
} from 'remotion';

// 音效辅助组件：按全局帧号触发一次音效，不参与画面布局
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
    <Sequence from={帧} durationInFrames={90} layout="none">
        <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
    </Sequence>
);

const MoneyParticle: React.FC<{ seed: number }> = ({ seed }) => {
    const frame = useCurrentFrame();
    const initialX = random(seed) * 1920;
    const fallSpeed = random(seed + 1) * 6 + 4;
    const y = ((frame * fallSpeed) + random(seed + 2) * 1080) % 1200 - 100;
    const rotateX = frame * (random(seed + 3) * 4 - 2);
    const rotateY = frame * (random(seed + 4) * 6 - 3);
    const rotateZ = frame * (random(seed + 5) * 8 - 4);
    const z = random(seed + 6) * 400 - 200;

    return (
        <div
            style={{
                position: 'absolute',
                left: initialX,
                top: y,
                width: 100,
                height: 60,
                opacity: 0.75,
                backgroundColor: '#4a7a3a',
                borderRadius: 4,
                border: '2px solid #6a9a5a',
                transformStyle: 'preserve-3d',
                transform: `translateZ(${z}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`,
                pointerEvents: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24, fontWeight: 'bold', color: '#c8e8b8',
            }}
        >
            $
        </div>
    );
};

export const StackedTitle3D: React.FC = () => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const cameraZ = interpolate(frame, [0, 25, 80, 150], [0, 0, 300, 450], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const cameraY = interpolate(frame, [0, 25, 80, 150], [0, 0, -50, -80], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const cameraRotateX = interpolate(frame, [0, 150], [12, 8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

    const t1Progress = interpolate(frame, [25, 65], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const easeT1 = Math.pow(t1Progress, 2);
    const text1Z = interpolate(easeT1, [0, 1], [100, -800]);
    const text1Y = interpolate(easeT1, [0, 1], [-50, -400]);
    const text1X = interpolate(easeT1, [0, 1], [0, -300]);
    const text1Opacity = interpolate(easeT1, [0, 0.7, 1], [1, 0.7, 0]);
    const text1Blur = interpolate(frame, [25, 45, 65], [0, 8, 0], { extrapolateRight: 'clamp' });

    const text2Spring = spring({ frame: frame - 35, fps, config: { stiffness: 45, damping: 11, mass: 1.2 } });
    const text2Z = interpolate(text2Spring, [0, 1], [-2500, 120]);
    const text2Y = interpolate(text2Spring, [0, 1], [0, 50]);
    const text2Opacity = interpolate(text2Spring, [0, 0.25], [0, 1]);
    const text2Blur = interpolate(text2Spring, [0, 0.7, 1], [15, 6, 0]);

    return (
        <AbsoluteFill style={{ backgroundColor: '#0f051d', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 50%, transparent 20%, rgba(0,0,0,0.8) 100%)', zIndex: 10, pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', width: 1400, height: 1400, borderRadius: '50%', backgroundColor: '#3b125c', opacity: 0.35, left: '50%', top: '50%', transform: 'translate(-50%, -50%)', filter: 'blur(120px)', pointerEvents: 'none' }} />

            <div style={{ width: '100%', height: '100%', perspective: '1200px' }}>
                <div style={{ width: '100%', height: '100%', transformStyle: 'preserve-3d', transform: `rotateX(${cameraRotateX}deg) translateY(${cameraY}px) translateZ(${cameraZ}px)` }}>
                    {Array.from({ length: 30 }).map((_, i) => (<MoneyParticle key={i} seed={i + 10} />))}

                    <div style={{ position: 'absolute', left: '50%', top: '40%', width: 1200, marginLeft: -600, textAlign: 'center', transformStyle: 'preserve-3d', transform: `translate3d(${text1X}px, ${text1Y}px, ${text1Z}px) rotateX(-5deg)`, opacity: text1Opacity, filter: `blur(${text1Blur}px)`, zIndex: 5 }}>
                        <div style={{ fontSize: 100, fontWeight: 900, fontStyle: 'italic', fontFamily: '"Impact", "Arial Black", sans-serif', letterSpacing: '0.05em', background: 'linear-gradient(180deg, #ffffff 40%, #a89bb8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 15px 25px rgba(0,0,0,0.8))', WebkitTextStroke: '2px rgba(255,255,255,0.4)' }}>
                            游戏产业背后
                        </div>
                    </div>

                    <div style={{ position: 'absolute', left: '50%', top: '42%', width: 1200, marginLeft: -600, textAlign: 'center', transformStyle: 'preserve-3d', transform: `translate3d(0, ${text2Y}px, ${text2Z}px) rotateX(-8deg)`, opacity: text2Opacity, filter: `blur(${text2Blur}px)`, zIndex: 6 }}>
                        <div style={{ fontSize: 140, fontWeight: 900, fontStyle: 'italic', fontFamily: '"Impact", "Arial Black", sans-serif', letterSpacing: '0.08em', background: 'linear-gradient(180deg, #fffae0 20%, #e5a900 65%, #945200 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', filter: 'drop-shadow(0 20px 35px rgba(0,0,0,0.95))', WebkitTextStroke: '3px rgba(255,250,220,0.5)' }}>
                            资本逻辑
                        </div>
                    </div>
                </div>
            </div>

            {/* 音效：片头首标题"游戏产业背后"重磅定场 */}
            <音效 文件="13低频/sub-01.wav" 帧={0} 音量={0.5} />
            {/* 音效：旧标题向景深飞离（重块推移） */}
            <音效 文件="01转场/whoosh-04.wav" 帧={25} 音量={0.3} />
            {/* 音效：新标题"资本逻辑"从景深飞抵砸定（spring 首次到达目标位） */}
            <音效 文件="02冲击/impact-02.wav" 帧={70} 音量={0.55} />
        </AbsoluteFill>
    );
};
