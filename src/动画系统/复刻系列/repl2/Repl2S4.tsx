import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {clamp01, lerp, ss, backOut, easeOutQuint} from '../repl/kit';
import {FontInjector, F_PIXEL, GrungeBg, SubW, LIME, type SubEntry} from './kit2';

/* ============================================================
   Repl2S4 — 复刻：卡片连发（供电 / 用电 / 充电）
   做旧背景 → 三张竖版圆角照片卡从右侧依次甩入（拖影+过冲落位）
   → 荧光绿像素字逐字砸入 → 梗图淡入卡内
   ============================================================ */

export const REPL2_S4_DURATION = 494;

const CARD_W = 430;
const CARD_H = 770;
const CARD_TOP = 152;
const SLOTS = [215, 705, 1195];

const CARDS = [
  {img: 'repl2/earth-night.svg', chars: ['供', '电'], at: 12},
  {img: 'repl2/cake.svg', chars: ['用', '电'], at: 132},
  {img: 'repl2/charger.svg', chars: ['充', '电'], at: 252},
];

const Card: React.FC<{slot: number; img: string; chars: string[]; at: number}> = ({slot, img, chars, at}) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  const p = easeOutQuint(clamp01(t / 26));
  const pScale = backOut(clamp01(t / 24), 1.3);
  const x = lerp(SLOTS[slot] + 660, SLOTS[slot], p);
  const op = clamp01(t / 5);
  return (
    <>
      {/* 甩入拖影 */}
      {t < 14 ? (
        <>
          {[46, 100].map((d, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: x + d,
                top: CARD_TOP,
                width: CARD_W,
                height: CARD_H,
                borderRadius: 30,
                backgroundColor: 'rgba(190,200,190,0.16)',
                opacity: (0.3 - i * 0.14) * (1 - t / 14),
                filter: 'blur(6px)',
              }}
            />
          ))}
        </>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: x,
          top: CARD_TOP,
          width: CARD_W,
          height: CARD_H,
          borderRadius: 30,
          overflow: 'hidden',
          border: '2px solid rgba(255,255,255,0.07)',
          boxShadow: '0 34px 90px rgba(0,0,0,0.72)',
          opacity: op,
          transform: `scale(${lerp(1.16, 1, pScale)}) rotate(${lerp(3.5, 0, pScale)}deg)`,
          transformOrigin: '50% 40%',
          backgroundColor: '#0b0b0b',
        }}
      >
        <Img
          src={staticFile(img)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${1.08 + ss(t / 400) * 0.07})`,
          }}
        />
        <AbsoluteFill style={{boxShadow: 'inset 0 0 90px rgba(0,0,0,0.55)'}} />
        {/* 荧绿像素字 */}
        {chars.map((ch, i) => {
          const pc = backOut(clamp01((t - 12 - i * 5) / 14), 2.0);
          if (pc <= 0) return null;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 140 + i * 300,
                textAlign: 'center',
                fontFamily: F_PIXEL,
                fontSize: 190,
                lineHeight: 1.15,
                color: LIME,
                WebkitTextStroke: '3px rgba(18,20,6,0.9)',
                textShadow: '0 0 22px rgba(190,240,30,0.35), 7px 9px 0 rgba(10,12,4,0.6)',
                transform: `scale(${lerp(0.25, 1, pc)}) rotate(${lerp(i === 0 ? -9 : 8, i === 0 ? -2 : 2, pc)}deg)`,
              }}
            >
              {ch}
            </div>
          );
        })}
        {/* 梗图淡入（仅中间卡） */}
        {slot === 1 ? (
          <div
            style={{
              position: 'absolute',
              left: CARD_W / 2 - 165,
              top: 190,
              width: 330,
              height: 330,
              borderRadius: '50%',
              overflow: 'hidden',
              opacity: ss((f - 390) / 16) * 0.96,
              transform: `scale(${lerp(0.72, 1, backOut(clamp01((f - 390) / 18), 1.6))})`,
              boxShadow: '0 0 0 5px rgba(240,235,220,0.85)',
            }}
          >
            <Img src={staticFile('repl2/meme.svg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          </div>
        ) : null}
      </div>
    </>
  );
};

export const Repl2S4: React.FC = () => {
  const SUBS: SubEntry[] = [
    [0, 112, '上次停电不知道是猴年马月'],
    [126, 246, '蜡烛都只有在生日蛋糕上出现'],
    [258, 372, '电车一年卖出上千万辆'],
    [384, 428, '也没见谁说充不上电'],
    [440, 492, '死翘翘了'],
  ];
  return (
    <AbsoluteFill style={{backgroundColor: '#151515', overflow: 'hidden'}}>
      <FontInjector />
      <GrungeBg base="#161616" cloud={0.1} seed={13} />
      {CARDS.map((c, i) => (
        <Card key={i} slot={i} img={c.img} chars={c.chars} at={c.at} />
      ))}
      <SubW subs={SUBS} size={56} />
    </AbsoluteFill>
  );
};
