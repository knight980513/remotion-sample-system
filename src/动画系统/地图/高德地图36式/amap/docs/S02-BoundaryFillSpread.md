# S02 · 轮廓填充展开（环状扩张）

| 项目 | 内容 |
|---|---|
| **分组** | 01-边界与形状 |
| **Composition ID** | `S02-BoundaryFillSpread` |
| **时长** | 8 秒（导出常量 `S02_DURATION`，60fps） |
| **技术层级** | L3 矢量（0.02 s/帧） |
| **源文件** | `src/categories/amap/shots/S02BoundaryFillSpread.tsx` |
| **数据来源** | 行政区划查询 API（边界） + 本地 haversine 画的等距圆 |

## 1. 画面效果

市域轮廓已经画好，然后从天府广场开始一圈圈向外填充，
同时画出 10/20/30/40/50 km 的等距刻度圆 —— 对应成都真实存在的环状城市结构。

## 2. 实现手法

用一个圆形遮罩（radialGradient 做软边）逐步放大，
作用在填充路径上就得到「从中心长出来」的效果；
等距圆按填充波前的位置逐个出现，把「扩张」这件事量化出来。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 70}) |

其余顶层常量：`RING`、`DISTRICT_D`、`KM2U`、`RINGS_KM`

## 4. 怎么改成你自己的

等距圆的档位（10/20/30/40/50 km）在常量里一次改全；遮罩软边宽度决定填充的「水漫」感。

## 5. 坑

遮罩一定要做成软边（radialGradient），硬边圆形会露出机械的圆轮廓，像探照灯而不像生长。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S01](S01-BoundaryDrawOn.md) ｜ 下一个：[S03](S03-DistrictMosaic.md)
