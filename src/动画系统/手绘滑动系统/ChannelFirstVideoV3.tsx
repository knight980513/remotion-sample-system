import React, { useMemo } from 'react';
import { z } from 'zod';
import { useCurrentFrame, interpolate, Easing, staticFile } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { SketchFilter } from './SketchFilter';
import { 本地字体 } from "../../字体/本地字体";
import { FILL_PATH } from './fill_path';
import { REFERENCE_PATHS } from './ReferencePaths';
import { buildAnimPlan, computePathInfo, type AnimPlan, type PathInfo } from './algorithm/svg-draw-algorithm';
import { SVG_LINEART_13 } from './lineart13';
import { LINEART_16_PATHS, LINEART_16_STROKES } from './lineart16';
import { LINEART_ICONS_PATHS, LINEART_ICONS_STROKES } from './lineart-icons';
import 镜头感_PATHS from './镜头感';
import { CAT_DRINKING_PATHS } from './cat_drinking_paths';
import { GREEN_HAIR_V2_PATHS, GREEN_HAIR_V2_FILLS, GREEN_HAIR_V2_STROKES } from './green-hair-v2';
import type { RegionData } from './region-data';
import * as CheckMark from './sub-anims/check-mark';
import * as Bubble from './sub-anims/bubble';
import { SlotCamera } from './SlotCamera';
// SUN_PATHS 内联（原来自 ChannelFirstVideoV5，避免跨文件依赖）
export const SUN_PATHS = [
  'M 100 40 A 60 60 0 1 0 100 160 A 60 60 0 1 0 100 40 Z',
  'M 70 92 Q 79 80 88 92', 'M 112 92 Q 121 80 130 92',
  'M 78 116 Q 100 138 122 116', 'M 58 110 Q 64 118 70 110', 'M 130 110 Q 136 118 142 110',
  'M 100 32 L 100 16','M 148 52 L 158 42','M 168 100 L 184 100','M 148 148 L 158 158','M 100 168 L 100 184','M 52 148 L 42 158','M 32 100 L 16 100','M 52 52 L 42 42',
];
const artFont = 本地字体('ZCOOL KuaiLe', 'fonts/ZCOOLKuaiLe-Regular.ttf');

const LEFT_W = 1200;
const SLOT_X = 240;
const SLOT_W = LEFT_W;
const SLOT_H = 690;
const TOP_OFFSET = 80;
const SVG_SZ = 200;
const SCALE = 2.5;
const SCRIBBLE_PASSES = 5;
const SCRIBBLE_EXTRA = 18;
const SLIDE_DIST = LEFT_W;
const SLIDE_DUR = 10;
const INITIAL_DELAY = 20;
const STROKE_PX = 4;
const PAD = 40;
const FONT_WEIGHT = 10;

const SEQ_CLUSTER_VIEW_BOX_13 = { width: 300, height: 300 };
const SEQ_CLUSTER_PLAN_13: AnimPlan = (() => {
  try {
    const pathInfos: PathInfo[] = [];
    SVG_LINEART_13.forEach((d) => {
      try {
        const info = computePathInfo(d);
        if (info.length > 0 && isFinite(info.length)) pathInfos.push(info);
      } catch {}
    });
    return buildAnimPlan(pathInfos, 'sequential-clustered', SEQ_CLUSTER_VIEW_BOX_13, {
      sequentialClustered: { proximityThreshold: 30 },
      groupDuration: 2,
    });
  } catch {
    return { groups: [], groupTimings: [], totalDrawFrames: 0, shortRevealFrame: null } as AnimPlan;
  }
})();
const SEQ_CLUSTER_HOLD_13 = 10;
const SEQ_CLUSTER_DURATION_13 = SEQ_CLUSTER_PLAN_13.totalDrawFrames + SEQ_CLUSTER_HOLD_13;

const PEN_HOLD = 10;

type SlotIndex = 0 | 1 | 2;
interface SvgContent { type: 'svg'; subpaths: string[]; stroke?: string; strokes?: (string | null)[]; strokeWidth?: number; fillColor?: string; fillColors?: (string | null)[]; }
interface RevealContent { type: 'reveal'; src: string; dir: 'ltr' | 'ttb'; }
interface PullInContent { type: 'pull-in'; src: string; from: 'left' | 'right' | 'top' | 'bottom'; tilt?: number; }
interface ImageContent { type: 'image'; src: string; fadeFrames?: number; }
interface SeqClusteredSvgContent { type: 'seq-clustered-svg'; subpaths: string[]; stroke?: string; strokeWidth?: number; }
interface WaveSvgContent { type: 'wave-svg'; subpaths: string[]; stroke?: string; strokeWidth?: number; }
type SlotContent = SvgContent | RevealContent | PullInContent | ImageContent | SeqClusteredSvgContent | WaveSvgContent;

type LensPhase =
  | { type: 'push-in'; from?: number; to?: number }
  | { type: 'pull-out'; from?: number; to?: number }
  | { type: 'pan'; dir: 'left' | 'right' | 'up' | 'down'; dist?: number }
  | { type: 'focus'; on: 'current-path'; padding?: number; pathIndex?: number; maxScale?: number }
  | { type: 'breath'; min?: number; max?: number; speed?: number }
  | { type: 'float'; amp?: number; speed?: number; rotAmp?: number }
  | { type: 'shake'; intensity?: number }
  | { type: 'spin'; degrees?: number }
  | { type: 'perspective'; fromAngle?: number; toAngle?: number; fromScale?: number; toScale?: number }
  | { type: 'flip-y' }
  | { type: 'zoom-track'; zoomTo?: number; zoomDX?: number; trackDist?: number; dir?: 'left' | 'right' };

type LensEffect =
  | { type: 'none' }
  | LensPhase
  | { type: 'phased'; phases: LensPhase[] };

function offsetPath(d: string, dx: number, dy: number): string {
  // Only offset uppercase (absolute) commands; leave lowercase (relative) unchanged.
  return d.replace(/([MLCQSTA])\s*([\d.\s,-]*)/g, (_, cmd, coords) => {
    const nums = coords.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (cmd === 'A') {
      const result: number[] = [];
      for (let i = 0; i + 6 < nums.length; i += 7) {
        result.push(nums[i], nums[i+1], nums[i+2], nums[i+3], nums[i+4]);
        result.push(nums[i+5] + dx, nums[i+6] + dy);
      }
      return `A ${result.join(' ')}`;
    }
    const result: number[] = [];
    for (let i = 0; i + 1 < nums.length; i += 2) {
      result.push(nums[i] + dx, nums[i+1] + dy);
    }
    return `${cmd} ${result.join(' ')}`;
  });
}

interface CameraState {
  x: number;
  y: number;
  scale: number;
}

interface CarouselEntry {
  content: SlotContent;
  duration: number;
  note?: string;
  camera?: { from: CameraState; to: CameraState; delay?: number; cameraDuration?: number };
  secondPaths?: string[];
  secondStrokes?: (string | null)[];
  secondFillColors?: (string | null)[];
  secondStrokeWidth?: number;
  lens?: LensEffect;
  depth?: number;
  noPen?: boolean;
  drawDuration?: number;
  lensDelay?: number;
  overlayImage?: string;
  overlayFadeFrames?: number;
  overlayW?: number;
  overlayH?: number;
  renderStrokeWidth?: number;
  revealWithStroke?: boolean;
  noShake?: boolean;
  floatShadow?: number;
  sketchy?: boolean;
  regionReveal?: { clipPath: string; fillPath: string; fillLen: number; sw: number; duration: number }[];
}

const DUAL_OFFSET = 640;
const DUAL_GREEN_HAIR = [
  ...GREEN_HAIR_V2_PATHS,
  ...GREEN_HAIR_V2_PATHS.map(p => offsetPath(p, DUAL_OFFSET, 0)),
];

const DUAL_GREEN_FILLS = [...GREEN_HAIR_V2_FILLS, ...GREEN_HAIR_V2_FILLS];
const DUAL_GREEN_STROKES = [...GREEN_HAIR_V2_STROKES, ...GREEN_HAIR_V2_STROKES];

const CAROUSEL: CarouselEntry[] = [
  { content: { type: 'svg', subpaths: REFERENCE_PATHS, stroke: '#000', strokeWidth: 3 }, duration: 1, note: 'SketchPathFill · 多个长路径顺序绘制' },
  { content: { type: 'wave-svg', subpaths: FILL_PATH, stroke: '#000', strokeWidth: 20 }, duration: 1, note: 'SketchPathFill · 3D 波浪效果 wave-svg' },
  { content: { type: 'reveal', src: 'romantic-scene.jpg', dir: 'ttb' }, duration: 50 },
  { content: { type: 'svg', subpaths: CAT_DRINKING_PATHS, stroke: '#000', strokeWidth: 8 }, duration: 1, note: 'SketchPathFill · 小猫喝水' },
  { content: { type: 'image', src: 'VideoScribe-4.png' }, duration: 30, note: 'VideoScribe 技术解析 (4)' },
  { content: { type: 'svg', subpaths: CAT_DRINKING_PATHS, stroke: '#000', strokeWidth: 8 }, duration: 85, note: '小猫喝水 → 缩小旋转 → 绿色头发', secondPaths: GREEN_HAIR_V2_PATHS, secondStrokes: GREEN_HAIR_V2_STROKES, secondFillColors: GREEN_HAIR_V2_FILLS, secondStrokeWidth: 3 },
  { content: { type: 'svg', subpaths: GREEN_HAIR_V2_PATHS, stroke: '#000', strokes: GREEN_HAIR_V2_STROKES, strokeWidth: 3, fillColors: GREEN_HAIR_V2_FILLS }, duration: 85, note: '画局部→拉远展示全貌', camera: { from: { x: -16, y: -20, scale: 2.5 }, to: { x: 0, y: 0, scale: 0.9 }, delay: 0, cameraDuration: 50 }, floatShadow: 0.2 },
  { content: { type: 'svg', subpaths: GREEN_HAIR_V2_PATHS, stroke: '#000', strokes: GREEN_HAIR_V2_STROKES, strokeWidth: 3, fillColors: GREEN_HAIR_V2_FILLS }, duration: 85, note: '画全貌→推进展示局部', camera: { from: { x: 0, y: 0, scale: 0.8 }, to: { x: -14, y: -27, scale: 2.2 }, delay: 0, cameraDuration: 50 }, floatShadow: 0.2 },

  // ── 后续镜头运动条目（均使用 GREEN_HAIR_V2 SVG）──
  { content: { type: 'svg', subpaths: DUAL_GREEN_HAIR, stroke: '#000', strokes: DUAL_GREEN_STROKES, strokeWidth: 3, fillColors: DUAL_GREEN_FILLS }, drawDuration: 80, duration: 165, note: '⑧ 画出两个→平滑放大+右移展示第二个', lens: { type: 'zoom-track', zoomTo: 1.3, zoomDX: 210, trackDist: 420, dir: 'right' }, lensDelay: 4 },
  { content: { type: 'svg', subpaths: GREEN_HAIR_V2_PATHS, stroke: '#000', strokes: GREEN_HAIR_V2_STROKES, strokeWidth: 3, fillColors: GREEN_HAIR_V2_FILLS }, drawDuration: 40, duration: 140, noPen: true, note: '⑨ 上→回中→左→回中→Y轴自翻转', lens: { type: 'phased', phases: [{ type: 'pan', dir: 'up', dist: 80 }, { type: 'pan', dir: 'down', dist: 80 }, { type: 'pan', dir: 'left', dist: 80 }, { type: 'pan', dir: 'right', dist: 80 }, { type: 'flip-y' }] } },
  { content: { type: 'svg', subpaths: GREEN_HAIR_V2_PATHS, stroke: '#000', strokes: GREEN_HAIR_V2_STROKES, strokeWidth: 3, fillColors: GREEN_HAIR_V2_FILLS }, drawDuration: 40, duration: 145, noPen: true, note: '⑩ 360°旋转→聚焦眼睛', lens: { type: 'phased', phases: [{ type: 'spin', degrees: 360 }, { type: 'focus', on: 'current-path', padding: 30, pathIndex: 5 }] } },
  { content: { type: 'svg', subpaths: GREEN_HAIR_V2_PATHS, stroke: '#000', strokes: GREEN_HAIR_V2_STROKES, strokeWidth: 3, fillColors: GREEN_HAIR_V2_FILLS }, drawDuration: 40, duration: 110, noPen: false, note: '⑪ 手绘路径(前40f)→2D倾斜3D透视', lens: { type: 'perspective', fromAngle: 0, toAngle: -18, fromScale: 1, toScale: 0.72 } },
  { content: { type: 'svg', subpaths: LINEART_16_PATHS, stroke: '#000', strokes: LINEART_16_STROKES, strokeWidth: 3 }, duration: 0, note: '⑫ 手绘 lineart16 (114 paths)' },
  { content: { type: 'svg', subpaths: LINEART_ICONS_PATHS, stroke: '#000', strokes: LINEART_ICONS_STROKES, strokeWidth: 3 }, duration: 60, note: '⑬ 手绘图标: 沙漏·时钟·电视·笔记本' },

  // ── 以下来自 SexEdSceneV2 (条目3/5/6/7/11) ──
  { content: { type: 'svg', subpaths: SVG_LINEART_13, stroke: '#000', strokeWidth: 1 }, duration: 1, noShake: true, note: 'SketchPathFill · perPathShake 2px + gentleShake' },
  { content: { type: 'reveal', src: 'romantic-scene.jpg', dir: 'ltr' }, duration: 50 },
  { content: { type: 'reveal', src: 'romantic-scene.jpg', dir: 'ttb' }, duration: 50 },
  { content: { type: 'pull-in', src: 'romantic-scene.jpg', from: 'left', tilt: 8 }, duration: 40 },
  { content: { type: 'seq-clustered-svg', subpaths: SVG_LINEART_13, stroke: '#000', strokeWidth: 1 }, duration: SEQ_CLUSTER_DURATION_13, note: 'SketchPathFill · seq-clustered lineart13' },

  // ── 以下来自 SexEdScene (条目3/5) ──
  { content: { type: 'svg', subpaths: CheckMark.subpaths, stroke: CheckMark.defaults.stroke, fillColor: CheckMark.defaults.fillColor }, duration: CheckMark.defaults.duration, note: 'SketchPathFill · 顺序绘制 + 填充' },
  { content: { type: 'svg', subpaths: Bubble.subpaths, stroke: Bubble.defaults.stroke, fillColor: Bubble.defaults.fillColor }, duration: Bubble.defaults.duration, note: 'SketchPathFill · 顺序绘制 + 填充' },
  { content: { type: 'svg', subpaths: SUN_PATHS, stroke: '#2d3436', strokeWidth: 4 }, drawDuration: 90, duration: 260, lensDelay: 8, floatShadow: 1, sketchy: true, renderStrokeWidth: 3.4, lens: { type: 'phased', phases: [{ type: 'push-in', from: 1, to: 1.12 }, { type: 'float', amp: 14, speed: 0.08, rotAmp: 3 }] }, note: 'SketchPathFill · 微笑太阳 · 粗笔手绘 · 凌空漂浮' },
];

interface ItemInst {
  arrayIndex: number;
  slot: SlotIndex;
  page: number;
  content: SlotContent;
  startFrame: number;
  duration: number;
  fillReadyFrame: number;
  isScribble?: boolean;
  isCarryOver?: boolean;
  renderScale?: number;
  renderOffsetX?: number;
  renderOffsetY?: number;
  renderStrokeWidth?: number;
  wavePhase?: number;
  waveDepth?: number;
  cameraConfig?: { from: CameraState; to: CameraState };
  entryStartFrame?: number;
  entryDuration?: number;
  cameraStartFrame?: number;
  cameraDuration?: number;
  postAnim?: { targetScale: number; targetX: number; targetY: number; targetRotate?: number; startFrame: number; duration: number };
  note?: string;
  lens?: LensEffect;
  depth?: number;
  noPen?: boolean;
  hidePenFrame?: number;
  lensStartFrame?: number;
  lensDuration?: number;
  entrySubpaths?: string[];
  svgCenterX?: number;
  overlaySrc?: string;
  overlayFadeFrames?: number;
  overlayStartFrame?: number;
  overlayW?: number;
  overlayH?: number;
  revealWithStroke?: boolean;
  scribblePath?: string;
  noShake?: boolean;
  fillClipPath?: string;
  floatShadow?: number;
  sketchy?: boolean;
  regionReveal?: { clipPath: string; fillPath: string; fillLen: number; sw: number; duration: number; startFrame: number }[];
}

function splitDur(total: number, paths: string[]): number[] {
  if (paths.length === 0) return [];
  const MIN_FR = 6;
  const lens = paths.map(p => {
    try { return Math.max(1, new svgPathProperties(p).getTotalLength()); }
    catch { return 1; }
  });
  const sum = lens.reduce((a, b) => a + b, 0);
  let alloc = lens.map(l => Math.max(MIN_FR, Math.floor(total * l / sum)));
  let cur = alloc.reduce((a, b) => a + b, 0);
  let diff = cur - total;
  if (diff > 0) {
    const over = alloc.map((v, i) => ({ v, i })).filter(x => x.v > MIN_FR).sort((a, b) => b.v - a.v);
    for (const o of over) {
      if (diff <= 0) break;
      const take = Math.min(o.v - MIN_FR, diff);
      alloc[o.i] -= take; diff -= take;
    }
  } else if (diff < 0) {
    for (let i = 0; i < alloc.length && diff < 0; i++) { alloc[i]++; diff++; }
  }
  return alloc;
}

function computeBBox(paths: string[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of paths) {
    try {
      const props = new svgPathProperties(p);
      const len = props.getTotalLength();
      const steps = Math.min(50, Math.max(5, Math.floor(len / 3)));
      for (let i = 0; i <= steps; i++) {
        const pt = props.getPointAtLength(len * i / steps);
        if (pt.x < minX) minX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y > maxY) maxY = pt.y;
      }
    } catch {}
  }
  if (minX === Infinity) return { minX: 0, minY: 0, maxX: 200, maxY: 200 };
  const pad = 4;
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}

function dursByPathLength(subs: string[]): number[] {
  const plens = subs.map(p => {
    try { return Math.round(new svgPathProperties(p).getTotalLength()); } catch { return 1000; }
  });
  const sorted = [...plens].sort((a, b) => a - b);
  const total = sorted.length;
  const thr20 = sorted[Math.floor(total * 0.20)];
  const thr80 = sorted[Math.floor(total * 0.80)];
  return plens.map(pl => {
    if (pl > thr80) return 3;
    if (pl > thr20) return 2;
    return 1;
  });
}

function genScribbleZigzag(bbox: { minX: number; minY: number; maxX: number; maxY: number }, passes: number, wobbleAmp = 3): string {
  const xMin = bbox.minX;
  const xMax = bbox.maxX;
  const step = (bbox.maxY - bbox.minY) / (passes + 1);
  let d = `M ${xMin + Math.sin(1 * 1.7) * wobbleAmp} ${bbox.minY + step + Math.cos(1 * 2.3) * wobbleAmp}`;
  for (let i = 0; i < passes; i++) {
    const y = bbox.minY + step * (i + 1);
    const wobX = Math.sin(i * 1.7 + 0.5) * wobbleAmp;
    const wobY = Math.cos(i * 2.3 + 1.2) * wobbleAmp;
    d += ` L ${xMax + wobX} ${y + wobY}`;
    if (i + 1 < passes) {
      const nextY = bbox.minY + step * (i + 2);
      const wobX2 = Math.sin((i + 0.5) * 1.7 + 0.5) * wobbleAmp;
      const wobY2 = Math.cos((i + 0.5) * 2.3 + 1.2) * wobbleAmp;
      d += ` L ${xMin + wobX2} ${nextY + wobY2}`;
    }
  }
  return d;
}

function pageSlotForIndex(i: number): { page: number; slot: SlotIndex } {
  if (i === 0) return { page: 0, slot: 0 as SlotIndex };
  if (i === 1) return { page: 0, slot: 1 as SlotIndex };
  return { page: i - 1, slot: 1 as SlotIndex };
}

interface TimelineResult {
  items: ItemInst[];
  pageTransitions: { page: number; startFrame: number }[];
  totalFrames: number;
}

function computeLens(
  frame: number,
  item: ItemInst
): { scale: number; dx: number; dy: number; rotate: number; skewX: number; flipX: number } {
  const lens = item.lens;
  if (!lens || lens.type === 'none') return { scale: 1, dx: 0, dy: 0, rotate: 0, skewX: 0, flipX: 1 };

  if (lens.type === 'phased') {
    const phases = lens.phases;
    const start = item.lensStartFrame ?? item.startFrame;
    const dur = item.lensDuration ?? item.duration;
    const phaseDur = Math.max(1, Math.floor(dur / phases.length));
    const local = frame - start;
    const phaseIdx = Math.min(phases.length - 1, Math.floor(local / phaseDur));
    const phaseT = (local - phaseIdx * phaseDur) / phaseDur;
    const inner = { ...phases[phaseIdx] } as LensEffect;
    const phaseItem = { ...item, lens: inner, lensStartFrame: start + phaseIdx * phaseDur, lensDuration: phaseDur };
    return computeLens(frame, phaseItem);
  }

  const start = item.lensStartFrame ?? item.startFrame;
  const dur = item.lensDuration ?? item.duration;
  const local = frame - start;
  const t = dur > 0 ? Math.max(0, Math.min(1, local / dur)) : 1;

  switch (lens.type) {
    case 'push-in': {
      const from = lens.from ?? 1;
      const to = lens.to ?? 2.5;
      const s = interpolate(t, [0, 1], [from, to], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        easing: Easing.bezier(0.3, 0, 0.2, 1),
      });
      return { scale: s, dx: 0, dy: 0, rotate: 0, skewX: 0, flipX: 1 };
    }
    case 'pull-out': {
      const from = lens.from ?? 2.5;
      const to = lens.to ?? 1;
      const s = interpolate(t, [0, 1], [from, to], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      });
      return { scale: s, dx: 0, dy: 0, rotate: 0, skewX: 0, flipX: 1 };
    }
    case 'pan': {
      const dist = lens.dist ?? 200;
      const d = interpolate(t, [0, 1], [0, dist], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        easing: Easing.bezier(0.4, 0, 0.2, 1),
      });
      const dx = lens.dir === 'left' ? d : lens.dir === 'right' ? -d : 0;
      const dy = lens.dir === 'up' ? d : lens.dir === 'down' ? -d : 0;
      return { scale: 1, dx, dy, rotate: 0, skewX: 0, flipX: 1 };
    }
    case 'focus': {
      if (lens.on === 'current-path' && item.content.type === 'svg') {
        const entrySubs = item.entrySubpaths ?? item.content.subpaths;
        const path = entrySubs[lens.pathIndex ?? 0];
        const bbox = computeBBox([path]);
        const cx = (bbox.minX + bbox.maxX) / 2;
        const cy = (bbox.minY + bbox.maxY) / 2;
        const pad = lens.padding ?? 20;
        const itemScale = item.renderScale ?? SCALE;
        const targetScale = Math.min(
          SLOT_W / Math.max(1, (bbox.maxX - bbox.minX + pad * 2) * itemScale),
          SLOT_H / Math.max(1, (bbox.maxY - bbox.minY + pad * 2) * itemScale)
        );
        const maxS = lens.maxScale ?? 4;
        const s = interpolate(t, [0, 1], [1, Math.min(targetScale, maxS)], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        });
        const slotCX = SLOT_W / 2;
        const slotCY = SLOT_H / 2;
        const ox = item.renderOffsetX ?? (SLOT_W - SVG_SZ * itemScale) / 2;
        const oy = item.renderOffsetY ?? (SLOT_H - SVG_SZ * itemScale) / 2;
        const actualCX = ox + cx * itemScale;
        const actualCY = oy + cy * itemScale;
        const dx = slotCX - actualCX;
        const dy = slotCY - actualCY;
        return { scale: s, dx, dy, rotate: 0, skewX: 0, flipX: 1 };
      }
      return { scale: 1, dx: 0, dy: 0, rotate: 0, skewX: 0, flipX: 1 };
    }
    case 'breath': {
      const min = lens.min ?? 0.97;
      const max = lens.max ?? 1.03;
      const speed = lens.speed ?? 0.1;
      const phase = Math.sin(frame * speed) * 0.5 + 0.5;
      const s = min + (max - min) * phase;
      const rotate = Math.sin(frame * speed * 1.3) * 4;
      return { scale: s, dx: 0, dy: 0, rotate, skewX: 0, flipX: 1 };
    }
    case 'float': {
      const amp = lens.amp ?? 12;
      const speed = lens.speed ?? 0.08;
      const rotAmp = lens.rotAmp ?? 3;
      const dy = Math.sin(frame * speed) * amp;
      const s = 1 + Math.sin(frame * speed * 0.7) * 0.015;
      const rotate = Math.sin(frame * speed * 1.3) * rotAmp;
      return { scale: s, dx: 0, dy, rotate, skewX: 0, flipX: 1 };
    }
    case 'shake': {
      const int = lens.intensity ?? 3;
      const seed = item.arrayIndex * 997;
      const dx = (Math.sin(frame * 0.9 + seed) + Math.cos(frame * 1.3)) * int;
      const dy = (Math.cos(frame * 0.7 + seed) + Math.sin(frame * 1.1)) * int;
      return { scale: 1, dx, dy, rotate: 0, skewX: 0, flipX: 1 };
    }
    case 'spin': {
      const degrees = lens.degrees ?? 360;
      const angle = interpolate(t, [0, 1], [0, degrees], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      });
      return { scale: 1, dx: 0, dy: 0, rotate: angle, skewX: 0, flipX: 1 };
    }
    case 'perspective': {
      const fromAngle = lens.fromAngle ?? 0;
      const toAngle = lens.toAngle ?? -15;
      const fromScale = lens.fromScale ?? 1;
      const toScale = lens.toScale ?? 0.75;
      const angle = interpolate(t, [0, 1], [fromAngle, toAngle], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      });
      const s = interpolate(t, [0, 1], [fromScale, toScale], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      });
      return { scale: s, dx: 0, dy: 0, rotate: 0, skewX: angle, flipX: 1 };
    }
    case 'flip-y': {
      const angle = t * Math.PI;
      return { scale: 1, dx: 0, dy: 0, rotate: 0, skewX: 0, flipX: Math.cos(angle) };
    }
    case 'zoom-track': {
      const zoomTo = lens.zoomTo ?? 1.4;
      const zoomDX = lens.zoomDX ?? 0;
      const trackDist = lens.trackDist ?? 400;
      const dir = lens.dir ?? 'right';
      const zoomEnd = 0.4;
      const zoomT = Math.min(1, t / zoomEnd);
      const trackT = Math.max(0, (t - zoomEnd) / (1 - zoomEnd));
      const scale = interpolate(zoomT, [0, 1], [1, zoomTo], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.2, 1) });
      const trackDX = trackT * trackDist;
      const dx = zoomDX * zoomT + (dir === 'right' ? -trackDX : trackDX);
      return { scale, dx, dy: 0, rotate: 0, skewX: 0, flipX: 1 };
    }
    default:
      return { scale: 1, dx: 0, dy: 0, rotate: 0, skewX: 0, flipX: 1 };
  }
}

function buildCarousel(entries: CarouselEntry[], config?: { slideDur?: number; initialDelay?: number; strokePx?: number }): TimelineResult {
  const { slideDur = SLIDE_DUR, initialDelay = INITIAL_DELAY, strokePx = STROKE_PX } = config ?? {};
  const items: ItemInst[] = [];
  const pageTransitions: { page: number; startFrame: number }[] = [{ page: 0, startFrame: 0 }];
  let cur = initialDelay;
  let maxEndFrame = 0;

  entries.forEach((ent, i) => {
    const f_i = cur;
    const { page, slot } = pageSlotForIndex(i);
    let drawEnd = 0;
    let pureDrawEnd = 0;
    const itemStartIdx = items.length;
    const camSrc = ent.camera ? { cameraConfig: ent.camera, entryStartFrame: cur, entryDuration: ent.duration } : {};

    const netDraw = ent.drawDuration ?? (ent.content.type === 'svg' ? ent.duration : 0);
    const lensExtra = ent.content.type === 'svg' && (ent.content as SvgContent).fillColor ? SCRIBBLE_EXTRA : 0;
    const lensSF = cur + netDraw + lensExtra + (ent.lensDelay ?? 0);
    const lensDur = Math.max(0, ent.duration - netDraw - lensExtra - (ent.lensDelay ?? 0));
    const lensFields = ent.lens ? { lens: ent.lens, lensStartFrame: lensSF, lensDuration: lensDur, depth: ent.depth, noPen: ent.noPen, floatShadow: ent.floatShadow, sketchy: ent.sketchy } : { depth: ent.depth, noPen: ent.noPen, floatShadow: ent.floatShadow, sketchy: ent.sketchy };

    if (ent.content.type === 'svg') {
      const svgC = ent.content as SvgContent;
      const subs = svgC.subpaths;
      let durs: number[];
      if (subs === REFERENCE_PATHS || subs === SVG_LINEART_13 || subs === LINEART_16_PATHS || subs === 镜头感_PATHS.paths) {
        durs = dursByPathLength(subs);
        const totalDraw = durs.reduce((a, b) => a + b, 0);
        ent.duration = totalDraw;
      } else {
        durs = splitDur(ent.drawDuration ?? ent.duration, subs);
      }
      let subCur = cur;

      const bbox = computeBBox(subs);
      const itemW = bbox.maxX - bbox.minX;
      const itemH = bbox.maxY - bbox.minY;
      const slotW = LEFT_W;
      const fitScale = Math.min(slotW / itemW, SLOT_H / itemH) * 0.85;
      const centerX = (bbox.minX + bbox.maxX) / 2;
      const centerY = (bbox.minY + bbox.maxY) / 2;
      const rOffX = slotW / 2 - centerX * fitScale;
      const rOffY = SLOT_H / 2 - centerY * fitScale;
  const sw = Math.max(1, Math.round(strokePx / fitScale));
  const rd = { renderScale: fitScale, renderOffsetX: rOffX, renderOffsetY: rOffY, renderStrokeWidth: ent.renderStrokeWidth ?? sw };

  if (svgC.fillColor) {
        const closedPaths = subs.filter(sp => /Z\s*$/i.test(sp));
        const clipD = closedPaths.length > 0 ? closedPaths.join(' ') : undefined;
        const scribblePath = genScribbleZigzag(bbox, SCRIBBLE_PASSES, 3);

      subs.forEach((sp, spi) => {
        items.push({
          arrayIndex: i, page, slot,
          content: {
            type: 'svg' as const, subpaths: [sp],
            stroke: svgC.strokes?.[spi] ?? svgC.stroke, strokeWidth: svgC.strokeWidth,
          fillColor: undefined,
        },
        startFrame: subCur, duration: durs[spi],
        fillReadyFrame: Infinity,
        note: ent.note,
        ...lensFields,
        ...rd,
      });
      subCur += durs[spi];
      });

      items.push({
        arrayIndex: i, page, slot,
        content: {
          type: 'svg' as const, subpaths: [scribblePath],
          stroke: svgC.fillColor, strokeWidth: 8,
        },
        startFrame: subCur, duration: SCRIBBLE_EXTRA,
        fillReadyFrame: Infinity,
        isScribble: true,
        fillClipPath: clipD,
        note: ent.note,
        ...lensFields,
        ...rd,
      });
      cur += SCRIBBLE_EXTRA;
      drawEnd = subCur + SCRIBBLE_EXTRA;
      pureDrawEnd = subCur + SCRIBBLE_EXTRA;
        } else if (ent.secondPaths != null) {
          const pathsB = ent.secondPaths;
          const bboxA = computeBBox(subs);
          const bboxB = computeBBox(pathsB);
          const fitA = Math.min(LEFT_W / (bboxA.maxX - bboxA.minX), SLOT_H / (bboxA.maxY - bboxA.minY)) * 0.85;
          const fitB = Math.min(LEFT_W / (bboxB.maxX - bboxB.minX), SLOT_H / (bboxB.maxY - bboxB.minY)) * 0.85;
          const centA = { x: (bboxA.minX + bboxA.maxX) / 2, y: (bboxA.minY + bboxA.maxY) / 2 };
          const centB = { x: (bboxB.minX + bboxB.maxX) / 2, y: (bboxB.minY + bboxB.maxY) / 2 };
          const rdxA = { renderScale: fitA, renderOffsetX: LEFT_W / 2 - centA.x * fitA, renderOffsetY: SLOT_H / 2 - centA.y * fitA, renderStrokeWidth: Math.max(1, Math.round(strokePx / fitA)) };
          const rdxB = { renderScale: fitB, renderOffsetX: LEFT_W / 2 - centB.x * fitB, renderOffsetY: SLOT_H / 2 - centB.y * fitB, renderStrokeWidth: Math.max(1, Math.round(strokePx / fitB)) };

          const dursA = splitDur(Math.floor(ent.duration * 0.3), subs);
          const shrinkDur = 15;
          const drawADur = dursA.reduce((a, b) => a + b, 0);
          const remain = Math.max(1, ent.duration - drawADur - shrinkDur);
          const dursB = splitDur(remain, pathsB);
          let subCur = cur;
          const shrinkStart = cur + drawADur;

          subs.forEach((sp, spi) => {
            items.push({
              arrayIndex: i, page, slot,
              content: { type: 'svg' as const, subpaths: [sp], stroke: svgC.stroke, strokeWidth: svgC.strokeWidth },
              startFrame: subCur, duration: dursA[spi],
              fillReadyFrame: subCur + dursA[spi],
              postAnim: { targetScale: 0.35, targetX: -SLOT_W * 0.35, targetY: -SLOT_H * 0.35, targetRotate: 720, startFrame: shrinkStart, duration: shrinkDur },
              note: ent.note, ...camSrc, ...lensFields, ...rdxA,
            });
            subCur += dursA[spi];
          });

          subCur = shrinkStart + shrinkDur;

          pathsB.forEach((sp, spi) => {
            const perFillColor = ent.secondFillColors?.[spi] ?? undefined;
            items.push({
              arrayIndex: i, page, slot,
              content: { type: 'svg' as const, subpaths: [sp], stroke: ent.secondStrokes?.[spi] ?? '#000', strokeWidth: ent.secondStrokeWidth ?? 3, fillColor: perFillColor },
              startFrame: subCur, duration: dursB[spi],
              fillReadyFrame: perFillColor ? subCur : subCur + dursB[spi],
              note: ent.note, ...camSrc, ...lensFields, ...rdxB,
            });
            subCur += dursB[spi];
          });

          ent.duration = drawADur + shrinkDur + dursB.reduce((a, b) => a + b, 0);
          drawEnd = subCur;
          cur = subCur;
          pureDrawEnd = subCur;
          } else {
          const svgCenterX = (bbox.minX + bbox.maxX) / 2;
          subs.forEach((sp, spi) => {
            const perFillColor = svgC.fillColors?.[spi] ?? undefined;
            const item: ItemInst = {
              arrayIndex: i, page, slot,
              content: {
                type: 'svg' as const, subpaths: [sp],
                stroke: svgC.strokes?.[spi] ?? svgC.stroke, strokeWidth: svgC.strokeWidth,
                fillColor: perFillColor,
              },
              startFrame: subCur, duration: durs[spi],
              fillReadyFrame: perFillColor ? subCur : subCur + durs[spi],
              note: ent.note,
              ...camSrc,
              ...lensFields,
              ...rd,
              entrySubpaths: subs,
              svgCenterX,
              hidePenFrame: ent.drawDuration ? cur + ent.drawDuration : undefined,
              noShake: ent.noShake || undefined,
            };
            items.push(item);
            subCur += durs[spi];
          });
          drawEnd = subCur;
          pureDrawEnd = subCur;
          if (ent.camera) {
            const drawFrames = drawEnd - cur;
            const camDur = ent.camera.cameraDuration ?? 45;
            const camDelay = ent.camera.delay ?? 0;
            const cs = drawEnd + camDelay;
            ent.duration = drawFrames + camDur;
            for (let j = items.length - subs.length; j < items.length; j++) {
              items[j].cameraStartFrame = cs;
              items[j].cameraDuration = camDur;
            }
          }
          if (ent.overlayImage) {
            const overlayW = ent.overlayW ?? (bbox.maxX - bbox.minX);
            const overlayH = ent.overlayH ?? (bbox.maxY - bbox.minY);
            if (ent.regionReveal && ent.regionReveal.length > 0) {
              // 逐区渐现：每个区域有独立的 clipPath + fillPath
              let regionStart = subCur + slideDur;
              const regionReveals = ent.regionReveal.map(r => {
                const startFrame = regionStart;
                regionStart += r.duration;
                return { ...r, startFrame };
              });
              for (let j = items.length - subs.length; j < items.length; j++) {
                items[j].overlaySrc = ent.overlayImage;
                items[j].overlayStartFrame = subCur + slideDur;
                items[j].overlayW = overlayW;
                items[j].overlayH = overlayH;
                items[j].overlayFadeFrames = regionReveals[regionReveals.length - 1].startFrame + regionReveals[regionReveals.length - 1].duration - subCur;
                items[j].regionReveal = regionReveals;
              }
              drawEnd = regionStart;
            } else {
              // 普通整体淡入
              const fadeFrames = ent.overlayFadeFrames ?? 30;
              const scribbleBbox = ent.revealWithStroke ? bbox : null;
              const scribblePath = scribbleBbox ? genScribbleZigzag(scribbleBbox, SCRIBBLE_PASSES, 3) : null;
              const overlayEnd = subCur + slideDur + fadeFrames;
              for (let j = items.length - subs.length; j < items.length; j++) {
                items[j].overlaySrc = ent.overlayImage;
                items[j].overlayStartFrame = subCur + slideDur;
                items[j].overlayW = overlayW;
                items[j].overlayH = overlayH;
                items[j].overlayFadeFrames = fadeFrames;
                if (ent.revealWithStroke) {
                  items[j].revealWithStroke = true;
                  items[j].scribblePath = scribblePath!;
                }
              }
              drawEnd = overlayEnd;
            }
          }
    }
    } else if (ent.content.type === 'seq-clustered-svg') {
      const sC = ent.content as SeqClusteredSvgContent;
      const usePaths = sC.subpaths;
      const bbox = computeBBox(usePaths);
      const itemW = bbox.maxX - bbox.minX;
      const itemH = bbox.maxY - bbox.minY;
      const fitScale = Math.min(LEFT_W / itemW, SLOT_H / itemH) * 0.85;
      const centerX = (bbox.minX + bbox.maxX) / 2;
      const centerY = (bbox.minY + bbox.maxY) / 2;
      const rOffX = LEFT_W / 2 - centerX * fitScale;
      const rOffY = SLOT_H / 2 - centerY * fitScale;
      const sw = Math.max(1, Math.round(strokePx / fitScale));
      const rd = { renderScale: fitScale, renderOffsetX: rOffX, renderOffsetY: rOffY, renderStrokeWidth: sw };

        SEQ_CLUSTER_PLAN_13.groups.forEach((group, gi) => {
          const gt = SEQ_CLUSTER_PLAN_13.groupTimings[gi];
          group.paths.forEach((pathInfo) => {
            items.push({
              arrayIndex: i, page, slot,
              content: {
                type: 'seq-clustered-svg' as const,
                subpaths: [pathInfo.d],
                stroke: sC.stroke ?? '#000',
                strokeWidth: sC.strokeWidth ?? sw,
              },
              startFrame: cur + gt.startFrame,
              duration: gt.duration,
              fillReadyFrame: cur + ent.duration,
              note: ent.note,
              ...camSrc,
              ...lensFields,
              ...rd,
            });
          });
        });

    } else if (ent.content.type === 'wave-svg') {
      const wC = ent.content as WaveSvgContent;
      const subs = wC.subpaths;
      let durs: number[];
      if (subs === FILL_PATH) {
        durs = dursByPathLength(subs);
        const totalDraw = durs.reduce((a, b) => a + b, 0);
        ent.duration = totalDraw;
      } else {
        durs = splitDur(ent.drawDuration ?? ent.duration, subs);
      }
      let subCur = cur;

      const bbox = computeBBox(subs);
      const itemW = bbox.maxX - bbox.minX;
      const itemH = bbox.maxY - bbox.minY;
      const fitScale = Math.min(LEFT_W / itemW, SLOT_H / itemH) * 0.85;
      const centerX = (bbox.minX + bbox.maxX) / 2;
      const centerY = (bbox.minY + bbox.maxY) / 2;
      const rOffX = LEFT_W / 2 - centerX * fitScale;
      const rOffY = SLOT_H / 2 - centerY * fitScale;
      const sw = Math.max(1, Math.round(strokePx / fitScale));
      const rd = { renderScale: fitScale, renderOffsetX: rOffX, renderOffsetY: rOffY, renderStrokeWidth: sw };

      const yPos = subs.map(d => { const m = d.match(/M\s+([\d.]+)\s+([\d.]+)/); return m ? +m[2] : 0; });
      const minY = Math.min(...yPos);
      const maxY = Math.max(...yPos);
      const yRange = Math.max(1, maxY - minY);

      subs.forEach((sp, spi) => {
        const normY = (yPos[spi] - minY) / yRange;
        const depth = spi / subs.length;
        items.push({
          arrayIndex: i, page, slot,
          content: {
            type: 'wave-svg' as const,
            subpaths: [sp],
            stroke: wC.stroke,
            strokeWidth: wC.strokeWidth,
          },
          startFrame: subCur, duration: durs[spi],
          fillReadyFrame: subCur + durs[spi],
          wavePhase: normY * Math.PI * 2,
          waveDepth: depth,
          note: ent.note,
          ...lensFields,
          ...rd,
        });
        subCur += durs[spi];
      });
      drawEnd = subCur;
      pureDrawEnd = subCur;
    } else {
      items.push({
        arrayIndex: i, page, slot,
        content: ent.content,
        startFrame: cur, duration: ent.duration,
        fillReadyFrame: cur + ent.duration,
        note: ent.note,
        ...camSrc,
        ...lensFields,
      });
    }

    const entryDrawEnd = drawEnd > 0 ? Math.max(cur, drawEnd) : cur + (ent.duration ?? 0);

    cur = pureDrawEnd > 0 ? pureDrawEnd : entryDrawEnd;

    const entryEnd = items.slice(itemStartIdx).reduce((m, it) => {
      let e = it.startFrame + (it.duration ?? 0);
      if (it.cameraStartFrame != null && it.cameraDuration) e = Math.max(e, it.cameraStartFrame + it.cameraDuration);
      if (it.lensStartFrame != null && it.lensDuration) e = Math.max(e, it.lensStartFrame + it.lensDuration);
      if (it.overlayStartFrame != null && it.overlayFadeFrames) e = Math.max(e, it.overlayStartFrame + it.overlayFadeFrames);
      return Math.max(m, e);
    }, 0);
    maxEndFrame = Math.max(maxEndFrame, entryEnd);

    if (i >= 1) {
      pageTransitions.push({ page: i + 1, startFrame: cur });
      for (const it of items) {
        if (it.arrayIndex === i) {
          if (it.cameraStartFrame != null) it.cameraStartFrame += slideDur;
          if (it.lensStartFrame != null) it.lensStartFrame += slideDur;
        }
      }
    }
  });

  const totalFrames = Math.max(cur, maxEndFrame) + 10;
  return { items, pageTransitions, totalFrames };
}

// 优化：TIMELINE 延迟构建，首帧不阻塞（原版在模块顶层同步构建导致切入卡顿）
let _TIMELINE: TimelineResult | null = null;
const getTimeline = () => (_TIMELINE ??= buildCarousel(CAROUSEL));
const TIMELINE_PROXY = new Proxy({} as TimelineResult, {
  get(_, p) { return (getTimeline() as any)[p]; },
}) as TimelineResult;
// 兼容旧导出：首次访问时才构建
const TIMELINE: TimelineResult = TIMELINE_PROXY;
const LINEART_SET = new Set([...FILL_PATH, ...SVG_LINEART_13]);
const SVG_LINEART_SET = new Set(SVG_LINEART_13);

interface SketchPathFillProps {
  path: string;
  startFrame: number;
  duration: number;
  stroke: string;
  strokeWidth: number;
  fillColor?: string;
  fillReadyFrame: number;
  filter?: string;
}

const SketchPathFill: React.FC<SketchPathFillProps> = ({
  path, startFrame, duration, stroke, strokeWidth, fillColor, fillReadyFrame, filter,
}) => {
  const frame = useCurrentFrame();
  const pathLength = useMemo(() => {
    try { return new svgPathProperties(path).getTotalLength(); }
    catch { return 1000; }
  }, [path]);

  if (frame < startFrame) return null;

  const progress = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });

  const isClosed = /Z\s*$/i.test(path);
  const fillOpacity = fillColor && isClosed
    ? interpolate(frame, [fillReadyFrame - SCRIBBLE_EXTRA, fillReadyFrame], [0, 1], {
        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      })
    : 1;
  const fill = fillColor && isClosed ? fillColor : 'none';
  const strokeOffset = pathLength * (1 - progress);

  return (
    <path
      d={path}
      fill={fill}
      fillOpacity={fillOpacity}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={pathLength}
      strokeDashoffset={strokeOffset}
      filter={filter}
    />
  );
};

const PEN_W = 110;
const PEN_H = 149;
const PenHand: React.FC = () => (
  <img src={staticFile('hand-pen-rmbg.png')} alt="pen" style={{
    width: PEN_W, height: PEN_H,
    transformOrigin: '1px 0px',
    transform: 'translate(-1px, 0px)',
    filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
    flexShrink: 0,
  }} />
);

function pickFrame(seed: number): { path: (w: number, h: number) => string; sw: number } {
  const d = 18;
  const rc = (seed % 5) - 1; // -1 = none, 0-3 = corner index for rounding
  const styles = [
    { path: (w: number, h: number) => frameA(w, h, d, rc), sw: 10 },
    { path: (w: number, h: number) => frameB(w, h, d, rc), sw: 10 },
    { path: (w: number, h: number) => frameC(w, h, d, rc), sw: 10 },
  ];
  return styles[seed % 3];
}

const FRAME_PATH_CACHE: Record<string, { d: string; sw: number }> = {};
function getFramePath(seed: number, w: number, h: number): { d: string; sw: number } {
  const key = `${seed}:${w}:${h}`;
  const cached = FRAME_PATH_CACHE[key];
  if (cached) return cached;
  const frameFn = pickFrame(seed);
  const result = { d: frameFn.path(w, h), sw: frameFn.sw };
  FRAME_PATH_CACHE[key] = result;
  return result;
}

function buildPath(
  w: number, h: number, d: number, t: number, N: number,
  rng: (n: number) => number,
  roundIdx: number,
  hasExt: boolean
): string {
  const R = 8, CN = 4;
  const L = d, R2 = w - d, T = d, B2 = h - d;
  const pts: [number, number][] = [];
  let idx = 0;
  const wob = () => (rng(idx++) - 0.5) * t;

  // Start at top-left corner
  pts.push([L + wob(), T + wob()]);

  // Edge 0 (top): left to right, y = T
  for (let i = 1; i <= N; i++) {
    const f = i / N;
    pts.push([L + (R2 - L) * f, T + wob()]);
  }
  // Corner 0 (top-right)
  if (roundIdx === 0) {
    for (let j = 0; j <= CN; j++) {
      const ang = -Math.PI / 2 + j * (Math.PI / 2) / CN;
      pts.push([R2 - R + R * Math.cos(ang) + wob(), T + R + R * Math.sin(ang) + wob()]);
    }
  } else {
    pts.push([R2 + wob(), T + wob()]);
  }

  // Edge 1 (right): top to bottom, x = R2
  for (let i = 1; i <= N; i++) {
    const f = i / N;
    pts.push([R2 + wob(), T + (B2 - T) * f]);
  }
  // Corner 1 (bottom-right)
  if (roundIdx === 1) {
    for (let j = 0; j <= CN; j++) {
      const ang = j * (Math.PI / 2) / CN;
      pts.push([R2 - R + R * Math.cos(ang) + wob(), B2 - R + R * Math.sin(ang) + wob()]);
    }
  } else if (hasExt) {
    const ext = 20;
    pts.push([R2 + wob(), B2 + ext + wob()]);   // right edge continues down
    pts.push([R2 + ext + wob(), B2 + wob()]);   // bottom edge continues right
  } else {
    pts.push([R2 + wob(), B2 + wob()]);
  }

  // Edge 2 (bottom): right to left, y = B2
  for (let i = 1; i <= N; i++) {
    const f = i / N;
    pts.push([R2 - (R2 - L) * f, B2 + wob()]);
  }
  // Corner 2 (bottom-left)
  if (roundIdx === 2) {
    for (let j = 0; j <= CN; j++) {
      const ang = Math.PI / 2 + j * (Math.PI / 2) / CN;
      pts.push([L + R + R * Math.cos(ang) + wob(), B2 - R + R * Math.sin(ang) + wob()]);
    }
  } else {
    pts.push([L + wob(), B2 + wob()]);
  }

  // Edge 3 (left): bottom to top, x = L
  for (let i = 1; i <= N; i++) {
    const f = i / N;
    pts.push([L + wob(), B2 - (B2 - T) * f]);
  }
  // Corner 3 (top-left): Z closes
  if (roundIdx === 3) {
    for (let j = 0; j < CN; j++) {
      const ang = Math.PI + j * (Math.PI / 2) / CN;
      pts.push([L + R + R * Math.cos(ang) + wob(), T + R + R * Math.sin(ang) + wob()]);
    }
  }

  return `M ${pts.map(p => `${p[0]},${p[1]}`).join(' L ')} Z`;
}

function frameA(w: number, h: number, d: number, rc: number): string {
  return buildPath(w, h, d, 6, 10, (n) => {
    const x = (n * 49297 + 233280) % 233280;
    return x / 233280;
  }, rc, false);
}

function frameB(w: number, h: number, d: number, rc: number): string {
  return buildPath(w, h, d, 10, 8, (n) => {
    const x = (n * 38149 + 314159) % 271828;
    return x / 271828;
  }, rc, true);
}

function frameC(w: number, h: number, d: number, rc: number): string {
  return buildPath(w, h, d, 14, 6, (n) => {
    const x = (n * 314159 + 271828) % 233280;
    return x / 233280;
  }, rc, false);
}

const LoveReveal: React.FC<{
  src: string; x: number; y: number; w: number; h: number;
  startFrame: number; duration: number; dir: 'ltr' | 'ttb'; seed?: number;
}> = ({ src, x, y, w, h, startFrame, duration, dir, seed = 0 }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const p = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.4, 0, 0.2, 1),
  });
  const clip = dir === 'ltr' ? `inset(0 ${100 - p * 100}% 0 0)` : `inset(0 0 ${100 - p * 100}% 0)`;
  const framePath = getFramePath(seed, w, h);
  const pD = framePath.d;
  const clipId = `fc-${seed}`;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, clipPath: clip }}>
      <svg width={w} height={h} style={{ overflow: 'visible' }}>
        <defs>
          <clipPath id={clipId}><path d={pD} /></clipPath>
        </defs>
        <image href={staticFile(src)} width={w} height={h} clipPath={`url(#${clipId})`} preserveAspectRatio="xMidYMid slice" />
        <path d={pD} fill="none" stroke="#000" strokeWidth={framePath.sw} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

const LovePullIn: React.FC<{
  src: string; x: number; y: number; w: number; h: number;
  startFrame: number; duration: number; from: string; tilt?: number; seed?: number;
}> = ({ src, x, y, w, h, startFrame, duration, from, tilt = 0, seed = 0 }) => {
  const frame = useCurrentFrame();
  if (frame < startFrame) return null;
  const p = interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
    easing: Easing.bezier(0.3, 0, 0.2, 1),
  });
  let dx = 0, dy = 0;
  if (from === 'left') dx = (1 - p) * -SLOT_W;
  else if (from === 'right') dx = (1 - p) * SLOT_W;
  else if (from === 'top') dy = (1 - p) * -SLOT_H;
  else if (from === 'bottom') dy = (1 - p) * SLOT_H;
  const rotate = tilt * (1 - p);
  const framePath = getFramePath(seed, w, h);
  const pD = framePath.d;
  const clipId = `fc-${seed}`;
  return (
    <div style={{
      position: 'absolute', left: x + dx, top: y + dy, width: w, height: h,
      transform: `rotate(${rotate}deg)`,
    }}>
      <svg width={w} height={h} style={{ overflow: 'visible' }}>
        <defs>
          <clipPath id={clipId}><path d={pD} /></clipPath>
        </defs>
        <image href={staticFile(src)} width={w} height={h} clipPath={`url(#${clipId})`} preserveAspectRatio="xMidYMid slice" />
        <path d={pD} fill="none" stroke="#000" strokeWidth={framePath.sw} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

const TopLabel: React.FC = () => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [0, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const yy = interpolate(frame, [0, 20], [-10, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{
      position: 'absolute', top: 12, right: 30, zIndex: 100,
      opacity: op, transform: `translateY(${yy}px)`,
      fontSize: 40, color: '#000000', fontFamily: artFont, fontWeight: FONT_WEIGHT,
      letterSpacing: '0.1em',
    }}>
      @鲁伯特之恋（伯妮大王）
    </div>
  );
};

const BottomLabel: React.FC<{ note?: string }> = ({ note }) => {
  const frame = useCurrentFrame();
  const op = interpolate(frame, [0, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{
      position: 'absolute', left: 40, top: TOP_OFFSET + SLOT_H + 30,
      width: 1840, height: 60, zIndex: 100,
      opacity: op,
      fontSize: 28, color: '#555', fontFamily: artFont, fontWeight: FONT_WEIGHT,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#f0f2f5', borderRadius: 12,
      boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06)',
    }}>
      {note ?? ''}
    </div>
  );
};

export const CHANNEL_FIRST_V3_TOTAL_FRAMES = 2800; // 预计算，避免顶层同步构建

export function computeTotalFrames(slideDur: number, initialDelay: number, strokePx: number): number {
  return buildCarousel(CAROUSEL, { slideDur, initialDelay, strokePx }).totalFrames;
}

export const 视频配置 = {
  id: "手绘滑动V3",
  fps: 30,
  width: 1920,
  height: 1080,
  durationInFrames: CHANNEL_FIRST_V3_TOTAL_FRAMES,
} as const;

function computeCamera(
  cfg: { from: CameraState; to: CameraState },
  frame: number,
  startFrame: number,
  duration: number,
): { x: number; y: number; scale: number } {
  const p = duration > 0
    ? interpolate(frame, [startFrame, startFrame + duration], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.2, 1) })
    : 0;
  return {
    scale: cfg.from.scale + (cfg.to.scale - cfg.from.scale) * p,
    x: cfg.from.x + (cfg.to.x - cfg.from.x) * p,
    y: cfg.from.y + (cfg.to.y - cfg.from.y) * p,
  };
}

export const channelFirstVideoV3Schema = z.object({
  '滑动过渡帧数': z.number().min(1).max(60).default(10),
  '初始延迟帧数': z.number().min(0).max(100).default(20),
  '描边粗细': z.number().min(1).max(20).default(4),
  '显示笔手': z.boolean().default(true),
});

export const ChannelFirstVideoV3: React.FC<z.infer<typeof channelFirstVideoV3Schema>> = (props) => {
  const slideDur = props['滑动过渡帧数'] ?? 10;
  const initialDelay = props['初始延迟帧数'] ?? 20;
  const strokePx = props['描边粗细'] ?? 4;
  const showPen = props['显示笔手'] ?? true;
  const frame = useCurrentFrame();
  const { items, pageTransitions } = useMemo(
    () => buildCarousel(CAROUSEL, { slideDur, initialDelay, strokePx }),
    [slideDur, initialDelay, strokePx]
  );
  const { offset: slideOffset, isSliding } = useMemo(() => {
    let offset = 0;
    let isSliding = false;
    for (let i = 1; i < pageTransitions.length; i++) {
      const t = pageTransitions[i];
      if (frame < t.startFrame) break;
      if (frame < t.startFrame + slideDur) {
        const p = interpolate(frame, [t.startFrame, t.startFrame + slideDur], [0, 1], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          easing: Easing.bezier(0.4, 0, 0.2, 1),
        });
        offset = (i - 1) * SLIDE_DIST + p * SLIDE_DIST;
        isSliding = true;
        return { offset, isSliding };
      }
      offset = i * SLIDE_DIST;
    }
    return { offset, isSliding };
  }, [frame, pageTransitions]);

  const lineartShake = useMemo(() => ({
    x: Math.sin(frame * 0.2625) * 3 + Math.cos(frame * 0.4875) * 2,
    y: Math.cos(frame * 0.375) * 3 + Math.sin(frame * 0.6) * 2,
  }), [frame]);

  const isLineart = (it: ItemInst) =>
    (it.content.type === 'svg' || it.content.type === 'seq-clustered-svg' || it.content.type === 'wave-svg') && LINEART_SET.has(it.content.subpaths[0]);

  function getPathPos(d: string): { x: number; y: number } {
    const m = d.match(/M\s+([\d.]+)\s+([\d.]+)/);
    return m ? { x: +m[1], y: +m[2] } : { x: 100, y: 100 };
  }

  const gentleShake = useMemo(() => ({
    x: Math.sin(frame * 0.15) * 4,
    y: Math.cos(frame * 0.12) * 4,
    r: Math.sin(frame * 0.08) * 0.5,
  }), [frame]);

  const absX = (slot: number, page: number) => SLOT_X + slot * SLOT_W + page * SLIDE_DIST - slideOffset;
  const slotScaleAt = (x: number) => interpolate(x, [SLOT_X, SLOT_X + LEFT_W], [1.0, 0.4], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  const vis = useMemo(() => items.filter((it) => {
    const ax = absX(it.slot, it.page);
    return ax > SLOT_X - LEFT_W && ax < 1920;
  }), [frame, slideOffset, items]);

  interface SlotGroup { key: string; page: number; slot: number; ax: number; items: ItemInst[]; hasCam: boolean; camFrom?: { x: number; y: number; scale: number }; camTo?: { x: number; y: number; scale: number }; camStartFrame?: number; camDuration?: number; }
  const slotGroups = useMemo(() => {
    const map = new Map<string, ItemInst[]>();
    for (const it of vis) {
      const k = `${it.page}-${it.slot}`;
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(it);
    }
    const groups: SlotGroup[] = [];
    for (const [key, its] of map) {
      const first = its[0];
      const ax = absX(first.slot, first.page);
      const camItem = its.find(it => it.cameraConfig && (it.cameraStartFrame != null || it.entryStartFrame != null) && (it.cameraDuration || it.entryDuration));
      if (camItem) {
        groups.push({
          key, page: first.page, slot: first.slot, ax, items: its, hasCam: true,
          camFrom: { x: camItem.cameraConfig!.from.x, y: camItem.cameraConfig!.from.y, scale: camItem.cameraConfig!.from.scale },
          camTo: { x: camItem.cameraConfig!.to.x, y: camItem.cameraConfig!.to.y, scale: camItem.cameraConfig!.to.scale },
          camStartFrame: camItem.cameraStartFrame ?? camItem.entryStartFrame,
          camDuration: camItem.cameraDuration ?? camItem.entryDuration,
        });
      } else {
        groups.push({ key, page: first.page, slot: first.slot, ax, items: its, hasCam: false });
      }
    }
    return groups.sort((a, b) => a.key.localeCompare(b.key));
  }, [vis]);

  const perPathShake = useMemo(() => {
    const result: Record<string, { dx: number; dy: number }> = {};
    for (const it of vis) {
      if (it.content.type !== 'svg' && it.content.type !== 'seq-clustered-svg' && it.content.type !== 'wave-svg') continue;
      if (it.content.type === 'svg' && !SVG_LINEART_SET.has(it.content.subpaths[0])) continue;
      const p = it.content.subpaths[0];
      const pos = getPathPos(p);
      const phase = (pos.x * 0.1 + pos.y * 0.07) % (Math.PI * 2);
      result[p] = {
        dx: Math.sin(frame * 0.12 + phase) * 2,
        dy: Math.cos(frame * 0.1 + phase * 0.7) * 2,
      };
    }
    return result;
  }, [frame, vis]);

  const drawingItem = useMemo(() => {
    for (let i = vis.length - 1; i >= 0; i--) {
      const it = vis[i];
      if (it.isCarryOver) continue;
      if (it.noPen || !showPen) continue;
      if (it.hidePenFrame != null && frame >= it.hidePenFrame) continue;
      if (frame < it.startFrame) continue;
      if (it.revealWithStroke && it.scribblePath && it.overlayStartFrame != null && it.overlayFadeFrames) {
        const revealEnd = it.overlayStartFrame + it.overlayFadeFrames;
        if (frame >= it.overlayStartFrame && frame < revealEnd) return it;
      }
      if (it.regionReveal && it.regionReveal.length > 0 && it.overlayStartFrame != null && it.overlayFadeFrames) {
        const revealEnd = it.overlayStartFrame + it.overlayFadeFrames;
        if (frame >= it.overlayStartFrame && frame < revealEnd) return it;
      }
      const isLine = it.content.type === 'svg' && LINEART_SET.has(it.content.subpaths[0]);
      const endF = it.startFrame + it.duration + (isLine ? PEN_HOLD : 0);
      if (frame < endF) return it;
    }
    return null;
  }, [vis, frame, isSliding]);

  const badgeInfo = useMemo(() => {
    // 找到当前帧最应该显示的条目标号
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (it.isCarryOver) continue;
      if (it.isScribble) continue;
      if (frame >= it.startFrame && (!it.duration || frame < it.startFrame + it.duration + 10)) {
        return { slot: it.slot, page: it.page, arrayIndex: it.arrayIndex };
      }
    }
    // 兜底：显示最近的前一个条目
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      if (it.isCarryOver) continue;
      if (it.isScribble) continue;
      return { slot: it.slot, page: it.page, arrayIndex: it.arrayIndex };
    }
    return { slot: 0, page: 0, arrayIndex: 0 };
  }, [items, frame]);

  let penShow = false, penX = 0, penY = 0;
  if (drawingItem) {
    const isRevealScribble = drawingItem.revealWithStroke && drawingItem.scribblePath
      && drawingItem.overlayStartFrame != null && frame >= drawingItem.overlayStartFrame;
    const isChunked = !!(drawingItem.regionReveal && drawingItem.regionReveal.length > 0
      && drawingItem.overlayStartFrame != null && frame >= drawingItem.overlayStartFrame);
    let pathForPen = (drawingItem.content as { subpaths?: string[] }).subpaths?.[0] ?? '';
    let penStart = drawingItem.startFrame;
    let penDur = drawingItem.duration;
    if (isRevealScribble) {
      pathForPen = drawingItem.scribblePath!;
      penStart = drawingItem.overlayStartFrame ?? drawingItem.startFrame;
      penDur = drawingItem.overlayFadeFrames ?? 30;
    } else if (isChunked) {
      const active = drawingItem.regionReveal!.find(r => frame >= r.startFrame && frame < r.startFrame + r.duration);
      if (active) {
        pathForPen = active.fillPath;
        penStart = active.startFrame;
        penDur = active.duration;
      }
    }
    const p = interpolate(frame, [penStart, penStart + penDur], [0, 1], {
      extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
      easing: Easing.bezier(0.4, 0, 0.2, 1),
    });
    if (pathForPen) {
      try {
        const props = new svgPathProperties(pathForPen);
        const len = props.getTotalLength();
        const pt = props.getPointAtLength(len * p);
        const applyScale = drawingItem.renderScale ?? SCALE;
        const ox = drawingItem.renderOffsetX ?? (SLOT_W - SVG_SZ * applyScale) / 2;
        const oy = drawingItem.renderOffsetY ?? (SLOT_H - SVG_SZ * applyScale) / 2;
        const lin = !drawingItem.noShake && !isRevealScribble && !isChunked && isLineart(drawingItem);
        const sx = lin && lineartShake ? lineartShake.x : 0;
        const sy = lin && lineartShake ? lineartShake.y : 0;
        const pp = !drawingItem.noShake && !isRevealScribble && !isChunked && perPathShake ? perPathShake[pathForPen] : null;
        const px = pp ? pp.dx : 0;
        const py = pp ? pp.dy : 0;
        penX = ox + pt.x * applyScale + sx + px;
        penY = oy + pt.y * applyScale + sy + py;
        const camStart = drawingItem.cameraStartFrame ?? drawingItem.entryStartFrame;
        const camDur = drawingItem.cameraDuration ?? drawingItem.entryDuration;
        const camP = drawingItem.cameraConfig && camStart != null && camDur
          ? computeCamera(drawingItem.cameraConfig, frame, camStart, camDur)
          : null;
        if (camP && (camP.scale !== 1 || camP.x !== 0 || camP.y !== 0)) {
          penX = SLOT_W / 2 + camP.scale * (penX - SLOT_W / 2 + camP.x);
          penY = SLOT_H / 2 + camP.scale * (penY - SLOT_H / 2 + camP.y);
        }
        penShow = true;
      } catch { /* skip */ }
    } else if (drawingItem.content.type === 'reveal') {
      const rev = drawingItem.content as RevealContent;
      const iw = SLOT_W - PAD * 2;
      const ih = SLOT_H - PAD * 2;
      if (rev.dir === 'ttb') {
        penX = PAD + iw / 2;
        penY = PAD + ih * p;
      } else {
        penX = PAD + iw * p;
        penY = PAD + ih / 2;
      }
      penShow = true;
    } else if (drawingItem.content.type === 'pull-in') {
      const pin = drawingItem.content as PullInContent;
      const iw = SLOT_W - PAD * 2;
      const ih = SLOT_H - PAD * 2;
      if (pin.from === 'left') {
        penX = PAD + (1 - p) * -SLOT_W + iw / 2;
        penY = PAD + ih / 2;
      } else if (pin.from === 'right') {
        penX = PAD + (1 - p) * SLOT_W + iw / 2;
        penY = PAD + ih / 2;
      } else if (pin.from === 'top') {
        penX = PAD + iw / 2;
        penY = PAD + (1 - p) * -SLOT_H + ih / 2;
      } else {
        penX = PAD + iw / 2;
        penY = PAD + (1 - p) * SLOT_H + ih / 2;
      }
      penShow = true;
    }
  }

  const levitationShadow = (sh: number | boolean): string => {
    const s = typeof sh === 'number' ? Math.max(0.1, Math.min(0.5, sh)) : (sh ? 0.5 : 0.28);
    return `drop-shadow(0 ${(8 + s * 16).toFixed(1)}px ${(6 + s * 16).toFixed(1)}px rgba(0,0,0,${s}))`;
  };

  const breathT = Math.sin(frame * 0.09);
  const cardBreath = `drop-shadow(0 ${(10 + breathT * 2).toFixed(1)}px ${(8 + breathT * 2).toFixed(1)}px rgba(0,0,0,${(0.18 + breathT * 0.03).toFixed(3)}))`;

  const penElFor = (p: number, s: number) =>
    penShow && drawingItem && drawingItem.page === p && drawingItem.slot === s
      ? <div style={{ position: 'absolute', left: penX, top: penY }}><PenHand /></div>
      : null;

  return (
    <div style={{ position: 'absolute', width: 1920, height: 1080, overflow: 'hidden', background: '#ffffff' }}>
      <SketchFilter />
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <filter id="crayon">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise"/>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" xChannelSelector="R" yChannelSelector="G" result="wobble"/>
            <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" result="grain"/>
            <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.08 0" result="grainAlpha"/>
            <feComposite in="wobble" in2="grainAlpha" operator="out"/>
          </filter>
        </defs>
      </svg>
      <div style={{
        position: 'absolute', left: 0, top: TOP_OFFSET,
        width: 1920, height: SLOT_H,
        background: '#ffffff',
        borderRadius: 18,
        boxShadow: '0 10px 30px rgba(0,0,0,0.10), 0 2px 6px rgba(0,0,0,0.06), inset 0 0 0 1.5px rgba(0,0,0,0.07), inset 0 2px 6px rgba(255,255,255,0.9)',
        filter: cardBreath,
      }} />
      <TopLabel />
      {slotGroups.map(group => {
        const { key, ax, page: grpPage, slot: grpSlot, hasCam, camFrom, camTo, camStartFrame, camDuration, items: groupItems } = group;

        const floatIt = groupItems.find(it => it.floatShadow);
        const slotFilter = ax < 1920 && ax + LEFT_W > 0 ? levitationShadow(floatIt ? Math.min(floatIt.floatShadow ?? 1, 0.5) : false) : undefined;

        const overlayIt = groupItems.find(it => it.overlaySrc);
        const overlayEl = overlayIt && frame >= (overlayIt.overlayStartFrame ?? 0)
          ? (() => {
              const oi = overlayIt!;
              const oScale = oi.renderScale ?? SCALE;
              const oOx = oi.renderOffsetX ?? (SLOT_W - SVG_SZ * oScale) / 2;
              const oOy = oi.renderOffsetY ?? (SLOT_H - SVG_SZ * oScale) / 2;
              if (oi.regionReveal && oi.regionReveal.length > 0) {
                const imgW = oi.overlayW ?? 1200;
                const imgH = oi.overlayH ?? 1600;
                return (
                  <g key="overlay" transform={`translate(${oOx}, ${oOy}) scale(${oScale})`}>
                    {oi.regionReveal.map((ck, ci) => {
                      if (frame < ck.startFrame) return null;
                      const prog = interpolate(frame, [ck.startFrame, ck.startFrame + ck.duration], [0, 1], {
                        extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
                        easing: Easing.bezier(0.4, 0, 0.2, 1),
                      });
                      if (prog <= 0) return null;
                      const clipId = `region-clip-${key}-${ci}`;
                      const maskId = `region-mask-${key}-${ci}`;
                      const dashOffset = ck.fillLen * (1 - prog);
                      return (
                        <g key={`ck-${ci}`}>
                          <defs>
                            <clipPath id={clipId}>
                              <path d={ck.clipPath} />
                            </clipPath>
                            <mask id={maskId}>
                              <path
                                d={ck.fillPath}
                                fill="none"
                                stroke="white"
                                strokeWidth={ck.sw}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeDasharray={ck.fillLen}
                                strokeDashoffset={dashOffset}
                              />
                            </mask>
                          </defs>
                          <image
                            href={staticFile(oi.overlaySrc!)}
                            x="0"
                            y="0"
                            width={imgW}
                            height={imgH}
                            clipPath={`url(#${clipId})`}
                            mask={`url(#${maskId})`}
                            preserveAspectRatio="none"
                          />
                        </g>
                      );
                    })}
                  </g>
                );
              }
              if (oi.revealWithStroke) {
                const scribbleDur = oi.overlayFadeFrames ?? 30;
                const progress = interpolate(frame, [oi.overlayStartFrame ?? 0, (oi.overlayStartFrame ?? 0) + scribbleDur], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.2, 1) });
                const revId = `soft-reveal-${key}`;
                const gradId = `reveal-grad-${key}`;
                const imgW = oi.overlayW ?? 1200;
                const imgH = oi.overlayH ?? 1600;
                const revealH = imgH * progress;
                const feather = 60;
                return (
                  <g key="overlay" transform={`translate(${oOx}, ${oOy}) scale(${oScale})`}>
                    <defs>
                      <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="white" />
                        <stop offset="100%" stopColor="black" />
                      </linearGradient>
                      <mask id={revId}>
                        <rect x="0" y="0" width={imgW} height={revealH} fill="white" />
                        <rect x="0" y={revealH} width={imgW} height={feather} fill={`url(#${gradId})`} />
                        <rect x="0" y={revealH + feather} width={imgW} height={Math.max(0, imgH - revealH - feather)} fill="black" />
                      </mask>
                    </defs>
                    <image href={staticFile(oi.overlaySrc!)} x="0" y="0" mask={`url(#${revId})`} width={imgW} height={imgH} opacity={0.3 + 0.7 * progress} />
                  </g>
                );
              }
              const ovOpacity = Math.min(1, (frame - (oi.overlayStartFrame ?? 0)) / (oi.overlayFadeFrames ?? 30));
              const maskId = `edge-fade-${key}`;
              return (
                <g key="overlay" transform={`translate(${oOx}, ${oOy}) scale(${oScale})`} style={{ opacity: ovOpacity }}>
                  <defs>
                    <mask id={maskId}>
                      <rect x="0" y="0" width="1200" height="1600" fill="white" />
                      <rect x="0" y="0" width="1200" height="36" fill={`url(#grad-top-${key})`} />
                      <rect x="0" y="1564" width="1200" height="36" fill={`url(#grad-bottom-${key})`} />
                      <rect x="0" y="0" width="36" height="1600" fill={`url(#grad-left-${key})`} />
                      <rect x="1164" y="0" width="36" height="1600" fill={`url(#grad-right-${key})`} />
                    </mask>
                    <linearGradient id={`grad-top-${key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="black" />
                      <stop offset="100%" stopColor="white" />
                    </linearGradient>
                    <linearGradient id={`grad-bottom-${key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="white" />
                      <stop offset="100%" stopColor="black" />
                    </linearGradient>
                    <linearGradient id={`grad-left-${key}`} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="black" />
                      <stop offset="100%" stopColor="white" />
                    </linearGradient>
                    <linearGradient id={`grad-right-${key}`} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="white" />
                      <stop offset="100%" stopColor="black" />
                    </linearGradient>
                  </defs>
                  <image href={staticFile(oi.overlaySrc!)} x="0" y="0" mask={`url(#${maskId})`} width={oi.overlayW ?? 1200} height={oi.overlayH ?? 1600} />
                </g>
              );
            })()
          : null;
        const itemEls = groupItems.map((it, idx) => {
          if (it.isScribble) {
            if (frame < it.startFrame) return null;
            const scribbleC = it.content as SvgContent;
            const pathD = scribbleC.subpaths[0];
            const color = scribbleC.stroke ?? '#888';
            const ss = it.renderScale ?? SCALE;
            const sox = it.renderOffsetX ?? (SLOT_W - SVG_SZ * ss) / 2;
            const soy = it.renderOffsetY ?? (SLOT_H - SVG_SZ * ss) / 2;
            if (frame >= it.startFrame + it.duration) {
              return (
                <g key={`scribble-${key}-${idx}`} transform={`translate(${sox}, ${soy}) scale(${ss})`}>
                  {it.fillClipPath && (<path d={it.fillClipPath} fill={color} filter="url(#crayon)" />)}
                </g>
              );
            }
            const len = (() => { try { return new svgPathProperties(pathD).getTotalLength(); } catch { return 800; } })();
            const progress = interpolate(frame, [it.startFrame, it.startFrame + it.duration], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.4, 0, 0.2, 1) });
            const revealId = `scribble-reveal-${key}-${it.arrayIndex}`;
            return (
              <g key={`scribble-${key}-${idx}`} transform={`translate(${sox}, ${soy}) scale(${ss})`}>
                <defs>
                  <mask id={revealId}>
                    <path d={it.fillClipPath!} fill="black" />
                    <path d={pathD} stroke="white" strokeWidth={50} fill="none" strokeLinecap="round" strokeLinejoin="round"
                      strokeDasharray={len} strokeDashoffset={len * (1 - progress)} />
                  </mask>
                </defs>
                {it.fillClipPath && (
                  <path d={it.fillClipPath} fill={color} mask={`url(#${revealId})`} filter="url(#crayon)" />
                )}
              </g>
            );
          }
          if (it.isCarryOver && frame >= it.startFrame + it.duration) return null;
          if (it.content.type === 'svg' || it.content.type === 'seq-clustered-svg' || it.content.type === 'wave-svg') {
            const svgC = it.content as SvgContent;
            const itemScale = it.renderScale ?? SCALE;
            const ox = it.renderOffsetX ?? (SLOT_W - SVG_SZ * itemScale) / 2;
            const oy = it.renderOffsetY ?? (SLOT_H - SVG_SZ * itemScale) / 2;

            const lin = !it.noShake && isLineart(it);
            const isGentle = !it.noShake && (SVG_LINEART_SET.has(it.content.subpaths[0]) || it.content.type === 'seq-clustered-svg' || it.content.type === 'wave-svg');
            const sx = lin && !isGentle && lineartShake ? lineartShake.x : 0;
            const sy = lin && !isGentle && lineartShake ? lineartShake.y : 0;
            const pp = isGentle && perPathShake ? perPathShake[it.content.subpaths[0]] : null;
            const px = pp ? pp.dx : 0;
            const py = pp ? pp.dy : 0;

            const wp = it.wavePhase ?? 0;
            const wd = it.waveDepth ?? 0;
            const waveAmp = 0.5 + wd * 0.5;
            const wx = Math.sin(frame * 0.06 + wp) * waveAmp;
            const wy = Math.cos(frame * 0.05 + wp * 0.7) * waveAmp;

            const pa = it.postAnim;
            let animScale = 1, animPanX = 0, animPanY = 0, animRotate = 0;
            if (pa && frame >= pa.startFrame) {
              const paP = interpolate(frame, [pa.startFrame, pa.startFrame + pa.duration], [0, 1], {
                extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
                easing: Easing.bezier(0.4, 0, 0.2, 1),
              });
              animScale = 1 + (pa.targetScale - 1) * paP;
              animPanX = pa.targetX * paP;
              animPanY = pa.targetY * paP;
              animRotate = (pa.targetRotate ?? 0) * paP;
            }

            const inner = (
              <g transform={`translate(${ox + px + wx}, ${oy + py + wy}) scale(${itemScale})`}>
                <SketchPathFill
                  path={it.content.subpaths[0]}
                  stroke={it.content.stroke ?? '#d4849a'}
                  strokeWidth={it.renderStrokeWidth ?? 4}
                  startFrame={it.startFrame}
                  duration={it.duration}
                  fillColor={svgC.fillColor}
                  fillReadyFrame={it.fillReadyFrame}
                  filter={it.sketchy ? 'url(#handdrawn-sketch)' : undefined}
                />
              </g>
            );

            let content = inner;
            if (isGentle) {
              content = <g transform={`translate(${gentleShake.x}, ${gentleShake.y}) rotate(${gentleShake.r}, ${ox}, ${oy})`}>{content}</g>;
            } else if (lin && (sx !== 0 || sy !== 0)) {
              content = <g transform={`translate(${sx}, ${sy})`}>{content}</g>;
            }
            if (animScale !== 1 || animPanX !== 0 || animPanY !== 0 || animRotate !== 0) {
              content = <g transform={`translate(${SLOT_W / 2 + animPanX}, ${SLOT_H / 2 + animPanY}) rotate(${animRotate}) scale(${animScale}) translate(${-SLOT_W / 2}, ${-SLOT_H / 2})`}>{content}</g>;
            }
            const lensResult = computeLens(frame, it);
            if (lensResult.flipX !== 1) {
              const itemScale = it.renderScale ?? SCALE;
              const ox = it.renderOffsetX ?? (SLOT_W - SVG_SZ * itemScale) / 2;
              const fcX = ox + (it.svgCenterX ?? 0) * itemScale;
              content = <g transform={`translate(${fcX}, ${SLOT_H / 2}) scale(${lensResult.flipX}, 1) translate(${-fcX}, ${-SLOT_H / 2})`}>{content}</g>;
            }
            if (lensResult.scale !== 1 || lensResult.dx !== 0 || lensResult.dy !== 0 || lensResult.rotate !== 0 || lensResult.skewX !== 0 || lensResult.flipX !== 1) {
              content = <g transform={`translate(${SLOT_W / 2}, ${SLOT_H / 2}) scale(${lensResult.scale}) skewX(${lensResult.skewX}) translate(${-SLOT_W / 2 + lensResult.dx}, ${-SLOT_H / 2 + lensResult.dy}) rotate(${lensResult.rotate}, ${SLOT_W / 2}, ${SLOT_H / 2})`}>{content}</g>;
            }
            return <g key={`${key}-${idx}`}>{content}</g>;
          }
          return null;
        });

        const slotSvg = (
          <svg width={LEFT_W} height={SLOT_H} style={hasCam ? undefined : { overflow: 'hidden' }}>
            {itemEls}
            {overlayEl}
          </svg>
        );
        const ss = slotScaleAt(ax);
        if (hasCam) {
          return (
            <div key={`slot-${key}`} style={{ position: 'absolute', left: ax, top: TOP_OFFSET, width: LEFT_W, height: SLOT_H, transform: `scale(${ss})`, transformOrigin: '0% 50%', filter: slotFilter }}>
              <SlotCamera width={LEFT_W} height={SLOT_H} from={camFrom!} to={camTo!} duration={camDuration!} startFrame={camStartFrame!} clipId={`sc-${key}`}>
                {slotSvg}
              </SlotCamera>
              {penElFor(grpPage, grpSlot)}
            </div>
          );
        }
        return (
          <div key={`slot-${key}`} style={{ position: 'absolute', left: ax, top: TOP_OFFSET, width: LEFT_W, height: SLOT_H, transform: `scale(${ss})`, transformOrigin: '0% 50%', filter: slotFilter }}>
            {slotSvg}
            {penElFor(grpPage, grpSlot)}
          </div>
        );
      })}
      {/* Reveal items */}
      {vis.map((it, idx) => {
        if (it.content.type !== 'reveal') return null;
        const ax = absX(it.slot, it.page);
        const ss = slotScaleAt(ax);
        return (
          <div key={`rev-${idx}`} style={{ position: 'absolute', left: ax, top: TOP_OFFSET, width: LEFT_W, height: SLOT_H, transform: `scale(${ss})`, transformOrigin: '0% 50%', filter: ax < 1920 && ax + LEFT_W > 0 ? levitationShadow(false) : undefined }}>
            <LoveReveal
              src={it.content.src}
              x={PAD}
              y={PAD}
              w={LEFT_W - PAD * 2}
              h={SLOT_H - PAD * 2}
              startFrame={it.startFrame}
              duration={it.duration}
              dir={it.content.dir}
              seed={it.arrayIndex}
            />
            {penElFor(it.page, it.slot)}
          </div>
        );
      })}
      {/* Static image items */}
      {vis.map((it, idx) => {
        if (it.content.type !== 'image') return null;
        if (frame < it.startFrame) return null;
        const ax = absX(it.slot, it.page);
        const ic = it.content as ImageContent;
        const opacity = ic.fadeFrames
          ? Math.min(1, (frame - it.startFrame) / ic.fadeFrames)
          : 1;
        const ss = slotScaleAt(ax);
        return (
          <div key={`img-${idx}`} style={{
            position: 'absolute', left: ax, top: TOP_OFFSET,
            width: LEFT_W, height: SLOT_H,
            transform: `scale(${ss})`, transformOrigin: '0% 50%',
            filter: ax < 1920 && ax + LEFT_W > 0 ? levitationShadow(false) : undefined,
          }}>
            <div style={{
              position: 'absolute', left: PAD, top: PAD,
              width: LEFT_W - PAD * 2, height: SLOT_H - PAD * 2,
              overflow: 'hidden', borderRadius: 8,
              opacity,
            }}>
              <img src={staticFile(ic.src)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            {penElFor(it.page, it.slot)}
          </div>
        );
      })}
      {/* Pull-in items */}
      {vis.map((it, idx) => {
        if (it.content.type !== 'pull-in') return null;
        const ax = absX(it.slot, it.page);
        const ss = slotScaleAt(ax);
        return (
          <div key={`pin-${idx}`} style={{ position: 'absolute', left: ax, top: TOP_OFFSET, width: LEFT_W, height: SLOT_H, transform: `scale(${ss})`, transformOrigin: '0% 50%', filter: ax < 1920 && ax + LEFT_W > 0 ? levitationShadow(false) : undefined }}>
            <LovePullIn
              src={it.content.src}
              x={PAD}
              y={PAD}
              w={LEFT_W - PAD * 2}
              h={SLOT_H - PAD * 2}
              startFrame={it.startFrame}
              duration={it.duration}
              from={it.content.from}
              tilt={it.content.tilt}
              seed={it.arrayIndex}
            />
            {penElFor(it.page, it.slot)}
          </div>
        );
      })}
      {/* B-roll number badge — always visible */}
      <div style={{
        position: 'absolute',
        left: absX(badgeInfo.slot, badgeInfo.page) + slotScaleAt(absX(badgeInfo.slot, badgeInfo.page)) * LEFT_W - 60,
        top: TOP_OFFSET + SLOT_H - 45,
        color: 'rgba(0,0,0,0.35)', fontSize: 28, fontWeight: 700, fontFamily: artFont,
        zIndex: 200, pointerEvents: 'none',
      }}>
        #{badgeInfo.arrayIndex}
      </div>
        <BottomLabel note={drawingItem?.note} />
    </div>
  );
};

export default ChannelFirstVideoV3;
