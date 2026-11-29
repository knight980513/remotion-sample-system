import React, { useMemo } from 'react';
import {
    AbsoluteFill,
    Audio,
    interpolate,
    Sequence,
    staticFile,
    useCurrentFrame,
    useVideoConfig,
    Easing,
} from 'remotion';
import { noise2D } from '@remotion/noise';

// 音效辅助组件：按全局帧对齐播放音效库素材
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
    <Sequence from={帧} durationInFrames={90} layout="none">
        <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
    </Sequence>
);

const WORLD_MAP = [
    { id: 1, x: 0,    y: 0,    scale: 1.0,  rotate: 0,   color: '#ff0080', label: '01' },
    { id: 2, x: 1200, y: 300,  scale: 0.85, rotate: 12,  color: '#0070f3', label: '02' },
    { id: 3, x: 400,  y: -900, scale: 1.1,  rotate: -8,  color: '#7928ca', label: '03' },
    { id: 4, x: -1000, y: 1300, scale: 0.85, rotate: -18, color: '#00dfd8', label: '04' },
    { id: 5, x: 300,  y: 1000, scale: 1.0,  rotate: 5,   color: '#f5a623', label: '05' },
];

const BackgroundBlobs: React.FC = () => {
    const frame = useCurrentFrame();
    return (
        <AbsoluteFill style={{ overflow: 'hidden', background: 'rgba(230, 235, 240, 0.7)' }}>
            <div style={{
                position: 'absolute', width: '80%', height: '80%',
                background: 'radial-gradient(circle, rgba(190, 205, 230, 0.4) 0%, transparent 70%)',
                left: `${20 + Math.sin(frame / 50) * 10}%`, top: `${10 + Math.cos(frame / 60) * 10}%`,
                opacity: 0.6, filter: 'blur(100px)'
            }} />
            <div style={{
                position: 'absolute', width: '70%', height: '70%',
                background: 'radial-gradient(circle, rgba(215, 225, 240, 0.4) 0%, transparent 70%)',
                right: `${10 + Math.cos(frame / 40) * 15}%`, bottom: `${10 + Math.sin(frame / 70) * 15}%`,
                opacity: 0.5, filter: 'blur(120px)'
            }} />
            <AbsoluteFill style={{ backdropFilter: 'blur(60px)', backgroundColor: 'rgba(255,255,255,0.1)' }} />
        </AbsoluteFill>
    );
};

export const GlassmorphismGallery: React.FC = () => {
    const frame = useCurrentFrame();
    const { width, height, fps } = useVideoConfig();

    const STAY_DURATION = fps * 1.5;
    const TRANSITION_DURATION = 15;

    const camera = useMemo(() => {
        const totalCycle = STAY_DURATION + TRANSITION_DURATION;
        const index = Math.floor(frame / totalCycle) % WORLD_MAP.length;
        const nextIndex = (index + 1) % WORLD_MAP.length;
        const progressInCycle = frame % totalCycle;
        const swishEasing = Easing.bezier(0.33, 1, 0.68, 1);

        const getVal = (prop: 'x' | 'y' | 'rotate' | 'scale') => {
            return interpolate(progressInCycle, [STAY_DURATION, STAY_DURATION + TRANSITION_DURATION], [WORLD_MAP[index][prop], WORLD_MAP[nextIndex][prop]], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: swishEasing });
        };

        return { x: getVal('x'), y: getVal('y'), rotate: getVal('rotate'), scale: getVal('scale'), isMoving: progressInCycle >= STAY_DURATION };
    }, [frame, STAY_DURATION, TRANSITION_DURATION, fps]);

    const jitterX = noise2D('cam-x', frame * 0.1, 0) * 4;
    const jitterY = noise2D('cam-y', 0, frame * 0.1) * 4;

    return (
        <AbsoluteFill style={{ backgroundColor: 'transparent', overflow: 'hidden' }}>
            <BackgroundBlobs />

            <div style={{ position: 'absolute', left: width / 2 + jitterX, top: height / 2 + jitterY }}>
                <div style={{ transform: `scale(${1 / camera.scale}) rotate(${-camera.rotate}deg)` }}>
                    <div style={{ transform: `translate(${-camera.x}px, ${-camera.y}px)`, filter: `blur(${camera.isMoving ? 10 : 0}px)` }}>
                        {WORLD_MAP.map((photo) => {
                            const jellyScale = 1 + Math.sin(frame * 0.05 + photo.id * 2) * 0.015;
                            return (
                                <div key={photo.id} style={{ position: 'absolute', left: photo.x, top: photo.y, width: width * 0.55, height: height * 0.55, transform: `translate(-50%, -50%) rotate(${photo.rotate}deg) scale(${jellyScale})` }}>
                                    <div style={{ position: 'absolute', top: '5%', left: '5%', width: '110%', height: '110%', background: `radial-gradient(circle at 50% 60%, ${photo.color}50 0%, transparent 70%)`, filter: 'blur(50px)', opacity: 0.7 }} />
                                    <div style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, background: 'linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.08) 100%)', backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)', borderRadius: '50px', border: '2px solid rgba(255, 255, 255, 0.4)', boxShadow: '0 30px 70px rgba(0,0,0,0.15), 0 0 0 1px rgba(255,255,255,0.1) inset, 0 8px 32px rgba(255,255,255,0.1) inset, -5px -5px 20px rgba(255,255,255,0.2) inset', overflow: 'hidden' }}>
                                        <div style={{ position: 'absolute', top: '-60%', left: '-40%', width: '180%', height: '180%', background: 'radial-gradient(circle at 25% 20%, rgba(255,255,255,0.4) 0%, transparent 45%)', pointerEvents: 'none' }} />
                                        <div style={{ position: 'absolute', bottom: '-20%', right: '-10%', width: '80%', height: '60%', background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.15) 0%, transparent 70%)', filter: 'blur(30px)', pointerEvents: 'none' }} />
                                    </div>
                                    <div style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.9)', fontSize: 150, fontWeight: 'bold', textShadow: '0 5px 15px rgba(0,0,0,0.15)' }}>{photo.label}</div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* 音效：镜头甩镜切换卡1→卡2（每60帧周期一次的15帧快速运镜，全片5次只取首/中/末） */}
            <音效 文件="01转场/whoosh-02.wav" 帧={45} 音量={0.28} />
            {/* 音效：镜头甩镜切换卡3→卡4（中段节奏点） */}
            <音效 文件="01转场/whoosh-02.wav" 帧={165} 音量={0.28} />
            {/* 音效：镜头甩镜切换卡5→回卡1（收尾切换） */}
            <音效 文件="01转场/whoosh-02.wav" 帧={285} 音量={0.28} />
        </AbsoluteFill>
    );
};
