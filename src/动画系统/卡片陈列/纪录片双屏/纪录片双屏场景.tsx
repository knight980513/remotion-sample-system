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

export const DocumentaryDualScene: React.FC = () => {
    const frame = useCurrentFrame();

    const introProgress = interpolate(frame, [0, 45], [0, 1], {easing: Easing.out(Easing.quad), extrapolateRight: 'clamp'});

    return (
        <AbsoluteFill style={{backgroundColor: 'transparent'}}>
            <div style={{
                position: 'absolute', left: 0, top: 0, width: '55%', height: '100%',
                opacity: introProgress,
                transform: `translateX(${interpolate(frame, [0, 120], [0, -40])}px)`,
                maskImage: 'linear-gradient(to right, black 30%, transparent 85%)',
                WebkitMaskImage: 'linear-gradient(to right, black 30%, transparent 85%)',
            }}>
                <div style={{width: '100%', height: '100%', backgroundColor: '#8a9ba8'}} />
            </div>

            <div style={{position: 'absolute', right: '4%', top: '9%', width: '46%', height: '82%', perspective: '1200px'}}>
                <div style={{
                    width: '100%', height: '100%', backgroundColor: '#F5F2E9',
                    padding: '50px 55px', boxSizing: 'border-box',
                    mixBlendMode: 'multiply',
                    opacity: interpolate(frame, [15, 120], [0, 0.7], {extrapolateRight: 'clamp'}),
                    filter: 'blur(1.5px)',
                    maskImage: 'radial-gradient(circle, black 70%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(circle, black 70%, transparent 100%)',
                    transformStyle: 'preserve-3d',
                    transformOrigin: 'right center',
                    transform: `
                        perspective(1200px)
                        translateX(${interpolate(frame, [0, 120], [100, 0])}px)
                        rotateY(${interpolate(frame, [0, 120], [-22, -18])}deg)
                        translateZ(${interpolate(frame, [0, 120], [60, 40])}px)
                    `,
                    display: 'flex', flexDirection: 'column'
                }}>
                    <div style={{height: 180, borderBottom: '1px solid #ddd', marginBottom: 30, display: 'flex', alignItems: 'flex-end', gap: 12, paddingBottom: 12}}>
                        {[60, 100, 80, 140, 110].map((h, i) => {
                            const barGrow = interpolate(frame, [40 + i * 5, 70 + i * 5], [0, h], {extrapolateRight: 'clamp'});
                            return (<div key={i} style={{flex: 1, backgroundColor: '#333', height: barGrow}} />);
                        })}
                    </div>

                    <div style={{position: 'relative', zIndex: 2}}>
                        <div style={{fontSize: 36, fontWeight: 'bold', lineHeight: 1.4, color: '#000', fontFamily: 'serif'}}>
                            由于财阀的激进扩张以及金融监管的宽松，三十大财阀的负债权益比率高达 500%。
                        </div>
                        <div style={{position: 'absolute', bottom: 5, left: 0, height: 28, backgroundColor: '#ffeb3b', zIndex: -1, width: interpolate(frame, [80, 110], [0, 100], {extrapolateRight: 'clamp'}) + '%', mixBlendMode: 'multiply'}} />
                    </div>

                    <div style={{marginTop: 30, fontSize: 20, lineHeight: 1.6, color: '#444', fontFamily: 'serif', fontStyle: 'italic', opacity: 0.8}}>
                        <p>As a result of the chaebols' aggressive expansion and lax financial supervision, the debt/equity ratio was 500 percent.</p>
                        <p style={{fontSize: 15, marginTop: 12}}>* Source: Financial Supervisory Service Report 1997</p>
                    </div>
                </div>
            </div>

            {/* 音效：纪录片纸卡从右侧整体滑入定场 */}
            <音效 文件="01转场/whoosh-02.wav" 帧={0} 音量={0.25} />
            {/* 音效：黄色荧光笔高亮从左向右划过标题重点句 */}
            <音效 文件="01转场/whoosh-03.wav" 帧={80} 音量={0.25} />
        </AbsoluteFill>
    );
};
