import React from 'react';
import {
    AbsoluteFill,
    interpolate,
    useCurrentFrame,
    useVideoConfig,
    Easing,
} from 'remotion';

const CommentCard: React.FC<{
    user: string;
    text: string;
    z: number;
    yOffset: number;
    xOffset: number;
    avatarColor: string;
}> = ({user, text, z, yOffset, xOffset, avatarColor}) => {
    const blur = Math.abs(z) / 40;
    const opacity = interpolate(z, [-500, 0, 500], [0.4, 1, 0.4]);

    return (
        <div style={{
            position: 'absolute',
            width: 680,
            padding: '32px 36px',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderRadius: 12,
            display: 'flex',
            gap: 20,
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            left: '50%',
            top: '50%',
            transform: `translate(-50%, -50%) translate3d(${xOffset}px, ${yOffset}px, ${z}px)`,
            filter: `blur(${blur}px)`,
            opacity,
        }}>
            <div style={{width: 60, height: 60, borderRadius: '50%', backgroundColor: avatarColor, flexShrink: 0, marginTop: 4}} />
            <div>
                <div style={{fontWeight: 'bold', color: '#666', fontSize: 22, marginBottom: 10}}>{user}</div>
                <div style={{color: '#111', fontSize: 28, lineHeight: 1.4, fontWeight: 500}}>{text}</div>
            </div>
        </div>
    );
};

export const CinematicScene: React.FC = () => {
    const frame = useCurrentFrame();
    const {durationInFrames} = useVideoConfig();

    const camX = interpolate(frame, [0, durationInFrames], [150, -150], {easing: Easing.bezier(0.33, 0, 0.67, 1)});
    const camRotY = interpolate(frame, [0, durationInFrames], [-25, -15]);
    const camRotX = interpolate(frame, [0, durationInFrames], [5, 2]);

    return (
        <AbsoluteFill style={{backgroundColor: '#0a0a0a'}}>
            <AbsoluteFill style={{background: 'radial-gradient(circle, #1a1a1a 0%, #000 100%)', opacity: 0.8}} />

            <div style={{width: '100%', height: '100%', perspective: '1200px', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
                <div style={{transformStyle: 'preserve-3d', transform: `rotateX(${camRotX}deg) rotateY(${camRotY}deg) translateX(${camX}px)`, width: '100%', height: '100%', position: 'relative'}}>
                    <CommentCard user="学术小王" text="这组数据太强了，继续加油！" z={-400} xOffset={-100} yOffset={-200} avatarColor="#ddd" />
                    <CommentCard user="科技评论员" text="能量密度提升10倍，可以应用在航空上了" z={0} xOffset={0} yOffset={0} avatarColor="#fb7299" />
                    <CommentCard user="实验室观察员" text="正在记录实验数据：活性离子消耗降低90%。" z={400} xOffset={150} yOffset={250} avatarColor="#1890ff" />
                </div>
            </div>

            <AbsoluteFill style={{background: 'radial-gradient(circle, transparent 20%, rgba(0,0,0,0.6) 100%)', pointerEvents: 'none'}} />
        </AbsoluteFill>
    );
};
