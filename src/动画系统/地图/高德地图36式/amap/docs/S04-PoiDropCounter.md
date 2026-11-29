# S04 · 撒点计数

| 项目 | 内容 |
|---|---|
| **分组** | 02-点位与分布 |
| **Composition ID** | `S04-PoiDropCounter` |
| **时长** | 8 秒（导出常量 `S04_DURATION`，60fps） |
| **技术层级** | L2 底图 + 点（0.05 s/帧） |
| **源文件** | `src/categories/amap/shots/S04PoiDropCounter.tsx` |
| **数据来源** | 关键字搜索 API —— 地铁站 75 条真实 POI（含区县名） |

## 1. 画面效果

地铁站点被一个个「扔」到地图上，落点弹一下并留下水波纹；
左上角计数器同步累加；全部落完后一道亮波从左到右扫过全部点位。

## 2. 实现手法

落下动画用 easeOutBack（越过终点再回弹），落点反馈是「外扩的细圆环」；
计数器的数字直接由同一帧的进度换算，和画面严格同步，不会各说各话。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `CAT` | 本镜头用的 POI 类别 | poiByKey('地铁站') |
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 104}… |
| `OUTLINE` | 整体轮廓路径 | ringToPath(mainRing(CHENGDU), PLANE.project) |
| `START` | 第一张卡开始点亮的帧 | 26 |

其余顶层常量：`PTS`、`STAGGER`、`DROP`、`DONE`

## 4. 怎么改成你自己的

把 `CAT` 换成 `poiByKey('医院')` 之类即可整镜换主题；点位上限受高德单次返回限制（本项目每类最多取 75 条）。

## 5. 坑

计数器数字不要用独立的动画曲线，必须由同一条进度变量换算 —— 否则会出现「数字到 75 了但点还在落」。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S03](S03-DistrictMosaic.md) ｜ 下一个：[S05](S05-RadiusScan.md)
