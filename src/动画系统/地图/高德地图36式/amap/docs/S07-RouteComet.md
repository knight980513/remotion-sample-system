# S07 · 路线生长 + 彗尾流光

| 项目 | 内容 |
|---|---|
| **分组** | 03-路径与流动 |
| **Composition ID** | `S07-RouteComet` |
| **时长** | 6 秒（导出常量 `S07_DURATION`，60fps） |
| **技术层级** | L2 底图 + 线（0.05 s/帧） |
| **源文件** | `src/categories/amap/shots/S07RouteComet.tsx` |
| **数据来源** | 路径规划 API（driving）—— 天府广场 → 成都市中心，真实里程与耗时 |

## 1. 画面效果

一条真实驾车路线从起点一笔生长到终点，描完后两道流光沿路线反复划过；
起点终点有标记与地名，右下角报出真实里程与耗时。

## 2. 实现手法

生长与流光都建立在 pathLength={1}（周长归一化）之上：
 - 生长：strokeDasharray="1 1"，dashoffset 从 1 → 0
 - 流光：strokeDasharray="尾巴长 1"，dashoffset 从 1 → -尾巴长，光带就会整条跑过去
流光的头部再叠一个实心亮点，位置用 pointAt() 按弧长求，和光带严格对齐。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 150}… |

其余顶层常量：`TRIP`、`LEG`、`PTS`、`MIN`、`GROW_A`、`GROW_B`

## 4. 怎么改成你自己的

`TRIP` 换成 `TRIPS[1]`（双流机场）或 `TRIPS[2]`（春熙路）就换终点；彗尾长度改 dasharray 的第一个数。

## 5. 坑

生长和流光都用 `pathLength={1}` 归一化，两套 dasharray 只能写在两个不同的 `<path>` 上 —— 同一个元素上写两次 `strokeDasharray` 后者会覆盖前者。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S06](S06-HeatBloom.md) ｜ 下一个：[S08](S08-CommuteRadial.md)
