import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {clamp01, lerp, backOut} from '../repl/kit';
import {FontInjector, F_PIXEL, GrungeBg, SubW, ThoughtCloud, Wm, type SubEntry} from './kit2';

/* ============================================================
   Repl2S3 — 复刻：中美徽章对比（逐帧校对版）
   · 像素3D大字「中国/美国」+ 红蓝圆环徽章（圆形裁切真实照片）
   · 思考涂鸦泡：从圆内脸部位置沿右上路径边飞边长大
     （左泡 0.2-0.65s，右泡 1.2-1.7s，落定后持续浮动）
   · 机位全程固定
   ============================================================ */

export const REPL2_S3_DURATION = 228;

const CIRC = 450;
const RING = 22;

const Badge: React.FC<{cx: number; cy: number; ring: string; img: string; at: number}> = ({cx, cy, ring, img, at}) => {
  const f = useCurrentFrame();
  const p = backOut(clamp01((f - at) / 18), 1.8);
  const pImg = backOut(clamp01((f - at - 5) / 18), 1.4);
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - CIRC / 2,
        top: cy - CIRC / 2,
        width: CIRC,
        height: CIRC,
        opacity: clamp01((f - at) / 5),
        transform: `scale(${lerp(0.3, 1, p)}) rotate(${lerp(-8, 0, p)}deg)`,
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          border: `${RING}px solid ${ring}`,
          overflow: 'hidden',
          boxShadow: '0 26px 70px rgba(0,0,0,0.66), inset 0 0 46px rgba(0,0,0,0.35)',
          backgroundColor: '#0c0c0c',
        }}
      >
        <Img
          src={staticFile(img)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${lerp(1.35, 1.06, pImg)})`,
          }}
        />
      </div>
    </div>
  );
};

const BigText: React.FC<{text: string; cx: number; cy: number; at: number}> = ({text, cx, cy, at}) => {
  const f = useCurrentFrame();
  const p = backOut(clamp01((f - at) / 20), 1.6);
  const shadows = [
    ...Array.from({length: 11}, (_, i) => `${i * 0.9}px ${(i + 1) * 1.7}px 0 ${i < 7 ? '#9a9a9a' : '#4e4e4e'}`),
    '10px 22px 26px rgba(0,0,0,0.55)',
  ].join(', ');
  return (
    <div
      style={{
        position: 'absolute',
        left: cx,
        top: cy,
        transform: `translate(-50%,-50%) scale(${lerp(1.5, 1, p)})`,
        opacity: clamp01((f - at) / 7),
        fontFamily: F_PIXEL,
        fontSize: 158,
        color: '#f4f4f2',
        letterSpacing: 20,
        whiteSpace: 'nowrap',
        textShadow: shadows,
        zIndex: 5,
      }}
    >
      {text}
    </div>
  );
};

export const Repl2S3: React.FC = () => {
  const SUBS: SubEntry[] = [
    [0, 80, '但是用电最多的两大强国'],
    [84, 226, '反而有了用电焦虑'],
  ];
  return (
    <AbsoluteFill style={{backgroundColor: '#181818', overflow: 'hidden'}}>
      <FontInjector />
      <GrungeBg base="#191919" cloud={0.11} seed={9} />
      <Wm />

      <BigText text="中国" cx={543} cy={278} at={0} />
      <BigText text="美国" cx={1447} cy={278} at={4} />

      <Badge cx={530} cy={570} ring="#e8262d" img="repl2/panda.jpg" at={5} />
      <Badge cx={1447} cy={570} ring="#1e3fe8" img="repl2/statue.jpg" at={9} />

      {/* 思考泡：从脸旁沿右上路径飞出并长大 */}
      <ThoughtCloud at={14} from={[368, 262]} to={[462, 160]} size={238} seed={1} dur={26} />
      <ThoughtCloud at={72} from={[1348, 396]} to={[1462, 202]} size={222} seed={2} dur={30} />

      <SubW subs={SUBS} bottom={62} size={62} />
    </AbsoluteFill>
  );
};
