import React from 'react';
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

const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
	<Sequence from={帧} durationInFrames={90} layout="none">
		<Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
	</Sequence>
);

const CursorSVG = () => (
	<svg width="55" height="55" viewBox="0 0 32 32" fill="none">
		<path d="M8 4V24.5858L12.2929 20.2929L13.7071 18.8787L15.1213 20.2929L19.4142 24.5858L22 22L17.7071 17.7071L16.2929 16.2929L17.7071 14.8787L22 10.5858L8 4Z" fill="white" stroke="black" strokeWidth="2.5" />
	</svg>
);

export const SearchScene: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
    const s = width / 1920;
    const logicalW = 1920;
	const logicalH = 1080;

	const flyInEnd = 40;
	const typingStart = 55;
	const typingEnd = 95;
	const mouseStart = 105;
	const mouseEnd = 135;
	const clickFrame = 138;
	const collapseStart = 145;

	const camZ = interpolate(frame, [0, flyInEnd], [-3000, 0], {
		easing: Easing.bezier(0.13, 0.72, 0.31, 1),
		extrapolateRight: 'clamp',
	});
	const camRY = interpolate(frame, [0, flyInEnd], [55, 18], {extrapolateRight: 'clamp'});
	const camRX = interpolate(frame, [0, flyInEnd], [30, 12], {extrapolateRight: 'clamp'});

	const fullText = '618显示器';
	const textLen = Math.floor(interpolate(frame, [typingStart, typingEnd], [0, fullText.length], {
		extrapolateRight: 'clamp',
	}));
	const currentText = fullText.substring(0, textLen);

	const mouseX = interpolate(frame, [mouseStart, mouseEnd], [logicalW * 0.6, 1590], {
		easing: Easing.bezier(0.4, 0, 0.2, 1),
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const mouseY = interpolate(frame, [mouseStart, mouseEnd], [logicalH * 1.1, 572], {
		easing: Easing.bezier(0.4, 0, 0.2, 1),
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	const collapseProgress = interpolate(frame, [collapseStart, collapseStart + 18], [0, 1], {
		easing: Easing.bezier(0.7, 0, 0.3, 1),
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<AbsoluteFill style={{backgroundColor: '#1a3a2a'}}>
			<div style={{
				position: 'absolute',
				inset: 0,
				background: 'radial-gradient(circle at 50% 50%, #2d5a3e 0%, #0f2018 100%)',
			}} />
			<div style={{
				position: 'absolute',
				inset: 0,
				background: '#000',
				opacity: interpolate(collapseProgress, [0.5, 1], [0, 1]),
				zIndex: 2000,
			}} />
			<div style={{
				width: '100%',
				height: '100%',
				display: 'flex',
				justifyContent: 'center',
				alignItems: 'center',
				transform: `scaleY(${interpolate(collapseProgress, [0, 0.7, 1], [1, 0.002, 0])}) scale(${interpolate(collapseProgress, [0, 0.6], [1, 1.05], {extrapolateRight: 'clamp'})})`,
				overflow: 'hidden',
			}}>
                <div style={{
                    transform: `scale(${s})`,
                    width: logicalW,
                    height: logicalH,
                    flexShrink: 0,
                    transformOrigin: 'center center',
                    overflow: 'hidden',
                }}>
				<div style={{
					width: '100%',
					height: '100%',
					perspective: '2000px',
				}}>
					<div style={{
						width: '100%',
						height: '100%',
						transform: `translateZ(${camZ}px) rotateY(${camRY}deg) rotateX(${camRX}deg)`,
						transformStyle: 'preserve-3d',
						position: 'relative',
					}}>
						<div style={{
							position: 'absolute',
							left: '50%',
							top: '50%',
							width: 1700,
							height: 920,
							marginLeft: -850,
							marginTop: -460,
							background: '#f5f7fa',
							borderRadius: 32,
							boxShadow: '0 60px 150px rgba(0,0,0,0.4)',
							overflow: 'hidden',
							display: 'flex',
							flexDirection: 'column',
							border: '1px solid rgba(255,255,255,0.15)',
						}}>
							<div style={{
								height: 64,
								background: '#eef1f5',
								borderBottom: '1px solid #dce0e6',
								display: 'flex',
								alignItems: 'center',
								padding: '0 28px',
								gap: 10,
							}}>
								<div style={{width: 14, height: 14, borderRadius: '50%', background: '#ff5f56'}} />
								<div style={{width: 14, height: 14, borderRadius: '50%', background: '#ffbd2e'}} />
								<div style={{width: 14, height: 14, borderRadius: '50%', background: '#27c93f'}} />
								<div style={{marginLeft: 30, width: 280, height: 28, background: '#dce0e6', borderRadius: 14}} />
								<div style={{marginLeft: 'auto', display: 'flex', gap: 20}}>
									{[...Array(4)].map((_, i) => (
										<div key={i} style={{width: 22, height: 22, borderRadius: 6, background: '#dce0e6'}} />
									))}
								</div>
							</div>
							<div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '40px 80px'}}>
								<div style={{
									width: '100%',
									maxWidth: 1500,
									height: 160,
									background: '#ffffff',
									border: '3px solid #c5cdd8',
									borderRadius: 80,
									display: 'flex',
									alignItems: 'center',
									padding: '0 10px 0 50px',
									boxShadow: '0 15px 40px rgba(0,0,0,0.06)',
								}}>
									<svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#8895a7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
										<circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
									</svg>
									<div style={{flex: 1, marginLeft: 30, fontSize: 56, color: '#222', fontWeight: 500, letterSpacing: 2}}>
										{currentText}
										{frame > typingStart && frame < mouseStart && frame % 16 < 8 && (
											<span style={{borderLeft: '5px solid #3b82f6', marginLeft: 6}} />
										)}
									</div>
									<svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="#8895a7" strokeWidth="2" style={{marginRight: 28}}>
										<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
									</svg>
									<div style={{
										height: 140,
										width: 260,
										background: frame >= clickFrame && frame < collapseStart
											? 'linear-gradient(135deg, #b8bdc2 0%, #9ea3a8 100%)'
											: 'linear-gradient(135deg, #d0d4d9 0%, #b0b5ba 100%)',
										color: '#2c2c2e',
										borderTopRightRadius: 70,
										borderBottomRightRadius: 70,
										borderTopLeftRadius: 10,
										borderBottomLeftRadius: 10,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										fontSize: 42,
										fontWeight: 700,
										transform: frame >= clickFrame && frame < collapseStart ? 'scale(0.95)' : 'scale(1)',
										letterSpacing: 4,
										boxShadow: frame >= clickFrame && frame < collapseStart
											? 'inset 0 3px 8px rgba(0,0,0,0.2)'
											: '0 4px 12px rgba(0,0,0,0.15), inset 0 1px 0 rgba(255,255,255,0.5)',
									}}>
										搜索
									</div>
								</div>
								<div style={{
									display: 'flex',
									gap: 16,
									marginTop: 35,
									alignSelf: 'flex-start',
									marginLeft: 40,
								}}>
									{[{label: '618大促', active: true}, {label: '显示器', active: false}, {label: '4K高清', active: false}].map((tag) => (
										<div key={tag.label} style={{
											padding: '10px 28px',
											borderRadius: 30,
											background: tag.active ? '#b0b5ba' : '#eef1f5',
											color: tag.active ? 'white' : '#666',
											fontSize: 26,
											fontWeight: tag.active ? 600 : 400,
										}}>{tag.label}</div>
									))}
								</div>
							</div>
						</div>

						<div style={{
							position: 'absolute',
							left: mouseX,
							top: mouseY,
							zIndex: 100,
							transform: `scale(${frame >= clickFrame ? 0.8 : 1})`,
							opacity: interpolate(frame, [collapseStart, collapseStart + 5], [1, 0]),
						}}>
							<CursorSVG />
						</div>
					</div>
				</div>
                </div>
			</div>

			{frame >= collapseStart && (
				<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', zIndex: 3000, pointerEvents: 'none'}}>
					<div style={{
						width: `${interpolate(collapseProgress, [0, 1], [0, 180])}%`,
						height: `${interpolate(collapseProgress, [0, 0.5, 1], [2, 8, 3])}px`,
						backgroundColor: 'white',
						boxShadow: '0 0 40px #fff, 0 0 80px rgba(180,190,200,0.8)',
						opacity: interpolate(collapseProgress, [0, 0.3, 0.9, 1], [0, 1, 0.8, 0]),
					}} />
				</AbsoluteFill>
			)}

			{/* 开场镜头从深处快速推进，整幕推入搜索页面 */}
			<音效 文件="01转场/whoosh-04.wav" 帧={0} 音量={0.3} />
			{/* 搜索框打出第一个字 */}
			<音效 文件="05打字/keypress-01.wav" 帧={55} 音量={0.3} />
			{/* 打字中段节奏点 */}
			<音效 文件="05打字/keypress-01.wav" 帧={79} 音量={0.3} />
			{/* 光标点击"搜索"按钮 */}
			<音效 文件="04点击/click-02.wav" 帧={138} 音量={0.35} />
			{/* 点击后整幕压扁塌落收场 */}
			<音效 文件="02冲击/impact-02.wav" 帧={145} 音量={0.5} />
		</AbsoluteFill>
	);
};
