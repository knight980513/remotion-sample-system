import React, { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig, Easing, delayRender, continueRender } from 'remotion';
import { staticFile } from 'remotion';
const chinaMapUrl = staticFile('china-with-taiwan.svg');

/** 音效辅助：在指定全局帧播放音效库中的一个音效（不参与布局，不影响画面） */
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

const FONT = '"Microsoft YaHei", "PingFang SC", sans-serif';

const R_LOW = 68;
const R_MID = 88;
const CIRC_LOW = 2 * Math.PI * R_LOW;
const CIRC_MID = 2 * Math.PI * R_MID;

const MIDWEST_CODES = ['14', '15', '34', '36', '41', '42', '43', '45', '50', '51', '52', '53', '54', '61', '62', '63', '64', '65'];

const SMOOTH = Easing.bezier(0.16, 1, 0.3, 1);

// 适中铺满：视口 300×170 居中，地图本体用 scaleX(1.2) 横向拓宽 20%
const CAM_FRAMES = [0, 140, 315, 478];
const CAM_VX =      [495, 495, 495, 495];
const CAM_VY =      [145, 145, 145, 145];
const CAM_VW =      [300, 300, 300, 300];
const CAM_VH =      [170, 170, 170, 170];

const DarkCard: React.FC<{
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ style, children }) => (
  <div
    style={{
      background: 'linear-gradient(135deg, rgba(16,24,44,0.94), rgba(10,15,28,0.94))',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 14,
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
      boxShadow: '0 8px 40px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.04) inset, 0 1px 0 rgba(255,255,255,0.08) inset',
      overflow: 'hidden',
      transform: 'translateZ(0)',
      ...style,
    }}
  >
    {children}
  </div>
);

const PctBlock: React.FC<{
  value: number;
  color: string;
  label: string;
  frame: number;
  trigger: number;
  animDuration?: number;
}> = ({ value, color, label, frame, trigger, animDuration = 30 }) => {
  const t = Math.max(0, frame - trigger);
  const progress = Math.min(t / animDuration, 1);
  const displayVal = progress * value;
  const s = spring({ frame: t, fps: 30, config: { damping: 14, stiffness: 110 } });
  const o = interpolate(s, [0, 1], [0, 1]);
  const sc = interpolate(s, [0, 1], [0.8, 1]);
  return (
    <div style={{ opacity: o, transform: `scale(${sc})` }}>
      <div style={{ fontSize: 48, fontWeight: 900, color, fontFamily: 'monospace', lineHeight: 1.1 }}>
        {displayVal.toFixed(2)}%
      </div>
      <div style={{ fontSize: 18, color: 'rgba(255,255,255,0.5)', marginTop: 6, letterSpacing: 1 }}>{label}</div>
    </div>
  );
};

export const MapChartAnimation: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [svgContent, setSvgContent] = useState('');

  useEffect(() => {
    const handle = delayRender();
    fetch(chinaMapUrl)
      .then(r => r.text())
      .then(setSvgContent)
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
  }, []);

  // 省市级 34 省简化，轻量不卡顿，viewBox 居中
  const { baseMapSvg, midwestSvg } = useMemo(() => {
    if (!svgContent) return { baseMapSvg: '', midwestSvg: '' };
    const doc = new DOMParser().parseFromString(svgContent, 'image/svg+xml');
    const paths = Array.from(doc.querySelectorAll('path')) as SVGPathElement[];
    // 优先省图（无数字 id，按中文 id 识别）
    if (paths.length && doc.querySelector('g#china')) {
      const MIDWEST_KEYS = ['山西','内蒙古','安徽','江西','河南','湖北','湖南','广西','重庆','四川','贵州','云南','西藏','陕西','甘肃','青海','宁夏','新疆'];
      const basePaths: string[] = [];
      const midPaths: string[] = [];
      paths.forEach(p => {
        const d = p.getAttribute('d') || '';
        if (!d) return;
        const id = (p.getAttribute('id') || '') as string;
        basePaths.push(`<path d="${d}" fill="none" stroke="#1a3a6b" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />`);
        if (MIDWEST_KEYS.some(k => id.includes(k))) midPaths.push(`<path d="${d}" />`);
      });
      if (basePaths.length) return { baseMapSvg: basePaths.join(''), midwestSvg: midPaths.join('') };
    }
    // 回退县级
    const groups = new Map<string, string[]>();
    doc.querySelectorAll('path[id]').forEach(p => {
      const id = (p.getAttribute('id') || '').trim();
      const code = id.substring(0, 2);
      if (!/^\d{2}$/.test(code)) return;
      const d = p.getAttribute('d') || '';
      if (!d) return;
      if (!groups.has(code)) groups.set(code, []);
      groups.get(code)!.push(d);
    });
    const basePaths: string[] = [];
    const midPaths: string[] = [];
    groups.forEach((dList, code) => {
      const d = dList.join(' ');
      basePaths.push(`<path d="${d}" fill="none" stroke="#1a3a6b" stroke-width="0.04" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />`);
      if (MIDWEST_CODES.includes(code)) midPaths.push(`<path d="${d}" />`);
    });
    return { baseMapSvg: basePaths.join(''), midwestSvg: midPaths.join('') };
  }, [svgContent]);

  const vx = interpolate(frame, CAM_FRAMES, CAM_VX, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const vy = interpolate(frame, CAM_FRAMES, CAM_VY, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const vw = interpolate(frame, CAM_FRAMES, CAM_VW, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const vh = interpolate(frame, CAM_FRAMES, CAM_VH, { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const viewBox = `${vx} ${vy} ${vw} ${vh}`;

  const cardRotate = interpolate(frame, [0, 45], [-25, -16], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });

  // Phase 1
  const mapOpacity = interpolate(frame, [0, 50], [0, 1], { extrapolateRight: 'clamp', easing: SMOOTH });
  const titleO = interpolate(frame, [50, 85], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const titleY = interpolate(frame, [50, 90], [-50, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const subtitleO = interpolate(frame, [112, 135], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });

  // Phase 2
  const panelO = interpolate(frame, [142, 170], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const panelX = interpolate(frame, [142, 175], [60, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const ruralLabelO = interpolate(frame, [160, 185], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });

  const gInner = interpolate(frame, [200, 240], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const innerOffset = interpolate(gInner, [0, 1], [CIRC_LOW, CIRC_LOW * (1 - 0.7562)]);
  const displayLow = gInner * 75.62;

  const gOuter = interpolate(frame, [255, 292], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const outerOffset = interpolate(gOuter, [0, 1], [CIRC_MID, CIRC_MID * (1 - 0.5259)]);
  const displayMid = gOuter * 52.59;

  const centerTextO = interpolate(frame, [232, 250], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });

  // Phase 3
  const midwestGlow = interpolate(frame, [315, 380], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const mwPulse = 1 + Math.sin(frame * 0.04) * 0.04;

  const mwPanelO = interpolate(frame, [340, 375], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const mwPanelX = interpolate(frame, [340, 380], [60, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const mw70Trigger = 361;
  const mw70Progress = Math.min(Math.max((frame - mw70Trigger) / 36, 0), 1);
  const mw70Spring = spring({ frame: Math.max(0, frame - mw70Trigger), fps, config: { damping: 14, stiffness: 110 } });

  const mw56Trigger = 414;
  const mw56Progress = Math.min(Math.max((frame - mw56Trigger) / 38, 0), 1);
  const mw56Spring = spring({ frame: Math.max(0, frame - mw56Trigger), fps, config: { damping: 14, stiffness: 110 } });

  const noteO = interpolate(frame, [435, 458], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: SMOOTH });
  const p2fade = interpolate(frame, [340, 375], [1, 0.15], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: '#00FF00', fontFamily: FONT, overflow: 'hidden' }}>
      <div style={{ perspective: '1200px', width: '100%', height: '100%' }}>
        <div style={{
          width: '100%', height: '100%',
          transform: `rotateY(${cardRotate}deg) rotateX(1.2deg) scaleX(1.05)`,
          transformOrigin: 'right center',
          backgroundColor: '#ffffff',
          borderRadius: 20,
          position: 'relative',
          overflow: 'hidden',
          willChange: 'transform',
          boxShadow: '-80px 0 150px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.04), 0 20px 60px rgba(0,0,0,0.08)',
        }}>
          {/* Card edge thickness */}
          <div style={{
            position: 'absolute', right: -14, top: 0, bottom: 0, width: 28,
            background: 'linear-gradient(90deg, #e8e8ec, #d0d0d8)',
            borderRadius: '0 20px 20px 0', zIndex: 30,
          }} />
          <div style={{
            position: 'absolute', right: -14, bottom: -14, left: 0, height: 28,
            background: 'linear-gradient(0deg, #d8d8de, #e8e8ec)',
            borderRadius: '0 0 20px 20px', zIndex: 30,
          }} />

          {/* Map — 省级 34 省居中铺满，地图本体横向拉伸 20%（偏瘦→拓宽），高度不变 */}
          <div style={{ position: 'absolute', inset: 0, opacity: mapOpacity, willChange: 'opacity', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: '92%', height: '92%', transform: 'scaleX(1.58)', transformOrigin: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" style={{ display: 'block', shapeRendering: 'geometricPrecision' }}>
                <g dangerouslySetInnerHTML={{ __html: baseMapSvg }} />
              </svg>
              {midwestSvg && (
                <svg width="100%" height="100%" viewBox={viewBox} preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', shapeRendering: 'geometricPrecision' }}>
                <g
                  fill={`rgba(246, 173, 85, ${midwestGlow * 0.25 * mwPulse})`}
                  stroke={`rgba(246, 173, 85, ${0.15 + midwestGlow * 0.5})`}
                  strokeWidth={0.04}
                >
                  <g dangerouslySetInnerHTML={{ __html: midwestSvg }} />
                </g>
              </svg>
              )}
            </div>

            {/* Vignette */}
            <div style={{
              position: 'absolute', inset: 0, pointerEvents: 'none',
              background: 'radial-gradient(ellipse at 55% 50%, transparent 45%, rgba(0,0,0,0.06) 100%)',
            }} />
          </div>

          {/* Title */}
          <div style={{
            position: 'absolute', top: 28, left: '50%', transform: `translateX(-50%) translateY(${titleY}px)`,
            opacity: titleO, pointerEvents: 'none', zIndex: 10,
          }}>
            <DarkCard style={{ padding: '14px 40px', textAlign: 'center' }}>
              <h1 style={{ margin: 0, fontSize: 30, fontWeight: 700, color: '#fff', letterSpacing: 4 }}>
                低收入群体收入结构
              </h1>
              <div style={{ opacity: subtitleO, marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
                <span style={{ fontSize: 20, color: '#F6AD55', fontWeight: 700, letterSpacing: 2 }}>1090元以下</span>
                <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.2)' }}>|</span>
                <span style={{ fontSize: 20, color: '#63B3ED', fontWeight: 700, letterSpacing: 2 }}>1090-2000元</span>
              </div>
            </DarkCard>
          </div>

          {/* Phase 2: Radial chart — side-by-side */}
          <div style={{
            position: 'absolute', right: 40, top: '50%', transform: `translateY(-50%) translateX(${panelX}px)`,
            opacity: panelO, zIndex: 10, pointerEvents: 'none', width: 460,
          }}>
            <DarkCard style={{ padding: '20px 20px 20px 24px', opacity: p2fade }}>
              <div style={{ opacity: ruralLabelO, marginBottom: 12 }}>
                <div style={{ fontSize: 17, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: 1.5 }}>农村人口占比</div>
              </div>
              <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
                <div style={{ width: 200, height: 200, flexShrink: 0 }}>
                  <svg viewBox="-20 -20 240 240" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
                    <circle cx="100" cy="100" r={R_LOW} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
                    <circle cx="100" cy="100" r={R_LOW} fill="none" stroke="#F6AD55" strokeWidth="14" strokeLinecap="round"
                      strokeDasharray={CIRC_LOW} strokeDashoffset={innerOffset} />
                    <circle cx="100" cy="100" r={R_MID} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
                    <circle cx="100" cy="100" r={R_MID} fill="none" stroke="#63B3ED" strokeWidth="14" strokeLinecap="round"
                      strokeDasharray={CIRC_MID} strokeDashoffset={outerOffset} />
                  </svg>
                </div>
                <div style={{ flex: 1, opacity: centerTextO }}>
                  <div style={{ marginBottom: 18 }}>
                    <div style={{ fontSize: 42, fontWeight: 900, color: '#F6AD55', fontFamily: 'monospace', lineHeight: 1 }}>
                      {displayLow.toFixed(1)}%
                    </div>
                    <div style={{ fontSize: 16, color: 'rgba(255,255,255,0.45)', marginTop: 4, letterSpacing: 1 }}>1090元以下 · 农村人口</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 36, fontWeight: 900, color: '#63B3ED', fontFamily: 'monospace', lineHeight: 1 }}>
                      {displayMid.toFixed(1)}%
                    </div>
                    <div style={{ fontSize: 16, color: 'rgba(255,255,255,0.45)', marginTop: 4, letterSpacing: 1 }}>1090-2000元 · 农村人口</div>
                  </div>
                </div>
              </div>
            </DarkCard>
          </div>

          {/* Phase 3: Midwest data panel */}
          <div style={{
            position: 'absolute', right: 40, top: '50%', transform: `translateY(-50%) translateX(${mwPanelX}px)`,
            opacity: mwPanelO, zIndex: 10, pointerEvents: 'none', width: 400,
          }}>
            <DarkCard style={{ padding: '22px 28px 18px' }}>
              <div style={{ fontSize: 17, fontWeight: 600, color: 'rgba(255,255,255,0.55)', letterSpacing: 1.5, marginBottom: 16 }}>
                中西部地区占比
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <PctBlock value={70.94} color="#F6AD55" label="1090元以下组别" frame={frame} trigger={mw70Trigger} animDuration={36} />
                  <div style={{ opacity: mw70Spring, marginTop: 5 }}>
                    <div style={{ height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                      <div style={{ width: `${mw70Progress * 100}%`, height: '100%', borderRadius: 2, background: 'linear-gradient(90deg, rgba(246,173,85,0.3), #F6AD55)' }} />
                    </div>
                  </div>
                </div>
                <div style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.05)' }} />
                <div>
                  <PctBlock value={56.39} color="#63B3ED" label="1090-2000元组别" frame={frame} trigger={mw56Trigger} animDuration={38} />
                  <div style={{ opacity: mw56Spring, marginTop: 5 }}>
                    <div style={{ height: 3, borderRadius: 2, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                      <div style={{ width: `${mw56Progress * 100}%`, height: '100%', borderRadius: 2, background: 'linear-gradient(90deg, rgba(99,179,237,0.3), #63B3ED)' }} />
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 8, opacity: noteO }}>
                <span style={{ fontSize: 12, color: 'rgba(246,173,85,0.5)', letterSpacing: 0.5 }}>
                  两组低收人群中，中西部均占半数以上
                </span>
              </div>
            </DarkCard>
          </div>

          {/* Depth gradient */}
          <div style={{
            position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 20,
            background: 'linear-gradient(90deg, rgba(0,0,0,0.06) 0%, transparent 30%, transparent 70%, rgba(255,255,255,0.06) 100%)',
          }} />
        </div>
      </div>

      {/* —— 音效层（只对应明确物理事件） —— */}
      {/* Phase2 数据面板从右侧滑入（panelX 60→0，第二次滑入不重复配） */}
      <音效 文件="01转场/whoosh-01.wav" 帧={142} 音量={0.3} />
      {/* 内环 75.62% 数字滚动累加（200-240 帧计数，外环 52.59% 不重复配） */}
      <音效 文件="16节拍/counter-01.wav" 帧={200} 音量={0.35} />
      {/* 中西部 18 省区域高亮扫过点亮 */}
      <音效 文件="01转场/whoosh-03.wav" 帧={315} 音量={0.3} />
      {/* 「70.94%」大数字 spring 弹入（414 帧 56.39% 不重复配） */}
      <音效 文件="03弹跳/pop-01.wav" 帧={361} 音量={0.4} />
    </AbsoluteFill>
  );
};
