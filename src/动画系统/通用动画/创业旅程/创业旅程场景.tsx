import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, Easing, staticFile, Audio, Sequence } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { JOURNEY_STAGES } from '../../数据/entrepreneur-data';

/*
 * 创业旅程 · 用户累计要求（注释存档）：
 * 1) 手绘笔跟随路径用预采样 waypoint + 下标取点，避免逐帧 getPointAtLength 卡顿；
 *    线条用 strokeDasharray/dashoffset，笔尖即绘制前沿。
 * 2) 镜头跟随行走阶段中心；终幕自动包围盒取景（margin 1.15）。
 * 3) 【婚礼幕 s6】用户要求把最后一幕（婚礼自拍）放到本动画：
 *    - 线稿来自用户单独提供的 SVG，经 生成婚礼线稿.mjs 取 Top55 + RDP eps1，
 *      再乘 STAGE_SCALE=0.08 缩到本动画的小坐标系（1200×1600 → 96×128），
 *      否则 SCALE=7.5 会把照片放大 7.5 倍。
 *    - centerX/centerY = 48/64，即内容中心；LIMB_PIVOTS 必须有 s6 否则整幕被跳过。
 *    - 线稿画完后照片淡入 30 帧；最后一幕 STAGE_IDLE 延长到 60 帧
 *      （30 淡入 + 30 静止），之后才进入终幕拉远。
 *    - 照片 public/婚礼视频市场价.png，用 <image> 与线稿同坐标系叠印。
 * 4) composition duration 用组件导出的 TOTAL_FRAMES，不要写死帧数。
 */
const FILL_COLOR = '#2c3e50';
const SCALE = 7.5;
const PER_PATH_DRAW = 8;
const IDLE_DUR = 15;
const WALK_DUR = 25;
const FINAL_ZOOM_DUR = 65;

// 音效辅助组件：在指定帧播放音效库中的一条音效
const 音效: React.FC<{ 文件: string; 帧: number; 音量?: number }> = ({ 文件, 帧, 音量 = 1 }) => (
  <Sequence from={帧} durationInFrames={90} layout="none">
    <Audio src={staticFile(`素材/音效库/${文件}`)} volume={音量} />
  </Sequence>
);

interface WpPath {
  d: string; id: string; name: string; isFill: boolean;
  len: number; waypoints: { x: number; y: number }[];
}

const STAGE_PATHS: WpPath[][] = JOURNEY_STAGES.map(stage =>
  stage.paths.map(p => {
    const props = new svgPathProperties(p.d);
    const len = props.getTotalLength();
    const n = Math.max(30, Math.min(120, Math.floor(len / 4)));
    const waypoints: { x: number; y: number }[] = [];
    for (let i = 0; i < n; i++) waypoints.push(props.getPointAtLength((len * i) / (n - 1)));
    return { ...p, len, waypoints };
  }),
);

const STAGE_DRAW = STAGE_PATHS.map(sp => sp.length * PER_PATH_DRAW);
// 最后一幕（婚礼）停留 60 帧：让 30 帧淡入 + 30 帧静止都完成再进入终幕拉远
const STAGE_IDLE = STAGE_PATHS.map((_, i) => i === STAGE_PATHS.length - 1 ? 60 : IDLE_DUR);
const STAGE_TOTALS: number[] = STAGE_PATHS.map((_, i) =>
  STAGE_DRAW[i] + STAGE_IDLE[i] + (i < STAGE_PATHS.length - 1 ? WALK_DUR : 0),
);
const BEFORE_FINAL = STAGE_TOTALS.reduce((a, b) => a + b, 0);
const TOTAL_FRAMES = BEFORE_FINAL + FINAL_ZOOM_DUR;
export { TOTAL_FRAMES };

type Phase = 'future' | 'drawing' | 'idle' | 'walk' | 'alive';

interface StageState { phase: Phase; walkX: number }

function getStageStates(frame: number): StageState[] {
  const states: StageState[] = [];
  let cursor = 0;
  for (let si = 0; si < JOURNEY_STAGES.length; si++) {
    const drawEnd = cursor + STAGE_DRAW[si];
    const idleEnd = drawEnd + STAGE_IDLE[si];
    const walkEnd = idleEnd + (si < JOURNEY_STAGES.length - 1 ? WALK_DUR : 0);

    if (frame < cursor) {
      states.push({ phase: 'future', walkX: 0 });
    } else if (frame < drawEnd) {
      states.push({ phase: 'drawing', walkX: 0 });
    } else if (frame < idleEnd) {
      states.push({ phase: 'idle', walkX: 0 });
    } else if (frame < walkEnd) {
      const p = (frame - idleEnd) / WALK_DUR;
      const e = Easing.bezier(0.4, 0, 0.2, 1)(p);
      const dir = si % 2 === 0 ? 1 : -1;
      states.push({ phase: 'walk', walkX: e * dir * 180 });
    } else {
      const dir = si % 2 === 0 ? 1 : -1;
      states.push({ phase: 'alive', walkX: dir * 180 });
    }
    cursor = walkEnd;
  }
  return states;
}

const LIMB_PIVOTS: Record<string, { shoulderX: number; shoulderY: number; hipX: number; hipY: number }> = {
  s1: { shoulderX: 148, shoulderY: 200, hipX: 148, hipY: 225 },
  s2: { shoulderX: 408, shoulderY: 160, hipX: 412, hipY: 190 },
  s3: { shoulderX: 660, shoulderY: 125, hipX: 665, hipY: 140 },
  s4: { shoulderX: 848, shoulderY: 68, hipX: 848, hipY: 90 },
  s5: { shoulderX: 1100, shoulderY: 28, hipX: 1100, hipY: 45 },
  s6: { shoulderX: 600, shoulderY: 800, hipX: 600, hipY: 800 },
};

function findActiveStage(frame: number): number {
  let cursor = 0;
  for (let si = 0; si < JOURNEY_STAGES.length; si++) {
    const stageEnd = cursor + STAGE_DRAW[si] + STAGE_IDLE[si] +
      (si < JOURNEY_STAGES.length - 1 ? WALK_DUR : 0);
    if (frame < stageEnd) return si;
    cursor = stageEnd;
  }
  return JOURNEY_STAGES.length - 1;
}

const PaperTexture: React.FC = () => (
  <svg style={{ position: 'absolute', width: '100%', height: '100%' }} pointerEvents="none">
    <defs>
      <filter id="paperTexture">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" result="noise" />
        <feDiffuseLighting in="noise" lightingColor="#fff" surfaceScale="2">
          <feDistantLight azimuth="45" elevation="60" />
        </feDiffuseLighting>
      </filter>
    </defs>
    <rect width="100%" height="100%" filter="url(#paperTexture)" />
  </svg>
);

const SketchFilter: React.FC = () => (
  <svg style={{ position: 'absolute', width: 0, height: 0 }}>
    <defs>
      <filter id="handdrawn-sketch">
        <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="8" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

const PenHand: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{
    position: 'absolute', left: x, top: y, zIndex: 999, pointerEvents: 'none',
    transform: 'translate(-48px, -44px) rotate(-10deg)',
    filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
  }}>
    <img src={staticFile('pen-transparent.png')} alt=""
      style={{ width: 160, height: 128 }} />
  </div>
);

const buildSweep = (pts: { x: number; y: number }[]): string => {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) d += ` L ${pts[i].x} ${pts[i].y}`;
  return d;
};

function bodyIdle(frame: number, si: number): string {
  const f = frame * 0.08;
  switch (si) {
    case 0: return `translate(0, ${Math.sin(f) * 6})`;
    case 1: return `translate(0, ${Math.sin(f * 1.5) * 5})`;
    case 2: return `rotate(${Math.sin(f) * 6}, 0, 0)`;
    case 3: return `translate(0, ${-Math.abs(Math.sin(f)) * 8})`;
    case 4: return `translate(0, ${-Math.abs(Math.sin(f * 1.2)) * 10})`;
    default: return `translate(0, ${Math.sin(f) * 5})`;
  }
}

function armSwing(frame: number, si: number): number {
  const f = frame * 0.08;
  switch (si) {
    case 0: return Math.sin(f * 0.9) * 25;
    case 1: return Math.sin(f * 1.2) * 20;
    case 2: return Math.sin(f * 0.8) * 30;
    case 3: return Math.sin(f * 1.1) * 25;
    case 4: return Math.sin(f * 1.3) * 35;
    default: return Math.sin(f) * 22;
  }
}

function legSwing(frame: number, si: number): number {
  const f = frame * 0.08;
  switch (si) {
    case 0: return Math.sin(f * 0.9 + Math.PI) * 22;
    case 1: return Math.sin(f * 1.2 + Math.PI) * 18;
    case 2: return Math.sin(f * 0.8 + Math.PI) * 25;
    case 3: return Math.sin(f * 1.1 + Math.PI) * 22;
    case 4: return Math.sin(f * 1.3 + Math.PI) * 30;
    default: return Math.sin(f + Math.PI) * 20;
  }
}

export const EntrepreneurJourneyScene: React.FC = () => {
  const frame = useCurrentFrame();
  const states = useMemo(() => getStageStates(frame), [frame]);

  const camera = useMemo(() => {
    const n = JOURNEY_STAGES.length;

    if (frame >= BEFORE_FINAL) {
      const zp = Math.min(1, (frame - BEFORE_FINAL) / FINAL_ZOOM_DUR);
      const ez = zp * (2 - zp);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let si = 0; si < n; si++) {
        const st = JOURNEY_STAGES[si];
        const sx = st.centerX + (states[si]?.walkX ?? 0);
        minX = Math.min(minX, sx - 30);
        maxX = Math.max(maxX, sx + 30);
        minY = Math.min(minY, st.centerY - 55);
        maxY = Math.max(maxY, st.centerY + 35);
      }
      const midX = (minX + maxX) / 2;
      const midY = (minY + maxY) / 2;
      const margin = 1.15;
      const finalScale = Math.min(1920 / ((maxX - minX) * margin), 1080 / ((maxY - minY) * margin));
      const s = interpolate(ez, [0, 1], [SCALE, Math.min(finalScale, SCALE)], { extrapolateLeft: 'clamp' });
      const liftY = interpolate(ez, [0, 1], [0, 15]);
      return { x: 960 - midX * s, y: 540 - midY * s - liftY, s };
    }

    const activeSi = findActiveStage(frame);
    const st = JOURNEY_STAGES[activeSi];

    if (states[activeSi]?.phase === 'walk' && activeSi < n - 1) {
      let cursor = 0;
      for (let i = 0; i < activeSi; i++) {
        cursor += STAGE_DRAW[i] + STAGE_IDLE[i] + (i < n - 1 ? WALK_DUR : 0);
      }
      const walkLocal = frame - cursor - STAGE_DRAW[activeSi] - STAGE_IDLE[activeSi];
      const walkP = Math.max(0, Math.min(1, walkLocal / WALK_DUR));
      const e = Easing.bezier(0.4, 0, 0.2, 1)(walkP);
      const next = JOURNEY_STAGES[activeSi + 1];
      const cx = st.centerX + (next.centerX - st.centerX) * e;
      const cy = st.centerY + (next.centerY - st.centerY) * e;
      return { x: 960 - cx * SCALE, y: 540 - cy * SCALE, s: SCALE };
    }

    return { x: 960 - st.centerX * SCALE, y: 540 - st.centerY * SCALE, s: SCALE };
  }, [frame, states]);

  let penPos: { x: number; y: number } | null = null;
  let cursor = 0;
  for (let si = 0; si < JOURNEY_STAGES.length; si++) {
    if (frame < cursor || frame >= cursor + STAGE_DRAW[si]) {
      cursor += STAGE_DRAW[si] + STAGE_IDLE[si] + (si < JOURNEY_STAGES.length - 1 ? WALK_DUR : 0);
      continue;
    }
    const local = frame - cursor;
    const paths = STAGE_PATHS[si];
    const activePathIdx = Math.min(Math.floor(local / PER_PATH_DRAW), paths.length - 1);
    const activePathProg = Math.min(1, (local - activePathIdx * PER_PATH_DRAW) / PER_PATH_DRAW);
    if (activePathIdx < paths.length) {
      const wp = paths[activePathIdx].waypoints;
      const idx = Math.min(wp.length - 1, Math.floor(activePathProg * wp.length));
      penPos = { x: wp[idx].x * camera.s + camera.x, y: wp[idx].y * camera.s + camera.y };
    }
    break;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#f9f6f0', overflow: 'hidden' }} from={-119}>
      <PaperTexture />
      <SketchFilter />

      <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid meet"
        style={{ position: 'absolute', width: 1920, height: 1080 }}>

        {JOURNEY_STAGES.map((stage, si) => {
          const st = states[si];
          if (st.phase === 'future') return null;

          const pivots = LIMB_PIVOTS[stage.key];
          if (!pivots) return null;

          let stageTx = '';
          let armAngle = 0;
          let legAngle = 0;
          let extraIdleTx = '';

          if (st.phase === 'walk') {
            let c = 0;
            for (let i = 0; i < si; i++) c += STAGE_DRAW[i] + STAGE_IDLE[i] + (i < JOURNEY_STAGES.length - 1 ? WALK_DUR : 0);
            const wLocal = frame - c - STAGE_DRAW[si] - STAGE_IDLE[si];
            const walkP = Math.max(0, Math.min(1, wLocal / WALK_DUR));
            stageTx = `translate(${st.walkX}, 0) rotate(${Math.sin(walkP * Math.PI * 4) * 8 * (si % 2 === 0 ? 1 : -1)}, ${stage.centerX}, ${stage.centerY})`;
            armAngle = Math.sin(walkP * Math.PI * 4) * 25 * (si % 2 === 0 ? 1 : -1);
            legAngle = Math.sin(walkP * Math.PI * 4 + Math.PI) * 25 * (si % 2 === 0 ? 1 : -1);
          } else if (st.phase === 'idle') {
            let c = 0;
            for (let i = 0; i < si; i++) c += STAGE_DRAW[i] + STAGE_IDLE[i] + (i < JOURNEY_STAGES.length - 1 ? WALK_DUR : 0);
            const iLocal = frame - c - STAGE_DRAW[si];
            extraIdleTx = getIdleMotion(si, iLocal, STAGE_IDLE[si]);
          } else if (st.phase === 'alive') {
            stageTx = `translate(${st.walkX}, 0)`;
            extraIdleTx = bodyIdle(frame, si);
            armAngle = armSwing(frame, si);
            legAngle = legSwing(frame, si);
          }

          return (
            <g key={stage.key}
              transform={`translate(${camera.x}, ${camera.y}) scale(${camera.s})`}>
              <g transform={`${stageTx} ${extraIdleTx}`}>
                {STAGE_PATHS[si].map((p, pi) => {
                  const drawStart = (() => {
                    let c = 0;
                    for (let i = 0; i < si; i++) c += STAGE_TOTALS[i];
                    return c;
                  })();
                  const isDrawing = st.phase === 'drawing' && frame >= drawStart && frame < drawStart + STAGE_DRAW[si];
                  const drawLocal = isDrawing ? frame - drawStart : 0;
                  const drawPathIdx = isDrawing ? Math.min(Math.floor(drawLocal / PER_PATH_DRAW), STAGE_PATHS[si].length - 1) : -1;
                  const drawProg = isDrawing ? Math.min(1, (drawLocal - drawPathIdx * PER_PATH_DRAW) / PER_PATH_DRAW) : 1;
                  const isPast = isDrawing && pi < drawPathIdx;
                  const isCurr = isDrawing && pi === drawPathIdx;

                  const isArm = p.name === 'arms' && armAngle !== 0;
                  const isLeg = p.name === 'legs' && legAngle !== 0;
                  const limbSwing = isArm ? `rotate(${armAngle}, ${pivots.shoulderX}, ${pivots.shoulderY})` :
                    isLeg ? `rotate(${legAngle}, ${pivots.hipX}, ${pivots.hipY})` : '';

                  if (!isDrawing || isPast) {
                    return (
                      <path key={p.id} d={p.d}
                        fill={p.isFill ? FILL_COLOR : 'none'}
                        stroke={p.isFill ? 'none' : FILL_COLOR}
                        strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                        filter="url(#handdrawn-sketch)"
                        transform={limbSwing} />
                    );
                  }

                  if (isCurr) {
                    if (p.isFill) {
                      const count = Math.max(2, Math.floor(drawProg * p.waypoints.length));
                      const sweep = buildSweep(p.waypoints.slice(0, count));
                      return (
                        <g key={p.id} transform={limbSwing}>
                          <defs>
                            <mask id={`emask-${p.id}`} maskUnits="userSpaceOnUse"
                              x={-20} y={-20} width={200} height={200}>
                              <rect x={-20} y={-20} width={200} height={200} fill="black" />
                              <path d={sweep} stroke="white" strokeWidth={4}
                                strokeLinecap="round" fill="none" />
                            </mask>
                          </defs>
                          <path d={p.d} fill={FILL_COLOR} mask={`url(#emask-${p.id})`}
                            filter="url(#handdrawn-sketch)" />
                        </g>
                      );
                    }
                    return <path key={p.id} d={p.d} fill="none" stroke={FILL_COLOR}
                      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
                      filter="url(#handdrawn-sketch)"
                      transform={limbSwing}
                      strokeDasharray={p.len} strokeDashoffset={p.len * (1 - drawProg)} />;
                  }

                  return null;
                })}

                {/* 最后一幕：婚礼线稿画完后淡入照片 */}
                {si === JOURNEY_STAGES.length - 1 && (() => {
                  if (st.phase === 'drawing') return null;
                  let c = 0;
                  for (let i = 0; i < si; i++) c += STAGE_TOTALS[i];
                  const since = frame - (c + STAGE_DRAW[si]);
                  const op = Math.max(0, Math.min(1, since / 30));
                  return op > 0 ? (
                    <image
                      href={staticFile('婚礼视频市场价.png')}
                      x={0} y={0} width={96} height={128}
                      preserveAspectRatio="none"
                      opacity={op}
                    />
                  ) : null;
                })()}
                <text x={stage.centerX} y={stage.centerY - 48}
                  fill={FILL_COLOR} fontSize={3.5} fontFamily="sans-serif"
                  textAnchor="middle" opacity={0.65}
                  filter="url(#handdrawn-sketch)">
                  {['💡 灵感', '🖥️ 开发', '💪 突破', '🚀 上线', '🏆 成功', '💍 婚礼'][si]}
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      {penPos && <PenHand x={penPos.x} y={penPos.y} />}

      {/* 音效：火柴人迈步走向「开发」阶段（前两步落地） */}
      <音效 文件="12脚步/step-01.wav" 帧={58} 音量={0.25} />
      <音效 文件="12脚步/step-02.wav" 帧={71} 音量={0.25} />
      {/* 音效：火柴人迈步走向「突破」阶段 */}
      <音效 文件="12脚步/step-02.wav" 帧={154} 音量={0.25} />
      <音效 文件="12脚步/step-01.wav" 帧={167} 音量={0.25} />
      {/* 音效：火柴人迈步走向「上线」阶段 */}
      <音效 文件="12脚步/step-01.wav" 帧={242} 音量={0.25} />
      <音效 文件="12脚步/step-02.wav" 帧={255} 音量={0.25} />
      {/* 音效：火柴人迈步走向「成功」阶段 */}
      <音效 文件="12脚步/step-02.wav" 帧={322} 音量={0.25} />
      <音效 文件="12脚步/step-01.wav" 帧={335} 音量={0.25} />
      {/* 音效：第五个火柴人旗帜画完，创业旅程抵达终点 */}
      <音效 文件="11魔法/chime-01.wav" 帧={384} 音量={0.4} />
    </AbsoluteFill>
  );
};

function getIdleMotion(si: number, local: number, dur: number): string {
  const p = local / dur;
  switch (si) {
    case 0: return `translate(0, ${Math.sin(p * Math.PI * 2) * 8})`;
    case 1: return `translate(0, ${Math.sin(p * Math.PI * 4) * 6})`;
    case 2: return `rotate(${Math.sin(p * Math.PI * 2) * 6}, 0, 0)`;
    case 3: return `translate(0, ${-Math.abs(Math.sin(p * Math.PI * 2)) * 8})`;
    case 4: return `translate(0, ${-Math.abs(Math.sin(p * Math.PI * 3)) * 10})`;
    default: return `translate(0, ${Math.sin(p * Math.PI * 2) * 6})`;
  }
}
