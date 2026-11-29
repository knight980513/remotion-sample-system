import React from 'react';
import {
    AbsoluteFill,
    interpolate,
    useCurrentFrame,
    useVideoConfig,
    Easing,
} from 'remotion';

export const CinematicCard: React.FC = () => {
    const frame = useCurrentFrame();
    const {durationInFrames} = useVideoConfig();

    const rotateY = interpolate(frame, [0, durationInFrames], [42, 36], {easing: Easing.bezier(0.33, 0, 0.67, 1)});
    const translateX = interpolate(frame, [0, durationInFrames], [20, -20]);
    const translateZ = interpolate(frame, [0, durationInFrames], [100, 140]);
    const rotateX = interpolate(frame, [0, durationInFrames], [6, 4]);

    return (
        <AbsoluteFill>
            <AbsoluteFill style={{background: 'rgba(255,255,255,0.06)'}} />
            <AbsoluteFill style={{background: 'repeating-linear-gradient(90deg, transparent, transparent 30px, rgba(255,255,255,0.03) 30px, rgba(255,255,255,0.03) 31px)'}} />
            <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 35%, transparent 75%, rgba(0,0,0,0.03) 100%)'}} />
            <AbsoluteFill style={{border: '1px solid rgba(255,255,255,0.04)', pointerEvents: 'none'}} />

            <div style={{width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', perspective: '1000px'}}>
                <div style={{
                    width: 750,
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    padding: '45px 50px',
                    borderRadius: 20,
                    display: 'flex',
                    gap: 35,
                    boxShadow: '0 30px 80px rgba(0,0,0,0.25)',
                    transformStyle: 'preserve-3d',
                    transformOrigin: 'right center',
                    transform: `rotateY(${rotateY}deg) rotateX(${rotateX}deg) translateZ(${translateZ}px) translateX(${translateX}px)`,
                }}>
                    <div style={{width: 80, height: 80, backgroundColor: '#fb7299', borderRadius: '50%', flexShrink: 0}} />
                    <div style={{flex: 1}}>
                        <div style={{fontSize: 24, fontWeight: 'bold', color: '#61666d', marginBottom: 15}}>
                            科技评论员_Official
                        </div>
                        <div style={{fontSize: 36, lineHeight: 1.4, color: '#18191c', fontWeight: 600, letterSpacing: '1px'}}>
                            到500，就可以应用在航空上了，厉害
                        </div>
                    </div>
                </div>
            </div>
        </AbsoluteFill>
    );
};
