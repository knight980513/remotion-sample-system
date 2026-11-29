# S03 · 区县拼图飞入

| 项目 | 内容 |
|---|---|
| **分组** | 01-边界与形状 |
| **Composition ID** | `S03-DistrictMosaic` |
| **时长** | 8 秒（导出常量 `S03_DURATION`，60fps） |
| **技术层级** | L3 矢量（0.02 s/帧） |
| **源文件** | `src/categories/amap/shots/S03DistrictMosaic.tsx` |
| **数据来源** | 行政区划查询 API —— 20 个区县各自的多边形环 |

## 1. 画面效果

20 个区县的轮廓从画面外不同方向依次飞入、落位、拼合成完整市域，
每块落地时有闪一下的落点反馈，最后整体轮廓亮起。

## 2. 实现手法

每个区县是一个独立的 <g>，飞入位移用 easeOutBack（带过冲的回弹），
缩放绕「本区县的中心点」做（先 translate 到中心，scale，再 translate 回去），
所以每块都是「自己转着落下来」而不是整体缩放。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 96}) |
| `START` | 第一张卡开始点亮的帧 | 34 |
| `ITEMS` | 每个图元的「起 / 讫」两套坐标 | DISTRICTS.map((d, i) => { const ang = (i / DISTRICTS… |

其余顶层常量：`LABEL_SET`、`STAGGER`、`LANDS`、`TOTAL_END`

## 4. 怎么改成你自己的

每个区县的 `delay` 是一张表，改它就能改飞入顺序（例如按面积从大到小飞，会更有节奏）。

## 5. 坑

缩放必须绕「本块自己的中心点」做（先 translate 到中心 → scale → translate 回去），否则整张图会一起缩放，拼图感就没了。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S02](S02-BoundaryFillSpread.md) ｜ 下一个：[S04](S04-PoiDropCounter.md)
