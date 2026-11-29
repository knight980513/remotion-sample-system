# S18 · 经纬网格 + 比例尺 HUD

| 项目 | 内容 |
|---|---|
| **分组** | 06-叙事与标注 |
| **Composition ID** | `S18-GeoGridHud` |
| **时长** | 8 秒（导出常量 `S18_DURATION`，60fps） |
| **技术层级** | L2 底图 + 矢量（0.05 s/帧） |
| **源文件** | `src/categories/amap/shots/S18GeoGridHud.tsx` |
| **数据来源** | 静态地图 API（底图） + 经纬度几何自算 |

## 1. 画面效果

地图上铺开一套经纬网，左下角给出真实比例尺，一个探针在图上缓慢游走并
实时报出它所在位置的经纬度；四角是「技术画面」的取景框。

## 2. 实现手法

墨卡托投影下「等经度 → 竖直线」「等纬度 → 水平线」，所以经纬网是一个规整的矩形网格，
每一条线的位置只要投影一次就能直接当成 SVG 的 x / y 用，不需要描点。
比例尺长度由 plane.kmPerUnit 反算，画出来的长度是真的等于 20 公里。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas([CHENGDU]), {padding: 96}) |

其余顶层常量：`LNG_STEP`、`LAT_STEP`、`SCALE_KM`、`SCALE_LEN`

## 4. 怎么改成你自己的

经纬网间隔（0.1° / 0.25°）决定密度；比例尺长度由 `plane.kmPerUnit` 反算，改城市自动正确。

## 5. 坑

比例尺不能写死像素 —— 必须用 `kmPerUnit` 反算，否则换一个 zoom 或换一座城市，比例尺就开始说谎。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S17](S17-CalloutPin.md) ｜ 下一个：[S19](S19-SkinBlueprint.md)
