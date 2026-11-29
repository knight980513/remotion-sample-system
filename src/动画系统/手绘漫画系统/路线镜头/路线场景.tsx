import React, { useMemo } from 'react';
import {
  AbsoluteFill, useCurrentFrame, interpolate, staticFile, Img, Audio, Sequence, Video,
} from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import {
  SCENES, HOLD_FRAMES, FINAL_ZOOM, type PlaneScene,
} from '../无限平面手绘/数据';
import { SUBTITLES } from '../无限平面手绘/字幕数据';
import {
  ROUTE_D, ROUTE_LEN, WORLD_SCALE, SCENE_T, SCENE_POS, ANNOT_SCENES, ANNOT_POS,
} from './路线数据';

/*
 * 李太祖实录 · 路线镜头手绘动画（优化版示例）
 * 全部优化点见桌面「视频高级优化方案.md」；本文件落地其中标注【本次实现】的项。
 * 硬规则：同一张纸；转场期间下一幕的图片和线稿都不提前出现；不做史官批注式旁白。
 */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const easeQuart = (t: number) => t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);

interface Pt { x: number; y: number }
interface Stroke {
  idx: number; start: Pt; end: Pt; len: number;
  props: InstanceType<typeof svgPathProperties>;
  window?: { start: number; end: number };
}
type Phase = 'future' | 'draw' | 'hold' | 'lift' | 'sidestep' | 'focus' | 'border' | 'video' | 'return' | 'pan' | 'montage' | 'final' | 'route';
interface Prepared extends PlaneScene {
  si: number; strokes: Stroke[]; focusX: number; focusY: number; fitScale: number;
  segs: Seg[]; routeLen: number; startFrame: number;
}
type Seg =
  | { type: 'travel'; a: Pt; b: Pt; start: number; len: number }
  | { type: 'draw'; idx: number; start: number; len: number };
interface Stage { si: number; phase: Phase; local: number; carry: number }

/* ── 本次实现的常量 ───────────────────────────────── */
const SNAP_LAST = 8;
const ZOOM_ENVELOPE = 0.06;
const RACK_DARK = 0.4;
const FREEZE = 0;
const FREEZE_SCENES = new Set<number>(); // 用户不需要定格
const MONTAGE_PAIRS = new Set([6, 12, 18]);       // 幕号：6→7、12→13、18→19
const MONTAGE_FRAMES = 45;
const ANNOT = { lift: 18, sidestep: 45, focus: 12, border: 24, video: 273, ret: 45 };
const VIDEO_W = 900, VIDEO_H = 680;
const END_REVEAL = 120, END_HOLD = 60;
const ACCENT_COLOR = '#c4553a', INK = '#1A1E2A';
const PEN_GAP = 3, IMAGE_FADE = 30;
const ANNOT_SET = new Set(ANNOT_SCENES); // 幕号 1-based

/* ── 纸纹：连续无缝 + 两层不同速度视差 ─────────────── */
const PAPER_TILE = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs>
<filter id="f"><feTurbulence type="fractalNoise" baseFrequency="0.85 1.2" numOctaves="3" stitchTiles="stitch" seed="7" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42 0 0 0 0 0.27 0 0 0 0 0.13 1 0 0 0 0"/></filter>
<filter id="b"><feTurbulence type="fractalNoise" baseFrequency="0.018 0.02" numOctaves="3" stitchTiles="stitch" seed="21" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35 0 0 0 0 0.23 0 0 0 0 0.12 1 0 0 0 0"/></filter>
</defs><rect width="512" height="512" fill="#F2E6C6"/><rect width="512" height="512" filter="url(#b)" opacity="0.3"/><rect width="512" height="512" filter="url(#f)" opacity="0.32"/></svg>`)}`;
const PAPER_BLOTCH = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768">
<defs><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.008" numOctaves="3" stitchTiles="stitch" seed="33" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.36 0 0 0 0 0.24 0 0 0 0 0.12 1 0 0 0 0"/></filter></defs>
<rect width="768" height="768" filter="url(#g)" opacity="0.22"/></svg>`)}`;
const PAPER_VIGNETTE = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
<defs><radialGradient id="e" cx="50%" cy="48%" r="78%"><stop offset="0%" stop-color="rgba(120,86,38,0)"/><stop offset="70%" stop-color="rgba(120,86,38,0.03)"/><stop offset="90%" stop-color="rgba(120,86,38,0.10)"/><stop offset="100%" stop-color="rgba(110,76,32,0.2)"/></radialGradient></defs>
<rect width="1920" height="1080" fill="url(#e)"/></svg>`)}`;

/* ── 路线与预计算 ────────────────────────────────── */
const ROUTE = new svgPathProperties(ROUTE_D);

const PREPARED: Prepared[] = (() => {
  let cursor = 0;
  return SCENES.map((sc, si) => {
    const strokes: Stroke[] = sc.paths.map((p, idx) => {
      const props = new svgPathProperties(p.d);
      const len = props.getTotalLength();
      return { idx, start: props.getPointAtLength(0), end: props.getPointAtLength(len), len, props };
    });
    const focusX = SCENE_POS[si][0], focusY = SCENE_POS[si][1];
    const baseScale = clamp(Math.min((1920 * 0.86) / sc.contentW, (1080 * 0.86) / sc.contentH), 0.35, 1.10);
    const fitScale = clamp(baseScale * sc.sizeFactor, 0.28, baseScale * 1.15);

    // 全片匀速：每条笔画平均分配绘制时间（用户要求取消三档变速）
    const order0 = strokes.map((s) => s.idx);
    order0.forEach((idx, k) => {
      strokes[idx].window = {
        start: sc.drawFrames * k / order0.length,
        end: sc.drawFrames * (k + 1) / order0.length,
      };
    });

    // 默认路线顺序（质心扫掠序，生成器已排好）
    const order = strokes.map((s) => s.idx);
    const segs: Seg[] = [];
    let cum = 0, penPt = strokes[order[0]].start;
    order.forEach((i) => {
      const st = strokes[i];
      const tl = dist(penPt, st.start);
      if (tl > 0.01) { segs.push({ type: 'travel', a: penPt, b: st.start, start: cum, len: tl }); cum += tl; }
      segs.push({ type: 'draw', idx: i, start: cum, len: st.len });
      cum += st.len; penPt = st.end;
    });

    const item: Prepared = { ...sc, si, strokes, focusX, focusY, fitScale, segs, routeLen: cum, startFrame: cursor };
    const freeze = FREEZE_SCENES.has(si + 1) ? FREEZE : 0;
    const annot = ANNOT_SET.has(si + 1) ? ANNOT.lift + ANNOT.sidestep + ANNOT.focus + ANNOT.border + ANNOT.video + ANNOT.ret : 0;
    const pan = MONTAGE_PAIRS.has(si + 1) ? MONTAGE_FRAMES : sc.panFrames;
    cursor += sc.drawFrames + freeze + HOLD_FRAMES + annot + (si < SCENES.length - 1 ? pan : 0);
    return item;
  });
})();

const DATA_END = PREPARED[PREPARED.length - 1].startFrame
  + PREPARED[PREPARED.length - 1].drawFrames + FREEZE + HOLD_FRAMES;
export const TOTAL_FRAMES = DATA_END + FINAL_ZOOM + END_REVEAL + END_HOLD;

const FINAL_BOX = (() => {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  PREPARED.forEach((s) => {
    a = Math.min(a, s.focusX - s.contentW / 2); b = Math.max(b, s.focusX + s.contentW / 2);
    c = Math.min(c, s.focusY - s.contentH / 2); d = Math.max(d, s.focusY + s.contentH / 2);
  });
  return { cx: (a + b) / 2, cy: (c + d) / 2, w: b - a, h: d - c };
})();
const FINAL_SCALE = Math.min(1920 / (FINAL_BOX.w * 1.15), 1080 / (FINAL_BOX.h * 1.15));

function getStage(frame: number): Stage {
  let cursor = 0;
  for (let si = 0; si < PREPARED.length; si++) {
    const sd = PREPARED[si];
    const freeze = FREEZE_SCENES.has(si + 1) ? FREEZE : 0;
    const drawEnd = cursor + sd.drawFrames + freeze;
    const holdEnd = drawEnd + HOLD_FRAMES;
    const isAnnot = ANNOT_SET.has(si + 1);
    const annotEnd = isAnnot ? holdEnd + ANNOT.lift + ANNOT.sidestep + ANNOT.focus + ANNOT.border + ANNOT.video + ANNOT.ret : holdEnd;
    const pan = MONTAGE_PAIRS.has(si + 1) ? MONTAGE_FRAMES : sd.panFrames;
    const end = annotEnd + (si < PREPARED.length - 1 ? pan : 0);

    if (frame < cursor) return { si, phase: 'future', local: 0, carry: 0 };
    if (frame < drawEnd) return { si, phase: 'draw', local: clamp(frame - cursor, 0, sd.drawFrames), carry: 0 };
    if (frame < holdEnd) return { si, phase: 'hold', local: frame - drawEnd, carry: 0 };
    if (isAnnot) {
      let t = holdEnd;
      const seq: { phase: Phase; dur: number }[] = [
        { phase: 'lift', dur: ANNOT.lift }, { phase: 'sidestep', dur: ANNOT.sidestep },
        { phase: 'focus', dur: ANNOT.focus }, { phase: 'border', dur: ANNOT.border },
        { phase: 'video', dur: ANNOT.video }, { phase: 'return', dur: ANNOT.ret },
      ];
      for (const s of seq) {
        if (frame < t + s.dur) return { si, phase: s.phase, local: frame - t, carry: 0 };
        t += s.dur;
      }
    }
    if (frame < end) {
      const isMont = MONTAGE_PAIRS.has(si + 1);
      return { si, phase: isMont ? 'montage' : 'pan', local: frame - annotEnd, carry: 0 };
    }
    cursor = end;
  }
  if (frame < DATA_END + FINAL_ZOOM) return { si: PREPARED.length - 1, phase: 'final', local: frame - DATA_END, carry: 0 };
  if (frame < DATA_END + FINAL_ZOOM + END_REVEAL) return { si: PREPARED.length - 1, phase: 'route', local: frame - DATA_END - FINAL_ZOOM, carry: 0 };
  return { si: PREPARED.length - 1, phase: 'route', local: END_REVEAL, carry: 0 };
}

interface Cam { cx: number; cy: number; s: number; tilt: number; rack: number }

function cameraOf(st: Stage): Cam {
  const sd = PREPARED[st.si];
  const p = clamp(st.local / Math.max(1, sd.panFrames), 0, 1);
  if (st.phase === 'final' || st.phase === 'route') {
    const q = clamp((st.local + (st.phase === 'route' ? FINAL_ZOOM : 0)) / (FINAL_ZOOM + END_REVEAL), 0, 1);
    const e = q * (2 - q);
    const last = PREPARED[PREPARED.length - 1];
    return {
      cx: last.focusX + (FINAL_BOX.cx - last.focusX) * e,
      cy: last.focusY + (FINAL_BOX.cy - last.focusY) * e,
      s: last.fitScale + (FINAL_SCALE - last.fitScale) * e,
      tilt: 0, rack: 1,
    };
  }
  if (st.phase === 'pan' || st.phase === 'montage') {
    const dur = st.phase === 'montage' ? MONTAGE_FRAMES : sd.panFrames;
    const q = clamp(st.local / dur, 0, 1), e = easeQuart(q);
    const nx = PREPARED[Math.min(st.si + 1, PREPARED.length - 1)];
    const arc = SCENE_T[st.si] + (SCENE_T[nx.si] - SCENE_T[st.si]) * e;
    const pt = ROUTE.getPointAtLength(arc);
    const snap = st.local >= dur - SNAP_LAST
      ? clamp((st.local - (dur - SNAP_LAST)) / SNAP_LAST, 0, 1) : 0;
    const base = sd.fitScale + (nx.fitScale - sd.fitScale) * e;
    const tilt = (st.si + 1 === 4 || st.si + 1 === 20) ? 3 * Math.sin(Math.PI * q) : 0;
    return {
      cx: pt.x * WORLD_SCALE, cy: pt.y * WORLD_SCALE,
      s: base * (1 - ZOOM_ENVELOPE * Math.sin(Math.PI * q)),
      tilt: tilt * (1 - snap), rack: 1 - RACK_DARK * e,
    };
  }
  if (st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'focus' || st.phase === 'border' || st.phase === 'video' || st.phase === 'return') {
    const ap = ANNOT_POS[ANNOT_SCENES.indexOf(st.si + 1)];
    const q = clamp(st.local / Math.max(1, (
      st.phase === 'lift' ? ANNOT.lift : st.phase === 'sidestep' ? ANNOT.sidestep :
      st.phase === 'focus' ? ANNOT.focus : st.phase === 'border' ? ANNOT.border :
      st.phase === 'video' ? ANNOT.video : ANNOT.ret
    )), 0, 1);
    const e = easeQuart(q);
    let cx = sd.focusX, cy = sd.focusY, s = sd.fitScale, tilt = 0;
    if (st.phase === 'lift') {
      // 大幅抬起：缩到 0.35×，明确露出整片已画区域
      s = sd.fitScale * (1 - 0.65 * e); tilt = 9 * Math.sin(Math.PI * q);
    }
    if (st.phase === 'sidestep') {
      // 保持 0.35× 横移到绘制区外侧的注释区，位移很长、运动明显
      cx = sd.focusX + (ap[0] - sd.focusX) * e;
      cy = sd.focusY + (ap[1] - sd.focusY) * e;
      s = sd.fitScale * 0.35; tilt = 12 * Math.sin(Math.PI * q);
    }
    const FOCUS_S = 1.15; // 注释区聚焦倍率：900 宽的视频约 1035px，清楚可见
    if (st.phase === 'focus') {
      cx = ap[0]; cy = ap[1];
      s = sd.fitScale * 0.35 + (FOCUS_S - sd.fitScale * 0.35) * e;
      tilt = 4 * (1 - e);
    }
    if (st.phase === 'border' || st.phase === 'video') {
      cx = ap[0]; cy = ap[1]; s = FOCUS_S; tilt = 0;
    }
    if (st.phase === 'return') {
      const nx = PREPARED[Math.min(st.si + 1, PREPARED.length - 1)];
      cx = ap[0] + (nx.focusX - ap[0]) * e;
      cy = ap[1] + (nx.focusY - ap[1]) * e;
      s = FOCUS_S + (nx.fitScale - FOCUS_S) * e;
      tilt = 6 * Math.sin(Math.PI * q);
    }
    return { cx, cy, s, tilt, rack: 1 };
  }
  return { cx: sd.focusX, cy: sd.focusY, s: sd.fitScale,
    tilt: (st.si + 1 === 4 || st.si + 1 === 20) ? 3 : 0, rack: 1 };
}

/* ── 字幕 ───────────────────────────────────────── */
function subtitleLines(text: string): string[] {
  const chars = Array.from(text);
  const pieces: string[] = [];
  let buf = '';
  for (const ch of chars) {
    buf += ch;
    if ('，。？！；：、'.includes(ch) || buf.length >= 22) { pieces.push(buf); buf = ''; }
  }
  if (buf) pieces.push(buf);
  const lines: string[] = [];
  let line = '';
  for (const pc of pieces) {
    if (line && (line + pc).length > 22) { lines.push(line); line = pc; }
    else line += pc;
  }
  if (line) lines.push(line);
  return lines;
}

/* ── 真实音效映射 ───────────────────────────────── */
const SOUNDS: { scene: number; src: string; vol: number; len: number }[] = [
  { scene: 1, src: '素材/音效库/17现成采集/液体/2473-birds-chirping-near-the-river.mp3', vol: 0.14, len: 300 },
  { scene: 2, src: '素材/音效库/17现成采集/液体/2473-birds-chirping-near-the-river.mp3', vol: 0.12, len: 300 },
  { scene: 4, src: '素材/音效库/17现成采集/液体/2473-birds-chirping-near-the-river.mp3', vol: 0.12, len: 300 },
  { scene: 5, src: '素材/音效库/17现成采集/液体/2473-birds-chirping-near-the-river.mp3', vol: 0.12, len: 300 },
  { scene: 18, src: '素材/音效库/17现成采集/打字/1372-old-typewriter-typing.mp3', vol: 0.2, len: 240 },
  { scene: 23, src: '素材/音效库/17现成采集/点击/1133-camera-shutter-click.mp3', vol: 0.25, len: 90 },
];

/* ── 组件 ───────────────────────────────────────── */
export const 路线镜头场景: React.FC = () => {
  const frame = useCurrentFrame();
  const st = useMemo(() => getStage(frame), [frame]);
  const sd = PREPARED[st.si];
  const cam = useMemo(() => cameraOf(st), [st]);
  const vs = stageWidthScale();

  // 绘制进度
  const route = useMemo(() => {
    if (st.phase !== 'draw') return null;
    const f = clamp(st.local, 0, sd.drawFrames);
    // 当前正在画的笔画 = 时间窗包含 f 的那条；全部结束后取最后一条
    let active = sd.strokes.find((s) => f >= s.window!.start && f < s.window!.end);
    if (!active) {
      active = sd.strokes.reduce((a, b) => (b.window!.end > a.window!.end ? b : a), sd.strokes[0]);
    }
    const w = active.window!;
    const prog = clamp((f - w.start) / Math.max(1, w.end - w.start), 0, 1);
    return { idx: active.idx, p: prog, pos: active.props.getPointAtLength(active.len * prog) };
  }, [st, sd]);

  const worldTransform = `translate(${960 - cam.cx * cam.s * vs}, ${410 - cam.cy * cam.s * vs}) scale(${cam.s * vs})`;
  const wrapperStyle: React.CSSProperties = {
    position: 'absolute', inset: 0, transformStyle: 'preserve-3d',
    perspective: '1200px', transform: `rotateY(${cam.tilt}deg)`,
  };

  const currentPenPt = route
    ? { x: route.pos.x + sd.focusX - sd.contentW / 2, y: route.pos.y + sd.focusY - sd.contentH / 2 }
    : null;
  const annIdx = ANNOT_SCENES.indexOf(st.si + 1);
  const annotPt = annIdx >= 0 ? { x: ANNOT_POS[annIdx][0], y: ANNOT_POS[annIdx][1] } : null;

  return (
    <AbsoluteFill style={{ backgroundColor: '#F9F6F0', overflow: 'hidden' }}>
      {/* 纸纹视差：平移量对瓦片尺寸取模，瓦片无限重复，视觉无缝；
          这样元素只需比视口大一圈，避免每帧重绘超大图层造成卡顿。 */}
      <div style={{
        position: 'absolute', inset: -1200,
        backgroundImage: `url("${PAPER_BLOTCH}")`, backgroundRepeat: 'repeat', backgroundSize: '768px 768px',
        transform: `translate(${-(cam.cx * cam.s * 0.85 % 768)}px, ${-(cam.cy * cam.s * 0.85 % 768)}px)`,
        willChange: 'transform',
      }} />
      <div style={{
        position: 'absolute', inset: -1200,
        backgroundImage: `url("${PAPER_TILE}")`, backgroundRepeat: 'repeat', backgroundSize: '512px 512px',
        transform: `translate(${-(cam.cx * cam.s * 0.32 % 512)}px, ${-(cam.cy * cam.s * 0.32 % 512)}px)`,
        willChange: 'transform',
      }} />
      <div style={{ position: 'absolute', inset: 0, backgroundImage: `url("${PAPER_VIGNETTE}")`, backgroundSize: '1920px 1080px', pointerEvents: 'none' }} />

      <div style={wrapperStyle}>
        <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: 'absolute' }}>
          <defs>
            <filter id="sk" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="7" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <filter id="sk2" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="21" result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>

          {PREPARED.map((scene) => {
            const isNext = (st.phase === 'pan' || st.phase === 'montage' || st.phase === 'return') && scene.si === st.si + 1;
            const wide = st.phase === 'final' || st.phase === 'route';
            // 拉起/侧移/返回时，之前画过的幕全部保留在纸上（幕布感）
            const keepAllPast = st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'return';
            if (st.si < scene.si && !isNext) return null;
            // 性能：普通阶段保留当前幕及前 2 幕；拉起/侧移保留前 6 幕；全景/路线全画
            const behind = keepAllPast ? 6 : 2;
            if (!wide && scene.si < st.si - behind) return null;
            const isCurrent = st.si === scene.si;
            const localF = clamp(st.local, 0, scene.drawFrames);
            const rackOp = isCurrent && (st.phase === 'pan' || st.phase === 'montage') ? cam.rack : 1;
            const nextOp = isNext ? 0 : 1; // 转场中下一幕线稿不出现
            const op = rackOp * nextOp;

            const sub = SUBTITLES[scene.si];
            const imgOp = st.phase === 'final' || st.phase === 'route' ? 1
              : isCurrent && st.phase === 'draw' ? 0
              : isCurrent && st.phase === 'hold'
                ? interpolate(st.local, [PEN_GAP, PEN_GAP + IMAGE_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
                : isCurrent && (st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'focus' || st.phase === 'border' || st.phase === 'video' || st.phase === 'return') ? 1
                : isNext ? 0 : 1;

            // 取消手绘滤镜：线条从第一帧就是清晰的（滤镜会让起始帧发虚）
            // 第1幕保留"图片半透、线条透出"的效果；其余幕图片不透明、线条随笔迹消失
            const firstScene = scene.si === 0;
            const pathGroupOpacity = firstScene ? 1 : 1 - imgOp;
            return (
              <g key={scene.label} opacity={op} transform={worldTransform}>
                <g opacity={pathGroupOpacity} transform={`translate(${scene.focusX - scene.contentW / 2}, ${scene.focusY - scene.contentH / 2})`}>
                  {scene.strokes.map((sk) => {
                    const p = scene.paths[sk.idx];
                    const w = sk.window!;
                    let prog = isCurrent && st.phase === 'draw'
                      ? clamp((localF - w.start) / Math.max(1, w.end - w.start), 0, 1)
                      : (isCurrent && st.phase === 'hold') || st.si > scene.si ? 1 : 0;
                    return (
                      <path key={sk.idx} d={p.d} fill="none"
                        stroke={p.accent ? ACCENT_COLOR : INK}
                        strokeWidth={p.width * (p.accent ? 1.3 : 1)}
                        strokeLinecap="round" strokeLinejoin="round"
                        strokeDasharray={sk.len} strokeDashoffset={sk.len * (1 - prog)}
                        opacity={prog > 0 ? 1 : 0} />
                    );
                  })}
                </g>
                {/* 第1幕：multiply 半透，纸纹和线条透出；其余幕：不透明，完全盖住线稿 */}
                <g opacity={imgOp} transform={`translate(${scene.focusX - scene.contentW / 2}, ${scene.focusY - scene.contentH / 2})`}>
                  {/* 第1幕：垫一层纸纹图，源图再 multiply 上去。SVG 内部的 multiply
                      只会和 SVG 里的内容混合，看不到 HTML 背景，所以必须把纸纹放进 SVG。 */}
                  {firstScene && (
                    <image href={PAPER_TILE} x={0} y={0}
                      width={scene.contentW} height={scene.contentH} preserveAspectRatio="none" />
                  )}
                  <image href={staticFile(scene.image)} x={0} y={0}
                    width={scene.contentW} height={scene.contentH}
                    preserveAspectRatio="none"
                    style={firstScene ? { mixBlendMode: 'multiply' } : undefined} />
                </g>
              </g>
            );
          })}

          {/* 注释区边框：笔画出 */}
          {annotPt && (st.phase === 'border' || st.phase === 'video') && (
            <g transform={worldTransform}>
              <rect x={annotPt.x - VIDEO_W / 2} y={annotPt.y - VIDEO_H / 2}
                width={VIDEO_W} height={VIDEO_H} fill="none" stroke={INK} strokeWidth={5}
                strokeDasharray={2 * (VIDEO_W + VIDEO_H)}
                strokeDashoffset={2 * (VIDEO_W + VIDEO_H) * (1 - (st.phase === 'video' ? 1 : clamp(st.local / ANNOT.border, 0, 1)))} />
            </g>
          )}
          {/* 结尾：隐藏的路线现形 */}
          {st.phase === 'route' && (
            <g transform={`${worldTransform} scale(${WORLD_SCALE})`}>
              <path d={ROUTE_D} fill="none" stroke={INK} strokeWidth={2.5 / WORLD_SCALE}
                strokeLinecap="round" strokeDasharray={ROUTE_LEN}
                strokeDashoffset={ROUTE_LEN * (1 - clamp(st.local / END_REVEAL, 0, 1))} />
            </g>
          )}
        </svg>

        {/* 注释区视频：必须用 Sequence 把局部帧归零，否则 OffthreadVideo 会按合成帧
            去取视频时间（第 3600+ 帧早就超过 9 秒），表现为不动/黑屏 */}
        {annotPt && st.phase === 'video' && (
          <Sequence from={frame - st.local} durationInFrames={ANNOT.video} layout="none">
            <div style={{
              position: 'absolute',
              left: (960 - cam.cx * cam.s + (annotPt.x - VIDEO_W / 2) * cam.s) * vs,
              top: (410 - cam.cy * cam.s + (annotPt.y - VIDEO_H / 2) * cam.s) * vs,
              width: VIDEO_W * cam.s * vs, height: VIDEO_H * cam.s * vs,
              overflow: 'hidden', opacity: clamp(st.local / 10, 0, 1),
            }}>
              {/* 本机 Rust 合成器对 OffthreadVideo 会 OOM，统一用 <Video> 并静音 */}
              <Video src={staticFile('素材/手绘漫画系统/路线镜头/注释视频.mp4')} muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          </Sequence>
        )}

        {/* 手绘笔：屏幕坐标层，跟 wrapper 一起做 3D 侧拍 */}
        {currentPenPt && st.phase === 'draw' && (
          <div style={{
            position: 'absolute',
            left: (960 - cam.cx * cam.s + currentPenPt.x * cam.s) * vs,
            top: (410 - cam.cy * cam.s + currentPenPt.y * cam.s) * vs,
            width: 110, height: 149, transformOrigin: '1px 0px', pointerEvents: 'none',
            filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,.18))', zIndex: 999,
          }}>
            <Img src={staticFile('李太祖手绘笔.png')} style={{ width: 110, height: 149 }} />
          </div>
        )}
      </div>

      {/* 左下角幕号 */}
      <div style={{ position: 'absolute', left: 42, bottom: 30, fontFamily: '"Ma Shan Zheng", serif', fontSize: 34, color: INK, opacity: 0.72 }}>
        {st.phase === 'route' ? '全 24 幕' : sd.label}
      </div>

      {/* 已掠过场景的常驻缩略图带（幕布感：走过的都留在纸上） */}
      {st.phase !== 'route' && (() => {
        const passed = PREPARED.filter((p) => p.si < st.si).slice(-10);
        if (!passed.length) return null;
        return (
          <div style={{
            position: 'absolute', left: 42, bottom: 76, display: 'flex', gap: 6,
            alignItems: 'flex-end', pointerEvents: 'none', zIndex: 900,
          }}>
            {passed.map((p) => (
              <div key={p.si} style={{ width: 58, textAlign: 'center' }}>
                <div style={{
                  width: 58, height: 58, overflow: 'hidden', borderRadius: 3,
                  border: '1px solid rgba(26,30,42,0.28)', background: '#F8F4E9',
                  opacity: 0.72,
                }}>
                  <Img src={staticFile(p.image)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {/* 字幕：整句出现、自然语速、位置自动避让 */}
      {!['route', 'final', 'lift', 'sidestep', 'focus', 'border', 'video', 'return'].includes(st.phase) && (() => {
        const sub = SUBTITLES[st.si];
        if (!sub) return null;
        const lines = subtitleLines(sub.text);
        const showFrames = sd.drawFrames + (FREEZE_SCENES.has(st.si + 1) ? FREEZE : 0) + HOLD_FRAMES;
        const elapsed = clamp(frame - sd.startFrame, 0, showFrames);
        const p = elapsed / showFrames;
        const total = lines.reduce((s, l) => s + l.length, 0);
        let acc = 0, idx = lines.length - 1;
        for (let i = 0; i < lines.length; i++) {
          acc += lines[i].length / Math.max(1, total);
          if (p <= acc) { idx = i; break; }
        }
        const contentBottom = 410 + sd.contentH / 2 * cam.s;
        const topPos = contentBottom > 900;
        return (
          <div style={{
            position: 'absolute', left: 200, right: 200,
            ...(topPos ? { top: 70 } : { bottom: 44 }),
            textAlign: 'center', fontFamily: '"Ma Shan Zheng", "STKaiti", serif',
            fontSize: 38, color: INK, lineHeight: 1.4,
            textShadow: '0 1px 2px rgba(249,246,240,.9)', opacity: 0.94,
          }}>
            {lines[idx]}
          </div>
        );
      })()}

      {/* 效果标注：把当前生效的优化项直接写在画面上（用户要求可视验证） */}
      {(() => {
        const badges: string[] = [];
        const phaseName: Record<string, string> = {
          draw: '绘制', hold: '停留/图片淡入', pan: '转场', montage: '蒙太奇长镜头',
          lift: '注释区·拉远抬起', sidestep: '注释区·侧移', focus: '注释区·聚焦',
          border: '注释区·画边框', video: '注释区·播放视频', return: '注释区·返回',
          final: '结尾·全景拉远', route: '结尾·路线现形',
        };
        badges.push(`阶段：${phaseName[st.phase] || st.phase}`);
        if (st.phase === 'pan' || st.phase === 'montage' || st.phase === 'return') {
          badges.push(`速度坡 / 焦点转移`);
          if (Math.abs(cam.tilt) > 0.5) badges.push(`3D侧拍 ${cam.tilt.toFixed(1)}°`);
        }
        if (st.phase === 'draw' && sd.tiered) badges.push('笔画三档变速');
        if (st.phase === 'draw' && FREEZE_SCENES.has(st.si + 1)) badges.push('定格 10 帧');
        if (st.phase === 'draw' && st.si + 1 === 4) badges.push('快闪 burst');
        if (st.phase === 'draw' && Math.abs(cam.tilt) > 0.5) badges.push(`画面倾斜 ${cam.tilt.toFixed(1)}°`);
        if (st.phase === 'hold' && [11, 19, 23].includes(st.si + 1)) badges.push('推近 1.12×');
        if (st.phase === 'hold' && [8, 20].includes(st.si + 1)) badges.push('拉远 0.9×');
        if (sd.paths.some((p) => p.accent)) badges.push('橘色点睛');
        if ([4, 11, 20].includes(st.si + 1)) badges.push('手写字抖动强化');
        if (SOUNDS.some((s) => s.scene === st.si + 1)) badges.push('真实环境音');
        badges.push('双层纸纹视差');
        badges.push('字幕自动避让');
        return (
          <div style={{
            position: 'absolute', right: 18, top: 16, display: 'flex', flexDirection: 'column',
            gap: 4, alignItems: 'flex-end', pointerEvents: 'none', zIndex: 1000,
          }}>
            {badges.map((b) => (
              <div key={b} style={{
                fontFamily: 'Consolas, monospace', fontSize: 21, fontWeight: 600, color: '#1A1E2A',
                background: 'rgba(255,250,238,0.9)', border: '1px solid rgba(26,30,42,0.3)',
                borderRadius: 5, padding: '4px 12px',
              }}>{b}</div>
            ))}
          </div>
        );
      })()}

      {/* 真实环境音（只取现成采集录音，不用合成音） */}
      {SOUNDS.filter((s) => s.scene === st.si + 1).map((s) => (
        <Sequence key={s.src} from={sd.startFrame} durationInFrames={s.len} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
      {ANNOT_SET.has(st.si + 1) && (st.phase === 'sidestep' || st.phase === 'video') && (
        <Sequence from={frame} durationInFrames={45} layout="none">
          <Audio src={staticFile('素材/音效库/17现成采集/转场/1490-fast-whoosh-transition.mp3')} volume={0.15} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

let _vw = 1920;
function stageWidthScale() {
  try {
    const el = document.getElementById('__stage');
    return el ? clamp(el.clientWidth / 1920, 0.2, 1.2) : 1;
  } catch { return 1; }
}
