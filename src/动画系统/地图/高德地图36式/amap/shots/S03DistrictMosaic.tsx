/**
 * S03 · 区县拼图飞入
 *
 * 效果：20 个区县的轮廓从画面外不同方向依次飞入、落位、拼合成完整市域，
 *       每块落地时有闪一下的落点反馈，最后整体轮廓亮起。
 *
 * 关键手法：
 *  每个区县是一个独立的 <g>，飞入位移用 easeOutBack（带过冲的回弹），
 *  缩放绕「本区县的中心点」做（先 translate 到中心，scale，再 translate 回去），
 *  所以每块都是「自己转着落下来」而不是整体缩放。
 */
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {DISTRICTS} from '../data/boundaries';
import {boundsOfAreas, createPlane, easeOutBack, ringsToPath} from '../geo';
import {MapStage, stageK} from '../stage';
import {Backdrop, LowerThird, SourceNote} from '../ui';
import {C, DUR_8S, PAD, SERIES} from '../theme';

const PLANE = createPlane(boundsOfAreas(DISTRICTS), {padding: 96});
const K = stageK(PLANE);

/** 只在面积最大的 5 个外围区县上标名，避免中心城区标签互相压住 */
const LABEL_SET = new Set(['简阳市', '彭州市', '邛崃市', '大邑县', '都江堰市']);

const START = 34;
const STAGGER = 10;
const LANDS = 44;

const ITEMS = DISTRICTS.map((d, i) => {
  const ang = (i / DISTRICTS.length) * Math.PI * 2 + 0.7;
  const far = 880 + (i % 5) * 120;
  return {
    d,
    color: SERIES[i % SERIES.length],
    path: ringsToPath(d.rings, PLANE.project),
    c: PLANE.project(d.center),
    from: [Math.cos(ang) * far, Math.sin(ang) * far] as [number, number],
    delay: START + i * STAGGER,
  };
});

const TOTAL_END = START + DISTRICTS.length * STAGGER + LANDS;

export const S03DistrictMosaic: React.FC = () => {
  const frame = useCurrentFrame();

  const finishOp = interpolate(frame, [TOTAL_END - 6, TOTAL_END + 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const camScale = interpolate(frame, [0, TOTAL_END + 30], [1.04, 0.99], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <Backdrop gridColor="rgba(255,255,255,0.04)" gridId="s03">
      <MapStage plane={PLANE} scale={camScale}>
        {ITEMS.map((it) => {
          const raw = interpolate(frame, [it.delay, it.delay + LANDS], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          if (raw <= 0) return null;
          const e = easeOutBack(raw, 1.5);
          const dx = it.from[0] * (1 - e);
          const dy = it.from[1] * (1 - e);
          const s = 1 + (1 - e) * 0.22;
          const flash = interpolate(frame, [it.delay + LANDS, it.delay + LANDS + 20], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <g
              key={it.d.adcode}
              opacity={Math.min(1, raw * 1.6)}
              transform={`translate(${dx} ${dy}) translate(${it.c[0]} ${it.c[1]}) scale(${s}) translate(${-it.c[0]} ${-it.c[1]})`}
            >
              <path d={it.path} fill={it.color} fillOpacity={0.2} stroke={it.color} strokeWidth={2 / K} strokeLinejoin="round" />
              {/* 落点闪光 */}
              {flash > 0.01 ? (
                <circle cx={it.c[0]} cy={it.c[1]} r={(20 + 90 * (1 - flash)) / K} fill="none" stroke="#FFFFFF" strokeOpacity={flash * 0.75} strokeWidth={2.4 / K} />
              ) : null}
              {LABEL_SET.has(it.d.name) ? (
                <text
                  x={it.c[0]}
                  y={it.c[1]}
                  fill={C.ink}
                  fontSize={25 / K}
                  fontWeight={600}
                  textAnchor="middle"
                  fontFamily="'Noto Sans SC','Microsoft YaHei',sans-serif"
                  opacity={interpolate(frame, [it.delay + LANDS + 10, it.delay + LANDS + 30], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })}
                >
                  {it.d.name}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* 拼合完成：整体外轮廓亮起 */}
        {finishOp > 0 ? (
          <g opacity={finishOp}>
            {DISTRICTS.flatMap((d, i) =>
              d.rings.slice(0, 1).map((r, ri) => (
                <path
                  key={`${d.adcode}-${ri}`}
                  d={`M${r.map((p) => PLANE.project(p).map((n) => n.toFixed(2)).join(' ')).join('L')}Z`}
                  fill="none"
                  stroke={SERIES[i % SERIES.length]}
                  strokeOpacity={0.85}
                  strokeWidth={3 / K}
                  strokeLinejoin="round"
                />
              ))
            )}
          </g>
        ) : null}
      </MapStage>

      <LowerThird n={3} title="区县拼图飞入" sub="20 个区县依次落位 · 行政区划查询 API" color={C.teal} />

      <div
        style={{
          position: 'absolute',
          right: PAD,
          top: PAD + 40,
          textAlign: 'right',
        }}
      >
        <div style={{fontSize: 20, color: C.faint, letterSpacing: 2}}>已落位</div>
        <span
          style={{
            fontFamily: '"JetBrains Mono",Consolas,monospace',
            fontSize: 68,
            fontWeight: 700,
            color: C.teal,
            letterSpacing: -2,
          }}
        >
          {Math.min(DISTRICTS.length, Math.max(0, Math.ceil((frame - START) / STAGGER)))}
          <span style={{fontSize: 30, color: C.sub}}> / {DISTRICTS.length}</span>
        </span>
      </div>

      <SourceNote />
    </Backdrop>
  );
};

export const S03_DURATION = DUR_8S;
