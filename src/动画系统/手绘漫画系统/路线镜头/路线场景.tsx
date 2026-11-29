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
import { EXTRA_IMAGE, EXTRA_W, EXTRA_H, EXTRA_PATHS } from './附加数据';

/*
 * 李太祖实录 · 路线镜头手绘动画（优化版示例）
 * 全部优化点见桌面「视频高级优化方案.md」；本文件落地其中标注【本次实现】的项。
 * 硬规则：同一张纸；转场期间下一幕的图片和线稿都不提前出现；不做史官批注式旁白。
 *
 * ── 本轮（2026-11-29 第七–八轮）设计说明，全部在代码内注释 ─────────────
 * 1. 第四幕蒙太奇改为【两张图并行绘制】：
 *    - mDrawAB 阶段：A（第04幕）与 B（附加图/lineart 31）同时从空白开始画。
 *    - 镜头用余弦往返（w=0.5-0.5cos(2πq)）在 A、B 之间走一次往返（A→B→A，共两次），
 *      首尾速度都为 0，所以不会出现“跳一下”或原地停顿。
 *    - A、B 各自有手绘笔；两张图的显影在 mReveal 同时发生，不再串行。
 *    - 单张取景倍率按内容尺寸重新算（MONT_A_S / MONT_B_S），不再统一乘 0.55；
 *      两图同框用包围盒算 MONT_BOTH_S，保证元素不会缩得过小。
 * 2. 注释区（第10幕日食 2:15 起）：删除所有音效，只保留注释视频原声。
 * 3. 情绪推近/拉远：从“绘制最后 30 帧”就开始，和停留段连续，不在画完后才突然推。
 * 4. 镜头运动 + 整纸小角度侧倾：只做平移、推拉、焦点变化，并在侧移/蒙太奇时让
 *    整张纸（纸纹+画稿+路线点）一起做 4–11° 的 rotateX/rotateY。
 *    纸面远大于屏幕，倾斜时四角仍是同一张纸，不会出现卡片边缘或背景分层。
 * 5. 快闪 burst：按旁白语速（字/秒）挑出最密的 6 幕，把这些幕中段的笔画
 *    压进 8–9 帧内画完，形成明显“唰”一下的快闪，其余保持匀速。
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
type Phase =
  | 'future' | 'draw' | 'hold' | 'lift' | 'sidestep' | 'focus' | 'border' | 'video' | 'return'
  | 'pan' | 'montage' | 'final' | 'route'
  | 'mDrawAB' | 'mPull' | 'mReveal' | 'mHold';
interface Prepared extends PlaneScene {
  si: number; strokes: Stroke[]; focusX: number; focusY: number; fitScale: number;
  segs: Seg[]; routeLen: number; startFrame: number; burst: boolean;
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
const MONTAGE_PAIRS = new Set<number>(); // 旧版"加长转场"的假蒙太奇已废弃；真蒙太奇在第四幕
const MONTAGE_FRAMES = 45;
const ANNOT = { lift: 18, sidestep: 45, focus: 12, border: 24, video: 273, ret: 45 };
const VIDEO_W = 900, VIDEO_H = 680;
const END_REVEAL = 120, END_HOLD = 60;
const ACCENT_COLOR = '#c4553a', INK = '#1A1E2A';
// 第四幕蒙太奇：A（第04幕）+ B（新加的第二张图/第二个 SVG）
// 两张图【并行绘制】，镜头在两者之间来回移动；绘制完后拉远同框、同时显影。
// 时长对齐第4幕旁白（原 drawFrames 417 + 停留 63 ≈ 16 秒），避免字幕被压缩。
const MONT = { si: 3, drawAB: 360, pull: 40, reveal: 45, hold: 60 };
const MONT_DUR = MONT.drawAB + MONT.pull + MONT.reveal + MONT.hold;
// 蒙太奇阶段（并行绘制 + 拉远 + 显影 + 停留）
const MONT_PHASES = ['mDrawAB', 'mPull', 'mReveal', 'mHold'];
const isMontPhase = (p: Phase) => (MONT_PHASES as string[]).includes(p);

/* ── 快闪 burst：按旁白语速挑选 ──────────────────────
 * 统计见生成脚本：幕1 4.5 字/秒、幕16 4.4、幕13 4.2、幕6/17/10 4.1。
 * 取最密的 6 幕做快闪：这些幕旁白最赶，笔也在这几幕的中段突然加速，
 * 形成“唰”一下画完一组细节的效果，和旁白节奏对齐。
 * 实现：把第 34%–52% 的笔画压进 9 帧以内，头尾仍按比例匀速。 */
const BURST_SCENES = new Set<number>([1, 6, 10, 13, 16, 17]);
/* 镜头追笔尖：挑笔画最少的一幕（第15幕，12 条笔画，1000×1000）。
 * 只在绘制段启用：镜头贴近笔尖走，画完后自动拉回整幕，不影响后续停留/显影。 */
const PEN_FOLLOW_SCENES = new Set<number>([15]);
const BURST_FRAMES = 9;

function assignStrokeWindows(strokes: Stroke[], drawFrames: number, burst: boolean) {
  const n = strokes.length;
  if (!burst || n < 6) {
    // 常规：全片匀速（用户要求取消三档变速）
    strokes.forEach((s, k) => {
      s.window = { start: (drawFrames * k) / n, end: (drawFrames * (k + 1)) / n };
    });
    return;
  }
  const i0 = Math.max(1, Math.round(n * 0.34));
  const i1 = Math.max(i0 + 1, Math.round(n * 0.52));
  const headEnd = drawFrames * 0.38;
  const burstLen = Math.min(BURST_FRAMES, drawFrames * 0.12);
  const burstEnd = headEnd + burstLen;
  strokes.forEach((s, k) => {
    let a: number, b: number;
    if (k < i0) { a = (headEnd * k) / i0; b = (headEnd * (k + 1)) / i0; }
    else if (k < i1) {
      const m = i1 - i0;
      a = headEnd + (burstLen * (k - i0)) / m;
      b = headEnd + (burstLen * (k - i0 + 1)) / m;
    } else {
      const m = n - i1;
      a = burstEnd + ((drawFrames - burstEnd) * (k - i1)) / m;
      b = burstEnd + ((drawFrames - burstEnd) * (k - i1 + 1)) / m;
    }
    s.window = { start: a, end: b };
  });
}
const EXTRA_STROKES = EXTRA_PATHS.map((p, idx) => {
  const props = new svgPathProperties(p.d);
  const len = props.getTotalLength();
  return { idx, start: props.getPointAtLength(0), end: props.getPointAtLength(len), len, props, width: p.width };
});
const PEN_GAP = 3, IMAGE_FADE = 30;
const ANNOT_SET = new Set(ANNOT_SCENES); // 幕号 1-based

/* ── 纸纹：预渲染成 PNG，避免每帧重算 SVG feTurbulence ───
 * 原先是 data:image/svg+xml + feTurbulence 的 <pattern>，在 60fps + 3D 倾斜下
 * Chromium 会反复光栅化这张巨大的纸面，是掉帧的主要原因之一。
 * 现在用 Chrome 预渲染成 512/768 的无缝 PNG，pattern 只做纹理采样。 */
const PAPER_TILE = staticFile('素材/手绘漫画系统/路线镜头/paper_tile.png');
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

    // 绘制时间窗：普通幕匀速；旁白最密的 6 幕带“快闪 burst”
    const burst = BURST_SCENES.has(si + 1);
    assignStrokeWindows(strokes, sc.drawFrames, burst);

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

    const item: Prepared = { ...sc, si, strokes, focusX, focusY, fitScale, segs, routeLen: cum, startFrame: cursor, burst };
    const freeze = FREEZE_SCENES.has(si + 1) ? FREEZE : 0;
    const annot = ANNOT_SET.has(si + 1) ? ANNOT.lift + ANNOT.sidestep + ANNOT.focus + ANNOT.border + ANNOT.video + ANNOT.ret : 0;
    const mont = si === MONT.si ? MONT_DUR : 0;
    const pan = MONTAGE_PAIRS.has(si + 1) ? MONTAGE_FRAMES : sc.panFrames;
    // 第四幕：整段用蒙太奇替代普通“绘制+停留”，两张图在 mDrawAB 里一起画
    cursor += (si === MONT.si ? 0 : sc.drawFrames + freeze + HOLD_FRAMES) + annot + mont + (si < SCENES.length - 1 ? pan : 0);
    return item;
  });
})();

const DATA_END = PREPARED[PREPARED.length - 1].startFrame
  + PREPARED[PREPARED.length - 1].drawFrames + FREEZE + HOLD_FRAMES;
export const COMP_FPS = 60;
const BASE_FPS = 30;
const TS = COMP_FPS / BASE_FPS; // 所有原有帧数按 30fps 设计，60fps 输出时统一 ×2
export const TOTAL_FRAMES = (DATA_END + FINAL_ZOOM + END_REVEAL + END_HOLD) * TS;

const FINAL_BOX = (() => {
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  PREPARED.forEach((s) => {
    a = Math.min(a, s.focusX - s.contentW / 2); b = Math.max(b, s.focusX + s.contentW / 2);
    c = Math.min(c, s.focusY - s.contentH / 2); d = Math.max(d, s.focusY + s.contentH / 2);
  });
  return { cx: (a + b) / 2, cy: (c + d) / 2, w: b - a, h: d - c };
})();
const FINAL_SCALE = Math.min(1920 / (FINAL_BOX.w * 1.15), 1080 / (FINAL_BOX.h * 1.15));

/* ── 蒙太奇 B 图的摆放（本轮按“绝不重叠”重排） ─────────
 * 第3幕右边缘 = 557 + 1536/2 = 1325
 * 第4幕 A 左边缘 = 2874.7 - 1536/2 = 2106.7
 * 两者之间有一条 781.7 宽的竖向空隙；B 取 700×700，居中放在空隙里，
 * 左右各留约 41 单位，既不会压到 A，也不会压到第3幕。
 * 其它幕的矩形都不在这个竖向空隙里（已逐幕检查）。 */
const A4 = PREPARED[MONT.si];
const B_SIZE = 600;
const EXTRA_SCALE = B_SIZE / EXTRA_W;
const B_W = B_SIZE;
const B_H = B_SIZE;
const GAP_L = PREPARED[2].focusX + PREPARED[2].contentW / 2;
const GAP_R = A4.focusX - A4.contentW / 2;
const EXTRA_POS = { x: (GAP_L + GAP_R) / 2, y: A4.focusY };
const MONT_BOX = (() => {
  const ax0 = A4.focusX - A4.contentW / 2, ax1 = A4.focusX + A4.contentW / 2;
  const ay0 = A4.focusY - A4.contentH / 2, ay1 = A4.focusY + A4.contentH / 2;
  const bx0 = EXTRA_POS.x - B_W / 2, bx1 = EXTRA_POS.x + B_W / 2;
  const by0 = EXTRA_POS.y - B_H / 2, by1 = EXTRA_POS.y + B_H / 2;
  const x0 = Math.min(ax0, bx0), x1 = Math.max(ax1, bx1);
  const y0 = Math.min(ay0, by0), y1 = Math.max(ay1, by1);
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
})();
const MONT_BOTH_S = Math.min((1920 * 0.92) / MONT_BOX.w, (1080 * 0.92) / MONT_BOX.h);
const MONT_A_S = Math.min((1920 * 0.9) / A4.contentW, (1080 * 0.86) / A4.contentH);
const MONT_B_S = Math.min((1920 * 0.9) / B_W, (1080 * 0.82) / B_H);

// 绘制进度 → 笔尖位置（A/B 并行绘制时各用一支笔）
function penOnStrokes(strokes: Stroke[], progress: number) {
  if (!strokes.length) return null;
  const n = strokes.length;
  const p = clamp(progress, 0, 1);
  const idx = Math.min(n - 1, Math.floor(p * n));
  const lp = clamp(p * n - idx, 0, 1);
  const sk = strokes[idx];
  return { x: sk.props.getPointAtLength(sk.len * lp).x, y: sk.props.getPointAtLength(sk.len * lp).y, idx, lp, sk };
}

/* ── 路线的“面包屑”点 ─────────────────────────────
 * 转场时镜头沿用户手绘的路线走，但两幕之间常常是一段空白纸，
 * 光靠纸纹很难看出镜头在动。这里沿路线撒极淡的小点（不是完整路线），
 * 既提供运动参照，又不会提前剧透结尾的路线现形。 */
const ROUTE_DOTS = (() => {
  const out: { x: number; y: number; a: number }[] = [];
  const step = 18; // 路线单位；× WORLD_SCALE 后约每 207 世界单位一个点
  for (let a = 0; a < ROUTE_LEN; a += step) {
    const p = ROUTE.getPointAtLength(a);
    out.push({ x: p.x * WORLD_SCALE, y: p.y * WORLD_SCALE, a });
  }
  return out;
})();

/* 笔尖的世界坐标：与组件里绘制笔的逻辑一致，供“镜头追笔尖”使用。 */
function penWorldAt(sd: Prepared, f: number): Pt {
  const first = sd.strokes[0];
  const last = sd.strokes[sd.strokes.length - 1];
  let active = sd.strokes.find((s) => f >= s.window!.start && f < s.window!.end);
  if (!active) active = f < first.window!.start ? first : last;
  const w = active.window!;
  const p = active.props.getPointAtLength(active.len * clamp((f - w.start) / Math.max(1, w.end - w.start), 0, 1));
  return { x: p.x + sd.focusX - sd.contentW / 2, y: p.y + sd.focusY - sd.contentH / 2 };
}

function getStage(frame: number): Stage {
  let cursor = 0;
  for (let si = 0; si < PREPARED.length; si++) {
    const sd = PREPARED[si];
    const freeze = FREEZE_SCENES.has(si + 1) ? FREEZE : 0;
    const isMont = si === MONT.si;
    // 蒙太奇幕没有普通“绘制+停留”，整段由 mDrawAB 承担（两张图并行绘制）
    const drawEnd = cursor + (isMont ? 0 : sd.drawFrames + freeze);
    const holdEnd = drawEnd + (isMont ? 0 : HOLD_FRAMES);
    const isAnnot = ANNOT_SET.has(si + 1);
    const annotEnd = isAnnot ? holdEnd + ANNOT.lift + ANNOT.sidestep + ANNOT.focus + ANNOT.border + ANNOT.video + ANNOT.ret : holdEnd;
    const montEnd = isMont ? cursor + MONT_DUR : annotEnd;
    const pan = MONTAGE_PAIRS.has(si + 1) ? MONTAGE_FRAMES : sd.panFrames;
    const end = montEnd + (si < PREPARED.length - 1 ? pan : 0);

    if (frame < cursor) return { si, phase: 'future', local: 0, carry: 0 };
    if (frame < drawEnd) return { si, phase: 'draw', local: clamp(frame - cursor, 0, sd.drawFrames), carry: 0 };
    if (frame < holdEnd) return { si, phase: 'hold', local: frame - drawEnd, carry: 0 };
    if (isMont) {
      let t = holdEnd;
      const seq: { phase: Phase; dur: number }[] = [
        { phase: 'mDrawAB', dur: MONT.drawAB }, { phase: 'mPull', dur: MONT.pull },
        { phase: 'mReveal', dur: MONT.reveal }, { phase: 'mHold', dur: MONT.hold },
      ];
      for (const s of seq) {
        if (frame < t + s.dur) return { si, phase: s.phase, local: frame - t, carry: 0 };
        t += s.dur;
      }
    }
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
      const montPair = MONTAGE_PAIRS.has(si + 1);
      return { si, phase: montPair ? 'montage' : 'pan', local: frame - montEnd, carry: 0 };
    }
    cursor = end;
  }
  if (frame < DATA_END + FINAL_ZOOM) return { si: PREPARED.length - 1, phase: 'final', local: frame - DATA_END, carry: 0 };
  if (frame < DATA_END + FINAL_ZOOM + END_REVEAL) return { si: PREPARED.length - 1, phase: 'route', local: frame - DATA_END - FINAL_ZOOM, carry: 0 };
  return { si: PREPARED.length - 1, phase: 'route', local: END_REVEAL, carry: 0 };
}

interface Cam { cx: number; cy: number; s: number; rack: number }

/* 情绪点推近/拉远（重点优化项）
 * 用户要求：不要等笔全部画完才推，绘制快结束时就开始。
 * 所以把窗口定义为 [绘制结束前 PUSH_LEAD 帧 ... 停留结束]，
 * 绘制段用负偏移进入，停留段继续累加，两段共用同一个缓动，保证连续不跳。 */
const PUSH_LEAD = 30;
const PUSH_IN_SCENES = new Set([11, 19, 23]);
const PUSH_OUT_SCENES = new Set([8, 20]);
function emotionScale(si: number, fitScale: number, elapsed: number, total: number) {
  const pushIn = PUSH_IN_SCENES.has(si + 1);
  const pushOut = PUSH_OUT_SCENES.has(si + 1);
  if (!pushIn && !pushOut) return fitScale;
  const q = clamp(elapsed / total, 0, 1);
  const e = q * q * (3 - 2 * q);
  const target = pushIn ? fitScale * 1.18 : fitScale * 0.86;
  return fitScale + (target - fitScale) * e;
}

/* 镜头只做三件事：平移 cx/cy、推拉 s、调焦点 rack。
 * 不再旋转或透视整个画面——那是“把背景变成一张卡片”，不是镜头运动。 */
function cameraOf(st: Stage): Cam {
  const sd = PREPARED[st.si];
  if (st.phase === 'final' || st.phase === 'route') {
    const q = clamp((st.local + (st.phase === 'route' ? FINAL_ZOOM : 0)) / (FINAL_ZOOM + END_REVEAL), 0, 1);
    const e = q * (2 - q);
    const last = PREPARED[PREPARED.length - 1];
    return {
      cx: last.focusX + (FINAL_BOX.cx - last.focusX) * e,
      cy: last.focusY + (FINAL_BOX.cy - last.focusY) * e,
      s: last.fitScale + (FINAL_SCALE - last.fitScale) * e,
      rack: 1,
    };
  }
  if (st.phase === 'pan' || st.phase === 'montage') {
    const dur = st.phase === 'montage' ? MONTAGE_FRAMES : sd.panFrames;
    const q = clamp(st.local / dur, 0, 1), e = easeQuart(q);
    const nx = PREPARED[Math.min(st.si + 1, PREPARED.length - 1)];
    // 蒙太奇结束后的第一次转场：从“两图同框”镜头平滑退到第5幕，
    // 不再套普通路线 pan，否则会从 BOTH 视图瞬移到第4幕焦点。
    if (st.phase === 'pan' && st.si === MONT.si) {
      return {
        cx: MONT_BOX.cx + (nx.focusX - MONT_BOX.cx) * e,
        cy: MONT_BOX.cy + (nx.focusY - MONT_BOX.cy) * e,
        s: MONT_BOTH_S * 1.03 + (nx.fitScale - MONT_BOTH_S * 1.03) * e,
        rack: 1 - RACK_DARK * e,
      };
    }
    const arc = SCENE_T[st.si] + (SCENE_T[nx.si] - SCENE_T[st.si]) * e;
    const pt = ROUTE.getPointAtLength(arc);
    const base = sd.fitScale + (nx.fitScale - sd.fitScale) * e;
    return {
      cx: pt.x * WORLD_SCALE, cy: pt.y * WORLD_SCALE,
      s: base * (1 - ZOOM_ENVELOPE * Math.sin(Math.PI * q)),
      rack: 1 - RACK_DARK * e,
    };
  }
  if (isMontPhase(st.phase)) {
    const dur = st.phase === 'mDrawAB' ? MONT.drawAB : st.phase === 'mPull' ? MONT.pull
      : st.phase === 'mReveal' ? MONT.reveal : MONT.hold;
    const q = clamp(st.local / dur, 0, 1);
    if (st.phase === 'mDrawAB') {
      // 用户要求：左右只动两次。cycles=1 → A→B→A 各一次，共两次单程。
      // w = 0.5 - 0.5cos(2πq)，首尾速度都为 0，中间在 B 停一下再回来。
      const cycles = 1;
      const w = 0.5 - 0.5 * Math.cos(q * Math.PI * 2 * cycles);
      // 入场 18 帧：从上一幕的 fitScale 平滑推到单图取景，避免突然放大
      const enter = clamp(st.local / 18, 0, 1);
      const ee = enter * enter * (3 - 2 * enter);
      const target = MONT_A_S + (MONT_B_S - MONT_A_S) * w;
      return {
        cx: A4.focusX + (EXTRA_POS.x - A4.focusX) * w,
        cy: A4.focusY + (EXTRA_POS.y - A4.focusY) * w,
        s: sd.fitScale + (target - sd.fitScale) * ee,
        rack: 1,
      };
    }
    if (st.phase === 'mPull') {
      // 从 A 平滑退到两图共同中心，再显影；起点与 mDrawAB 结尾完全对齐（都在 A 上）
      const e = q * q * (3 - 2 * q);
      return {
        cx: A4.focusX + (MONT_BOX.cx - A4.focusX) * e,
        cy: A4.focusY + (MONT_BOX.cy - A4.focusY) * e,
        s: MONT_A_S + (MONT_BOTH_S - MONT_A_S) * e,
        rack: 1,
      };
    }
    // 显影/停留：同框并极缓推近 3%，让静态也有呼吸
    const grow = st.phase === 'mReveal' ? 1 + 0.03 * q : 1.03;
    return { cx: MONT_BOX.cx, cy: MONT_BOX.cy, s: MONT_BOTH_S * grow, rack: 1 };
  }

  if (st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'focus' || st.phase === 'border' || st.phase === 'video' || st.phase === 'return') {
    const ap = ANNOT_POS[ANNOT_SCENES.indexOf(st.si + 1)];
    const q = clamp(st.local / Math.max(1, (
      st.phase === 'lift' ? ANNOT.lift : st.phase === 'sidestep' ? ANNOT.sidestep :
      st.phase === 'focus' ? ANNOT.focus : st.phase === 'border' ? ANNOT.border :
      st.phase === 'video' ? ANNOT.video : ANNOT.ret
    )), 0, 1);
    const e = easeQuart(q);
    let cx = sd.focusX, cy = sd.focusY, s = sd.fitScale;
    const eLine = 1 - Math.pow(1 - q, 3); // 侧移用 easeOut，起步就走，不在原地停顿
    const FOCUS_S = 1.15; // 注释区聚焦倍率：900 宽的视频约 1035px，清楚可见
    const LIFT_S = 0.30;  // 拉远/侧移结束时的倍率；0.30×fit 仍能看到整个绘制区，元素不会太小
    if (st.phase === 'lift') {
      // 镜头拉远：缩到 0.30×，露出整片已画区域（只是推拉，不旋转画面）
      s = sd.fitScale * (1 - (1 - LIFT_S) * e);
    }
    if (st.phase === 'sidestep') {
      // 镜头沿纸面向注释区平移；纸面保持不动，画面内容是相机在走
      cx = sd.focusX + (ap[0] - sd.focusX) * eLine;
      cy = sd.focusY + (ap[1] - sd.focusY) * eLine;
      s = sd.fitScale * LIFT_S;
    }
    if (st.phase === 'focus') {
      cx = ap[0]; cy = ap[1];
      s = sd.fitScale * LIFT_S + (FOCUS_S - sd.fitScale * LIFT_S) * e;
    }
    if (st.phase === 'border' || st.phase === 'video') {
      cx = ap[0]; cy = ap[1]; s = FOCUS_S;
    }
    if (st.phase === 'return') {
      const nx = PREPARED[Math.min(st.si + 1, PREPARED.length - 1)];
      cx = ap[0] + (nx.focusX - ap[0]) * e;
      cy = ap[1] + (nx.focusY - ap[1]) * e;
      s = FOCUS_S + (nx.fitScale - FOCUS_S) * e;
      // 返回时先稍微拉远再推近：避免整段都在 1.15× 下横穿空白纸，
      // 中途能把日食画面和已画场景一起带进镜头，读起来是相机在走，而不是空镜。
      s *= 1 - 0.55 * Math.sin(Math.PI * q);
    }
    return { cx, cy, s, rack: 1 };
  }
  if (st.phase === 'draw') {
    // 绘制最后 30 帧开始推近/拉远（见 emotionScale 注释）
    const elapsed = st.local - (sd.drawFrames - PUSH_LEAD);
    const sNormal = emotionScale(st.si, sd.fitScale, elapsed, PUSH_LEAD + HOLD_FRAMES);
    if (PEN_FOLLOW_SCENES.has(st.si + 1)) {
      // 镜头追笔尖：开画 24 帧从整幕推近到笔尖，收笔前 30 帧再拉回整幕。
      const entry = 24, exit = 30;
      const raw = clamp(Math.min(st.local / entry, (sd.drawFrames - st.local) / exit), 0, 1);
      const follow = raw * raw * (3 - 2 * raw);
      // 对笔尖做 0/3/6/10 帧的加权平均：镜头比笔慢半拍，转折不会硬甩。
      let px = 0, py = 0, tw = 0;
      [[0, 0.45], [3, 0.28], [6, 0.17], [10, 0.10]].forEach(([lag, w]) => {
        const p = penWorldAt(sd, st.local - lag);
        px += p.x * w; py += p.y * w; tw += w;
      });
      px /= tw; py /= tw;
      const close = clamp(sd.fitScale * 2.0, 0.78, 1.3);
      return {
        cx: sd.focusX + (px - sd.focusX) * follow,
        cy: sd.focusY + (py - sd.focusY) * follow,
        s: sd.fitScale + (close - sd.fitScale) * follow,
        rack: 1,
      };
    }
    return { cx: sd.focusX, cy: sd.focusY, s: sNormal, rack: 1 };
  }
  if (st.phase === 'hold') {
    const s = emotionScale(st.si, sd.fitScale, PUSH_LEAD + st.local, PUSH_LEAD + HOLD_FRAMES);
    return { cx: sd.focusX, cy: sd.focusY, s, rack: 1 };
  }
  return { cx: sd.focusX, cy: sd.focusY, s: sd.fitScale, rack: 1 };
}

/* 整张纸的侧倾（不是叠卡片）：
 * - 纸纹、画稿、路线点都在同一个 wrapper 里，一起 rotateX/rotateY；
 * - SVG 保持默认裁剪，wrapper 按角度放大到最多 1.12×，
 *   倾斜时四角仍是同一张纸，不会出现卡片边缘或背景分层；
 * - 角度保持小：转场 4°、蒙太奇 7°、注释区侧移最大 11°。 */
function tiltOf(st: Stage): { x: number; y: number } {
  const sd = PREPARED[st.si];
  const qOf = (dur: number) => clamp(st.local / Math.max(1, dur), 0, 1);
  if (st.phase === 'pan') {
    const q = qOf(sd.panFrames);
    return st.si === MONT.si
      ? { x: 1.8 * Math.sin(Math.PI * q), y: 5 * Math.sin(Math.PI * q) }
      : { x: 1.2 * Math.sin(Math.PI * q), y: 4 * Math.sin(Math.PI * q) };
  }
  if (st.phase === 'mDrawAB') {
    const q = qOf(MONT.drawAB);
    return { x: 1.8 * Math.sin(Math.PI * q), y: 7 * Math.sin(2 * Math.PI * q) };
  }
  if (st.phase === 'mPull') {
    const q = qOf(MONT.pull);
    return { x: 1.2 * Math.sin(Math.PI * q), y: 5 * Math.sin(Math.PI * q) };
  }
  if (st.phase === 'lift') {
    const q = qOf(ANNOT.lift);
    return { x: 2.2 * Math.sin(Math.PI * q), y: 8 * Math.sin(Math.PI * q) };
  }
  if (st.phase === 'sidestep') {
    const q = qOf(ANNOT.sidestep);
    return { x: 3.0 * Math.sin(Math.PI * q), y: 11 * Math.sin(Math.PI * q) };
  }
  if (st.phase === 'focus') {
    const q = qOf(ANNOT.focus);
    return { x: 1.8 * Math.sin(Math.PI * q), y: 6 * Math.sin(Math.PI * q) };
  }
  if (st.phase === 'return') {
    const q = qOf(ANNOT.ret);
    return { x: 1.8 * Math.sin(Math.PI * q), y: 6 * Math.sin(Math.PI * q) };
  }
  return { x: 0, y: 0 };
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
  const rawFrame = useCurrentFrame();
  // 内部所有时间轴仍按 30fps 设计；60fps 输出时把当前帧换算回 30fps 时间，
  // 这样相机、画笔、相位边界都在半帧上插值，画面更顺，但每个动作的秒数不变。
  const frame = rawFrame / TS;
  const st = useMemo(() => getStage(frame), [frame]);
  const sd = PREPARED[st.si];
  const cam = useMemo(() => cameraOf(st), [st]);
  const vs = stageWidthScale();
  // 注释区（日食幕的拉远/侧移/聚焦/画框/视频/返回）整段静音，只留视频原声
  const inAnnotSection = ANNOT_SET.has(st.si + 1)
    && ['lift', 'sidestep', 'focus', 'border', 'video', 'return'].includes(st.phase);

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
  // 整张无限纸一起侧倾：不是卡片，纸纹/画稿/路线点全在这个 wrapper 里。
  // SVG 的 overflow:visible + 远大于屏幕的纸面矩形，保证倾斜时四角仍是纸。
  const tilt = tiltOf(st);
  const tiltMag = Math.min(1, (Math.abs(tilt.x) + Math.abs(tilt.y)) / 9);
  const wrapperStyle: React.CSSProperties = {
    position: 'absolute', inset: 0,
    backgroundColor: '#F2E6C6',
    // 纸纹作为整个 wrapper 自己的背景：与画稿同层、同一次 3D 变换；
    // 尺寸/偏移跟随相机，视觉上仍是同一张无限纸。
    backgroundImage: `url("${PAPER_TILE}")`,
    backgroundRepeat: 'repeat',
    backgroundSize: `${Math.max(8, 512 * cam.s * vs)}px ${Math.max(8, 512 * cam.s * vs)}px`,
    backgroundPosition: `${960 - cam.cx * cam.s * vs}px ${410 - cam.cy * cam.s * vs}px`,
    transformOrigin: '50% 50%',
    transform: `perspective(1800px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${1 + 0.12 * tiltMag})`,
  };

  // ── 蒙太奇 A/B 并行绘制（本轮核心修正）
  // A 用 92% 的绘制时长画完，B 晚 6 帧起步、也用 92%，两条进度独立推进，
  // 所以两张图是同时在画，而不是“先画 A 再画 B”。
  const montAProgress = st.phase === 'mDrawAB' ? clamp(st.local / (MONT.drawAB * 0.92), 0, 1) : 0;
  const montBProgress = st.phase === 'mDrawAB' ? clamp((st.local - 6) / (MONT.drawAB * 0.92), 0, 1) : 0;
  const penA = useMemo(() => {
    if (st.phase !== 'mDrawAB') return null;
    const p = penOnStrokes(A4.strokes, montAProgress);
    return p ? { x: p.x + A4.focusX - A4.contentW / 2, y: p.y + A4.focusY - A4.contentH / 2 } : null;
  }, [st.phase, montAProgress]);
  const penB = useMemo(() => {
    if (st.phase !== 'mDrawAB') return null;
    const p = penOnStrokes(EXTRA_STROKES, montBProgress);
    return p ? { x: p.x * EXTRA_SCALE + EXTRA_POS.x - B_W / 2, y: p.y * EXTRA_SCALE + EXTRA_POS.y - B_H / 2 } : null;
  }, [st.phase, montBProgress]);

  const currentPenPt = route
    ? { x: route.pos.x + sd.focusX - sd.contentW / 2, y: route.pos.y + sd.focusY - sd.contentH / 2 }
    : null;
  const annIdx = ANNOT_SCENES.indexOf(st.si + 1);
  const annotPt = annIdx >= 0 ? { x: ANNOT_POS[annIdx][0], y: ANNOT_POS[annIdx][1] } : null;

  // 注释区画框：笔沿矩形周长走（手绘笔画出来）
  const borderPen = (() => {
    if (st.phase !== 'border' || !annotPt) return null;
    const p = clamp(st.local / ANNOT.border, 0, 1);
    const left = annotPt.x - VIDEO_W / 2, top = annotPt.y - VIDEO_H / 2;
    const w = VIDEO_W, h = VIDEO_H, per = 2 * (w + h);
    let d = p * per;
    let x = left, y = top;
    if (d <= w) { x = left + d; }
    else if (d <= w + h) { x = left + w; y = top + (d - w); }
    else if (d <= 2 * w + h) { x = left + w - (d - w - h); y = top + h; }
    else { x = left; y = top + h - (d - 2 * w - h); }
    return { x, y };
  })();
  const penTarget = borderPen ?? currentPenPt;

  const renderPen = (pt: { x: number; y: number }, key: string, size = 110) => (
    <div key={key} style={{
      position: 'absolute', left: 0, top: 0,
      width: size, height: (size * 316) / 239, transformOrigin: '1px 0px',
      transform: `translate3d(${(960 - cam.cx * cam.s + pt.x * cam.s) * vs}px, ${(410 - cam.cy * cam.s + pt.y * cam.s) * vs}px, 0)`,
      willChange: 'transform',
      pointerEvents: 'none', zIndex: 999,
    }}>
      <Img src={staticFile('李太祖手绘笔_阴影.png')} style={{ width: size, height: (size * 316) / 239 }} />
    </div>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#F2E6C6', overflow: 'hidden' }}>
      <div style={wrapperStyle}>
        <svg viewBox="0 0 1920 1080" width={1920} height={1080}
          style={{ position: 'absolute' }}>
          {/* 纸纹不再是 SVG pattern 巨型矩形：它现在是 wrapper 自己的背景，
              和画稿在同一个平面上、同一次 3D 变换里。这样既没有分层，
              也不需要让 Chromium 处理一张 4 万×4 万世界单位的纸面几何。 */}

          {/* 路线面包屑：转场/拉远/侧移时沿路线撒极淡小点。
              给镜头运动一个参照物；不画完整路线，结尾的路线现形仍然成立。 */}
          {(st.phase === 'pan' || st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'return') && (() => {
            const limit = st.phase === 'pan'
              ? SCENE_T[Math.min(st.si + 1, SCENE_T.length - 1)]
              : SCENE_T[st.si];
            return (
              <g transform={worldTransform} opacity={st.phase === 'pan' ? 0.16 : 0.24}>
                {ROUTE_DOTS.map((d) => (d.a <= limit ? (
                  <circle key={d.a} cx={d.x} cy={d.y} r={10} fill={INK} />
                ) : null))}
              </g>
            );
          })()}

          {PREPARED.map((scene) => {
            const isNext = (st.phase === 'pan' || st.phase === 'return') && scene.si === st.si + 1;
            const wide = st.phase === 'final' || st.phase === 'route';
            // 拉起/侧移/返回时，之前画过的幕全部保留在纸上（幕布感）
            const keepAllPast = st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'return';
            if (st.si < scene.si && !isNext) return null;
            // 性能：普通阶段保留当前幕及前 2 幕；转场保留前 4 幕（纸面不空）；
            // 拉起/侧移保留全部已画场景；全景/路线全画
            const behind = keepAllPast ? st.si + 1
              : st.phase === 'pan' ? (st.si === MONT.si ? 0 : 4)
              : isMontPhase(st.phase) ? 0 : 2;
            if (!wide && scene.si < st.si - behind) return null;
            const isCurrent = st.si === scene.si;
            const localF = clamp(st.local, 0, scene.drawFrames);
            const rackOp = isCurrent && (st.phase === 'pan' || st.phase === 'montage') ? cam.rack : 1;
            const nextOp = isNext ? 0 : 1; // 转场中下一幕线稿不出现
            const op = rackOp * nextOp;

            const inMont = isMontPhase(st.phase);
            // 蒙太奇：绘制和拉远阶段只显示线稿，mReveal 才和 B 图一起显影
            const montImgOp = st.phase === 'mReveal'
              ? interpolate(st.local, [PEN_GAP, PEN_GAP + IMAGE_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
              : st.phase === 'mHold' ? 1 : 0;
            const imgOp = st.phase === 'final' || st.phase === 'route' ? 1
              : isCurrent && st.phase === 'draw' ? 0
              : isCurrent && st.phase === 'hold'
                ? interpolate(st.local, [PEN_GAP, PEN_GAP + IMAGE_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
                : isCurrent && inMont ? montImgOp
                : isCurrent && (st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'focus' || st.phase === 'border' || st.phase === 'video' || st.phase === 'return') ? 1
                : isNext ? 0 : 1;

            // 取消手绘滤镜：线条从第一帧就是清晰的（滤镜会让起始帧发虚）
            // 第1幕保留"图片半透、线条透出"的效果；其余幕图片不透明、线条随笔迹消失
            const firstScene = scene.si === 0;
            const pathGroupOpacity = firstScene ? 1 : 1 - imgOp;
            return (
              <g key={scene.label} opacity={op} transform={worldTransform}
                style={{ filter: !isCurrent && scene.si === st.si - 1 && (st.phase === 'pan' || st.phase === 'montage') ? 'blur(1.6px)' : undefined }}>
                <g opacity={pathGroupOpacity} transform={`translate(${scene.focusX - scene.contentW / 2}, ${scene.focusY - scene.contentH / 2})`}>
                  {scene.strokes.map((sk) => {
                    const p = scene.paths[sk.idx];
                    const w = sk.window!;
                    const n = scene.strokes.length;
                    let prog: number;
                    if (isCurrent && st.phase === 'mDrawAB') {
                      // A 图与 B 图并行绘制：按索引把 montAProgress 摊到每条笔画
                      prog = clamp(montAProgress * n - sk.idx, 0, 1);
                    } else if (isCurrent && st.phase === 'draw') {
                      prog = clamp((localF - w.start) / Math.max(1, w.end - w.start), 0, 1);
                    } else {
                      prog = (isCurrent && (st.phase === 'hold' || inMont)) || st.si > scene.si ? 1 : 0;
                    }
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
                {/* 场景图片不再放在 SVG 里：静态大图会迫使 Chromium 每帧重绘整张 SVG。
                    现在图片统一放到 SVG 之后的 HTML 图层，用 CSS transform 做 GPU 合成；
                    SVG 只剩下轻量的线条和笔。 */}
              </g>
            );
          })}

          {/* 第四幕蒙太奇 · B 图（第二个 SVG）：与 A 图并行绘制，mReveal 时一起显影。
              蒙太奇结束后 B 和 A 一样留在纸上（老场景不消失），只是镜头走远了。 */}
          {st.si >= MONT.si && (() => {
            const isScene4 = st.si === MONT.si;
            // 第4幕只在自己的蒙太奇阶段和随后离开的 pan 里渲染，避免普通绘制阶段提前出现
            if (isScene4 && !isMontPhase(st.phase) && st.phase !== 'pan' && st.phase !== 'final' && st.phase !== 'route') return null;
            const shownProg = isScene4 && st.phase === 'mDrawAB' ? montBProgress : 1;
            const imgOp = !isScene4 ? 1
              : st.phase === 'mReveal'
                ? interpolate(st.local, [PEN_GAP, PEN_GAP + IMAGE_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
                : st.phase === 'mHold' || st.phase === 'pan' ? 1 : 0;
            const groupOp = isScene4 && st.phase === 'pan' ? cam.rack : 1;
            const n = EXTRA_STROKES.length;
            return (
              <g opacity={groupOp} transform={worldTransform}>
                <g opacity={1 - imgOp} transform={`translate(${EXTRA_POS.x - B_W / 2}, ${EXTRA_POS.y - B_H / 2}) scale(${EXTRA_SCALE})`}>
                  {EXTRA_STROKES.map((sk, idx) => {
                    const p = clamp(shownProg * n - idx, 0, 1);
                    return (
                      <path key={idx} d={EXTRA_PATHS[idx].d}
                        fill="none" stroke={INK} strokeWidth={sk.width}
                        strokeLinecap="round" strokeLinejoin="round"
                        strokeDasharray={sk.len} strokeDashoffset={sk.len * (1 - p)}
                        opacity={p > 0 ? 1 : 0} />
                    );
                  })}
                </g>
              </g>
            );
          })()}

          {/* 注意：注释区不预置虚线框/四角十字。
              相框只在 hand-drawn pen 真正开始画边框时才出现（见下方 border 阶段）。 */}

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

        {/* 场景图片层：从 SVG 拆出来后，用 HTML + CSS transform 做 GPU 合成。
            SVG 只剩线条/笔，不再因为每帧重绘大图而拖慢 60fps。 */}
        {PREPARED.map((scene) => {
          const isNext = (st.phase === 'pan' || st.phase === 'return') && scene.si === st.si + 1;
          const wide = st.phase === 'final' || st.phase === 'route';
          const keepAllPast = st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'return';
          if (st.si < scene.si && !isNext) return null;
          const behind = keepAllPast ? st.si + 1
            : st.phase === 'pan' ? (st.si === MONT.si ? 0 : 4)
            : isMontPhase(st.phase) ? 0 : 2;
          if (!wide && scene.si < st.si - behind) return null;
          const isCurrent = st.si === scene.si;
          const rackOp = isCurrent && (st.phase === 'pan' || st.phase === 'montage') ? cam.rack : 1;
          const nextOp = isNext ? 0 : 1;
          const op = rackOp * nextOp;
          const inMont = isMontPhase(st.phase);
          const montImgOp = st.phase === 'mReveal'
            ? interpolate(st.local, [PEN_GAP, PEN_GAP + IMAGE_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
            : st.phase === 'mHold' ? 1 : 0;
          const imgOp = st.phase === 'final' || st.phase === 'route' ? 1
            : isCurrent && st.phase === 'draw' ? 0
            : isCurrent && st.phase === 'hold'
              ? interpolate(st.local, [PEN_GAP, PEN_GAP + IMAGE_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
              : isCurrent && inMont ? montImgOp
              : isCurrent && (st.phase === 'lift' || st.phase === 'sidestep' || st.phase === 'focus' || st.phase === 'border' || st.phase === 'video' || st.phase === 'return') ? 1
              : isNext ? 0 : 1;
          const alpha = op * imgOp;
          if (alpha <= 0.001) return null;
          const firstScene = scene.si === 0;
          const dof = !isCurrent && scene.si === st.si - 1 && (st.phase === 'pan' || st.phase === 'montage');
          const x = (960 - cam.cx * cam.s * vs) + (scene.focusX - scene.contentW / 2) * cam.s * vs;
          const y = (410 - cam.cy * cam.s * vs) + (scene.focusY - scene.contentH / 2) * cam.s * vs;
          return (
            <div key={scene.label} style={{
              position: 'absolute', left: 0, top: 0,
              width: scene.contentW, height: scene.contentH, transformOrigin: '0 0',
              transform: `translate3d(${x}px, ${y}px, 0) scale(${cam.s * vs})`,
              opacity: alpha, willChange: 'transform, opacity',
              mixBlendMode: firstScene ? 'multiply' : undefined,
              filter: dof ? 'blur(1.6px)' : undefined,
              pointerEvents: 'none',
            }}>
              <Img src={staticFile(scene.image)}
                style={{ width: '100%', height: '100%', display: 'block', objectFit: 'fill' }} />
            </div>
          );
        })}

        {/* 第四幕 B 图：同样用 HTML 图层，放在所有场景图之后 */}
        {st.si >= MONT.si && (() => {
          const isScene4 = st.si === MONT.si;
          if (isScene4 && !isMontPhase(st.phase) && st.phase !== 'pan' && st.phase !== 'final' && st.phase !== 'route') return null;
          const imgOp = !isScene4 ? 1
            : st.phase === 'mReveal'
              ? interpolate(st.local, [PEN_GAP, PEN_GAP + IMAGE_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
              : st.phase === 'mHold' || st.phase === 'pan' ? 1 : 0;
          const alpha = imgOp * (isScene4 && st.phase === 'pan' ? cam.rack : 1);
          if (alpha <= 0.001) return null;
          const x = (960 - cam.cx * cam.s * vs) + (EXTRA_POS.x - B_W / 2) * cam.s * vs;
          const y = (410 - cam.cy * cam.s * vs) + (EXTRA_POS.y - B_H / 2) * cam.s * vs;
          return (
            <div key="extraB" style={{
              position: 'absolute', left: 0, top: 0, width: B_W, height: B_H,
              transformOrigin: '0 0', transform: `translate3d(${x}px, ${y}px, 0) scale(${cam.s * vs})`,
              opacity: alpha, mixBlendMode: 'multiply', pointerEvents: 'none',
            }}>
              <Img src={staticFile(EXTRA_IMAGE)}
                style={{ width: '100%', height: '100%', display: 'block', objectFit: 'fill' }} />
            </div>
          );
        })()}

        {/* 注释区视频：必须用 Sequence 把局部帧归零，否则视频会按合成帧
            去取时间（第 3600+ 帧早就超过 9 秒），表现为不动/黑屏。
            用户要求：2:15 注释区除视频原声外，删除所有音效，所以这里不静音。 */}
        {annotPt && st.phase === 'video' && (
          <Sequence from={(frame - st.local) * TS} durationInFrames={ANNOT.video * TS} layout="none">
            <div style={{
              position: 'absolute',
              // 内缩 14 个世界单位：让手绘边框留在视频外侧，不被视频盖住
              left: (960 - cam.cx * cam.s + (annotPt.x - VIDEO_W / 2 + 14) * cam.s) * vs,
              top: (410 - cam.cy * cam.s + (annotPt.y - VIDEO_H / 2 + 14) * cam.s) * vs,
              width: (VIDEO_W - 28) * cam.s * vs, height: (VIDEO_H - 28) * cam.s * vs,
              overflow: 'hidden', opacity: clamp(st.local / 10, 0, 1),
            }}>
              {/* 本机 Rust 合成器对 OffthreadVideo 会 OOM，统一用 <Video>；保留原声 */}
              <Video src={staticFile('素材/手绘漫画系统/路线镜头/注释视频.mp4')} volume={0.95}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          </Sequence>
        )}

        {/* 手绘笔：屏幕坐标层，跟镜头平移/推拉同步；蒙太奇并行绘制时 A、B 各一支笔。 */}
        {st.phase === 'mDrawAB' && penA && renderPen(penA, 'penA', 96)}
        {st.phase === 'mDrawAB' && penB && renderPen(penB, 'penB', 96)}
        {(st.phase === 'draw' || st.phase === 'border') && penTarget && renderPen(penTarget, 'pen', 110)}
      </div>

      {/* 屏幕暗角：只是镜头光晕，不参与纸面运动，所以放在世界层之外 */}
      <div style={{
        position: 'absolute', inset: 0, backgroundImage: `url("${PAPER_VIGNETTE}")`,
        backgroundSize: '1920px 1080px', pointerEvents: 'none', zIndex: 940,
      }} />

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
        // 第四幕用整段蒙太奇时长做字幕分布，否则会按普通“绘制+停留”算而错位
        const showFrames = st.si === MONT.si
          ? MONT_DUR
          : sd.drawFrames + (FREEZE_SCENES.has(st.si + 1) ? FREEZE : 0) + HOLD_FRAMES;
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
          draw: '绘制', hold: '停留/图片淡入', pan: '转场',
          lift: '注释区·拉远抬起', sidestep: '注释区·侧移', focus: '注释区·聚焦',
          border: '注释区·画边框', video: '注释区·播放视频', return: '注释区·返回',
          final: '结尾·全景拉远', route: '结尾·路线现形',
          mDrawAB: '蒙太奇·双图并行绘制', mPull: '蒙太奇·拉远同框',
          mReveal: '蒙太奇·双图显影', mHold: '蒙太奇·同框停留',
        };
        badges.push(`阶段：${phaseName[st.phase] || st.phase}`);
        const tiltNow = Math.hypot(tilt.x, tilt.y);
        if (tiltNow > 0.4) badges.push(`整纸侧倾 ${tiltNow.toFixed(1)}°`);
        if (st.phase === 'pan' || st.phase === 'montage' || st.phase === 'return') {
          badges.push(`速度坡 / 焦点转移 / 景深假象`);
        }
        if (isMontPhase(st.phase)) {
          badges.push(st.phase === 'mDrawAB' ? '两图并行绘制（A/B 同时）' : '双图蒙太奇同框');
          if (st.phase === 'mDrawAB') badges.push('镜头左右 2 次（A→B→A）');
        }
        if (st.phase === 'lift') badges.push('镜头拉远 + 整纸侧倾');
        if (st.phase === 'sidestep') badges.push('镜头侧移 + 整纸侧倾');
        if (st.phase === 'focus') badges.push('镜头推近 + 整纸回正');
        if (st.phase === 'return') badges.push('镜头返回 + 整纸回正');
        if (st.phase === 'draw' && PEN_FOLLOW_SCENES.has(st.si + 1)) badges.push('镜头追笔尖');
        if (st.phase === 'draw' && sd.burst
          && st.local >= sd.drawFrames * 0.30 && st.local <= sd.drawFrames * 0.50) {
          badges.push('快闪 burst（中段 9 帧）');
        }
        const emotion = PUSH_IN_SCENES.has(st.si + 1) || PUSH_OUT_SCENES.has(st.si + 1);
        if (emotion && st.phase === 'draw' && st.local >= sd.drawFrames - PUSH_LEAD) {
          badges.push(PUSH_IN_SCENES.has(st.si + 1) ? '情绪推近（绘制末段已开始）' : '情绪拉远（绘制末段已开始）');
        }
        if (emotion && st.phase === 'hold') {
          badges.push(PUSH_IN_SCENES.has(st.si + 1) ? '情绪推近 1.18×' : '情绪拉远 0.86×');
        }
        if (sd.paths.some((p) => p.accent)) badges.push('橘色点睛');
        if (SOUNDS.some((s) => s.scene === st.si + 1)) badges.push('真实环境音');
        if (st.phase === 'video') badges.push('仅保留视频原声');
        badges.push('整张纸同步移动');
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

      {/* 真实环境音（只取现成采集录音，不用合成音）
          用户要求：注释区（第10幕 2:15 起）除视频原声外，其他音频全部删除。
          因此这里在注释阶段整段静音，且原先的转场 whoosh 已移除。 */}
      {!inAnnotSection && SOUNDS.filter((s) => s.scene === st.si + 1).map((s) => (
        <Sequence key={s.src} from={sd.startFrame * TS} durationInFrames={s.len * TS} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol} />
        </Sequence>
      ))}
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
