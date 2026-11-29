/**
 * 世界地图镜头 · 真实数据
 *
 * ⚠️ 本文件由 tmp/gen-world-data.mjs 自动生成，不要手改。
 *
 * ── 数据来源 ────────────────────────────────────────────────
 * 城市经纬度 / 人口 / 所属国家：Natural Earth「populated places」(110m)
 * 国家中文名 / 大洲：Natural Earth「admin 0 countries」的 NAME_ZH / CONTINENT
 * 城市中文译名：译名表（见生成脚本），非数据源字段
 * Natural Earth 为公有领域数据（NACIS 制作）。
 *
 * ── 为什么这些数据不来自高德 ─────────────────────────────────
 * 高德海外的地理编码与 POI 搜索会**静默返回国内的同名地点**
 * （实测「Louvre」→深圳、「Times Square, New York」→江苏南通），
 * 用它标注世界地图会得到一张「看着正常、地名全错」的图。
 * 高德在本库里只承担一件事：产出底图（且仅限 zoom 2–8）。
 * 详见 skills/animation/amap-shot-library.md §5.5。
 *
 * ── 坐标系 ──────────────────────────────────────────────────
 * 这里全部是 WGS-84。高德底图在海外也是 WGS-84 直输，可直接对齐；
 * 只有中国境内的点位才需要 GCJ-02（本库其余镜头的高德数据是 GCJ-02）。
 */
export type WorldCity = {
  /** 中文名 */
  name: string;
  /** 原始 ASCII 名 */
  en: string;
  /** 所属国家 / 地区（中文） */
  country: string;
  /** 大洲 */
  region: string;
  lng: number;
  lat: number;
  /** Natural Earth pop_max */
  pop: number;
};

/** 全球主要城市（按大洲取人口前列，共 48 座） */
export const WORLD_CITIES: WorldCity[] = [
  {name: "东京", en: "Tokyo", country: "日本", region: "亚洲", lng: 139.7495, lat: 35.687, pop: 35676000},
  {name: "孟买", en: "Mumbai", country: "印度", region: "亚洲", lng: 72.855, lat: 19.0189, pop: 18978000},
  {name: "上海", en: "Shanghai", country: "中华人民共和国", region: "亚洲", lng: 121.4346, lat: 31.2184, pop: 14987000},
  {name: "加尔各答", en: "Kolkata", country: "印度", region: "亚洲", lng: 88.3227, lat: 22.4969, pop: 14787000},
  {name: "达卡", en: "Dhaka", country: "孟加拉国", region: "亚洲", lng: 90.4066, lat: 23.725, pop: 12797394},
  {name: "大阪", en: "Ōsaka", country: "日本", region: "亚洲", lng: 135.4582, lat: 34.752, pop: 11294000},
  {name: "北京", en: "Beijing", country: "中华人民共和国", region: "亚洲", lng: 116.3863, lat: 39.9308, pop: 11106000},
  {name: "开罗", en: "Cairo", country: "埃及", region: "非洲", lng: 31.248, lat: 30.0519, pop: 11893000},
  {name: "拉各斯", en: "Lagos", country: "尼日利亚", region: "非洲", lng: 3.3896, lat: 6.4452, pop: 9466000},
  {name: "金沙萨", en: "Kinshasa", country: "刚果民主共和国", region: "非洲", lng: 15.313, lat: -4.3278, pop: 7843000},
  {name: "罗安达", en: "Luanda", country: "安哥拉", region: "非洲", lng: 13.2325, lat: -8.8363, pop: 5172900},
  {name: "喀土穆", en: "Khartoum", country: "苏丹", region: "非洲", lng: 32.5322, lat: 15.59, pop: 4754000},
  {name: "阿比让", en: "Abidjan", country: "科特迪瓦", region: "非洲", lng: -4.042, lat: 5.3219, pop: 3802000},
  {name: "圣保罗", en: "São Paulo", country: "巴西", region: "南美洲", lng: -46.627, lat: -23.5567, pop: 18845000},
  {name: "布宜诺斯艾利斯", en: "Buenos Aires", country: "阿根廷", region: "南美洲", lng: -58.3995, lat: -34.6006, pop: 12795000},
  {name: "里约热内卢", en: "Rio de Janeiro", country: "巴西", region: "南美洲", lng: -43.227, lat: -22.9231, pop: 11748000},
  {name: "利马", en: "Lima", country: "秘鲁", region: "南美洲", lng: -77.052, lat: -12.0461, pop: 8012000},
  {name: "波哥大", en: "Bogota", country: "哥伦比亚", region: "南美洲", lng: -74.0853, lat: 4.5984, pop: 7772000},
  {name: "圣地亚哥", en: "Santiago", country: "智利", region: "南美洲", lng: -70.669, lat: -33.4481, pop: 5720000},
  {name: "巴西利亚", en: "Brasília", country: "巴西", region: "南美洲", lng: -47.918, lat: -15.7814, pop: 3716996},
  {name: "纽约", en: "New York", country: "美国", region: "北美洲", lng: -73.982, lat: 40.7519, pop: 19040000},
  {name: "墨西哥城", en: "Mexico City", country: "墨西哥", region: "北美洲", lng: -99.1329, lat: 19.4444, pop: 19028000},
  {name: "洛杉矶", en: "Los Angeles", country: "美国", region: "北美洲", lng: -118.1819, lat: 33.9919, pop: 12500000},
  {name: "芝加哥", en: "Chicago", country: "美国", region: "北美洲", lng: -87.752, lat: 41.8319, pop: 8990000},
  {name: "迈阿密", en: "Miami", country: "美国", region: "北美洲", lng: -80.2261, lat: 25.7896, pop: 5585000},
  {name: "多伦多", en: "Toronto", country: "加拿大", region: "北美洲", lng: -79.422, lat: 43.7019, pop: 5213000},
  {name: "亚特兰大", en: "Atlanta", country: "美国", region: "北美洲", lng: -84.4019, lat: 33.832, pop: 4506000},
  {name: "莫斯科", en: "Moscow", country: "俄罗斯", region: "欧洲", lng: 37.6136, lat: 55.7541, pop: 10452000},
  {name: "巴黎", en: "Paris", country: "法国", region: "欧洲", lng: 2.3314, lat: 48.8686, pop: 9904000},
  {name: "伦敦", en: "London", country: "英国", region: "欧洲", lng: -0.1187, lat: 51.5019, pop: 8567000},
  {name: "马德里", en: "Madrid", country: "西班牙", region: "欧洲", lng: -3.6853, lat: 40.402, pop: 5567000},
  {name: "悉尼", en: "Sydney", country: "澳大利亚", region: "大洋洲", lng: 151.1832, lat: -33.9181, pop: 4630000},
  {name: "墨尔本", en: "Melbourne", country: "澳大利亚", region: "大洋洲", lng: 144.9731, lat: -37.8181, pop: 4170000},
  {name: "迪拜", en: "Dubai", country: "阿拉伯联合酋长国", region: "亚洲", lng: 55.278, lat: 25.2319, pop: 1379000},
  {name: "伊斯坦布尔", en: "Istanbul", country: "土耳其", region: "亚洲", lng: 29.0081, lat: 41.1069, pop: 10061000},
  {name: "新加坡", en: "Singapore", country: "新加坡", region: "亚洲", lng: 103.8539, lat: 1.295, pop: 5183700},
  {name: "首尔", en: "Seoul", country: "大韩民国", region: "亚洲", lng: 126.9978, lat: 37.5683, pop: 9796000},
  {name: "曼谷", en: "Bangkok", country: "泰国", region: "亚洲", lng: 100.5147, lat: 13.7519, pop: 6704000},
  {name: "约翰内斯堡", en: "Johannesburg", country: "南非", region: "非洲", lng: 28.0281, lat: -26.1681, pop: 3435000},
  {name: "开普敦", en: "Cape Town", country: "南非", region: "非洲", lng: 18.433, lat: -33.9181, pop: 3215000},
  {name: "温哥华", en: "Vancouver", country: "加拿大", region: "北美洲", lng: -123.1236, lat: 49.2754, pop: 2313328},
  {name: "旧金山", en: "San Francisco", country: "美国", region: "北美洲", lng: -122.4172, lat: 37.7692, pop: 3450000},
  {name: "柏林", en: "Berlin", country: "德国", region: "欧洲", lng: 13.3996, lat: 52.5238, pop: 3406000},
  {name: "罗马", en: "Rome", country: "意大利", region: "欧洲", lng: 12.4813, lat: 41.8979, pop: 3339000},
  {name: "阿姆斯特丹", en: "Amsterdam", country: "荷兰", region: "欧洲", lng: 4.9147, lat: 52.3519, pop: 1031000},
  {name: "中国香港", en: "Hong Kong", country: "中国香港", region: "亚洲", lng: 114.1831, lat: 22.3069, pop: 7206000},
  {name: "奥克兰", en: "Auckland", country: "新西兰", region: "大洋洲", lng: 174.763, lat: -36.8481, pop: 1377200},
  {name: "吉隆坡", en: "Kuala Lumpur", country: "马来西亚", region: "亚洲", lng: 101.698, lat: 3.1686, pop: 1448000},
];

/** 本库的主场：成都天府广场（高德 GCJ-02 坐标，与其余 31 个镜头一致） */
export const HOME = {name: '成都', lng: 104.065861, lat: 30.657401};

/** 世界底图的经纬度范围：标准 Web 墨卡托正方形的边界（纬度取 ±85.05113） */
export const WORLD_BOUNDS = {minLng: -180, maxLng: 180, minLat: -85.05113, maxLat: 85.05113};
