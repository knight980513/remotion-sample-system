import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate, staticFile, Img, Solid } from 'remotion';
import { svgPathProperties } from 'svg-path-properties';
import { SCENES, HOLD_FRAMES, PAN_FRAMES, FINAL_ZOOM, TOTAL_FRAMES, type PlaneScene } from './数据';
import { SUBTITLES } from './字幕数据';

/*
 * 李太祖实录 · 无限平面手绘笔动画
 * ==================================================================
 * 用户累计要求（注释存档，改这里前先读）：
 * 1) 视频是手绘风格：图片 → SVG → 逐笔描线；手绘笔用样本系统的木质铅笔
 *    （public/李太祖手绘笔.png，来自 hand-pen-rmbg.png）。
 * 2) 幕号一一对应：图片/第NN幕.png ↔ svg/第NN幕.svg；SVG 幕号从 1 开始顺序标记。
 * 3) 笔尖即绘制前沿：线条只在笔尖走过处出现，笔尖右侧绝不提前出现；
 *    笔在离散采样点间不能跳，必须 getPointAtLength 连续运动。
 * 4) 路径数少的幕全画；路径多的幕只画主轮廓（条数规则见 生成无限平面数据.mjs）；
 *    条数少的幕笔速也不能慢（MIN_SPEED 兜底）。
 * 5) 手绘笔在该幕所有笔画画完的那一帧立即消失（不是等转场）。
 * 6) 笔消失后空 3 帧（0.1s @30fps），图片才开始淡入；淡入 30 帧。
 * 7) 图片完全出现后再静止 30 帧（1 秒），镜头才开始转移。
 * 8) 图片浮出时要先盖住线稿，再用 multiply 叠源图，让白底透出暖色纸纹
 *    （不能出现亮白方块；不能直接 multiply 在原线稿上，那样盖不住）。
 * 9) 镜头在绘制最后 1 秒用 smoothstep 平滑归位；笔消失后的空档/淡入/静止
 *    全段镜头完全静止；只有 pan（镜头转移）时才恢复轻微晃动。
 * 10) 无限平面：24 幕蛇形网格（6 列，步长 1900），镜头上下左右都走且不重叠。
 * 11) 取景按内容框 contentW/H + 内容中心（手绘漫画约定），不写死 -500，
 *     竖版幕（如 1200×1600）不会被压扁或裁切。
 * 12) 纸纹背景静态，不随镜头移动；圆点/零长度路径靠透明度出现。
 * 13) 婚礼自拍幕已移到「创业旅程-动画系统-通用动画」，不在此动画中。
 * 14) 每幕左下角标「第NN幕」（屏幕坐标固定左下）。
 * 15) 转场(pan)时下一幕必须已经渲染出来，否则向右滑看不到任何东西；
 *     下一幕在 pan 中按「已画完 + 图片全显」处理，旧幕与新幕同时可见，
 *     体现它们在同一张无限纸上。蛇形网格使镜头上下左右都走且不重叠。
 * 16) 分镜脚本（自媒体工作台/频道/李太祖实录/…/分镜.json）依次匹配 24 张图：
 *     跳过第 1 句标题，从第二句起为第01幕；镜25 是纯拉远结尾无图。
 *     字幕字号全片统一 38px，不随字数变化；长句按标点拆成多行（每行最多 22 字），
 *     像真字幕一样单行滚动：上一行写完即消失、下一行出现，不全行堆叠。
 *     节奏全程匀速（每字固定帧数，基准 6 帧/字≈5 字/秒），每行写完停 15 帧（0.5s）
 *     再出下一行；若整幕有余量则均匀加长句间停顿填满，避免只有最后一句挂很久。
 * 17) 字幕不能和画面重合：相机 Y 锚点上移到 410（原 540），把底部约 130px 让给字幕。
 * 18) 【最终版】用户确认全程取消抖动：drift / wobble 全删，镜头只在 pan 时
 *     easeInOutCubic 平滑位移 + 平滑缩放，其余完全静止，保证丝滑；纸纹 0.18 倍速
 *     反向视差，容器 inset:-1500 + repeat 防露边；笔压按笔画索引 0.86~1.14×。
 * 19) 路线为弯曲蛇形，步长/坡度不是常量（stepX 1600~2320、diag 700~1260、换行 5600+），
 *     偶数行右上、奇数行左下。各幕大小错落 SIZE_FACTORS 0.55~1.15（大小交替），
 *     不做残影层，上一幕留多少由大小+间距自然决定（可一半、可全留）。
 * 20) 结尾 final 阶段 65 帧：按全部幕外接框 easeOutQuad 拉远，露出全部 24 幕，
 *     左下角「全 24 幕」，字幕隐藏；TOTAL_FRAMES 已含此段。
 * 21) 【重要】不要在 AbsoluteFill 后放 <Solid color="gray"> 之类覆盖层——会整屏灰屏，
 *     看起来像「边缘空白」，曾因此误判。
 * 22) 距离与大小用构建期种子随机（seed 20261128）：stepX 1550~2450、坡度 620~1380、
 *     换行 5200~7200、sizeFactor 0.55~1.15 全随机，避免肉眼可见的周期规律；
 *     sizeFactor 写进 数据.ts，组件直接读 sc.sizeFactor。
 * 23) 字幕改成【整句一次出现】：各句平分整幕时间，换句有短空档（不超过 18 帧），
 *     不逐字显现；用户要求"每句话一起出现"。
 * 24) 转场时下一幕的【照片和 SVG 都必须完全不出现】（两者 opacity 全程 0）。
 *     否则会出现「线稿整张先显出 → 镜头到位又清空重画」的怪现象（用户截图指出）；
 *     镜头到位后该幕才成为当前幕，从空白逐笔绘制，之后才淡入照片。
 * 28) 主轮廓最多 45 条（用户从 35 上调）；按质心分四象限每象限至少一条再轮转补齐。
 * 29) 笔的行进顺序用生成器的「质心扫掠序」（x + y*0.45 递增）连续推进，
 *     不在象限间来回跳；组件不再用最近邻重排，否则会打乱扫掠序产生跳脱感。
 * 25) 绘制帧数由分镜旁白的自然时长 dur 决定（sceneFrames=dur×30 减 hold/pan），
 *     文案长 → 画得久 → 笔速自然变慢；不按路线长度硬算、不设笔速下限。
 * 26) 字幕按自然语速连续推进不停顿：各句按字数占比分配时间，到点整句切换。
 * 27) 纸纹必须连续无限：PAPER_TILE 用 stitchTiles 无缝小方块 repeat，泛黄暗角
 *     单独做成不重复、不动的覆盖层；容器 inset:-6000 防止视差移出露底。
 *     数据见 字幕数据.ts（由 生成字幕数据.py 生成）。
 * ------------------------------------------------------------------
 * 实现：travel(抬笔移动) → draw(沿真实路径连续描线)；笔是屏幕坐标层，
 * 不受相机 scale 影响；世界→屏幕 (960−cx·s+wx·s, 540−cy·s+wy·s)。
 */

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const dist = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);

interface Pt { x: number; y: number }
interface Stroke {
  idx: number;
  start: Pt;
  end: Pt;
  len: number;
  props: InstanceType<typeof svgPathProperties>;
}
type Seg =
  | { type: 'travel'; a: Pt; b: Pt; start: number; len: number }
  | { type: 'draw'; idx: number; start: number; len: number };
type Phase = 'future' | 'draw' | 'hold' | 'pan' | 'final';

interface Prepared extends PlaneScene {
  si: number;
  strokes: Stroke[];
  focusX: number;
  focusY: number;
  fitScale: number;
  segs: Seg[];
  routeLen: number;
  startFrame: number;
}

/* 连续无限纸纹：
 * 1) PAPER_TILE 是无缝小方块（stitchTiles + 无径向渐变），repeat 后看不到分块边界；
 * 2) 泛黄暗角单独做成不重复、不动的覆盖层，避免"每块纸都暗一圈"的层叠感。 */
const PAPER_TILE = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <filter id="fiber">
      <feTurbulence type="fractalNoise" baseFrequency="0.85 1.2" numOctaves="3" stitchTiles="stitch" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.27  0 0 0 0 0.13  1 0 0 0 0"/>
    </filter>
    <filter id="blotch">
      <feTurbulence type="fractalNoise" baseFrequency="0.018 0.02" numOctaves="3" stitchTiles="stitch" seed="21" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.23  0 0 0 0 0.12  1 0 0 0 0"/>
    </filter>
  </defs>
  <rect width="512" height="512" fill="#F8F4E9"/>
  <rect width="512" height="512" filter="url(#blotch)" opacity="0.13"/>
  <rect width="512" height="512" filter="url(#fiber)" opacity="0.18"/>
</svg>`)}`;

const PAPER_VIGNETTE = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <radialGradient id="edge" cx="50%" cy="48%" r="78%">
      <stop offset="0%" stop-color="rgba(110,78,35,0)"/>
      <stop offset="72%" stop-color="rgba(110,78,35,0.01)"/>
      <stop offset="92%" stop-color="rgba(110,78,35,0.06)"/>
      <stop offset="100%" stop-color="rgba(102,70,31,0.12)"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#edge)"/>
</svg>`)}`;

/* 模块级预计算：路径长度、内容包围盒、最近邻笔路线 */
const PREPARED: Prepared[] = (() => {
  let cursor = 0;
  return SCENES.map((sc, si) => {
    const strokes: Stroke[] = sc.paths.map((p, i) => {
      const props = new svgPathProperties(p.d);
      const len = props.getTotalLength();
      return { idx: i, start: props.getPointAtLength(0), end: props.getPointAtLength(len), len, props };
    });

    // 取景按「内容框」（手绘漫画的 contentW/H + origin 中心），而不是只按已描的笔画包围盒：
    // 否则竖版（如 1200×1600）会因 Top55 笔画只覆盖局部而被过度放大、图片被裁。
    const originX = sc.contentW / 2, originY = sc.contentH / 2;
    const focusX = sc.cx, focusY = sc.cy;
    // 幕的大小不必一致：按幕号给一个错落系数，有的整屏、有的像小卡片浮在纸上，
    // 相邻幕更容易同屏出现（上一幕留一半在画面里）。
    const sizeFactor = sc.sizeFactor; // 生成器用种子随机给出，大小无规律
    const baseScale = clamp(
      Math.min((1920 * 0.86) / sc.contentW, (1080 * 0.86) / sc.contentH),
      0.35,
      1.10,
    );
    const fitScale = clamp(baseScale * sizeFactor, 0.28, baseScale * 1.15);

    // 顺序由生成器给出的「质心扫掠序」决定：笔沿画面连续推进，不在象限间来回跳。
    // 不再用最近邻重排（那会把已排好的扫掠序打乱，产生跳脱感）。
    const order = strokes.map((s) => s.idx);
    const first = order[0];

    // 串接抬笔段与描线段
    const segs: Seg[] = [];
    let cum = 0, penPt = strokes[first].start;
    order.forEach((i) => {
      const st = strokes[i];
      const tl = dist(penPt, st.start);
      if (tl > 0.01) { segs.push({ type: 'travel', a: penPt, b: st.start, start: cum, len: tl }); cum += tl; }
      segs.push({ type: 'draw', idx: i, start: cum, len: st.len });
      cum += st.len; penPt = st.end;
    });

    const item: Prepared = {
      ...sc, si, strokes, focusX, focusY, fitScale, segs, routeLen: cum, startFrame: cursor,
    };
    cursor += sc.drawFrames + HOLD_FRAMES + (si < SCENES.length - 1 ? PAN_FRAMES : 0);
    return item;
  });
})();

function getStage(frame: number): { si: number; phase: Phase; local: number } {
  let cursor = 0;
  for (let si = 0; si < PREPARED.length; si++) {
    const sd = PREPARED[si];
    const drawEnd = cursor + sd.drawFrames;
    const idleEnd = drawEnd + HOLD_FRAMES;
    const walkEnd = idleEnd + (si < PREPARED.length - 1 ? PAN_FRAMES : 0);
    if (frame < cursor) return { si, phase: 'future', local: 0 };
    if (frame < drawEnd) return { si, phase: 'draw', local: frame - cursor };
    if (frame < idleEnd) return { si, phase: 'hold', local: frame - drawEnd };
    if (frame < walkEnd) return { si, phase: 'pan', local: frame - idleEnd };
    cursor = walkEnd;
  }
  return { si: PREPARED.length - 1, phase: 'final', local: frame - cursor };
}

/* 结尾全景：所有幕的外接框，easeOutQuad 平滑拉远（与创业旅程终幕同款） */
const FINAL_BOX = (() => {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  PREPARED.forEach((sc) => {
    minX = Math.min(minX, sc.focusX - sc.contentW / 2);
    maxX = Math.max(maxX, sc.focusX + sc.contentW / 2);
    minY = Math.min(minY, sc.focusY - sc.contentH / 2);
    maxY = Math.max(maxY, sc.focusY + sc.contentH / 2);
  });
  return {
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    w: maxX - minX,
    h: maxY - minY,
  };
})();
const FINAL_SCALE = Math.min(1920 / (FINAL_BOX.w * 1.15), 1080 / (FINAL_BOX.h * 1.15));

function cameraOf(sd: Prepared, phase: Phase, local: number) {
  if (phase === 'final') {
    const p = clamp(local / FINAL_ZOOM, 0, 1);
    const e = p * (2 - p); // easeOutQuad，起止速度平滑
    const last = PREPARED[PREPARED.length - 1];
    return {
      cx: last.focusX + (FINAL_BOX.cx - last.focusX) * e,
      cy: last.focusY + (FINAL_BOX.cy - last.focusY) * e,
      s: last.fitScale + (FINAL_SCALE - last.fitScale) * e,
    };
  }
  if (phase === 'pan') {
    // 全程无抖动：只做 easeInOutCubic 的平滑位移与缩放插值
    const p = clamp(local / PAN_FRAMES, 0, 1), e = ease(p);
    const nx = PREPARED[Math.min(sd.si + 1, PREPARED.length - 1)];
    const base = sd.fitScale + (nx.fitScale - sd.fitScale) * e;
    return {
      cx: sd.focusX + (nx.focusX - sd.focusX) * e,
      cy: sd.focusY + (nx.focusY - sd.focusY) * e,
      s: base * (1 - 0.12 * Math.sin(Math.PI * p)), // 平滑拉远再推近（两端导数为 0）
    };
  }
  // draw / hold：镜头完全静止，不做任何抖动（避免抖动/静止切换的顿挫）
  return { cx: sd.focusX, cy: sd.focusY, s: sd.fitScale };
}

export const 无限平面场景: React.FC = () => {
  const frame = useCurrentFrame();
  const stage = useMemo(() => getStage(frame), [frame]);
  const sd = PREPARED[stage.si];
  const cam = useMemo(() => cameraOf(sd, stage.phase, stage.local), [sd, stage.phase, stage.local]);

  // 笔路线进度
  const route = useMemo(() => {
    if (stage.phase !== 'draw') return null;
    const d = (stage.local / sd.drawFrames) * sd.routeLen;
    let seg = sd.segs[sd.segs.length - 1];
    for (const s of sd.segs) {
      if (d >= s.start && d < s.start + s.len) { seg = s; break; }
    }
    const t = clamp((d - seg.start) / Math.max(1e-6, seg.len), 0, 1);
    let penPt: Pt;
    let penUp = false;
    if (seg.type === 'travel') {
      penPt = { x: seg.a.x + (seg.b.x - seg.a.x) * t, y: seg.a.y + (seg.b.y - seg.a.y) * t };
      penUp = true;
    } else {
      const st = sd.strokes[seg.idx];
      penPt = st.props.getPointAtLength(st.len * t);
    }
    return { d, penPt, penUp };
  }, [sd, stage]);

  return (
    <>
      <AbsoluteFill style={{ backgroundColor: '#F9F6F0', overflow: 'hidden' }}>
        {/* 纸纹背景：镜头移动时以 0.18 倍速反向偏移，形成视差（纸比幕「远」一层） */}
        <div style={{
          position: 'absolute', inset: -6000,
          backgroundImage: `url("${PAPER_TILE}")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '512px 512px',
          backgroundPosition: 'center',
          transform: `translate(${-cam.cx * cam.s * 0.18}px, ${-cam.cy * cam.s * 0.18}px)`,
        }} />
        {/* 固定暗角：不重复、不随镜头移动，避免层叠出一块块纸的边界 */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: `url("${PAPER_VIGNETTE}")`,
          backgroundSize: '1920px 1080px',
          pointerEvents: 'none',
        }} />
      
        <svg style={{ position: 'absolute', width: 0, height: 0 }}>
          <defs>
            <filter id="handdrawn-sketch" x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="7" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="4" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
        </svg>
      
        <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: 'absolute' }}>
          {PREPARED.map((scene) => {
            // 转场时下一幕必须已经渲染，否则「向右滑」看不到任何东西（原来只画已播幕）
            const isNextInPan = stage.phase === 'pan' && scene.si === stage.si + 1;
            if (stage.si < scene.si && !isNextInPan) return null;
            const isCurrent = stage.si === scene.si;
            const routeD = isCurrent && route ? route.d : Infinity;
            // 源图片（与 SVG 同幕号一一对应）：手绘漫画同款 staticFile + <image>。
            // 描线阶段隐藏；笔在绘制结束帧立即消失，空 3 帧（0.1s @30fps）后图片才淡入。
            // 先用纸纹底盖住线稿，再以 multiply 叠源图，保留白底透纸纹的暖色观感。
            const PEN_GAP = 3;   // 0.1 秒空档
            const IMAGE_FADE = 30;
            // 转场中下一幕不显示照片：只让线稿随镜头进入，等镜头到位开始描线后才淡入照片
            const imageOpacity = stage.phase === 'final' ? 1
              : isNextInPan ? 0
              : stage.si > scene.si ? 1
              : stage.phase === 'draw' ? 0
              : stage.phase === 'hold'
                ? interpolate(stage.local, [PEN_GAP, PEN_GAP + IMAGE_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
                : 1;
            return (
              <g key={scene.label} transform={`translate(${960 - cam.cx * cam.s}, ${410 - cam.cy * cam.s}) scale(${cam.s})`}>
                <g transform={`translate(${scene.cx - scene.contentW / 2}, ${scene.cy - scene.contentH / 2})`}>
                  {scene.strokes.map((st) => {
                    const p = scene.paths[st.idx];
                    let dash: number | undefined;
                    let offset: number | undefined;
                    let opacity = 1;
                    if (isNextInPan) {
                      // 转场时下一幕的线稿完全不出现（和图片一样）：
                      // 否则整张画好的线稿先显出来，镜头到位后又清空重画，观感很怪。
                      opacity = 0;
                    }
                    if (isCurrent && stage.phase === 'draw') {
                      const sg = scene.segs.find((s) => s.type === 'draw' && s.idx === st.idx);
                      if (sg) {
                        if (sg.start + sg.len <= routeD) { dash = undefined; offset = undefined; }
                        else if (sg.start < routeD) {
                          const pr = (routeD - sg.start) / sg.len;
                          dash = st.len; offset = st.len * (1 - pr);
                        } else { opacity = 0; }
                      }
                    }
                    return (
                      <path
                        key={st.idx}
                        d={p.d}
                        fill="none"
                        stroke="#1A1E2A"
                        strokeWidth={p.width * (0.86 + ((st.idx * 7) % 5) * 0.07)}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={dash}
                        strokeDashoffset={offset}
                        opacity={opacity}
                      />
                    );
                  })}
                </g>
                {/* 源图在最后淡入：纸纹底盖住线稿 + 源图 multiply 叠上去（白底透纸纹） */}
                <g transform={`translate(${scene.cx - scene.contentW / 2}, ${scene.cy - scene.contentH / 2})`}>
                  <rect
                    x={0}
                    y={0}
                    width={scene.contentW}
                    height={scene.contentH}
                    fill="#F8F4E9"
                    opacity={imageOpacity}
                  />
                  <image
                    href={staticFile(scene.image)}
                    x={0}
                    y={0}
                    width={scene.contentW}
                    height={scene.contentH}
                    preserveAspectRatio="none"
                    opacity={imageOpacity}
                    style={{ mixBlendMode: 'multiply' }}
                  />
                </g>
              </g>
            );
          })}
        </svg>
      
        {/* 左下角幕号：每幕都标「第NN幕」（屏幕坐标，固定左下） */}
        <div style={{
          position: 'absolute', left: 42, bottom: 30,
          fontFamily: '"Ma Shan Zheng", "STKaiti", serif',
          fontSize: 34, color: '#2c3e50', opacity: 0.72,
          textShadow: '0 1px 0 rgba(255,255,255,.7)',
        }}>
          {stage.phase === 'final' ? '全 24 幕' : SCENES[stage.si].label}
        </div>
      
        {/* 分镜旁白：字号全片统一，长句按标点拆行分段，逐字显现（速度由分镜「画Xs」决定） */}
        {(() => {
          const sub = SUBTITLES[stage.si];
          if (stage.phase === 'final' || !sub) return null;
          const chars = Array.from(sub.text);
          // 先按标点切小段，再合并成每行最多 22 字，保证统一字号下不溢出
          const pieces: string[] = [];
          let buf = '';
          for (const ch of chars) {
            buf += ch;
            if ('，。？！；：、'.includes(ch) || buf.length >= 22) { pieces.push(buf); buf = ''; }
          }
          if (buf) pieces.push(buf);
          const lines: string[] = [];
          let line = '';
          for (const p of pieces) {
            if (line && (line + p).length > 22) { lines.push(line); line = p; }
            else line += p;
          }
          if (line) lines.push(line);
          // 字幕按自然语速连续推进、不停顿：各句按字数占比分配时间，到点整句切换
          const showFrames = SCENES[stage.si].drawFrames + HOLD_FRAMES;
          const sceneElapsed = clamp(frame - PREPARED[stage.si].startFrame, 0, showFrames);
          const p = sceneElapsed / showFrames;
          const totalChars = lines.reduce((s, l) => s + l.length, 0);
          let acc = 0, curIdx = lines.length - 1;
          for (let i = 0; i < lines.length; i++) {
            acc += lines[i].length / Math.max(1, totalChars);
            if (p <= acc) { curIdx = i; break; }
          }
          return (
            <div style={{
              position: 'absolute', left: 200, right: 200, bottom: 44,
              textAlign: 'center', fontFamily: '"Ma Shan Zheng", "STKaiti", serif',
              fontSize: 38, color: '#1A1E2A', lineHeight: 1.4,
              textShadow: '0 1px 2px rgba(249,246,240,.9)',
              opacity: 0.94,
            }}>
              {lines[curIdx]}
            </div>
          );
        })()}
      
        {/* 手绘笔：屏幕坐标，不随相机缩放；绘制结束立即消失 */}
        {route && stage.phase === 'draw' && (
          <div style={{
            position: 'absolute',
            left: 960 - cam.cx * cam.s + (route.penPt.x + sd.cx - sd.contentW / 2) * cam.s,
            top: 410 - cam.cy * cam.s + (route.penPt.y + sd.cy - sd.contentH / 2) * cam.s,
            width: 110, height: 149,
            transformOrigin: '1px 0px',
            transform: route.penUp ? 'translate(-1px, -12px)' : 'translate(-1px, 0px)',
            opacity: route.penUp ? 0.8 : 1,
            zIndex: 999,
            pointerEvents: 'none',
            filter: 'drop-shadow(3px 6px 4px rgba(0,0,0,0.18))',
          }}>
            <Img src={staticFile('李太祖手绘笔.png')} style={{ width: 110, height: 149 }} />
          </div>
        )}
      </AbsoluteFill>
    </>
  );
};

export { TOTAL_FRAMES };
