import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {lerp, ss} from '../../repl/kit';
import {F_PIXEL, SubW} from '../kit2';
import {INK, DIM, hash, Tag, win} from './shared';

/* S2 · 视差穿越（960–1920，敦煌）：星空三层三速前冲＋星核爆开＋扫光 */
const STARS = Array.from({length: 130}, (_, i) => ({
  x: hash(i) * 1920,
  y: hash(i + 500) * 1080,
  r: 1 + hash(i + 900) * 2.2,
  o: 0.35 + hash(i + 1300) * 0.45,
  L: i % 3,
}));
const SUBS: [number, number, string][] = [
  [990, 1250, '闭上眼睛，风从鸣沙山那头吹过来，吹了整整一千年'],
  [1270, 1560, '莫高窟第七百三十五个日出之前，先有满天星斗'],
  [1580, 1880, '四万五千平米壁画，是古人仰望星空时落在墙上的影子'],
];
export const S02: React.FC = () => {
  const f = useCurrentFrame();
  const o = win(f, 960, 1920);
  if (o <= 0.01) return null;
  const drift = ss((f - 980) / 900); // 三层同包络，落点静止
  const burst = ss((f - 1080) / 90);
  const sweepX = lerp(-700, 2600, ss((f - 1400) / 160));
  const sweepOp = ss((f - 1400) / 40) * (1 - ss((f - 1520) / 40));
  const layer = (L: number, dist: number) => ({
    transform: `translateX(${-dist * (L === 0 ? drift : L === 1 ? drift * 0.6 : drift * 0.3)}px)`,
  });
  return (
    <AbsoluteFill style={{opacity: o}}>
      {[0, 1, 2].map((L) => (
        <svg key={L} width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', ...layer(L, 620)}}>
          {STARS.filter((s) => s.L === L).map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r + L * 0.7} fill="#dfe9ff" opacity={s.o} />
          ))}
        </svg>
      ))}
      {/* 中层飞天剪影 */}
      <AbsoluteFill style={layer(1, 620)}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute', opacity: 0.8}}>
          <g fill="#16263f">
            <ellipse cx={500} cy={700} rx={130} ry={46} />
            <ellipse cx={1420} cy={380} rx={170} ry={60} />
            <path d="M 700 800 q 60 -90 150 -70 q -70 30 -60 90 Z" />
            <path d="M 1150 300 q 70 -60 160 -30 q -80 10 -90 60 Z" />
          </g>
        </svg>
      </AbsoluteFill>
      {/* 近层暗块 */}
      <AbsoluteFill style={layer(2, 620)}>
        <div style={{position: 'absolute', left: -200, top: 880, width: 900, height: 400, background: '#05080f', borderRadius: '50%', opacity: 0.9}} />
        <div style={{position: 'absolute', left: 1300, top: -160, width: 1000, height: 420, background: '#05080f', borderRadius: '50%', opacity: 0.9}} />
      </AbsoluteFill>
      {/* 星核爆开（少变多） */}
      {burst > 0 && burst < 1 && (
        <div style={{position: 'absolute', left: 960 - 130 * burst, top: 480 - 130 * burst, width: 260 * burst, height: 260 * burst, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,255,255,0.95), rgba(150,190,255,0.35) 55%, transparent 72%)', opacity: 1 - burst}} />
      )}
      {/* 扫光 */}
      {sweepOp > 0.01 && (
        <div style={{position: 'absolute', left: sweepX, top: -300, width: 260, height: 1700, transform: 'rotate(15deg)',
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.20), transparent)', opacity: sweepOp}} />
      )}
      <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontFamily: F_PIXEL, fontSize: 60, color: INK, letterSpacing: 12, opacity: ss((f - 1000) / 30)}}>
        飞天，起飞
      </div>
      <SubW subs={SUBS} bottom={64} size={54} />
      <Tag f={f} a={968} b={1920} no="02" name="视差穿越" />
    </AbsoluteFill>
  );
};
