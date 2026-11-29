# S12 · 数据条带

| 项目 | 内容 |
|---|---|
| **分组** | 04-数据落地 |
| **Composition ID** | `S12-DataRibbon` |
| **时长** | 8 秒（导出常量 `S12_DURATION`，60fps） |
| **技术层级** | L3 矢量（0.02 s/帧） |
| **源文件** | `src/categories/amap/shots/S12DataRibbon.tsx` |
| **数据来源** | 行政区划查询 API —— 面积前 8 的区县 |

## 1. 画面效果

右侧一排横向数据条依次生长，每长出一根，地图上对应的区县同步亮起 ——
把「数字」和「地方」在时间上绑在一起，观众不需要来回找对应关系。

## 2. 实现手法

地图用 MapStage 的 dx 参数整体左移，给右侧让出排版位；
条与地图共用同一个 delay，所以「第几根条 → 哪个区县」永远同步。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 96}) |
| `RANKED` | 按面积降序的区县表 | [...DISTRICTS].sort((a, b) => b.areaKm2 - a.areaKm2)… |
| `MAX` | 用于归一化的最大值 | RANKED[0].areaKm2 |

其余顶层常量：`BAR_MAX_W`

## 4. 怎么改成你自己的

条数（现在 8 根）、条长上限、地图左移量 `dx` 三者要一起调，否则排版会挤。

## 5. 坑

条和地图高亮必须共用同一个 `delay`。两份各自写的延迟一旦漂移，观众就会把「第 3 根条」对应到错的区县上 —— 这类错很难自己发现。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S11](S11-ExtrudeColumns.md) ｜ 下一个：[S13](S13-TwinCitySplit.md)
