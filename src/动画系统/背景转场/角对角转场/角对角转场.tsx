import React from 'react';
import {
    AbsoluteFill,
    interpolate,
    useCurrentFrame,
    useVideoConfig,
    Easing,
    Audio,
    Sequence,
    staticFile,
} from 'remotion';

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const CARD_WIDTH = 650;
const CARD_HEIGHT = 280;
const OFFSET_X = 680;
const OFFSET_Y = -320;
const TRANSITION_START = 45;
const TRANSITION_DURATION = 60;

export const CornerToCornerTransition: React.FC = () => {
    const frame = useCurrentFrame();

    const camX = interpolate(frame, [TRANSITION_START, TRANSITION_START + TRANSITION_DURATION], [0, -OFFSET_X], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.2, 1)});
    const camY = interpolate(frame, [TRANSITION_START, TRANSITION_START + TRANSITION_DURATION], [0, -OFFSET_Y], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.2, 1)});
    const camZ = interpolate(frame, [TRANSITION_START, TRANSITION_START + TRANSITION_DURATION / 2, TRANSITION_START + TRANSITION_DURATION], [0, -150, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

    const blur1 = interpolate(frame, [TRANSITION_START, TRANSITION_START + 20], [0, 15], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const opacity1 = interpolate(frame, [TRANSITION_START, TRANSITION_START + 20], [1, 0.2], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const blur2 = interpolate(frame, [TRANSITION_START + 40, TRANSITION_START + TRANSITION_DURATION], [15, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    const opacity2 = interpolate(frame, [TRANSITION_START + 40, TRANSITION_START + TRANSITION_DURATION], [0.2, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

    return (
        <AbsoluteFill>
            <AbsoluteFill style={{background: 'rgba(255,255,255,0.06)'}} />
            <AbsoluteFill style={{background: 'repeating-linear-gradient(90deg, transparent, transparent 30px, rgba(255,255,255,0.03) 30px, rgba(255,255,255,0.03) 31px)'}} />
            <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 35%, transparent 75%, rgba(0,0,0,0.03) 100%)'}} />
            <AbsoluteFill style={{border: '1px solid rgba(255,255,255,0.04)', pointerEvents: 'none'}} />

            <div style={{position: 'absolute', top: 60, left: 80, color: 'white', zIndex: 20, fontSize: 30, fontFamily: 'monospace', display: 'flex', alignItems: 'center', gap: 15}}>
                <div style={{width: 20, height: 20, backgroundColor: 'red', borderRadius: '50%', opacity: Math.sin(frame * 0.2) > 0 ? 1 : 0}} />
                REC
            </div>

            <div style={{width: '100%', height: '100%', perspective: '1200px', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                <div style={{transformStyle: 'preserve-3d', transform: `translate3d(${camX}px, ${camY}px, ${camZ}px)`, width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative'}}>
                    <div style={{position: 'absolute', width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: 'white', borderRadius: 16, padding: 40, boxShadow: '0 40px 100px rgba(0,0,0,0.6)', transformOrigin: 'right center', transform: 'rotateY(35deg) rotateX(5deg)', filter: `blur(${blur1}px)`, opacity: opacity1, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
                        <div style={{color: '#fb7299', fontSize: 20, fontWeight: 'bold', marginBottom: 15}}>COMMENT #01</div>
                        <div style={{fontSize: 32, fontWeight: 600, color: '#111', lineHeight: 1.3}}>
                            这是第一张卡片，左侧深埋在空间中，等待镜头移动。
                        </div>
                    </div>

                    <div style={{position: 'absolute', width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: 'white', borderRadius: 16, padding: 40, boxShadow: '0 40px 100px rgba(0,0,0,0.6)', transformOrigin: 'left center', transform: `translate3d(${OFFSET_X}px, ${OFFSET_Y}px, 0) rotateY(-35deg) rotateX(5deg)`, filter: `blur(${blur2}px)`, opacity: opacity2, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
                        <div style={{color: '#1890ff', fontSize: 20, fontWeight: 'bold', marginBottom: 15}}>COMMENT #02</div>
                        <div style={{fontSize: 32, fontWeight: 600, color: '#111', lineHeight: 1.3}}>
                            镜头已平移至右上方，现在左侧靠近屏幕。
                        </div>
                    </div>
                </div>
            </div>

            {/* 音效：镜头沿对角线向右上方推进（第45帧启动，持续60帧） */}
            <音效 文件="01转场/whoosh-05.wav" 帧={45} 音量={0.3} />
            {/* 音效：镜头到位，第二张卡片由虚化转清晰、落定 */}
            <音效 文件="02冲击/impact-01.wav" 帧={105} 音量={0.5} />
        </AbsoluteFill>
    );
};
