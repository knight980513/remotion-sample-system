import React from 'react';
import { z } from 'zod';
import { useCurrentFrame, interpolate, Easing, staticFile, Internals, useRemotionEnvironment, useCurrentScale, Video, Sequence, Freeze } from 'remotion';
import { 本地字体 } from "../../../字体/本地字体";
import { svgPathProperties } from 'svg-path-properties';
import { SketchFilter } from '../handdrawn/components/SketchFilter';
import { ComicBubble, type Timed } from '../component/ComicBubble';
import { ContourWipe } from '../component/ContourWipe';
import 镜头感_PATHS from '../paths/镜头感';
import { LINEART_16_PATHS, LINEART_16_STROKES } from './lineart16';

const LABEL_FONT = 本地字体('Ma Shan Zheng', 'fonts/MaShanZheng-Regular.ttf');

// ─────────────────────────────────────────────────────────────
// 布局：大展示 slot（左上角，16:9）+ 手绘笔小栏目（右下角，16:9）
// ─────────────────────────────────────────────────────────────
const CANVAS_W = 1920;
const CANVAS_H = 1080;

const BIG_X = 48;
const BIG_Y = 36;
const BIG_W = 1280;
const BIG_H = 720;

const SMALL_X = 1290;
const SMALL_Y = 720;
const SMALL_W = 600;
const SMALL_H = 336;

const BIG_CX = BIG_X + BIG_W / 2;
const BIG_CY = BIG_Y + BIG_H / 2;
const SMALL_CX = SMALL_X + SMALL_W / 2;
const SMALL_CY = SMALL_Y + SMALL_H / 2;

// 200×200 内容（太阳/花朵）的缩放
const S1 = Math.min((SMALL_W - 120) / 200, (SMALL_H - 80) / 200);
const S2 = Math.min((BIG_W - 160) / 200, (BIG_H - 120) / 200);

// 镜头感内容坐标空间 1200×1600 的缩放
const LENS_W = 1200;
const LENS_H = 1600;
const LENS_S1 = Math.min((SMALL_W - 60) / LENS_W, (SMALL_H - 40) / LENS_H);
const LENS_S2 = Math.min((BIG_W - 100) / LENS_W, (BIG_H - 80) / LENS_H);

// lineart16 内容坐标空间 1600×1600 的缩放（实际内容中心约 842,813）
const LINEART_W = 1600;
const LINEART_H = 1600;
const LINEART_S1 = Math.min((SMALL_W - 60) / LINEART_W, (SMALL_H - 40) / LINEART_H);
const LINEART_S2 = Math.min((BIG_W - 100) / LINEART_W, (BIG_H - 80) / LINEART_H);

// ─────────────────────────────────────────────────────────────
// 彩色图"笔迹即 mask"揭示：一条手绘蛇形扫描路径用 stroke-dashoffset
// 逐笔画出，作为彩色图的 mask → 颜色跟着笔尖走，像在画上涂色
// （与 love-animation/scene/region-data.ts 同款技法）
// ─────────────────────────────────────────────────────────────
const SCAN_SPACING = 20; // 相邻列的间距（< 描边宽 → 完成后全覆盖）
const SCAN_STEP = 14;    // 列内垂直步进
const SCAN_AMP = 3.5;    // 手抖幅度
const SCAN_SW = 30;      // 笔迹 mask 描边宽（蜡笔感）
const buildScanPath = (W: number, H: number): string => {
  const colCount = Math.ceil(W / SCAN_SPACING);
  let d = '';
  let y = 0;
  for (let c = 0; c <= colCount; c++) {
    const x = c * SCAN_SPACING;
    const wobX = Math.sin(x * 0.3) * SCAN_AMP;
    const goingDown = c % 2 === 0;
    const steps = Math.ceil(H / SCAN_STEP);
    if (c === 0) d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let s = 0; s < steps; s++) {
      y = goingDown ? (s + 1) * SCAN_STEP : H - (s + 1) * SCAN_STEP;
      const wobY = Math.sin(x * 0.5 + s * 0.6) * SCAN_AMP;
      d += ` L ${(x + wobX).toFixed(1)} ${(y + wobY).toFixed(1)}`;
    }
  }
  return d;
};
const SCAN_PATH = buildScanPath(LENS_W, LENS_H);
let SCAN_LEN = 0;
try {
  SCAN_LEN = new svgPathProperties(SCAN_PATH).getTotalLength();
} catch {
  SCAN_LEN = 0;
}

// ─────────────────────────────────────────────────────────────
// 五段动画：
//   ⑮ 镜头感·线稿描完 → 彩色图渐显（原版 overlayFade）
//   ⑮ 镜头感·线稿描完 → 笔迹扫描上色（新版 mask）
//   ① 微笑太阳
//   ⑫ 手绘 lineart16 (114 paths)
//   ② 花朵
// 每个都在小卡片绘制 → 飞到大卡片 → （镜头感有彩色图揭示） → 从左滑出
// ─────────────────────────────────────────────────────────────

export const SUN_PATHS = [
  // 脸轮廓
  'M 100 40 A 60 60 0 1 0 100 160 A 60 60 0 1 0 100 40 Z',
  // 眼睛
  'M 70 92 Q 79 80 88 92',
  'M 112 92 Q 121 80 130 92',
  // 微笑
  'M 78 116 Q 100 138 122 116',
  // 腮红
  'M 58 110 Q 64 118 70 110',
  'M 130 110 Q 136 118 142 110',
  // 光芒
  'M 100 32 L 100 16',
  'M 148 52 L 158 42',
  'M 168 100 L 184 100',
  'M 148 148 L 158 158',
  'M 100 168 L 100 184',
  'M 52 148 L 42 158',
  'M 32 100 L 16 100',
  'M 52 52 L 42 42',
];

export const FLOWER_PATHS = [
  // 茎
  'M 100 112 L 100 184',
  // 左叶
  'M 100 160 Q 62 152 52 166 Q 66 178 100 164',
  // 右叶
  'M 100 136 Q 138 130 148 144 Q 134 154 100 140',
  // 花心
  'M 100 100 A 10 10 0 1 0 100 120 A 10 10 0 1 0 100 100 Z',
  // 花瓣（绕花心）
  'M 100 100 Q 106 64 100 40 Q 94 64 100 100 Z',
  'M 100 100 Q 136 66 156 90 Q 132 104 100 100 Z',
  'M 100 100 Q 148 116 140 148 Q 118 132 100 100 Z',
  'M 100 100 Q 52 116 60 148 Q 82 132 100 100 Z',
  'M 100 100 Q 64 66 44 90 Q 68 104 100 100 Z',
];

const MOVE_GAP = 10;
const MOVE_DUR = 30;
const HOLD_DUR = 20;
const EXIT_DUR = 30;
const ANIM_GAP = 8;

export interface V5AnimDef {
  paths: string[];
  drawStart: number;
  drawDur: number;
  note: string;
  contentW: number;
  contentH: number;
  originX: number;
  originY: number;
  s1: number;
  s2: number;
  stroke: string;
  strokes?: (string | null)[];
  overlayFade?: number;
  /** 位图彩色稿左→右揭示时长（帧），替代 overlayFade 的整图淡入 */
  revealDur?: number;
  /** 到大卡片后的停留帧数（推迟滑动走，让气泡和画面一起消失） */
  holdDur?: number;
  /** 位图"灰度 → 轮廓感知上色"：替代 revealDur 的笔迹扫描，用 ContourWipe 组件 */
  contour?: boolean;
  /** 揭示内容改为视频本身：不渲染彩色位图，视频被 contour mask 逐像素"涂出来" */
  videoReveal?: boolean;
  /** 视频被 contour mask 涂出（位图版则位图揭示完成后视频起播） */
  videoMask?: boolean;
  /** 子动画下方的方法标注文字 */
  label?: string;
  /** 视频渐显版：视频直接透明度 0→1 淡入（不用 contour mask / delay 阻力场） */
  videoFade?: number;
  sketchy?: boolean;
}

export const ANIM_DEFS: V5AnimDef[] = (() => {
  const defs: V5AnimDef[] = [];
  let t = 12;
  const seq: Omit<V5AnimDef, 'drawStart'>[] = [
    { paths: 镜头感_PATHS.paths, drawDur: 200, contentW: LENS_W, contentH: LENS_H, originX: 600, originY: 800, s1: LENS_S1, s2: LENS_S2, stroke: 镜头感_PATHS.stroke, videoReveal: true, videoFade: 30, holdDur: 360, label: '视频直接渐显播放', note: '⑮ 镜头感·线稿描完 → 视频直接渐显播放（videoFade，无位图）' },
    { paths: 镜头感_PATHS.paths, drawDur: 200, contentW: LENS_W, contentH: LENS_H, originX: 600, originY: 800, s1: LENS_S1, s2: LENS_S2, stroke: 镜头感_PATHS.stroke, revealDur: 150, contour: true, videoReveal: true, videoMask: true, holdDur: 360, label: '视频被 contour 涂出（delay 阻力场）', note: '⑮ 镜头感·线稿描完 → 视频被 contour 逐渐涂出（videoMask）' },
    { paths: 镜头感_PATHS.paths, drawDur: 200, contentW: LENS_W, contentH: LENS_H, originX: 600, originY: 800, s1: LENS_S1, s2: LENS_S2, stroke: 镜头感_PATHS.stroke, overlayFade: 30, videoReveal: true, holdDur: 360, label: '位图渐显 → 视频起播（无缝）', note: '⑮ 镜头感·线稿描完 → 位图渐显 → 视频起播' },
    { paths: 镜头感_PATHS.paths, drawDur: 200, contentW: LENS_W, contentH: LENS_H, originX: 600, originY: 800, s1: LENS_S1, s2: LENS_S2, stroke: 镜头感_PATHS.stroke, revealDur: 150, contour: true, videoReveal: true, holdDur: 360, label: '位图 contour 揭示 → 视频起播', note: '⑮ 镜头感·线稿描完 → 位图contour揭示 → 视频起播' },
    { paths: SUN_PATHS, drawDur: 84, contentW: 200, contentH: 200, originX: 100, originY: 100, s1: S1, s2: S2, stroke: '#2d3436', sketchy: true, holdDur: 360, note: '① 微笑太阳' },
    { paths: LINEART_16_PATHS, drawDur: 200, contentW: LINEART_W, contentH: LINEART_H, originX: 842, originY: 813, s1: LINEART_S1, s2: LINEART_S2, stroke: '#000', strokes: LINEART_16_STROKES, holdDur: 360, note: '⑫ 手绘 lineart16 (114 paths)' },
    { paths: FLOWER_PATHS, drawDur: 84, contentW: 200, contentH: 200, originX: 100, originY: 100, s1: S1, s2: S2, stroke: '#2d3436', sketchy: true, holdDur: 360, note: '② 花朵' },
  ];
  for (const cfg of seq) {
    const def = { ...cfg, drawStart: t };
    defs.push(def);
    t += cfg.drawDur + MOVE_GAP + MOVE_DUR + (cfg.revealDur ?? cfg.overlayFade ?? cfg.videoFade ?? 0) + (cfg.holdDur ?? HOLD_DUR) + EXIT_DUR + ANIM_GAP;
  }
  return defs;
})();

// 每段动画的路径几何元数据（长度 / 单条时长 / 单条起点）
const ANIM_META = ANIM_DEFS.map((a) => {
  const props = a.paths.map((p) => { try { return new svgPathProperties(p); } catch { return null; } });
  const lens = a.paths.map((p, i) => {
    try { return props[i] ? props[i].getTotalLength() : 100; } catch { return 100; }
  });
  const total = lens.reduce((x, y) => x + y, 0);
  const durs = lens.map((l) => Math.max(1, Math.round((l / total) * a.drawDur)));
  const starts: number[] = [];
  let acc = 0;
  for (const d of durs) { starts.push(acc); acc += d; }
  return { props, lens, durs, starts };
});

const LAST_EXIT_END = (() => {
  const last = ANIM_DEFS[ANIM_DEFS.length - 1];
  return last.drawStart + last.drawDur + MOVE_GAP + MOVE_DUR + (last.revealDur ?? last.overlayFade ?? last.videoFade ?? 0) + (last.holdDur ?? HOLD_DUR) + EXIT_DUR;
})();

export const CHANNEL_FIRST_V5_TOTAL_FRAMES = LAST_EXIT_END + ANIM_GAP + 10;

// ── 气泡最早可显示帧（按场景 B）：所在子动画已从小卡片移到大卡片 + 位图已出现（无位图只看移动）──
const ANIM_SETTLE = ANIM_DEFS.map((a) => {
  const drawEnd = a.drawStart + a.drawDur;
  const moveEnd = drawEnd + MOVE_GAP + MOVE_DUR;
  const fadeDur = a.revealDur ?? a.overlayFade ?? a.videoFade ?? 0;
  return { moveEnd, bitmapDone: fadeDur > 0 ? moveEnd + fadeDur : 0 };
});

const animLifeEnd = (a: (typeof ANIM_DEFS)[number]) =>
  a.drawStart + a.drawDur + MOVE_GAP + MOVE_DUR + (a.revealDur ?? a.overlayFade ?? a.videoFade ?? 0) + (a.holdDur ?? HOLD_DUR) + EXIT_DUR;

// 某帧属于哪个子动画（在间隙/开头取下一个；结尾取最后一个）
const animIndexAt = (frame: number): number => {
  for (let i = 0; i < ANIM_DEFS.length; i++) {
    if (frame >= ANIM_DEFS[i].drawStart && frame < animLifeEnd(ANIM_DEFS[i])) return i;
  }
  for (let i = 0; i < ANIM_DEFS.length; i++) {
    if (frame < ANIM_DEFS[i].drawStart) return i;
  }
  return ANIM_DEFS.length - 1;
};

const minBubbleStart = (frame: number): number => {
  const s = ANIM_SETTLE[animIndexAt(frame)];
  return Math.max(s.moveEnd, s.bitmapDone);
};

// ── 视频子动画（videoReveal）：每个在对应位置播放 HappyHorse 视频 ──
const VIDEO_FILE = 'HappyHorse-loop-18s.mp4';

const bubbleSchema = z.object({
  '对话文字': z.string().default('……'),
  '画面X': z.number().default(200),
  '画面Y': z.number().default(120),
  '起始帧': z.number().min(0).default(300),
  '停留帧数': z.number().min(1).default(280),
  '缩放': z.number().default(1),
  '尾巴方向': z.enum(['top', 'bottom']).default('bottom'),
  '指向': z.enum(['center', 'left', 'right']).default('center'),
  '连接样式': z.enum(['尖角', '圆圈']).default('尖角'),
  '字号': z.number().min(12).max(64).default(26),
  '形状': z.enum(['round', 'oval', 'square', 'capsule', 'cloud', 'scream', 'double', 'burst']).default('round'),
  '宽度': z.number().min(120).max(1600).default(420),
  '高度': z.number().min(0).max(900).default(0),
});

export const channelFirstVideoV5Schema = z.object({
  '描边粗细': z.number().min(1).max(12).default(4),
  '显示笔手': z.boolean().default(true),
  '视频起始帧': z.number().min(0).default(252),
  '视频渐显帧数': z.number().min(0).max(120).default(8),
  '视频持续帧数': z.number().min(1).default(390),
  '视频播放速度': z.number().min(0.2).max(4).default(1),
  '视频裁剪开始': z.number().min(0).default(0),
  '视频裁剪结束': z.number().min(0).default(0),
  bubble1: bubbleSchema,
  bubble2: bubbleSchema,
  bubble3: bubbleSchema,
  bubble4: bubbleSchema,
  bubble5: bubbleSchema,
  bubble6: bubbleSchema,
  bubble7: bubbleSchema,
  bubble8: bubbleSchema,
  bubble9: bubbleSchema,
  bubble10: bubbleSchema,
});

// 10 个气泡 = 5 个子动画 × 每个画面 2 个
export const BUBBLE_KEYS = [
  'bubble1', 'bubble2', 'bubble3', 'bubble4', 'bubble5',
  'bubble6', 'bubble7', 'bubble8', 'bubble9', 'bubble10',
] as const;
export type BubbleKey = (typeof BUBBLE_KEYS)[number];

const PenHand: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <img src={staticFile('hand-pen-rmbg.png')} alt="pen" style={{
    width: 110 * s, height: 149 * s,
    transformOrigin: '1px 0px',
    transform: 'translate(-1px, 0px)',
    filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
    flexShrink: 0,
  }} />
);

const PanelCard: React.FC<{
  x: number; y: number; w: number; h: number;
  opacity: number; children?: React.ReactNode;
}> = ({ x, y, w, h, opacity, children }) => (
  <div style={{
    position: 'absolute', left: x, top: y, width: w, height: h,
    opacity,
    background: 'linear-gradient(160deg, #fffdf7, #f2ebdc)',
    borderRadius: 18,
    boxShadow: '0 10px 30px rgba(0,0,0,0.10), 0 2px 6px rgba(0,0,0,0.06), inset 0 0 0 1.5px rgba(0,0,0,0.07), inset 0 2px 6px rgba(255,255,255,0.9)',
    overflow: 'hidden',
  }}>
    {children}
  </div>
);

// ── 点击气泡后弹出的即时编辑器（Studio 预览里直接改，不用去 props 面板翻找）──
const editorInput: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', padding: '8px 10px',
  border: '1px solid #bbb', borderRadius: 8, fontSize: 15,
  fontFamily: '"Microsoft YaHei","PingFang SC",sans-serif', color: '#222',
};
const editorBtn: React.CSSProperties = {
  padding: '10px 18px', border: '1px solid #2d3436', borderRadius: 8,
  background: '#2d3436', color: '#fff', fontSize: 15, cursor: 'pointer',
};
const editorLabel: React.CSSProperties = { fontSize: 13, color: '#666', margin: '8px 0 3px', fontWeight: 600 };

const BubbleEditor: React.FC<{
  path: BubbleKey;
  bubble: Record<string, unknown>;
  pos: { x: number; y: number };
  /** 该气泡最早可显示帧（所在场景到位 + 位图出现后） */
  minStart: number;
  onApply: (path: BubbleKey, bubble: Record<string, unknown>) => void;
  /** 任一字段改动即调用（实时预览更新气泡） */
  onUpdate: (path: BubbleKey, bubble: Record<string, unknown>) => void;
  onClose: () => void;
}> = ({ path, bubble, pos, minStart, onApply, onUpdate, onClose }) => {
  const [draft, setDraft] = React.useState<Record<string, unknown>>(bubble);
  const viewScale = useCurrentScale();

  // 面板初始位置（贴近气泡、限制在画布内），之后可拖动
  const [panelPos, setPanelPos] = React.useState(() => ({
    x: Math.max(8, Math.min(pos.x, CANVAS_W - 580)),
    y: Math.max(8, Math.min(pos.y - 240, CANVAS_H - 520)),
  }));
  const dragRef = React.useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  const onHeaderDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: panelPos.x, oy: panelPos.y };
  };
  const onHeaderMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = (e.clientX - dragRef.current.sx) / viewScale;
    const dy = (e.clientY - dragRef.current.sy) / viewScale;
    setPanelPos({
      x: Math.max(8, Math.min(dragRef.current.ox + dx, CANVAS_W - 580)),
      y: Math.max(8, Math.min(dragRef.current.oy + dy, CANVAS_H - 520)),
    });
  };
  const onHeaderUp = () => {
    dragRef.current = null;
  };

  const set = (k: string, v: unknown) => {
    const nd = { ...draft, [k]: v };
    setDraft(nd);
    onUpdate(path, nd); // 实时更新预览里的气泡
  };
  const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0);
  const numInput = (key: string) => (
    <input
      type="number"
      style={editorInput}
      value={num(draft[key])}
      onChange={(e) => set(key, Number(e.target.value))}
    />
  );
  const sel = (key: string, options: string[]) => (
    <select style={editorInput} value={String(draft[key] ?? '')} onChange={(e) => set(key, e.target.value)}>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );

  return (
    <div
      style={{
        position: 'absolute', left: panelPos.x, top: panelPos.y, zIndex: 3000, pointerEvents: 'auto',
        width: 560, background: '#fffdf7', border: '2px solid #2d3436',
        borderRadius: 14, padding: 16, boxSizing: 'border-box',
        boxShadow: '0 16px 40px rgba(0,0,0,0.32)',
        fontFamily: '"Microsoft YaHei","PingFang SC",sans-serif',
        userSelect: 'none',
      }}
    >
      <div
        onPointerDown={onHeaderDown}
        onPointerMove={onHeaderMove}
        onPointerUp={onHeaderUp}
        onPointerCancel={onHeaderUp}
        style={{
          display: 'flex', alignItems: 'center', gap: 8, cursor: 'move',
          fontWeight: 700, fontSize: 17, marginBottom: 10, padding: '4px 2px',
          background: 'linear-gradient(160deg, #f3ead6, #eadfc6)', borderRadius: 8, paddingLeft: 10,
        }}
      >
        <span style={{ opacity: 0.6 }}>≡</span>
        <span>编辑 {path}</span>
        <span style={{ fontSize: 12, color: '#999', fontWeight: 400 }}>拖动此栏移动面板</span>
      </div>
      <div style={editorLabel}>对话文字</div>
      <textarea
        rows={2}
        style={{ ...editorInput, resize: 'vertical', fontSize: 16 }}
        value={String(draft['对话文字'] ?? '')}
        onChange={(e) => set('对话文字', e.target.value)}
      />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>
        <div>{<div style={editorLabel}>画面X</div>}{numInput('画面X')}</div>
        <div>{<div style={editorLabel}>画面Y</div>}{numInput('画面Y')}</div>
        <div>{<div style={editorLabel}>起始帧</div>}{numInput('起始帧')}</div>
        <div>{<div style={editorLabel}>停留帧数</div>}{numInput('停留帧数')}</div>
        <div>{<div style={editorLabel}>缩放</div>}{numInput('缩放')}</div>
        <div>{<div style={editorLabel}>字号</div>}{numInput('字号')}</div>
        <div>{<div style={editorLabel}>连接样式</div>}{sel('连接样式', ['尖角', '圆圈'])}</div>
        <div>{<div style={editorLabel}>尾巴方向</div>}{sel('尾巴方向', ['top', 'bottom'])}</div>
        <div>{<div style={editorLabel}>指向</div>}{sel('指向', ['center', 'left', 'right'])}</div>
        <div>{<div style={editorLabel}>形状</div>}{sel('形状', ['round', 'oval', 'square', 'capsule', 'cloud', 'scream', 'double', 'burst'])}</div>
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button style={editorBtn} onClick={() => { onApply(path, draft); onClose(); }}>保存（供 npx 导出）</button>
        <button style={{ ...editorBtn, background: '#eee', color: '#222' }} onClick={() => { onApply(path, draft); onClose(); }}>关闭（已自动保存）</button>
      </div>
      <div style={{ fontSize: 13, color: '#999', marginTop: 8 }}>
        改字段即实时更新气泡；拖气泡也自动保存；两个按钮都会写入 Root.tsx。
        {minStart > 0 && <div style={{ marginTop: 4, color: '#b8860b' }}>最早可显示帧：{minStart}（所在场景移到大卡片 + 位图出现后）</div>}
      </div>
    </div>
  );
};

// 视频层：在 Sequence 内读取局部帧，播放结束前轻微淡出。
// transform/opacity 跟随对应子动画 —— 滑动出去时视频与图片一起走、一起淡出。
// reveal 传入时（videoMask 版）：视频被 contour-wipe mask 逐像素"涂出来"
//   （mask 由 delay 阻力场灰度图驱动，同 ContourWipe.tsx：暗=先揭示，亮=后揭示）
// fadeIn > 0（videoFade 版）：视频从 0:00 起播 + 透明度 0→1 渐显，无位图、无 mask。
const VideoLayer: React.FC<{
  video: string;
  style: React.CSSProperties;
  transform: string;
  baseOpacity: number;
  durationInFrames: number;
  playbackRate: number;
  trimBefore: number;
  trimAfter: number;
  reveal?: number;
  fadeIn?: number;
}> = ({ video, style, transform, baseOpacity, durationInFrames, playbackRate, trimBefore, trimAfter, reveal, fadeIn }) => {
  const frame = useCurrentFrame();
  const fadeOut = interpolate(frame, [Math.max(0, durationInFrames - 15), durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeInOp = fadeIn && fadeIn > 0
    ? interpolate(frame, [0, fadeIn], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 1;
  const uid = React.useId().replace(/:/g, '');
  const thresh = `video-thresh-${uid}`;
  const mask = `video-mask-${uid}`;
  const p = Math.min(1, Math.max(0, reveal ?? 1));
  const maskStyle: React.CSSProperties =
    reveal != null
      ? {
          WebkitMaskImage: `url(#${mask})`,
          maskImage: `url(#${mask})`,
        }
      : {};
  return (
    <>
      {reveal != null && (
        <svg width={0} height={0} style={{ position: 'absolute' }}>
          <defs>
            {/* out = 300*(p - delay)：delay<p 显白（揭示）、delay>p 显黑（遮蔽） */}
            <filter id={thresh} x="0%" y="0%" width="100%" height="100%">
              <feComponentTransfer>
                <feFuncR type="linear" slope={-300} intercept={300 * p} />
                <feFuncG type="linear" slope={-300} intercept={300 * p} />
                <feFuncB type="linear" slope={-300} intercept={300 * p} />
              </feComponentTransfer>
            </filter>
            <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width={LENS_W} height={LENS_H}>
              <image
                href={staticFile('delay-contour.png')}
                x="0"
                y="0"
                width={LENS_W}
                height={LENS_H}
                preserveAspectRatio="none"
                filter={`url(#${thresh})`}
              />
            </mask>
          </defs>
        </svg>
      )}
      <div style={{ ...style, transform, opacity: baseOpacity * fadeInOp * fadeOut, ...maskStyle }}>
        {fadeIn && fadeIn > 0 ? (
          /* videoFade：渐显期间冻结在首帧（Freeze frame={fadeIn} 使内层 Sequence 局部帧=0），
             渐显完全完成后解冻，视频从 0:00 开始播放。元素恒定挂载 → 无重建、无跳变 */
          <Freeze frame={fadeIn} active={frame < fadeIn}>
            <Sequence from={fadeIn} layout="none">
              <Video
                src={staticFile(video)}
                playbackRate={playbackRate}
                trimBefore={trimBefore > 0 ? trimBefore : undefined}
                trimAfter={trimAfter > 0 ? trimAfter : undefined}
                style={{width: '100%', height: '100%', objectFit: 'cover'}}
              />
            </Sequence>
          </Freeze>
        ) : (
          <Video
            src={staticFile(video)}
            playbackRate={playbackRate}
            trimBefore={trimBefore > 0 ? trimBefore : undefined}
            trimAfter={trimAfter > 0 ? trimAfter : undefined}
            style={{width: '100%', height: '100%', objectFit: 'cover'}}
          />
        )}
      </div>
    </>
  );
};

export const ChannelFirstVideoV5: React.FC<z.infer<typeof channelFirstVideoV5Schema>> = (props) => {
  const strokeW = props['描边粗细'] ?? 4;
  const showPen = props['显示笔手'] ?? true;
  const frame = useCurrentFrame();
  const panelOp = interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  // ── 预览画面内拖拽气泡：通过 Studio 的内部 updateProps 回写 props ──
  // （仅 Studio 预览环境有效；渲染/导出时 compId 为空 → 拖拽不激活）
  const env = useRemotionEnvironment();
  const InternalsAny = Internals as unknown as {
    CompositionManager: React.Context<{ canvasContent: { type: string; compositionId: string } | null }>;
    EditorPropsContext: React.Context<{
      updateProps: (opts: { id: string; defaultProps: unknown; newProps: unknown }) => void;
    }>;
  };
  const canvasContent = React.useContext(InternalsAny.CompositionManager).canvasContent;
  const compId = env.isStudio && canvasContent?.type === 'composition' ? canvasContent.compositionId : null;
  const editorCtx = React.useContext(InternalsAny.EditorPropsContext);

  const commitBubble = (path: BubbleKey) => (nx: number, ny: number) => {
    if (!compId) return;
    const cur = (props[path] ?? {}) as Record<string, unknown>;
    const updated = { ...cur, 画面X: nx, 画面Y: ny };
    applyBubbleProps(path, updated);
    persistBubble(path, updated);
  };

  // ── 气泡即时编辑 + 保存到 Root.tsx（供 npx remotion render 导出）──
  const [editKey, setEditKey] = React.useState<BubbleKey | null>(null);
  const [flash, setFlash] = React.useState(false);
  const flashTimer = React.useRef<number | null>(null);
  const showSavedFlash = () => {
    setFlash(true);
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(false), 2000);
  };

  const applyBubbleProps = (path: BubbleKey, bubble: Record<string, unknown>) => {
    if (!compId) return;
    editorCtx.updateProps({
      id: compId,
      defaultProps: {},
      newProps: (prev: Record<string, unknown> | undefined) => {
        const base = prev ?? {};
        return { ...base, [path]: bubble };
      },
    });
  };

  // 通过 Remotion 官方 API 把气泡 props 写回 Root.tsx（等价于 Studio 的"保存到文件"按钮）
  // 注意：用当前 LIVE 的完整 props 作为基底（含所有气泡的最新位置/改动），
  // 而不是文件里的旧值，否则保存某个气泡会把其他气泡的改动冲回原位。
  const persistBubble = async (path: BubbleKey, bubble: Record<string, unknown>) => {
    if (!compId) return;
    const base = (props as unknown as Record<string, unknown>) ?? {};
    const newProps = { ...base, [path]: bubble };
    try {
      const mod = await import('@remotion/studio');
      await mod.saveDefaultProps({
        compositionId: compId,
        defaultProps: () => newProps,
      });
      showSavedFlash();
    } catch (err) {
      console.error('saveDefaultProps failed', err);
    }
  };

  // 编辑器"保存"：先预览更新，再写入 Root.tsx
  const applyBubblePropsAndPersist = (
    path: BubbleKey,
    bubble: Record<string, unknown>,
  ) => {
    applyBubbleProps(path, bubble);
    persistBubble(path, bubble);
  };

  const renderBubble = (
    b: z.infer<typeof bubbleSchema>,
    path: BubbleKey,
  ) => {
    const effStart = Math.max(b['起始帧'], minBubbleStart(b['起始帧']));
    return (
      <ComicBubble
        key={path}
        text={b['对话文字']}
        x={b['画面X'] as unknown as Timed}
        y={b['画面Y'] as unknown as Timed}
        startFrame={effStart}
        duration={b['停留帧数']}
        scale={b['缩放']}
        tailDir={b['尾巴方向']}
        fontSize={b['字号']}
        shape={b['形状']}
        tailAim={b['指向']}
        connector={b['连接样式']}
        width={b['宽度']}
        height={b['高度']}
        draggable={compId != null}
        onCommit={commitBubble(path)}
        onEdit={() => setEditKey(path)}
      />
    );
  };

  // ── 单段动画的状态（绘制 / 停留 / 移动 / 色彩揭示 / 滑出） ──
  function animState(anim: V5AnimDef) {
    const drawEnd = anim.drawStart + anim.drawDur;
    const moveStart = drawEnd + MOVE_GAP;
    const moveEnd = moveStart + MOVE_DUR;
    const fadeDur = anim.overlayFade ?? 0;
    const revealDur = anim.revealDur ?? 0;
    const revealEnd = moveEnd + (revealDur || fadeDur);
    const exitStart = revealEnd + (anim.holdDur ?? HOLD_DUR);
    const exitEnd = exitStart + EXIT_DUR;
    let cx = SMALL_CX, cy = SMALL_CY, scale = anim.s1, rot = 0, sh = 0.28, opacity = 0, overlayOpacity = 0, reveal = 0;
    if (frame >= anim.drawStart && frame < exitEnd) {
      opacity = 1;
      if (frame < drawEnd) {
        // 在小栏目内绘制
      } else if (frame < moveStart) {
        // 绘制完成，小栏目停留
      } else if (frame < moveEnd) {
        const p = interpolate(frame, [moveStart, moveEnd], [0, 1], {
          easing: Easing.bezier(0.4, 0, 0.2, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        });
        cx = interpolate(p, [0, 1], [SMALL_CX, BIG_CX]);
        cy = interpolate(p, [0, 1], [SMALL_CY, BIG_CY]) - Math.sin(p * Math.PI) * 44;
        scale = interpolate(p, [0, 1], [anim.s1, anim.s2]);
        rot = interpolate(p, [0, 1], [-5, 0]);
        sh = 0.28 + p * 0.22;
      } else if (frame < exitStart) {
        cx = BIG_CX; cy = BIG_CY; scale = anim.s2;
        const t = frame - moveEnd;
        rot = 0;
        sh = 0.5;
        if (revealDur > 0) {
          // 左→右揭幕：线稿画完后彩色图逐列覆盖
          const linear = Math.min(1, t / revealDur);
          reveal = linear * linear * (3 - 2 * linear);
          overlayOpacity = 1;
        } else if (fadeDur > 0) {
          overlayOpacity = Math.min(1, t / fadeDur);
        }
      } else {
        const p = interpolate(frame, [exitStart, exitEnd], [0, 1], {
          easing: Easing.bezier(0.3, 0, 0.5, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        });
        cx = interpolate(p, [0, 1], [BIG_CX, BIG_CX - 2100]);
        cy = interpolate(p, [0, 1], [BIG_CY, BIG_CY + 70]);
        scale = interpolate(p, [0, 1], [anim.s2, anim.s2 * 0.96]);
        rot = interpolate(p, [0, 1], [0, -8]);
        sh = 0.5;
        overlayOpacity = 1;
        reveal = 1;
      }
    }
    return { cx, cy, scale, rot, sh, opacity, overlayOpacity, reveal };
  }

  // ── 当前正在播放的动画序号（1 起；无动画播放时为 0） ──
  let activeIndex = 0;
  for (let i = 0; i < ANIM_DEFS.length; i++) {
    if (animState(ANIM_DEFS[i]).opacity === 1) { activeIndex = i + 1; break; }
  }

  // ── 笔手跟随当前绘制路径（当前正在绘制的那段动画）──
  let penShow = false, penX = 0, penY = 0, penScale = 0.6;
  if (showPen) {
    // 着色阶段：contour 动画在色彩揭示窗顶部 → 底部、水平左右滑动扫描（无真实路径）
    const revealAnim = ANIM_DEFS.find((a) => a.contour);
    if (!penShow && revealAnim) {
      const ma = animState(revealAnim);
      if (ma.opacity === 1 && ma.reveal > 0) {
        const SWEEPS = 7; // 从上到下的横向往返次数
        const level = ma.reveal * SWEEPS;
        const row = Math.min(SWEEPS - 1, Math.floor(level));
        const q = Math.min(1, level - row);
        const easeQ = q * q * (3 - 2 * q);
        const left0 = BIG_CX - revealAnim.originX * revealAnim.s2;
        const top0 = BIG_CY - revealAnim.originY * revealAnim.s2;
        const w = revealAnim.contentW * revealAnim.s2;
        const h = revealAnim.contentH * revealAnim.s2;
        const dirRight = row % 2 === 0;
        const x = dirRight ? left0 + easeQ * w : left0 + (1 - easeQ) * w;
        const y = top0 + (ma.reveal) * h;
        penX = x; penY = y; penScale = 0.95; penShow = true;
      }
    }
    // 绘制接触点：当前正在绘制的那段动画
    const ai = ANIM_DEFS.findIndex((a) => frame >= a.drawStart && frame < a.drawStart + a.drawDur);
    if (ai >= 0) {
      const anim = ANIM_DEFS[ai];
      const meta = ANIM_META[ai];
      for (let i = 0; i < anim.paths.length; i++) {
        const s = anim.drawStart + meta.starts[i];
        if (frame >= s && frame < s + meta.durs[i]) {
          const prog = interpolate(frame, [s, s + meta.durs[i]], [0, 1], {
            easing: Easing.bezier(0.4, 0, 0.2, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          });
          try {
            const pt = meta.props[i]!.getPointAtLength(meta.lens[i] * prog);
            penX = SMALL_CX - anim.originX * anim.s1 + pt.x * anim.s1;
            penY = SMALL_CY - anim.originY * anim.s1 + pt.y * anim.s1;
            penShow = true;
          } catch {}
          break;
        }
      }
    }
  }

  return (
    <div style={{ position: 'absolute', width: CANVAS_W, height: CANVAS_H, overflow: 'hidden', background: 'radial-gradient(circle at 28% 18%, #fdfaf3, #f2ecdf 72%)' }}>
      <SketchFilter />

      {/* 手绘笔小栏目（右下角） + 序号徽标 */}
      <PanelCard x={SMALL_X} y={SMALL_Y} w={SMALL_W} h={SMALL_H} opacity={panelOp}>
        {activeIndex > 0 && (
          <div style={{
            position: 'absolute', top: 12, right: 14,
            width: 46, height: 46, borderRadius: '50%',
            background: '#fffdf7',
            border: '2.5px solid #2d3436',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 700, fontSize: 24, color: '#2d3436',
            boxShadow: '0 3px 8px rgba(0,0,0,0.10), inset 0 1px 2px rgba(255,255,255,0.9)',
          }}>
            {activeIndex}
          </div>
        )}
      </PanelCard>

      {/* 大展示 slot（左上角） */}
      <PanelCard x={BIG_X} y={BIG_Y} w={BIG_W} h={BIG_H} opacity={panelOp} />

      {/* 手绘成品（每段：绘制 → 移动 → 色彩揭示 → 左滑出） */}
      {(() => {
        let activeSh = 0.28;
        for (const a of ANIM_DEFS) {
          const st = animState(a);
          if (st.opacity === 1) { activeSh = st.sh; break; }
        }
        // 笔迹扫描上色（新版）的揭示进度，驱动彩色图 mask
        const lensReveal = (() => {
          const a = ANIM_DEFS.find((x) => x.revealDur != null);
          return a ? animState(a).reveal : 0;
        })();
        return (
          <svg style={{
            position: 'absolute', left: 0, top: 0, width: CANVAS_W, height: CANVAS_H,
            pointerEvents: 'none',
          }}>
            <defs>
              {/* 笔迹即 mask：手绘蛇形扫描路径随 stroke-dashoffset 逐笔画出，
                  彩色图只在笔尖扫过的地方显现 → "像在画上涂色" */}
              <mask
                id="lens-scan-mask"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={LENS_W}
                height={LENS_H}
              >
                <path
                  d={SCAN_PATH}
                  fill="none"
                  stroke="#fff"
                  strokeWidth={SCAN_SW}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={SCAN_LEN}
                  strokeDashoffset={SCAN_LEN * (1 - lensReveal)}
                />
              </mask>
            </defs>
            {ANIM_DEFS.map((anim, ai) => {
              const st = animState(anim);
              const meta = ANIM_META[ai];
              const cw = anim.contentW, ch = anim.contentH;
              return (
                <g
                  key={ai}
                  opacity={st.opacity}
                  transform={`translate(${st.cx - anim.originX * st.scale}, ${st.cy - anim.originY * st.scale}) scale(${st.scale}) rotate(${st.rot}, ${anim.originX}, ${anim.originY})`}
                >
                  {anim.paths.map((p, i) => {
                    const start = anim.drawStart + meta.starts[i];
                    const dur = meta.durs[i];
                    const len = meta.lens[i];
                    const prog = frame >= start
                      ? interpolate(frame, [start, start + dur], [0, 1], {
                          easing: Easing.bezier(0.4, 0, 0.2, 1), extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
                        })
                      : 0;
                    return (
                      <path
                        key={i}
                        d={p}
                        fill="none"
                        stroke={anim.strokes?.[i] ?? anim.stroke}
                        strokeWidth={strokeW}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={len}
                        strokeDashoffset={len * (1 - prog)}
                        filter={anim.sketchy ? 'url(#handdrawn-sketch)' : undefined}
                      />
                    );
                  })}
                  {anim.contour && !anim.videoMask && st.reveal > 0 && (
                    <ContourWipe
                      colorSrc={staticFile('color-镜头感.png')}
                      delaySrc={staticFile('delay-contour.png')}
                      reveal={st.reveal}
                      width={cw}
                      height={ch}
                    />
                  )}
                                    {anim.revealDur != null && !anim.contour && st.reveal > 0 && (
                    <image
                      href={staticFile('color-镜头感.png')}
                      x="0"
                      y="0"
                      width={cw}
                      height={ch}
                      opacity={1}
                      preserveAspectRatio="none"
                      mask={anim.revealDur != null ? 'url(#lens-scan-mask)' : undefined}
                    />
                  )}
                  {anim.overlayFade != null && anim.revealDur == null && st.overlayOpacity > 0 && (
                    <image
                      href={staticFile('color-镜头感.png')}
                      x="0"
                      y="0"
                      width={cw}
                      height={ch}
                      opacity={st.overlayOpacity}
                      preserveAspectRatio="none"
                    />
                  )}
                  {anim.label && frame >= anim.drawStart + anim.drawDur + MOVE_GAP + MOVE_DUR && frame < anim.drawStart + anim.drawDur + MOVE_GAP + MOVE_DUR + (anim.revealDur ?? anim.overlayFade ?? 0) + (anim.holdDur ?? HOLD_DUR) && (
                    <text
                      x={cw / 2}
                      y={ch + 34}
                      textAnchor="middle"
                      fontSize={46}
                      fontFamily={LABEL_FONT}
                      fill="#8a6d3b"
                      stroke="rgba(255,251,235,0.85)"
                      strokeWidth={6}
                      paintOrder="stroke"
                    >
                      {anim.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        );
      })()}

      {/* 视频子动画（videoReveal）：每个这样的子动画在对应位置播放视频，从源 0:00 起播。
           三种形态：
             - videoFade（视频直接渐显）：无位图，视频从 moveEnd 起播 + 透明度 0→1 渐显
             - videoMask（contour 视频涂出）：视频从 moveEnd 起播，被 delay 阻力场 mask 逐像素涂出
             - 位图接视频（overlayFade / contour 位图）：位图（=视频首帧）完全显示后，视频从
               位图揭示完成点起播，首帧画面与位图一致 → 无缝衔接
           第一个视频的 起始帧/持续帧数/速度/裁剪 在 Props 面板可改；其余按各自时序自动。
           变换与透明度跟随对应子动画 → 场景滑出时视频和线稿一起滑动、一起消失 */}
      {ANIM_DEFS.map((anim, ai) => {
        if (!anim.videoReveal) return null;
        const st = animState(anim);
        const moveEnd = anim.drawStart + anim.drawDur + MOVE_GAP + MOVE_DUR;
        const fadeDur = anim.revealDur ?? anim.overlayFade ?? 0;
        // videoFade / videoMask：视频从 moveEnd 起播；位图版：位图揭示完成（moveEnd + fadeDur）后起播
        const videoStart = anim.videoFade || anim.videoMask ? moveEnd : moveEnd + fadeDur;
        const videoDur = ((anim.videoFade != null || anim.videoMask) ? fadeDur : 0) + (anim.holdDur ?? HOLD_DUR);
        const isFirst = ai === 0;
        const from = isFirst ? (props['视频起始帧'] ?? videoStart) : videoStart;
        const duration = isFirst ? (props['视频持续帧数'] ?? videoDur) : videoDur;
        return (
          <Sequence key={ai} from={from} durationInFrames={duration} premountFor={15}>
            <VideoLayer
              video={VIDEO_FILE}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: LENS_W,
                height: LENS_H,
                transformOrigin: '0 0',
                zIndex: 500,
              }}
              transform={`translate(${st.cx - 600 * st.scale}px, ${st.cy - 800 * st.scale}px) scale(${st.scale})`}
              baseOpacity={st.opacity}
              durationInFrames={duration}
              playbackRate={props['视频播放速度'] ?? 1}
              trimBefore={props['视频裁剪开始'] ?? 0}
              trimAfter={props['视频裁剪结束'] ?? 0}
              reveal={anim.videoMask ? st.reveal : undefined}
              fadeIn={anim.videoFade ?? undefined}
            />
          </Sequence>
        );
      })}

      {/* 漫画对话气泡（Preview 中可调：Props 面板改文字/画面X/Y/起始帧/停留帧数；
           把 X/Y 点开时钟图标转成时间轴关键帧后，可在底部时间轴拖动调整出现时刻） */}
      {BUBBLE_KEYS.map((key) => props[key] && renderBubble(props[key], key))}

      {/* 点击气泡 → 弹出即时编辑器（Studio 预览里直接改） */}
      {compId && editKey && props[editKey] && (
        <BubbleEditor
          key={editKey}
          path={editKey}
          bubble={props[editKey] as unknown as Record<string, unknown>}
          pos={{ x: (props[editKey]['画面X'] as number) ?? 200, y: (props[editKey]['画面Y'] as number) ?? 100 }}
          minStart={minBubbleStart((props[editKey]['起始帧'] as number) ?? 0)}
          onApply={applyBubblePropsAndPersist}
          onUpdate={applyBubbleProps}
          onClose={() => setEditKey(null)}
        />
      )}

      {/* 保存成功提示 */}
      {compId && flash && (
        <div
          style={{
            position: 'absolute', right: 24, bottom: 24, zIndex: 3100, pointerEvents: 'none',
            background: 'rgba(0,120,60,0.92)', color: '#fff', padding: '8px 16px',
            borderRadius: 10, fontSize: 14, fontWeight: 600,
          }}
        >
          已保存到 Root.tsx ✓
        </div>
      )}

      {/* 笔手 */}
      {penShow && (
        <div style={{ position: 'absolute', left: penX, top: penY, zIndex: 999, pointerEvents: 'none' }}>
          <PenHand s={penScale} />
        </div>
      )}
    </div>
  );
};
