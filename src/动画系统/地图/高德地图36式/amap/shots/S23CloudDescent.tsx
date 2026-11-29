/**
 * S23 · 穿云下钻
 *
 * 效果：镜头从 270 km 见方的高空开始，一路加速俯冲到 34 km 见方的城市核心，
 *       穿过三层云，最后落在天府广场，同时右侧「视高」刻度从 3200 m 掉到 300 m。
 *
 * 关键手法：
 *  1) 用两张不同 zoom 的静态地图做「双层」，而不是指望一张图放大：
 *     远景 CITYMAP(z10) 放大 + 淡出，近景 DETAILMAP(z13) 从 0.52x 放大到 1.18x 淡入。
 *     两张图中心都锚在天府广场，所以交叉溶解时地面点不会错位，只会有「越飞越近」的错觉。
 *  2) 云不用 SVG 画，直接用 CSS 的 radial-gradient + blur 做 7 团，
 *     每团沿自己的一条射线向外冲、同时放大并淡出 —— 下钻时云从中心向外掠过是
 *     最强的速度感来源，比任何镜头抖动都管用。
 *  3) 速度线是 SVG 里从中心向外的放射短线，透明度在中段达到峰值，
 *     落地瞬间归零，避免「停下来还在飞」。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {basemapImageProps, CITYMAP, DETAILMAP} from '../basemap';
import {MapStage} from '../stage';
import {Backdrop, HudChips, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, H, MONO, PAD, W} from '../theme';

const FAR_BASE = 1120;
const NEAR_BASE = 980;

/** 7 团云，各自一条射线、各自的生命周期 */
const CLOUDS = Array.from({length: 7}, (_, i) => {
  const a = (i / 7) * Math.PI * 2 + 0.45;
  return {
    ax: Math.cos(a),
    ay: Math.sin(a),
    r: 150 + (i % 3) * 150,
    size: 430 + (i % 4) * 210,
    delay: i * 10,
  };
});

/** 从中心向外的速度线 */
const STREAKS = Array.from({length: 26}, (_, i) => {
  const a = (i / 26) * Math.PI * 2 + 0.13;
  const r0 = 130 + (i % 5) * 46;
  return {a, r0, len: 90 + (i % 4) * 70};
});

export const S23CloudDescent: React.FC = () => {
  const frame = useCurrentFrame();

  // 俯冲进度：指数加速，收尾缓出
  const raw = interpolate(frame, [8, 244], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const ze = Math.pow(raw, 1.75);
  const farScale = 1 + ze * 2.3;
  const farOpacity = interpolate(frame, [118, 250], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const nearScale = 0.52 + ze * 0.66;
  const nearOpacity = interpolate(frame, [146, 258], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  /** 速度感：中段最强 */
  const rush = interpolate(frame, [16, 120, 236, 274], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const pin = interpolate(frame, [252, 292], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pinE = 1 + 2 * (pin - 1) ** 3 + 1.6 * (pin - 1) ** 2;

  const alt = Math.round(3200 + (300 - 3200) * (1 - (1 - raw) ** 3));

  const land = interpolate(frame, [286, 470], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const landPulse = interpolate(frame, [292, 380], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop bg="#04070D" grid={false} vignette={0.66}>
      {/* 远景 */}
      <MapStage plane={CITYMAP.plane} base={FAR_BASE} scale={farScale} opacity={farOpacity}>
        <image {...basemapImageProps} href={CITYMAP.img} />
      </MapStage>

      {/* 近景 */}
      <MapStage plane={DETAILMAP.plane} base={NEAR_BASE} scale={nearScale} opacity={nearOpacity}>
        <image {...basemapImageProps} href={DETAILMAP.img} />
      </MapStage>

      {/* 速度线 */}
      {rush > 0.02 ? (
        <svg width={W} height={H} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <g transform={`translate(${W / 2} ${H / 2})`}>
            {STREAKS.map((s, i) => {
              const r1 = s.r0 + s.len * (0.4 + rush * 2.2);
              return (
                <line
                  key={i}
                  x1={Math.cos(s.a) * s.r0 * (1 + rush)}
                  y1={Math.sin(s.a) * s.r0 * (1 + rush) * 0.62}
                  x2={Math.cos(s.a) * r1 * 1.9}
                  y2={Math.sin(s.a) * r1 * 1.2}
                  stroke="rgba(255,255,255,0.5)"
                  strokeWidth={1.4}
                  opacity={rush * 0.34}
                />
              );
            })}
          </g>
        </svg>
      ) : null}

      {/* 云层 */}
      {CLOUDS.map((c, i) => {
        const u = interpolate(frame, [c.delay, c.delay + 300], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const bell = Math.sin(Math.PI * u);
        const d = c.r * (1 + u * 5.2);
        const size = c.size * (0.5 + u * 2.6);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: W / 2 + c.ax * d - size / 2,
              top: H / 2 + c.ay * d * 0.62 - size / 2,
              width: size,
              height: size * 0.66,
              borderRadius: '50%',
              background:
                'radial-gradient(closest-side, rgba(238,246,255,0.92) 0%, rgba(214,230,248,0.66) 42%, rgba(190,212,238,0) 100%)',
              filter: `blur(${16 + u * 26}px)`,
              opacity: bell * 0.9,
            }}
          />
        );
      })}

      {/* 落地：光环 + 图钉 */}
      {landPulse > 0.01 && landPulse < 1 ? (
        <div
          style={{
            position: 'absolute',
            left: W / 2 - 340 * landPulse,
            top: H / 2 - 210 * landPulse,
            width: 680 * landPulse,
            height: 420 * landPulse,
            borderRadius: '50%',
            border: `2px solid ${C.accent}`,
            opacity: (1 - landPulse) * 0.7,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: W / 2,
          top: H / 2,
          transform: `translate(-50%, -100%) translateY(${(1 - pinE) * -140}px)`,
          opacity: pin,
        }}
      >
        <div
          style={{
            background: C.coral,
            color: '#fff',
            fontSize: 24,
            fontWeight: 600,
            padding: '10px 22px',
            borderRadius: 999,
            border: '2px solid rgba(255,255,255,0.75)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          }}
        >
          天府广场
        </div>
        <div
          style={{
            width: 2,
            height: 46,
            background: 'linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0.1) 100%)',
            margin: '0 auto',
          }}
        />
      </div>

      <LowerThird n={23} title="穿云下钻" sub="双层底图交叉溶解 · zoom 10 → 13" color={C.accent} />

      {/* 右侧视高刻度 */}
      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: 210,
          width: 220,
          textAlign: 'right',
        }}
      >
        <div style={{fontSize: 18, color: C.faint, letterSpacing: 3, marginBottom: 10}}>视高 CAM H</div>
        <div style={{fontFamily: MONO, fontSize: 52, fontWeight: 700, color: C.ink, letterSpacing: -1}}>
          {alt.toLocaleString('en-US')}
          <span style={{fontSize: 22, color: C.sub}}> m</span>
        </div>
        <div
          style={{
            marginTop: 16,
            marginLeft: 'auto',
            width: 6,
            height: 260,
            borderRadius: 3,
            background: 'rgba(255,255,255,0.08)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 0,
              height: `${(alt / 3200) * 100}%`,
              background: `linear-gradient(180deg, ${C.accent} 0%, ${C.teal} 100%)`,
            }}
          />
        </div>
        <div style={{fontFamily: MONO, fontSize: 17, color: C.faint, marginTop: 10}}>3200 m → 300 m</div>
      </div>

      <HudChips
        start={300}
        items={[
          {label: '初始层级', value: 'z10 · 270 km', color: C.sub},
          {label: '落点层级', value: 'z13 · 34 km', color: C.accent},
          {label: '落点', value: '天府广场', color: C.coral},
        ]}
      />

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: PAD + 60,
          textAlign: 'center',
          opacity: land,
          fontFamily: MONO,
          fontSize: 19,
          color: C.faint,
          letterSpacing: 3,
        }}
      >
        落地 · 视高 300 m
      </div>

      <SourceNote text="底图 · 静态地图 API（zoom 10 / 13）" />
    </Backdrop>
  );
};

export const S23_DURATION = DUR_8S;
