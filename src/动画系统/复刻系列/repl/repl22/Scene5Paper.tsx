/**
 * Repl22 场景5 —— 文献解读 + 老胶片（644 帧）
 * 文献页为老地理教科书内页照片（网络公开图库），黄色高亮条 / 青色译文 / 推镜全部代码绘制；
 * 左侧译文逐行浮现；7.7s 硬切老胶片：学院实验雕版照片 + 代码做旧
 * （feTurbulence 活动颗粒 + 闪烁 + 竖向划痕 + 抖动 + 暗角），零视频提取。
 *  0-1.2s  「为了验证猜想」  1.3-3.2s「科利尔在豚鼠身上展开实验」
 *  3.3-5.0s「他选择了一种特殊的激肽——缓激肽」  5.1-6.2s「实验发现」
 *  6.3-7.6s「即使切断豚鼠肺部与中枢神经的联系」  7.7s- 老胶片段
 */
import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  DriftBlobs,
  F_SANS,
  GridLines,
  KenImage,
  Subtitles,
  ProgressBar,
  rand,
  seg,
} from './kit22';

export const SCENE5_DURATION = 644;

const FILM_CUT = 462;

const trans = [
  {t: '已知缓激肽会影响肠道、子宫和血管的平滑肌', c: '#f0f0f0'},
  {t: '当研究缓激肽对豚鼠支气管平滑肌的作用时', c: '#6cc4ee'},
  {t: '发现它是一种强效的支气管收缩剂', c: '#6cc4ee'},
];

/** 文献页上的黄色高亮条（逐条扫描出现，marker 从左向右涂开） */
const Highlight: React.FC<{at: number; x: number; y: number; w: number; h?: number}> = ({
  at,
  x,
  y,
  w,
  h = 30,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: f - at, fps, config: {damping: 18, stiffness: 110, mass: 0.6}});
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        transform: `scaleX(${p})`,
        transformOrigin: 'left center',
        background:
          'linear-gradient(90deg, rgba(255,224,80,0.1), rgba(255,224,80,0.85) 18%, rgba(255,210,60,0.85))',
        borderRadius: 4,
        mixBlendMode: 'multiply',
      }}
    />
  );
};

/** 老胶片做旧：雕版照片 + 活动颗粒 + 闪烁 + 划痕 + 抖动（全部代码处理） */
const OldFilm: React.FC = () => {
  const f = useCurrentFrame();
  const flick = 0.92 + Math.sin(f * 1.7) * 0.05 + rand(f >> 1) * 0.03;
  const jitterX = (rand(f) - 0.5) * 3;
  const jitterY = (rand(f + 99) - 0.5) * 2.4;
  return (
    <AbsoluteFill style={{background: '#050403'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${jitterX}px, ${jitterY}px)`,
          opacity: flick,
        }}
      >
        <KenImage
          src="repl22/net/academy.jpg"
          zoomFrom={1.06}
          zoomTo={1.18}
          grade="sepia(0.7) contrast(1.18) brightness(0.92)"
          vig={0.6}
        />
      </div>
      {/* 活动胶片颗粒 */}
      <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.16, mixBlendMode: 'overlay'}}>
        <defs>
          <filter id="s5grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 7} stitchTiles="stitch" />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#s5grain)" />
      </svg>
      {/* 竖向划痕（确定性漂移） */}
      {[0, 1].map((i) => {
        const x = ((rand(7 + i) * 1920 + f * (1.1 + i * 0.7)) % 2100) - 90;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: 0,
              bottom: 0,
              width: i === 0 ? 2 : 1.4,
              background: 'rgba(240,232,214,0.32)',
              opacity: 0.5 + rand(f + i * 13) * 0.5,
            }}
          />
        );
      })}
      {/* 闪烁亮斑 */}
      <AbsoluteFill
        style={{
          background: '#fff',
          opacity: (rand(f * 3) < 0.06 ? 0.05 : 0) + 0.015,
          mixBlendMode: 'screen',
        }}
      />
    </AbsoluteFill>
  );
};

export const Scene5Paper: React.FC = () => {
  const f = useCurrentFrame();
  const zoom = interpolate(f, [0, 120, 300, FILM_CUT], [1, 1.12, 1.38, 1.5], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(f, [0, FILM_CUT], [0, -170], {extrapolateRight: 'clamp'});
  const panY = interpolate(f, [0, FILM_CUT], [0, -70], {extrapolateRight: 'clamp'});
  const pageIn = spring({frame: f - 2, fps: 60, config: {damping: 16, stiffness: 90, mass: 0.8}});

  return (
    <AbsoluteFill style={{background: '#070707', overflow: 'hidden'}}>
      {f < FILM_CUT && (
        <AbsoluteFill>
          <DriftBlobs
            blobs={[
              {color: 'rgba(210,200,180,0.32)', cx: 260, cy: 300, rx: 420, ry: 380, seed: 1, amp: 36, speed: 0.008},
              {color: 'rgba(160,150,140,0.28)', cx: 420, cy: 780, rx: 380, ry: 340, seed: 2, amp: 30, speed: 0.009},
              {color: 'rgba(90,84,80,0.38)', cx: 1100, cy: 560, rx: 560, ry: 500, seed: 3, amp: 40, speed: 0.007},
            ]}
          />
          <GridLines cell={100} opacity={0.15} />

          <AbsoluteFill
            style={{transform: `scale(${zoom}) translate(${panX}px, ${panY}px)`, transformOrigin: '1420px 440px'}}
          >
            {/* 文献页：老教科书内页照片 + 白纸衬底 + 阴影，代码黄高亮逐行扫描 */}
            <div
              style={{
                position: 'absolute',
                left: 880,
                top: 118,
                width: 1004,
                height: 663,
                transform: `scale(${0.94 + pageIn * 0.06}) rotate(-0.6deg)`,
                opacity: pageIn,
                background: '#f6f2e8',
                boxShadow: '0 26px 60px rgba(0,0,0,0.6), 0 4px 14px rgba(0,0,0,0.45)',
                padding: 0,
              }}
            >
              <Img
                src={staticFile('repl22/net/paper.jpg')}
                style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 30%'}}
              />
              {/* 黄色高亮逐条扫描（涂开节奏与字幕对齐） */}
              <Highlight at={30} x={38} y={196} w={560} />
              <Highlight at={56} x={38} y={232} w={580} />
              <Highlight at={82} x={38} y={268} w={548} />
              <Highlight at={132} x={38} y={304} w={592} />
              <Highlight at={214} x={38} y={340} w={540} />
              <Highlight at={318} x={38} y={376} w={584} />
              <Highlight at={392} x={38} y={412} w={556} />
            </div>
          </AbsoluteFill>

          {/* 左侧译文（屏幕坐标固定，逐行浮现） */}
          <div style={{position: 'absolute', left: 53, top: 400, width: 866, textAlign: 'center'}}>
            {trans.map((it, i) => {
              const p = seg(f, 4 + i * 12, 22 + i * 12);
              return (
                <div
                  key={i}
                  style={{
                    fontFamily: F_SANS,
                    fontWeight: 900,
                    fontSize: 36,
                    lineHeight: 1.5,
                    color: it.c,
                    textShadow: '0 0 1px #000, 0 2px 8px rgba(0,0,0,0.85)',
                    opacity: p,
                    transform: `translateY(${(1 - p) * 18}px)`,
                  }}
                >
                  {it.t}
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* —— 老胶片（雕版照片 + 代码做旧） —— */}
      {f >= FILM_CUT && <OldFilm />}

      <Subtitles
        subs={[
          [0, 70, '为了验证猜想'],
          [76, 192, '科利尔在豚鼠身上展开实验'],
          [198, 298, '他选择了一种特殊的激肽——缓激肽'],
          [306, 368, '实验发现'],
          [376, FILM_CUT - 4, '即使切断豚鼠肺部与中枢神经的联系'],
        ]}
      />
      <ProgressBar />
    </AbsoluteFill>
  );
};
