import React from 'react';
import {
    AbsoluteFill,
    interpolate,
    useCurrentFrame,
    Easing,
    Audio,
    Sequence,
    staticFile,
} from 'remotion';

// 音效辅助组件：在指定全局帧播放音效库中的音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
    <Sequence from={帧} durationInFrames={90} layout="none">
        <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
    </Sequence>
);

const CARD_WIDTH = '45%';
const FADE_IN_DURATION = 30;

export const DocumentaryOverlay: React.FC = () => {
    const frame = useCurrentFrame();

    const slideIn = interpolate(frame, [0, FADE_IN_DURATION], [100, 0], {easing: Easing.out(Easing.quad), extrapolateRight: 'clamp'});
    const opacity = interpolate(frame, [0, FADE_IN_DURATION], [0, 1], {extrapolateRight: 'clamp'});

    return (
        <AbsoluteFill style={{backgroundColor: 'transparent'}}>
            <div style={{
                position: 'absolute', right: '5%', top: '15%', width: CARD_WIDTH, height: '70%',
                display: 'flex', flexDirection: 'column',
                opacity, transform: `translateX(${slideIn}px)`,
                backgroundColor: '#f4f1ea', borderRadius: 16, padding: '40px',
                color: '#1a1a1a', boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
            }}>
                <div style={{width: '100%', height: '200px', marginBottom: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid rgba(0,0,0,0.1)'}}>
                    <svg width="200" height="120" viewBox="0 0 200 120">
                        {[40, 70, 50, 90, 60].map((h, i) => (
                            <rect key={i} x={i * 35 + 10} y={120 - h} width="25"
                                height={interpolate(frame, [10 + i * 5, 30 + i * 5], [0, h], {extrapolateRight: 'clamp'})}
                                fill="#333"
                                opacity={interpolate(frame, [10 + i * 5, 30 + i * 5], [0, 1], {extrapolateRight: 'clamp'})}
                            />
                        ))}
                        <line x1="0" y1="120" x2="200" y2="120" stroke="#000" strokeWidth="2" />
                    </svg>
                </div>

                <div style={{
                    fontSize: '32px', fontWeight: 'bold', lineHeight: '1.3', marginBottom: '20px',
                    fontFamily: 'serif',
                    clipPath: `inset(0 ${interpolate(frame, [25, 50], [100, 0], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'})}% 0 0)`,
                }}>
                    由于财阀的激进扩张以及金融监管的宽松，三十大财阀的负债权益比率高达 500%。
                </div>

                <div style={{
                    fontSize: '18px', lineHeight: '1.6',
                    opacity: interpolate(frame, [50, 80], [0, 0.6], {extrapolateRight: 'clamp', extrapolateLeft: 'clamp'}),
                    fontFamily: 'serif', fontStyle: 'italic',
                }}>
                    As a result of the chaebols' aggressive expansion and lax financial supervision,
                    the debt/equity ratio of the thirty major chaebols was 500 percent.
                </div>

                <div style={{
                    position: 'absolute', left: 40, top: 285, height: '40px',
                    backgroundColor: '#ffeb3b', zIndex: -1, opacity: 0.4,
                    width: interpolate(frame, [40, 70], [0, 500], {extrapolateRight: 'clamp'}),
                }} />
            </div>

            {/* 音效：资料卡片从右侧快速滑入并减速落位 */}
            <音效 文件="01转场/whoosh-07.wav" 帧={0} 音量={0.3} />
            {/* 音效：黄色荧光笔标注从左向右划过重点句 */}
            <音效 文件="01转场/whoosh-03.wav" 帧={40} 音量={0.25} />
        </AbsoluteFill>
    );
};
