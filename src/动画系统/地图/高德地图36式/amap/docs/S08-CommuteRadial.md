# S08 · 通勤放射

| 项目 | 内容 |
|---|---|
| **分组** | 03-路径与流动 |
| **Composition ID** | `S08-CommuteRadial` |
| **时长** | 8 秒（导出常量 `S08_DURATION`，60fps） |
| **技术层级** | L2 底图 + 线（0.05 s/帧） |
| **源文件** | `src/categories/amap/shots/S08CommuteRadial.tsx` |
| **数据来源** | 路径规划 API（driving）× 3 —— 真实耗时 27 / 35 / 23 分钟 |

## 1. 画面效果

从同一个起点同时向三个方向画出真实驾车路线，
每条线上标出终点与真实耗时，最后所有线路一起脉动。

## 2. 实现手法

三条线共用同一个起点，用不同的开始延迟错开生长，
读起来就是「从这里出发，能去哪里、要多久」——
比一张静态地图更有说服力，而且每个数字都是高德路径规划算出来的。

## 3. 关键参数

| 常量 | 含义 | 当前值 |
|---|---|---|
| `PLANE` | 投影平面：把经纬度铺进 1000×1000 的方格 | createPlane(boundsOfAreas(DISTRICTS), {padding: 132}… |
| `LINES` | 速度线的角度分布 | TRIPS.map((t, i) => { const leg = pickLeg(t, 'drivin… |

其余顶层常量：`GROW`

## 4. 怎么改成你自己的

三条线的延迟错开量决定「一支一支射出去」的节奏；也可以换成 `walking` 做「步行可达」。

## 5. 坑

高德的骑行（bicycling）接口在部分 key 上会返回 `SERVICE_NOT_AVAILABLE`，别在镜头里硬依赖；本项目只用 driving / walking。

---

返回索引：[README.md](./README.md) ｜ 上一个：[S07](S07-RouteComet.md) ｜ 下一个：[S09](S09-IsochroneRipple.md)
