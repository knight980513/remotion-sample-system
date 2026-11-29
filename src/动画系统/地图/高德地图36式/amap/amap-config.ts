/**
 * 高德地图（AMap）开发者凭证
 *
 * 凭证来源：D:\ceshi\gaode.env
 *  - AMAP SERVER KEY      → Web 服务（REST）接口，用于地理编码等，如 restapi.amap.com
 *  - AMAP WEB JS KEY      → Web 端（JS API），用于浏览器内加载高德地图，本动画使用这一把
 *  - AMAP_WEB_SECURITY_CODE → JS API 2.0 要求的安全密钥，必须在脚本加载前注入
 *                              window._AMapSecurityConfig
 */

/** Web 端（JS API）Key —— 用于在浏览器里 new AMap.Map */
export const AMAP_JS_KEY = 'e2d3bfdc8ed884f0a821de762bf9f41f';

/** JS API 2.0 安全密钥 */
export const AMAP_SECURITY_CODE = '8f6f16953618881be495e2da82e1fe14';

/** Web 服务 Key —— 用于 REST 接口（本动画未直接使用，留作文档/回溯） */
export const AMAP_SERVER_KEY = '4101d6bf3f1a371225818953544bbe67';

/**
 * 天府广场（四川省成都市青羊区）
 * 由高德地理编码 API 取得：
 *   https://restapi.amap.com/v3/geocode/geo?address=天府广场&city=成都
 *   → "location": "104.065861,30.657401"，坐标系 GCJ-02（高德火星坐标）
 * 注意：AMap 使用 [经度, 纬度]，与 GeoJSON 的 [lng, lat] 一致。
 */
export const AMAP_CENTER: [number, number] = [104.065861, 30.657401];

/** 高德 JS API 入口（v2.0，WebGL 三维渲染） */
export const AMAP_SCRIPT_URL = `https://webapi.amap.com/maps?v=2.0&key=${AMAP_JS_KEY}`;
