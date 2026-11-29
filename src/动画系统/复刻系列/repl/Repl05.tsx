import React from 'react';
import {AbsoluteFill, Img, staticFile, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {preloadImage} from '@remotion/preload';
import {Bg, F_HEAD, F_YH, FilmLook, LightSweep, MaskRise, Sub, Stage, clamp01, nz, snz, ss} from './kit';

/* 复刻05 v4：服装品牌代工（7.7s）
   工坊虚化背景 + 白卡标题 + 圆形品牌徽章（真实品牌图标 logo）按对角波浪依次弹入；
   镜头只在徽章入场阶段轻微落位，之后完全静止 */

const DUR = 462;

preloadImage(staticFile('brand-logos/adidas.svg'));
preloadImage(staticFile('brand-logos/nike.svg'));
preloadImage(staticFile('brand-logos/uniqlo.svg'));
preloadImage(staticFile('brand-logos/zara.svg'));
preloadImage(staticFile('brand-logos/lg.svg'));
preloadImage(staticFile('brand-logos/lululemon.svg'));
preloadImage(staticFile('brand-logos/thenorthface.svg'));
preloadImage(staticFile('brand-logos/columbia.svg'));

const BADGES: {label: string; logo: string; bg: string; iw: number; ih: number; at: number}[] = [
  {label: '阿迪达斯', logo: 'brand-logos/adidas.svg', bg: 'linear-gradient(160deg,#2a2a2a,#111)', iw: 96, ih: 96, at: 10},
  {label: '耐克', logo: 'brand-logos/nike.svg', bg: 'linear-gradient(160deg,#ffffff,#e4e4e0)', iw: 104, ih: 104, at: 34},
  {label: '优衣库', logo: 'brand-logos/uniqlo.svg', bg: 'linear-gradient(160deg,#5a1420,#3a0c14)', iw: 92, ih: 92, at: 62},
  {label: 'ZARA', logo: 'brand-logos/zara.svg', bg: 'linear-gradient(160deg,#fbfbf8,#e8e8e2)', iw: 96, ih: 96, at: 84},
  {label: 'LG', logo: 'brand-logos/lg.svg', bg: 'linear-gradient(160deg,#e2ded4,#c8c4ba)', iw: 92, ih: 92, at: 122},
  {label: 'lululemon', logo: 'brand-logos/lululemon.svg', bg: 'linear-gradient(160deg,#e2ddd4,#cbc6bc)', iw: 132, ih: 30, at: 206},
  {label: '北面', logo: 'brand-logos/thenorthface.svg', bg: 'linear-gradient(160deg,#2c241d,#181310)', iw: 94, ih: 94, at: 262},
  {label: '哥伦比亚', logo: 'brand-logos/columbia.svg', bg: 'linear-gradient(160deg,#f4f5f2,#dee0da)', iw: 130, ih: 28, at: 284},
];

export const Repl05: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dimP = ss((f - 398) / 46);

  return (
    <AbsoluteFill style={{backgroundColor: '#0e100f', overflow: 'hidden', fontFamily: F_YH}}>
      {/* ── 工坊虚化背景（入场落位后镜头静止） ── */}
      <Stage from={-30} to={DUR + 40} z={1} pad={20}
        cam={[[-30, 1.2, -60, -20], [50, 1.18, -40, -16], [462, 1.18, -40, -16]]}>
        <Bg base="#c8ced0" blobs={[
          ['rgba(255,255,250,0.55)', 22, 22, 44, 2],
          ['rgba(150,180,180,0.4)', 70, 40, 48, 5],
          ['rgba(110,130,125,0.35)', 45, 85, 52, 9],
        ]} />
        {Array.from({length: 14}).map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            left: `${nz(i * 3) * 95}%`,
            top: `${nz(i * 3 + 1) * 90}%`,
            width: 180 + nz(i) * 380,
            height: 120 + nz(i + 3) * 280,
            background: `linear-gradient(150deg, hsl(${175 + nz(i * 7) * 50}, 20%, ${66 + nz(i) * 18}%), hsl(${175 + nz(i * 7) * 50}, 16%, ${50 + nz(i) * 14}%))`,
            filter: 'blur(30px)',
            borderRadius: 40,
            transform: `translate(${snz(f / 240, i) * 30}px, ${snz(f / 280, i + 6) * 24}px)`,
            opacity: 0.75,
          }} />
        ))}
        <LightSweep opacity={0.1} period={360} />
      </Stage>

      {/* ── 白卡（入场落位后静止） ── */}
      <Stage from={-10} to={DUR + 40} z={3} pad={16}
        cam={[[-10, 1.12, 30, -20], [60, 1.08, 20, -10], [462, 1.08, 20, -10]]}
        enterPush={0.06}>
        <div style={{
          position: 'absolute', left: 34, right: 34, top: 40, bottom: 215,
          borderRadius: 32,
          backgroundColor: `rgba(251,250,247,${(0.95 * (1 - dimP * 0.5)).toFixed(3)})`,
          boxShadow: '0 50px 110px rgba(20,30,30,0.4), inset 0 1px 0 rgba(255,255,255,0.8)',
        }}>
          <MaskRise at={6} y={26}>
            <div style={{textAlign: 'center', paddingTop: 30}}>
              <span style={{
                fontFamily: F_HEAD, fontSize: 40, fontWeight: 700, color: '#2a2a26', letterSpacing: 6,
                borderBottom: '3px solid #b8232a', paddingBottom: 10,
              }}>
                这些品牌，都在越南生产
              </span>
            </div>
          </MaskRise>
        </div>
      </Stage>

      {/* ── 徽章网格（对角波浪弹入 + 轮转光晕；镜头静止，由元素自身入场） ── */}
      <Stage from={0} to={DUR + 40} z={5} pad={14}
        cam={[[0, 1.12, -46, -22], [70, 1.1, -40, -20], [462, 1.1, -40, -20]]}>
        <div style={{
          position: 'absolute', left: 90, right: 90, top: 130,
          display: 'flex', flexWrap: 'wrap', gap: '60px 92px', justifyContent: 'center',
          opacity: 1 - dimP * 0.45,
        }}>
          {BADGES.map((b, i) => {
            const pop = spring({frame: f - b.at, fps, config: {damping: 11, stiffness: 140, mass: 0.78}});
            const glow = 0.5 + 0.5 * Math.sin((f / 60) + i * 0.8);
            if (pop <= 0) return <div key={b.label} style={{width: 178, height: 178}} />;
            return (
              <div key={b.label} style={{
                position: 'relative', width: 178, height: 178,
                transform: `scale(${0.35 + 0.65 * pop}) rotate(${(1 - pop) * 12}deg)`,
                opacity: clamp01(pop * 2.4),
              }}>
                <div style={{
                  position: 'absolute', inset: -12, borderRadius: '50%',
                  background: `radial-gradient(circle, rgba(255,255,255,${0.12 * glow}) 0%, transparent 70%)`,
                }} />
                <div style={{
                  width: '100%', height: '100%', borderRadius: '50%',
                  background: b.bg,
                  border: '3px solid rgba(255,255,255,0.92)',
                  boxShadow: '0 20px 46px rgba(0,0,0,0.32), inset 0 3px 6px rgba(255,255,255,0.28), inset 0 -8px 16px rgba(0,0,0,0.22)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Img src={staticFile(b.logo)} style={{
                    width: b.iw, height: b.ih, objectFit: 'contain',
                    filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.18))',
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      </Stage>

      <Sub size={43} subs={[
        [0, 50, '在越南生产'],
        [54, 102, '大家平时逛的优衣库、Zara、H&M'],
        [106, 162, '也有相当的比例产自越南'],
        [166, 214, '近些年流行的轻奢瑜伽裤Lululemon'],
        [218, 268, '也都在越南生产着呢'],
        [272, 322, '户外品牌北面、哥伦比亚'],
        [326, 380, '也有超两成以上的产品在越南代工'],
        [384, 460, '甚至香奈儿、LV、古驰、巴黎世家等等'],
      ]} />
      <FilmLook grain={0.06} vig={0.28} />
    </AbsoluteFill>
  );
};

export const REPL05_DURATION = DUR;
