/**
 * 底图对齐：把高德「静态地图 API」下回来的 PNG 精确对到投影平面上。
 *
 * ── 图幅公式（实测标定，别改） ────────────────────────────────
 *  高德静态地图 zoom=z、请求 size=S（逻辑像素）时，覆盖范围是
 *      span = S · 2π / (512 · 2^z)        （弧度，墨卡托）
 *
 *  分母是 512 而不是常规 Web 墨卡托的 256 —— 高德静态地图这个 zoom
 *  实际对应 512px 的「世界宽度基数」。按 256 算图幅会大整整一倍，
 *  所有矢量叠加都会整体错位 2×（旧版本这里就踩过，已修）。
 *
 *  scale=2 只提分辨率、不改图幅：size=1024*1024&scale=2 输出 2048×2048，
 *  但覆盖范围仍按 size=1024 算。所以反推 bounds 时用 SIZE_PX，不是图片实际像素数。
 *
 * ── 标定方法（可复现） ──────────────────────────────────────
 *  tmp/probe-fit.mjs   在天府广场正北 1/2/4 km（z13）和 2/5/8 km（z12）画已知横线
 *  tmp/measure-lines.mjs  用 sharp 扫出横线的像素行
 *  结果 z13：1km→390.5 行、2km→269.5 行、4km→25.5 行 → 121.3 px/km
 *      → 半图幅 4.217 km，公式值 4.207 km（差 0.2%）
 *  z12 同法复核：5km→208.5 行（公式 208.0）、8km→25.5 行（公式 25.9）
 *
 *  反推出来的范围必然是正方形（墨卡托等角），createPlane 会把它铺满 0..1000，
 *  <image> 直接画在 (0,0,1000,1000) 上就与真实经纬度严丝合缝。
 *
 * ── 现成底图 ─────────────────────────────────────────────
 *  CITYMAP   zoom 10 · 约 67 km 见方
 *  BASEMAP   zoom 12 · 约 17 km 见方
 *  DETAILMAP zoom 13 · 约 8.4 km 见方
 */
import {staticFile} from 'remotion';
import type {LngLat} from './data/boundaries';
import {createPlane, haversineKm} from './geo';

/** 请求里用的 size（逻辑像素）；scale=2 时输出是它的 2 倍 */
const SIZE_PX = 1024;
/** 实测基数：高德静态地图的 512px 世界宽度基数 */
const WORLD_BASE = 512;

const CENTER: LngLat = [104.065861, 30.657401]; // 天府广场

const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const invMercY = (y: number) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;

/** zoom → 图幅（弧度） */
export const spanRadAtZoom = (zoom: number) => (SIZE_PX * 2 * Math.PI) / (WORLD_BASE * Math.pow(2, zoom));

/** 以 center 为中心、zoom 对应的经纬度范围（墨卡托正方形） */
export const boundsAtZoom = (center: LngLat, zoom: number) => {
  const half = spanRadAtZoom(zoom) / 2;
  const halfDeg = (half * 180) / Math.PI;
  const yc = mercY(center[1]);
  return {
    minLng: center[0] - halfDeg,
    maxLng: center[0] + halfDeg,
    minLat: invMercY(yc - half),
    maxLat: invMercY(yc + half),
  };
};

export type BasemapPack = {
  zoom: number;
  center: LngLat;
  bounds: ReturnType<typeof boundsAtZoom>;
  plane: ReturnType<typeof createPlane>;
  img: string;
  widthKm: number;
  heightKm: number;
};

/** 把一张静态地图打包成「可直接用的底图」 */
export const packAt = (center: LngLat, zoom: number, img: string): BasemapPack => {
  const bounds = boundsAtZoom(center, zoom);
  return {
    zoom,
    center,
    bounds,
    plane: createPlane(bounds, {plane: 1000, padding: 0}),
    img,
    widthKm: haversineKm([bounds.minLng, bounds.minLat], [bounds.maxLng, bounds.minLat]),
    heightKm: haversineKm([bounds.minLng, bounds.minLat], [bounds.minLng, bounds.maxLat]),
  };
};

export const CITYMAP = packAt(CENTER, 10, staticFile('amap/city-z10.png'));
export const CITYMAP_TRAFFIC = packAt(CENTER, 10, staticFile('amap/city-z10-traffic.png'));
export const BASEMAP = packAt(CENTER, 12, staticFile('amap/square-normal.png'));
export const BASEMAP_TRAFFIC = packAt(CENTER, 12, staticFile('amap/square-traffic.png'));
export const DETAILMAP = packAt(CENTER, 13, staticFile('amap/city-z13.png'));

/* ── 世界底图（world map，S32–S35 用） ─────────────────────────────
 * 高德海外可用 zoom 只有 2–8，覆盖全球只能用 z2：
 * 单块覆盖 π rad = 180°，四块刚好拼满 2π × 2π 的**标准墨卡托正方形**。
 *
 * ⚠️ 这张图不走 packAt：packAt 按「中心 + zoom」反推 bounds，
 * 而世界图的边界必须**正好**是 −180..180 / ±85.05113°，
 * 只有这个范围墨卡托投影后才是正方形，<image> 铺满 0..1000 才严丝合缝
 * （纬度取±85.05113 时 mercY 恰好 = ±π，与经度的 ±π 相等）。
 * 纬度写 ±90 会得到一条横向压扁的图，所有点位都会上下错位。
 *
 * 底图由 tmp/fetch-world-map.mjs 抓取拼接、tmp/bake-world-dark.mjs 烘焙深色。
 */
export {WORLD_BOUNDS} from './data/world';

export const WORLD: BasemapPack = (() => {
  const bounds = {minLng: -180, maxLng: 180, minLat: -85.05113, maxLat: 85.05113};
  return {
    zoom: 2,
    center: [0, 0],
    bounds,
    plane: createPlane(bounds, {plane: 1000, padding: 0}),
    img: staticFile('amap/world-z2-dark.png'),
    widthKm: haversineKm([-180, 0], [180, 0]),
    heightKm: haversineKm([0, -85.05113], [0, 85.05113]),
  };
})();

/** 世界底图的自检：投影平面必须是正方形，否则图片与经纬度会错位。
 *  实测 ±85.05113° 时经度跨度 6.283185307 rad、纬度 mercY 跨度 6.283185801 rad，
 *  相对差 8e-6%，所以容差取 1e-3 足够同时挡住「纬度写成 ±90」这类真错误。 */
export const WORLD_PLANE_IS_SQUARE =
  Math.abs(WORLD.plane.width - WORLD.plane.height) < 1e-3 &&
  Math.abs(WORLD.plane.width - WORLD.plane.plane) < 1e-3;

/* ── 世界图的机位规则（S32–S35 共用，别各写一套） ──────────────────
 *  - MapStage 的 base 取 940，缩放 S 时正方形在屏上的边长 = 940·S。
 *  - S = 1920/940 = 2.0426 时横向**刚好**铺满；低于它左右会露黑边。
 *  - 满幅之后画面上下被裁掉：S=2.22 可见纬度约 ±68.4°，S=2.40 约 ±64.9°，
 *    正好切掉极圈附近的空白海冰 —— 这是世界地图的常规裁法。
 *  - 横向平移的余量很窄（S=2.22 时每侧只剩 83px），所以镜头横向**基本不动**；
 *    运动交给纵向平移（余量 480px 以上）和缩放。
 */
export const WORLD_FIT = 2.22;
export const WORLD_FIT_MIN = 1920 / 940;


/** 兼容别名（S18 / S19 早期版本引用过） */
export const BASEMAP_PLANE = BASEMAP.plane;
export const BASEMAP_BOUNDS = BASEMAP.bounds;
export const BASEMAP_WIDTH_KM = BASEMAP.widthKm;
export const BASEMAP_HEIGHT_KM = BASEMAP.heightKm;
export const BASEMAP_IMG = BASEMAP.img;
export const BASEMAP_TRAFFIC_IMG = BASEMAP_TRAFFIC.img;

/** 底图 <image> 的公共属性：铺满 0..1000 平面 */
export const basemapImageProps = {
  x: 0,
  y: 0,
  width: 1000,
  height: 1000,
  preserveAspectRatio: 'none' as const,
};
