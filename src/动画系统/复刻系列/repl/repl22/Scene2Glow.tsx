/**
 * Repl22 场景2 —— 白光实物徽章 + 蓝色引号词打字 + salicin/滴管收尾（382 帧）
 * 素材全部来自网络公开图库：溪流照片 / 捣药臼照片 / 药碗粉末照片 / 柳树皮照片 /
 * 水滴微距照片。处理全部在代码内：Ken Burns 底图调色、圆形辉光徽章、
 * 程序化红色油彩背景（feTurbulence 位移）、代码绘制的 salicin 骨架结构式。
 *  0-1.0s    溪流照片底，药碗 + 树皮徽章居中（白辉光）
 *  1.0s      背景硬切捣药近景照片，徽章组弹性左移；「“极苦退热盐”」逐字打出
 *  2.0s      「“水杨苷”」逐字打出
 *  4.2s      硬切红色油彩 salicin 分子场景（程序化背景 + 代码结构式）
 *  5.0s      硬切水滴微距场景（水杨苷蓝色圆节点为代码绘制）
 */
import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  CircleGlow,
  DriftBlobs,
  F_SANS,
  KenImage,
  ProgressBar,
  Subtitles,
  TypingText,
} from './kit22';

export const SCENE2_DURATION = 382;

const BG_CUT = 60;
const RED_CUT = 252;
const DROPLET_CUT = 300;

/** 红色油彩笔触背景（程序化：feTurbulence 位移） */
const RedPaintBg: React.FC = () => (
  <AbsoluteFill style={{background: '#e0492e'}}>
    <svg style={{position: 'absolute', inset: 0}} width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 1920 1080">
      <defs>
        <filter id="paint22">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="3" seed="11" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="90" />
        </filter>
      </defs>
      <g filter="url(#paint22)">
        <ellipse cx="960" cy="540" rx="900" ry="520" fill="#f0953f" />
        <ellipse cx="960" cy="540" rx="700" ry="380" fill="#f5b45a" />
        <ellipse cx="700" cy="380" rx="420" ry="240" fill="#ef7a3a" opacity="0.8" />
        <ellipse cx="1250" cy="700" rx="480" ry="260" fill="#e86a30" opacity="0.75" />
        <ellipse cx="400" cy="800" rx="360" ry="200" fill="#f0953f" opacity="0.7" />
      </g>
      {Array.from({length: 40}).map((_, i) => (
        <path
          key={i}
          d={`M${(i * 167) % 1920} ${(i * 89) % 1080} q120 -40 260 -10`}
          stroke="rgba(255,220,170,0.18)"
          strokeWidth={3 + (i % 4) * 3}
          fill="none"
        />
      ))}
    </svg>
  </AbsoluteFill>
);

/** salicin 骨架结构式（代码绘制） */
const SalicinStructure: React.FC = () => (
  <svg width="560" viewBox="0 0 560 560" style={{display: 'block', position: 'absolute', left: 120, top: 60}}>
    <g stroke="#141210" strokeWidth="7" fill="none" strokeLinecap="round">
      <path d="M330 96 L426 96 L474 182 L426 268 L330 268 L282 182 Z" />
      <path d="M282 182 L200 182" />
      <path d="M200 182 L200 262 M170 226 L200 262 L230 226" strokeWidth="5" />
      <path d="M200 182 L118 138 M118 138 L48 176 L48 258 L118 296 L188 258 M188 258 L200 182" />
      <path d="M48 176 L-10 142 M48 258 L-8 296 M118 296 L118 366 M118 366 L84 402" />
      <g strokeDasharray="14 12" strokeWidth="5">
        <path d="M118 138 L86 74" />
        <path d="M188 258 L226 316" />
      </g>
      <path d="M330 96 L330 40 M426 96 L426 40" strokeWidth="5" />
    </g>
    <g fill="#141210" fontFamily="Georgia, serif" fontWeight="700" fontSize="52">
      <text x="300" y="30">OH</text>
      <text x="396" y="30">OH</text>
      <text x="-60" y="132">HO</text>
      <text x="-58" y="316">HO</text>
      <text x="96" y="416">HO</text>
      <text x="180" y="352">HO</text>
    </g>
  </svg>
);

export const Scene2Glow: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const shift = spring({frame: f - BG_CUT, fps, config: {damping: 14, stiffness: 80, mass: 0.8}});
  const gx = interpolate(shift, [0, 1], [520, 53]);
  const gy = interpolate(shift, [0, 1], [230, 212]);

  return (
    <AbsoluteFill style={{background: '#151009', overflow: 'hidden'}}>
      {f < RED_CUT && (
        <AbsoluteFill>
          {/* —— 影像背景（1.0s 硬切换镜，照片 + 代码调色） —— */}
          {f < BG_CUT ? (
            <AbsoluteFill>
              <KenImage src="repl22/net/stream.jpg" zoomTo={1.1} grade="saturate(0.6) brightness(0.75)" darken={0.25} blur={2} vig={0.55} />
              <DriftBlobs
                blobs={[
                  {color: 'rgba(40,52,30,0.55)', cx: 300, cy: 260, rx: 620, ry: 460, seed: 1, amp: 30, speed: 0.009},
                  {color: 'rgba(18,22,14,0.6)', cx: 960, cy: 900, rx: 900, ry: 420, seed: 3, amp: 24, speed: 0.01},
                ]}
              />
            </AbsoluteFill>
          ) : (
            <AbsoluteFill>
              <KenImage src="repl22/net/apothecary2.jpg" zoomFrom={1.15} zoomTo={1.26} grade="saturate(0.5) brightness(0.7) sepia(0.25)" darken={0.3} vig={0.6} />
              <DriftBlobs
                blobs={[
                  {color: 'rgba(150,96,56,0.35)', cx: 700, cy: 300, rx: 800, ry: 620, seed: 5, amp: 36, speed: 0.008},
                  {color: 'rgba(30,18,12,0.5)', cx: 300, cy: 860, rx: 560, ry: 400, seed: 8, amp: 26, speed: 0.008},
                ]}
              />
            </AbsoluteFill>
          )}

          {/* 白光实物徽章：药碗粉末 + 柳树皮（图库照片圆裁 + 白辉光） */}
          <div style={{position: 'absolute', left: gx, top: gy}}>
            <div style={{transform: `scale(${1 + shift * 0.02})`}}>
              <div style={{position: 'relative'}}>
                <div style={{transform: `translate(${310 * (1 - shift)}px, ${-160 * (1 - shift)}px)`}}>
                  <CircleGlow
                    src="repl22/net/willowbark.jpg"
                    x={560}
                    y={-40}
                    w={250}
                    h={250}
                    grade="sepia(0.4) saturate(0.9)"
                  />
                </div>
                <CircleGlow
                  src="repl22/net/bowl.jpg"
                  x={0}
                  y={0}
                  w={560}
                  h={400}
                  grade="saturate(0.85) brightness(1.05)"
                />
              </div>
            </div>
          </div>

          {/* 蓝色引号词逐字打出 */}
          <TypingText
            at={BG_CUT + 6}
            step={4}
            text={'“极苦退热盐”'}
            style={{
              position: 'absolute',
              left: 1061,
              top: 392,
              fontFamily: F_SANS,
              fontWeight: 900,
              fontStyle: 'italic',
              fontSize: 76,
              letterSpacing: 4,
              color: '#2e6fe0',
              textShadow: '0 3px 10px rgba(0,0,0,0.7), 0 0 2px rgba(255,255,255,0.35)',
            }}
          />
          <TypingText
            at={124}
            step={5}
            text={'“水杨苷”'}
            style={{
              position: 'absolute',
              left: 1167,
              top: 596,
              fontFamily: F_SANS,
              fontWeight: 900,
              fontStyle: 'italic',
              fontSize: 76,
              letterSpacing: 4,
              color: '#2e6fe0',
              textShadow: '0 3px 10px rgba(0,0,0,0.7), 0 0 2px rgba(255,255,255,0.35)',
            }}
          />

          <AbsoluteFill
            style={{
              background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.5) 100%)',
              pointerEvents: 'none',
            }}
          />
          <Subtitles
            subs={[
              [0, 58, '先后从白柳树皮中得到一种粗提物'],
              [62, 120, '前者将其命名为“极苦退热盐”'],
              [124, RED_CUT - 4, '而后者则根据柳属的拉丁名Salix'],
            ]}
          />
        </AbsoluteFill>
      )}

      {/* —— 红色油彩 salicin 分子场景（程序化背景 + 代码结构式） —— */}
      {f >= RED_CUT && f < DROPLET_CUT && (
        <AbsoluteFill>
          <RedPaintBg />
          <SalicinStructure />
          <div
            style={{
              position: 'absolute',
              left: 560,
              top: 400,
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontWeight: 700,
              fontSize: 250,
              color: '#f7ecf2',
              textShadow: '0 4px 24px rgba(120,20,10,0.35)',
              letterSpacing: 4,
            }}
          >
            salicin
          </div>
        </AbsoluteFill>
      )}

      {/* —— 水滴微距场景（照片底 + 代码调色 + 代码绘制的蓝色节点） —— */}
      {f >= DROPLET_CUT && (
        <AbsoluteFill>
          <KenImage src="repl22/net/droplet.jpg" zoomFrom={1.0} zoomTo={1.08} grade="saturate(0.7) brightness(0.85)" darken={0.15} vig={0.5} />
        </AbsoluteFill>
      )}

      <ProgressBar />
    </AbsoluteFill>
  );
};
