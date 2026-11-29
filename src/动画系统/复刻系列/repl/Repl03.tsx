import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, spring, useVideoConfig} from 'remotion';
import {preloadImage} from '@remotion/preload';
import {Bg, F_KAI, F_YH, FilmLook, GrowBar, LightSweep, MaskRise, RevealText, Ring, clamp01, easeOutQuint, ss} from './kit';

preloadImage(staticFile('person-cutout.png'));

/* 复刻03 v3：频道名片（2.6s）
   视频正式内容前的频道卡：墨底光晕 → GREEN 圆环描出头像（照片随之显影）
   → 「大家好，我是」+ 频道名「阿Test」逐字升起 → 强调线生长 → 呼吸定格 */

const DUR = 156;
const AVATAR = 380; // 圆环外径
const GREEN = '#b8e63c';

export const Repl03: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();

  // 卡片整体：淡入 + 轻微下沉定格
  const cardIn = ss(f / 18);
  // 圆环描出进度（f6-44 画满一圈）
  const sweep = easeOutQuint(ss((f - 6) / 38));
  // 照片显影（跟随圆环）
  const photoIn = ss((f - 10) / 30);
  // 名字区弹性入场
  const namePop = spring({frame: f - 40, fps, config: {damping: 13, stiffness: 110, mass: 0.9}});
  // 强调线生长
  const barP = ss((f - 64) / 24);
  // 环上高光旋转
  const spin = f * 1.8;

  return (
    <AbsoluteFill style={{backgroundColor: '#0c0d0c', overflow: 'hidden'}}>
      <div style={{opacity: clamp01(cardIn)}}>
        {/* ── 背景：墨底 + 慢速色晕 ── */}
        <Bg base="#101210" blobs={[
          ['rgba(184,230,60,0.09)', 28, 20, 48, 3],
          ['rgba(90,140,220,0.08)', 78, 74, 52, 9],
          ['rgba(230,170,60,0.06)', 72, 16, 40, 14],
        ]} dark={0.12} />

        {/* ── 中央名片 ── */}
        <div style={{
          position: 'absolute',
          left: '50%', top: '47%',
          transform: `translate(-50%,-50%) translateY(${(1 - cardIn) * 26}px) scale(${0.97 + 0.03 * cardIn})`,
          display: 'flex', flexDirection: 'column', alignItems: 'center',
        }}>
          {/* 头像徽章：GREEN 圆环描出 + 旋转高光 + 底部光晕 */}
          <div style={{position: 'relative', width: AVATAR, height: AVATAR}}>
            {/* 背后柔光 */}
            <div style={{
              position: 'absolute', inset: -70, borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(184,230,60,0.13) 0%, rgba(184,230,60,0.04) 45%, transparent 68%)',
              opacity: 0.4 + 0.6 * sweep,
            }} />
            {/* 照片（随圆环显影） */}
            <div style={{
              position: 'absolute', inset: 18, borderRadius: '50%', overflow: 'hidden',
              backgroundColor: '#1c211c',
              transform: `scale(${0.9 + 0.1 * photoIn})`,
              filter: `blur(${(1 - photoIn) * 8}px) saturate(${0.8 + 0.25 * photoIn})`,
              opacity: clamp01(photoIn * 1.4),
              boxShadow: '0 26px 70px rgba(0,0,0,0.65)',
            }}>
              <Img src={staticFile('person-cutout.png')} style={{
                position: 'absolute',
                width: '300%',     // 取景：头肩特写（脸部约在原图 13% 高、43% 水平处）
                left: '-79%',
                top: '-12.5%',
              }} />
              {/* 玻璃反光 */}
              <div style={{
                position: 'absolute', inset: 0, borderRadius: '50%',
                background: 'linear-gradient(160deg, rgba(255,255,255,0.14) 0%, transparent 38%)',
              }} />
            </div>
            {/* 描边圆环 */}
            <Ring size={AVATAR} pct={1} sweep={sweep} color={GREEN} width={9} track="rgba(255,255,255,0.13)" />
            {/* 环上旋转高光 */}
            <div style={{
              position: 'absolute', inset: 0, borderRadius: '50%',
              background: `conic-gradient(from ${spin}deg, rgba(184,230,60,0) 0deg, rgba(184,230,60,0.5) 42deg, rgba(255,255,255,0.16) 84deg, rgba(184,230,60,0) 130deg)`,
              maskImage: 'radial-gradient(farthest-side, transparent calc(100% - 13px), #000 calc(100% - 12px))',
              WebkitMaskImage: 'radial-gradient(farthest-side, transparent calc(100% - 13px), #000 calc(100% - 12px))',
              opacity: sweep,
            }} />
          </div>

          {/* 问候语：细线夹注 */}
          <MaskRise at={40} y={26} style={{
            marginTop: 46, display: 'flex', alignItems: 'center', gap: 18,
          }}>
            <span style={{width: 54, height: 1, backgroundColor: 'rgba(255,255,255,0.28)'}} />
            <span style={{
              fontFamily: F_KAI, fontSize: 30, letterSpacing: 13, color: 'rgba(232,232,226,0.72)',
            }}>
              大家好，我是
            </span>
            <span style={{width: 54, height: 1, backgroundColor: 'rgba(255,255,255,0.28)'}} />
          </MaskRise>

          {/* 频道名 */}
          <div style={{
            transform: `translateY(${(1 - namePop) * 18}px) scale(${0.96 + 0.04 * namePop})`,
            opacity: clamp01(namePop * 2),
            marginTop: 14,
          }}>
            <RevealText
              text="阿Test"
              at={48} stagger={2.4}
              style={{fontFamily: F_YH, fontSize: 96, fontWeight: 700, color: '#f4f4f0', letterSpacing: 5}}
            />
          </div>

          {/* 强调线 */}
          <div style={{marginTop: 22}}>
            <GrowBar p={barP} w={148} h="5px" color={GREEN} style={{borderRadius: 3}} />
          </div>
        </div>

        <LightSweep opacity={0.09} period={300} />
      </div>
      <FilmLook grain={0.07} vig={0.44} />
    </AbsoluteFill>
  );
};

export const REPL03_DURATION = DUR;
