# S10 · 区县分级填色（面量图）

| 项目 | 内容 |
|---|---|
| **分组** | 04-数据落地 |
| **Composition ID** | `S10-ChoroplethGrade` |
| **时长** | 8 秒（导出常量 `S10_DURATION`，60fps） |
| **技术层级** | L3 矢量（0.02 s/帧） |
| **源文件** | `src/categories/amap/shots/S10ChoroplethGrade.tsx` |
| **数据来源** | 行政区划查询 API —— 20 个区县面积（球面多边形实算） |

## 1. 画面效果

20 个区县按面积从大到小依次染色，颜色分 5 档；
右侧图例逐档点亮，最大的三个区县直接标出数值。

## 2. 实现手法

分档不用「固定阈值」而用「按名次分位」（20 个区县 / 5 档 = 每档 4 个），
这样不论换哪个城市，色阶分布都稳定，不会出现某档空着的情况。
每个区的填充用 clipPath 限定在自己的轮廓里，所以不会串色。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 92}) |
| `RANKED` | 按面积降序的区县表 | [...DISTRICTS].sort((a, b) => b.areaKm2 - a.areaKm2) |
| `ITEMS` | 每个图元的「起 / 讫」两套坐标 | DISTRICTS.map((d) => { const rank = RANKED.findIndex… |
| `TOP` | 参与排名的区县（按面积降序） | RANKED.slice(0, 3) |

其余顶层常量：`PER_BUCKET`、`LAST_DELAY`

## 4. 怎么改成你自己的

档数改 `RAMP_BLUE` 的长度即可（现在是 5 档）；想让色阶换冷暖系直接换色板常量。

## 5. 坑

分档不要用固定阈值，要用「按名次分位」。换一个城市时固定阈值会出现某档全空 / 某档挤爆，分位法分布永远稳定。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S09](S09-IsochroneRipple.md) ｜ 下一个：[S11](S11-ExtrudeColumns.md)
