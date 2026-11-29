import React, { useMemo } from 'react';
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
import { noise2D } from '@remotion/noise';

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

type Card = {
    id: number;
    x: number;
    y: number;
    scale: number;
    rotate: number;
    hue: number;
};

const CARDS: Card[] = [
    { id: 0, x: -500,  y: -200,  scale: 1.0,  rotate: -2,  hue: 220 },
    { id: 1, x: 700,   y: 100,   scale: 0.9,  rotate: 4,   hue: 180 },
    { id: 2, x: -300,  y: 600,   scale: 1.1,  rotate: -5,  hue: 280 },
    { id: 3, x: 900,   y: -400,  scale: 0.85, rotate: 3,   hue: 340 },
    { id: 4, x: -800,  y: -600,  scale: 1.05, rotate: -3,  hue: 100 },
    { id: 5, x: 500,   y: 800,   scale: 0.95, rotate: 2,   hue: 40  },
];

export const FilmStripTransition: React.FC = () => {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const STAY = fps * 1.5;
    const TRANS = 15;
    const SEGMENT = STAY + TRANS;

    const camera = useMemo(() => {
        const totalSegments = CARDS.length - 1;
        const endFrame = totalSegments * SEGMENT;

        if (frame >= endFrame) {
            return { x: CARDS[CARDS.length - 1].x, y: CARDS[CARDS.length - 1].y, moving: false };
        }

        const seg = Math.floor(frame / SEGMENT);
        const local = frame % SEGMENT;
        const idx = Math.min(seg, totalSegments);
        const nxt = idx + 1;

        if (local < STAY) {
            return { x: CARDS[idx].x, y: CARDS[idx].y, moving: false };
        }

        const t = (local - STAY) / TRANS;
        const ease = Easing.bezier(0.17, 0.73, 0.27, 1.05)(t);
        return {
            x: interpolate(ease, [0, 1], [CARDS[idx].x, CARDS[nxt].x]),
            y: interpolate(ease, [0, 1], [CARDS[idx].y, CARDS[nxt].y]),
            moving: true,
        };
    }, [frame, fps]);

    const blur = camera.moving ? 8 : 0;

    return (
        <AbsoluteFill style={{ backgroundColor: '#1a1a1a', overflow: 'hidden' }}>
            <AbsoluteFill style={{
                background: 'radial-gradient(ellipse 80% 60% at 50% 50%, #2a2a2a 0%, #0d0d0d 60%, #000 100%)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
            }} />

            <div style={{
                position: 'absolute', inset: 0,
                transform: `translate(${-camera.x + 960}px, ${-camera.y + 540}px)`,
                filter: `blur(${blur}px)`,
                willChange: 'transform, filter',
            }}>
                {CARDS.map((card) => {
                    const jitterX = noise2D(`j-x-${card.id}`, frame * 0.02, card.id) * 3;
                    const jitterY = noise2D(`j-y-${card.id}`, card.id, frame * 0.02) * 3;

                    return (
                        <div key={card.id} style={{
                            position: 'absolute',
                            left: card.x,
                            top: card.y,
                            width: 480,
                            height: 340,
                            transform: `translate(-50%, -50%) rotate(${card.rotate}deg) scale(${card.scale})`,
                        }}>
                            <div style={{
                                position: 'absolute', inset: 0,
                                background: '#1f1f1f',
                                borderRadius: 24,
                                boxShadow: `20px 20px 60px #141414, -20px -20px 60px #2a2a2a`,
                                overflow: 'hidden',
                            }}>
                                <div style={{
                                    position: 'absolute', inset: 0,
                                    background: `linear-gradient(160deg, hsl(${card.hue}, 40%, 25%) 0%, hsl(${card.hue}, 30%, 12%) 100%)`,
                                    opacity: 0.5,
                                }} />
                                <div style={{
                                    position: 'absolute', inset: '2px',
                                    borderRadius: 22,
                                    background: '#1f1f1f',
                                    boxShadow: 'inset 2px 2px 4px #141414, inset -2px -2px 4px #2a2a2a',
                                }} />
                                <div style={{
                                    position: 'absolute', top: 30, left: 30,
                                    width: 100, height: 100,
                                    borderRadius: 16,
                                    background: `linear-gradient(135deg, hsl(${card.hue}, 50%, 35%), hsl(${card.hue}, 40%, 20%))`,
                                    boxShadow: '6px 6px 18px #141414, -6px -6px 18px #2a2a2a',
                                }} />
                                <div style={{
                                    position: 'absolute', top: 30, right: 30,
                                    color: 'rgba(255,255,255,0.15)',
                                    fontSize: 64, fontWeight: 'bold',
                                    fontFamily: 'monospace',
                                }}>
                                    {String(card.id + 1).padStart(2, '0')}
                                </div>
                                <div style={{
                                    position: 'absolute', bottom: 30, left: 30, right: 30,
                                    height: 10,
                                    borderRadius: 6,
                                    background: '#191919',
                                    boxShadow: 'inset 2px 2px 4px #141414, inset -1px -1px 3px #252525',
                                    overflow: 'hidden',
                                }}>
                                    <div style={{
                                        width: `${30 + noise2D('bar', frame * 0.004, card.id) * 50}%`,
                                        height: '100%',
                                        borderRadius: 6,
                                        background: `linear-gradient(90deg, hsl(${card.hue}, 60%, 45%), hsl(${card.hue + 20}, 50%, 35%))`,
                                    }} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* 音效：镜头第一次在胶片大卡片间推移切换（第90帧开始移动） */}
            <音效 文件="01转场/whoosh-02.wav" 帧={90} 音量={0.3} />
            {/* 音效：镜头第二次推移切换（关键节奏点） */}
            <音效 文件="01转场/whoosh-02.wav" 帧={195} 音量={0.3} />
        </AbsoluteFill>
    );
};
