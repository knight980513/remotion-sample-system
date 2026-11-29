# S01 · 边界一笔生长

| 项目 | 内容 |
|---|---|
| **分组** | 01-边界与形状 |
| **Composition ID** | `S01-BoundaryDrawOn` |
| **时长** | 6 秒（导出常量 `S01_DURATION`，60fps） |
| **技术层级** | L3 矢量（0.02 s/帧） |
| **源文件** | `src/categories/amap/shots/S01BoundaryDrawOn.tsx` |
| **数据来源** | 行政区划查询 API —— 成都市 + 20 个区县边界（真实 `areaKm2` 与周长） |

## 1. 画面效果

成都市域轮廓像被一支笔描出来，笔尖带光点沿边界行走；
描完后区县中心点依次亮起，左下角同步报出面积与边界长度。

## 2. 实现手法

1. 用 SVG 的 pathLength={1} 把周长归一化，
   于是 strokeDasharray="1 1" + strokeDashoffset={1 - 进度} 就能画线，
   完全不用关心真实周长是多少。
2. 笔尖位置用 pointAt() 在平面坐标里按弧长插值求得，和描边进度严格同步。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 90}) |

其余顶层常量：`AREA`、`RING`、`PTS`、`CLOSED`、`PERIM_KM`、`DRAW_A`、`DRAW_B`

## 4. 怎么改成你自己的

把 `DUR` 调长，笔走得慢一点；把 `PLANE` 的 `padding` 调小，地图会更大但边缘会贴到画面。

## 5. 坑

不要让笔尖和描边生长用两套进度变量 —— 笔尖位置必须由同一帧的进度经 `pointAt()` 求出来，否则笔会「脱手」。

---

返回索引：[README.md](./README.md) ｜ 上一个：— ｜ 下一个：[S02](S02-BoundaryFillSpread.md)
