/**
 * 高德动画镜头库 · 地理投影与几何工具
 *
 * 设计要点：
 *  - 所有变化都发生在一个固定的「1000×1000 墨卡托平面」里；
 *    多边形在这套坐标里只投影一次，之后相机运动交给 SVG 的 <g transform>，
 *    这样每帧不需要重算上万个点。
 *  - 闭合边界用 Z 收口（数据生成阶段已去掉重复的首尾点）。
 *  - 描边生长 / 彗尾流光统一用 SVG 的 pathLength={1} 归一化，
 *    这样不用关心真实周长，dash 参数永远在 0..1 之间。
 */
import type {Area, LngLat, Ring} from './data/boundaries';

/** 墨卡托 Y */
export const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

export type Bounds = {minLng: number; maxLng: number; minLat: number; maxLat: number};

export const boundsOf = (rings: Ring[]): Bounds => {
  let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity;
  for (const r of rings)
    for (const [lng, lat] of r) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  if (!Number.isFinite(minLng)) return {minLng: 0, maxLng: 1, minLat: 0, maxLat: 1};
  return {minLng, maxLng, minLat, maxLat};
};

export const boundsOfAreas = (areas: Area[]): Bounds =>
  boundsOf(areas.flatMap((a) => a.rings));

export type Plane = {
  project: (p: LngLat) => [number, number];
  /** 平面边长（默认 1000） */
  plane: number;
  /** 内容实际占用宽高（平面单位） */
  width: number;
  height: number;
  /** 1 个平面单位 ≈ 多少千米（比例尺用） */
  kmPerUnit: number;
  bounds: Bounds;
};

/** 建一个把 lng/lat 投到 plane×plane 方格的投影器（等比居中） */
export const createPlane = (
  bounds: Bounds,
  opts: {plane?: number; padding?: number} = {}
): Plane => {
  const plane = opts.plane ?? 1000;
  const padding = opts.padding ?? 0;
  const x1 = (bounds.minLng * Math.PI) / 180;
  const x2 = (bounds.maxLng * Math.PI) / 180;
  const y1 = mercY(bounds.minLat);
  const y2 = mercY(bounds.maxLat);
  const w = Math.max(x2 - x1, 1e-9);
  const h = Math.max(y2 - y1, 1e-9);
  const inner = plane - padding * 2;
  const s = inner / Math.max(w, h);
  const ox = padding + (inner - w * s) / 2;
  const oy = padding + (inner - h * s) / 2;
  const project = (p: LngLat): [number, number] => [
    ox + ((p[0] * Math.PI) / 180 - x1) * s,
    plane - (oy + (mercY(p[1]) - y1) * s),
  ];
  const latSpanKm = 111.32 * (bounds.maxLat - bounds.minLat);
  return {
    project,
    plane,
    width: w * s,
    height: h * s,
    kmPerUnit: h * s > 1e-9 ? latSpanKm / (h * s) : 0,
    bounds,
  };
};

/* ---------------- 点集 → 路径 ---------------- */

export const projectRing = (ring: Ring, project: Plane['project']): [number, number][] =>
  ring.map(project);

/** 闭合多边形路径（自动 Z 收口） */
export const ringToPath = (ring: Ring, project: Plane['project'], digits = 2): string => {
  const pts = projectRing(ring, project);
  if (pts.length < 3) return '';
  const f = (n: number) => n.toFixed(digits);
  return `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
};

export const ringsToPath = (rings: Ring[], project: Plane['project'], digits = 2): string =>
  rings.map((r) => ringToPath(r, project, digits)).join('');

/** 开放折线路径（路线用，直线段 + round join 视觉上足够顺） */
export const lineToPath = (pts: LngLat[], project: Plane['project'], digits = 2): string => {
  const p = pts.map(project);
  if (p.length < 2) return '';
  const f = (n: number) => n.toFixed(digits);
  return `M${p.map((q) => `${f(q[0])} ${f(q[1])}`).join('L')}`;
};

/** Catmull-Rom → 三次贝塞尔，用于「概念性」平滑曲线（如飞线、等时圈） */
export const smoothToPath = (
  pts: LngLat[],
  project: Plane['project'],
  digits = 2,
  tension = 1 / 6
): string => {
  const p = pts.map(project);
  if (p.length < 2) return '';
  const f = (n: number) => n.toFixed(digits);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) * tension;
    const c1y = p1[1] + (p2[1] - p0[1]) * tension;
    const c2x = p2[0] - (p3[0] - p1[0]) * tension;
    const c2y = p2[1] - (p3[1] - p1[1]) * tension;
    d += `C${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
};

/* ---------------- 几何量 ---------------- */

/** 球面距离（km） */
export const haversineKm = (a: LngLat, b: LngLat): number => {
  const R = 6371.0088;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const la1 = (a[1] * Math.PI) / 180;
  const la2 = (b[1] * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** 平面坐标下的累计弧长 */
export const cumLengths = (pts: [number, number][]): {total: number; cum: number[]} => {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return {total: cum[cum.length - 1] ?? 0, cum};
};

/** 取曲线上 0..1 处的点（平面坐标） */
export const pointAt = (pts: [number, number][], fraction: number): [number, number] => {
  if (pts.length === 0) return [0, 0];
  if (pts.length === 1) return pts[0];
  const {total, cum} = cumLengths(pts);
  const target = Math.min(Math.max(fraction, 0), 1) * total;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < target) i++;
  const seg = cum[i] - cum[i - 1] || 1e-9;
  const t = (target - cum[i - 1]) / seg;
  return [
    pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t,
    pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t,
  ];
};

/** 单位度² 面积的鞋带公式（只用于环排序，不做真实面积） */
const ringDegreeArea = (ring: Ring): number => {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    s += x1 * y2 - x2 * y1;
  }
  return Math.abs(s / 2);
};

/** 取最大的一圈（主体轮廓） */
export const mainRing = (area: Area): Ring =>
  area.rings.reduce((best, r) => (ringDegreeArea(r) > ringDegreeArea(best) ? r : best), area.rings[0] ?? []);

/** 按面积从大到小排序的环 */
export const sortedRings = (area: Area): Ring[] =>
  [...area.rings].sort((a, b) => ringDegreeArea(b) - ringDegreeArea(a));

/** 环的加权重心（度坐标） */
export const ringCentroid = (ring: Ring): LngLat => {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    const cross = x1 * y2 - x2 * y1;
    a += cross;
    cx += (x1 + x2) * cross;
    cy += (y1 + y2) * cross;
  }
  if (Math.abs(a) < 1e-12) return ring[0] ?? [0, 0];
  return [cx / (3 * a), cy / (3 * a)];
};

/** 度坐标点是否在环内（射线法） */
export const pointInRing = (p: LngLat, ring: Ring): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi + 1e-18) + xi) {
      inside = !inside;
    }
  }
  return inside;
};

/** 从中心向外的规整多边形（等时圈 / 半径圈用） */
export const circleRing = (center: LngLat, radiusKm: number, segments = 120): Ring => {
  const dLat = radiusKm / 111.32;
  const dLng = radiusKm / (111.32 * Math.cos((center[1] * Math.PI) / 180));
  const out: Ring = [];
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    out.push([center[0] + Math.cos(t) * dLng, center[1] + Math.sin(t) * dLat]);
  }
  return out;
};

/* ---------------- 数值工具 ---------------- */

export const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeIn = (t: number) => t * t * t;
/** 0..1 之间的过冲缓动（弹簧感） */
export const easeOutBack = (t: number, overshoot = 1.70158) =>
  1 + (overshoot + 1) * (t - 1) ** 3 + overshoot * (t - 1) ** 2;

/** 千分位 */
export const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
