# 高德地图镜头库 · 逐镜制作方法

共 **36 个镜头 / 12 组**。每个镜头一份文档，写清楚：画面效果、实现手法、关键参数、怎么改成你自己的、以及坑在哪。

## 怎么用

1. 打开 Remotion Studio（`npm run dev`），左侧找到 **高德地图** 文件夹，按分组挑镜头。
2. 想改画面，先看本文档第 3 节「关键参数」定位到文件顶部常量，再改。
3. 想拼成一条片子，看 `docs/region-explainer-shot-library.md` 第 4 节的节奏模板。

## 分组总览

### 01-边界与形状

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S01 | 边界一笔生长 | `S01-BoundaryDrawOn` | 6 秒 | 行政区划查询 API | [打开](./S01-BoundaryDrawOn.md) |
| S02 | 轮廓填充展开（环状扩张） | `S02-BoundaryFillSpread` | 8 秒 | 行政区划查询 API（边界） + 本地 haversine 画的等距圆 | [打开](./S02-BoundaryFillSpread.md) |
| S03 | 区县拼图飞入 | `S03-DistrictMosaic` | 8 秒 | 行政区划查询 API | [打开](./S03-DistrictMosaic.md) |

### 02-点位与分布

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S04 | 撒点计数 | `S04-PoiDropCounter` | 8 秒 | 关键字搜索 API | [打开](./S04-PoiDropCounter.md) |
| S05 | 半径扫描 | `S05-RadiusScan` | 8 秒 | 关键字搜索 API | [打开](./S05-RadiusScan.md) |
| S06 | 热力扩散 | `S06-HeatBloom` | 8 秒 | 关键字搜索 API | [打开](./S06-HeatBloom.md) |

### 03-路径与流动

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S07 | 路线生长 + 彗尾流光 | `S07-RouteComet` | 6 秒 | 路径规划 API（driving） | [打开](./S07-RouteComet.md) |
| S08 | 通勤放射 | `S08-CommuteRadial` | 8 秒 | 路径规划 API（driving）× 3 | [打开](./S08-CommuteRadial.md) |
| S09 | 等时圈涟漪 | `S09-IsochroneRipple` | 8 秒 | 由路径规划 API 的「总里程 ÷ 总耗时」算出实测均速，再推算 15/30/45/60 分钟半径 | [打开](./S09-IsochroneRipple.md) |

### 04-数据落地

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S10 | 区县分级填色（面量图） | `S10-ChoroplethGrade` | 8 秒 | 行政区划查询 API | [打开](./S10-ChoroplethGrade.md) |
| S11 | 3D 柱状地图 | `S11-ExtrudeColumns` | 8 秒 | 行政区划查询 API | [打开](./S11-ExtrudeColumns.md) |
| S12 | 数据条带 | `S12-DataRibbon` | 8 秒 | 行政区划查询 API | [打开](./S12-DataRibbon.md) |

### 05-对比与尺度

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S13 | 左右双城 | `S13-TwinCitySplit` | 8 秒 | 行政区划查询 API | [打开](./S13-TwinCitySplit.md) |
| S14 | 同比例尺叠合 | `S14-ScaleOverlay` | 8 秒 | 行政区划查询 API | [打开](./S14-ScaleOverlay.md) |
| S15 | 反常识数字冲击 | `S15-FactShock` | 8 秒 | 行政区划查询 API | [打开](./S15-FactShock.md) |

### 06-叙事与标注

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S16 | 城市名浮现 | `S16-CityNameRise` | 8 秒 | 行政区划查询 API（轮廓当裁切路径） + 城市经纬度 | [打开](./S16-CityNameRise.md) |
| S17 | 标注点弹出 | `S17-CalloutPin` | 8 秒 | 关键字搜索 API | [打开](./S17-CalloutPin.md) |
| S18 | 经纬网格 + 比例尺 HUD | `S18-GeoGridHud` | 8 秒 | 静态地图 API（底图） + 经纬度几何自算 | [打开](./S18-GeoGridHud.md) |

### 07-皮肤与风格

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S19 | 皮肤：工程蓝图 | `S19-SkinBlueprint` | 8 秒 | 行政区划查询（边界） + 路径规划（规划线路） + 关键字搜索（站点十字标） | [打开](./S19-SkinBlueprint.md) |
| S20 | 皮肤：复古纸质地图 | `S20-SkinRetroPaper` | 8 秒 | 静态地图 API（底图染色） + 行政区划查询（手绘墨线边界） | [打开](./S20-SkinRetroPaper.md) |
| S21 | 像素点阵（皮肤三） | `S21-SkinPixelGrid` | 8 秒 | 行政区划查询 API | [打开](./S21-SkinPixelGrid.md) |

### 08-转场与运镜

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S22 | 对折翻转 | `S22-FoldFlip` | 8 秒 | 行政区划查询 API | [打开](./S22-FoldFlip.md) |
| S23 | 穿云下钻 | `S23-CloudDescent` | 8 秒 | 静态地图 API | [打开](./S23-CloudDescent.md) |
| S24 | 撕纸揭示 | `S24-PaperTear` | 8 秒 | 静态地图 API（底图两套处理） + 行政区划查询（区县填色） | [打开](./S24-PaperTear.md) |

### 09-图表融合

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S25 | 条形图入图 | `S25-BarsToMap` | 8 秒 | 行政区划查询 API | [打开](./S25-BarsToMap.md) |
| S26 | 环图占比 | `S26-DonutShare` | 8 秒 | 行政区划查询 API | [打开](./S26-DonutShare.md) |
| S27 | 指标卡阵 | `S27-CategoryCards` | 8 秒 | 关键字搜索 API | [打开](./S27-CategoryCards.md) |

### 10-图层与时间

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S28 | 图层剖切 | `S28-LayerStackSplit` | 8 秒 | 四个 API 同时上：静态底图 + 行政区划 + 关键字搜索（地铁站） + 路径规划 | [打开](./S28-LayerStackSplit.md) |
| S29 | 昼夜循环 | `S29-DayNightCycle` | 8 秒 | 静态地图 + 天气查询 API（实况与预报） + 关键字搜索（夜灯） + 路径规划（夜间路线） | [打开](./S29-DayNightCycle.md) |
| S30 | 昼夜滑杆 | `S30-CompareSlider` | 8 秒 | 静态地图（同一张，两套处理） + 关键字搜索（灯光点） + 路径规划（夜间路线） | [打开](./S30-CompareSlider.md) |

### 11-定制案例

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S31 | 地图生长 · 镜头跟拍 | `S31-RouteGrowthFollow` | 10 秒 | 路径规划 API（driving + waypoints 途经点） | [打开](./S31-RouteGrowthFollow.md) |

### 12-世界地图

| 镜号 | 名称 | Composition ID | 时长 | 数据来源 | 文档 |
|---|---|---|---|---|---|
| S32 | 世界地图 · 区域聚光 | `S32-WorldSpotlight` | 8 秒 | 静态地图 z2 四宫格拼合的全球墨卡托正方形（`tmp/fetch-world-map.mjs` 抓取去水印 → `tmp/bake-world-dark.mjs` 海陆分离烘焙深色） | [打开](./S32-WorldSpotlight.md) |
| S33 | 世界地图 · 城市脉冲点亮 | `S33-WorldPulse` | 8 秒 | Natural Earth populated places 110m | [打开](./S33-WorldPulse.md) |
| S34 | 世界地图 · 跨洲飞行弧线 | `S34-WorldArcs` | 8 秒 | Natural Earth 城市坐标 + haversine 真实大圆距离；飞行时间按 880 km/h 巡航折算（成都 → 圣保罗 17,018 km / ≈19.3 h） | [打开](./S34-WorldArcs.md) |
| S35 | 世界地图 · 扫描高亮 | `S35-WorldScan` | 8 秒 | 静态地图 z2 全球底图 + 48 座城市坐标（其中 15 座标名），城市来自 Natural Earth 110m | [打开](./S35-WorldScan.md) |
| S36 | 世界地图 · 疆域聚焦高亮 | `S36-CountryFocus` | 12.6 秒 | 国界来自 Natural Earth 公开领域数据：8 个聚焦国用 ne_10m（简化到 0.7px 当量），其余 195 国用 ne_50m；国土面积由球面多边形公式按本文件的边界算出（与官方统计口径差 1–3%），人口为 POP_EST，GDP 为 GDP_MD（百万美元）。台湾的几何已并入中国，全库不存在「台湾 = 国家」的条目。 | [打开](./S36-CountryFocus.md) |

## 技术层级说明

| 层级 | 做法 | 渲染速度 | 适用 |
|---|---|---|---|
| **L1 实时地图** | JS API + WebGL，逐帧截图 | 约 1.5 s/帧，需 `--concurrency=1` | 需要真 3D 建筑 / 街景时（见 `TianfuSquareFlyover`） |
| **L2 静态底图** | 静态地图 API 出图 + Remotion 相机 | 约 0.05 s/帧 | **主力推荐**，本库大多数镜头 |
| **L3 纯矢量** | 行政区划 GeoJSON → SVG | 约 0.02 s/帧 | 只要形状 / 不要底图，最快最稳 |

## 共用底座

| 文件 | 作用 |
|---|---|
| `theme.ts` | 色板、字号、尺寸、时长常量。全库共用一套，保证这些镜头拼起来像同一部片子 |
| `geo.ts` | 墨卡托投影、平面构建、路径生成、球面距离、缓动函数 |
| `stage.tsx` | `MapStage`：把 1000×1000 平面装进 1920×1080，并统一提供相机（缩放 / 平移 / 旋转） |
| `ui.tsx` | `LowerThird` / `HudChips` / `Counter` / `Panel` / `MapLabel` 等排版件 |
| `basemap.ts` | 静态底图与经纬度的对齐（三档 zoom + 世界图 `WORLD` 与机位规则 `WORLD_FIT`） |
| `data/*.ts` | 从高德 API 抓回来的真实数据（边界 / POI / 路线 / 天气），已做 Douglas-Peucker 简化 |
| `data/world.ts` | 全球 48 座城市（经纬度 / 人口 / 国家 / 大洲），来自 **Natural Earth**，与高德底图同为 WGS-84 |
| `data/worldCountries.ts` | 全球国家疆域多边形：8 个聚焦国 ne_10m 精细版（含人口 / GDP / 球面面积 / 首都 / 主陆取景框），其余 195 国 ne_50m 简化版 |

> 为什么世界城市不用高德：高德的**海外**地理编码与 POI 搜索会静默返回国内的同名地点（实测「Louvre」→深圳、「Times Square, New York」→江苏南通），用它标注世界地图会得到一张「看着正常、地名全错」的图。高德在本库的世界图镜头里只承担一件事：产出底图（且仅限 zoom 2–8）。详见 `skills/animation/amap-shot-library.md` §5.5。

## 三条通用心法

1. **几何只算一次**：所有经纬度在模块加载时投影到 1000×1000 平面，每帧只做 `<g transform>`。这是这么多镜头都能 60fps 的根本原因。
2. **地图坐标要能换算**：需要在图上放 HTML 元素（卡片、标签）时，用 `screen = 画面中心 + k × (平面坐标 − 平面中心)`，其中 `k = stageK(plane, base, scale)`。参数必须和 `MapStage` 完全一致。
3. **数据必须是真的**：本库所有数字都来自真实数据源。国内镜头走高德 API；世界图镜头（S32–S36）的城市坐标与国家边界走 Natural Earth（高德海外会返回错误地名，见上）。唯一一处推算（S09 等时圈）在画面上写明了「由实测均速推算」，S34 的飞行时间也写明了「按 880 km/h 折算」。分不清「真实数据」和「示意数据」，是地区讲解类内容最容易翻车的地方。
